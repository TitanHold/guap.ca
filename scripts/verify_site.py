#!/usr/bin/env python3
"""
Pre-deploy / pull-request verification for guap.ca (stdlib only).

Checks every HTML page for: well-formed internal links and #anchors, duplicate ids,
valid JSON-LD, a single <h1>, canonical + sitemap parity, cache-busted (?v=N) CSS/JS
references (they are served `immutable`), the active-development banner, CSP inline
style/event-handler hygiene, required discovery files, public-communications guardrails,
and `_headers` sanity. Exits 1 on any error.
"""

from __future__ import annotations

from datetime import datetime, timezone
import hashlib
import json
import re
import shlex
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
ORIGIN = "https://guap.ca"
SUITES = (
    "guap", "mail2rust", "mail2mail", "chrome2rust", "robocopy2rust", "android2rust",
    "forensics2rust", "winctl2rust", "net2rust", "sys2rust", "fs2rust",
)
PAGES = ["index.html", "404.html"] + [f"{s}/index.html" for s in SUITES]
BANNER_RE = re.compile(r"Active Development|Not Ready for Public Use", re.I)
IMMUTABLE_ASSETS = ("assets/guap-md3.css", "assets/guap-inline.css", "assets/guap-md3.js")
IMMUTABLE_PREFIXES = ("assets/js/",)
INDEXNOW_KEY = "0f85466a71e1ecfb3990175cbf93243f"
PAOLUCCI_ENG_RE = re.compile(r"(?:paolucci.{0,180}\bengineers?\b|\bengineers?\b.{0,180}paolucci)", re.I | re.S)
TITLE_ENG_RE = re.compile(
    r"\b(?:software|systems|security|hardware|firmware|lead|principal|staff|chief)\s+engineers?\b",
    re.I,
)
EXPIRES_RE = re.compile(r"^Expires:\s*(.+)$", re.M)
EXTERNAL_CDN_RE = re.compile(r"https?://fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net|unpkg\.com", re.I)
CSS_EXT_URL_RE = re.compile(r"url\(\s*['\"]?\s*(?:https?:|//|javascript:|data:)", re.I)
NA_PHONE_RE = re.compile(r"\b(?:\+?1[-.\s]?)?\(?(\d{3})\)?[-.\s]?(\d{3})[-.\s]?(\d{4})\b")
RESTRICTED_PERSONAL_PHONE_SHA256 = frozenset({
    "5b918063475c4ab77de2dbe76bb21602320a21d40278ae76ad1fc69f86f27a2e",
})
PRIVATE_LEAK_RE = re.compile(r"\b(?:Argon 4|guap-ai|Plane\s*2)\b", re.I)


def is_immutable(target_rel: str) -> bool:
    return target_rel in IMMUTABLE_ASSETS or target_rel.startswith(IMMUTABLE_PREFIXES)


class _ScriptTagValidator(HTMLParser):
    """Validate that HTML only contains external same-origin <script src=...> or JSON-LD blocks."""

    def __init__(self, html_name: str, errors: list[str]) -> None:
        super().__init__(convert_charrefs=False)
        self._html_name = html_name
        self._errors = errors
        self._in_script = False
        self._script_is_json_ld = False
        self._script_body: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag.lower() != "script":
            return
        if self._in_script:
            self._errors.append(f"{self._html_name}: malformed or unclosed <script> tag")
        self._in_script = True
        self._script_body = []
        norm = {name.lower(): (val or "").strip() for name, val in attrs}
        src = norm.get("src", "")
        stype = norm.get("type", "").lower()
        if src:
            parts = urlsplit(src)
            if parts.scheme.lower() in ("javascript", "data", "vbscript") or (
                parts.netloc and parts.netloc.lower() != "guap.ca"
            ):
                self._errors.append(f"{self._html_name}: external or unsafe <script src={src!r}> not allowed")
            self._script_is_json_ld = False
        elif stype == "application/ld+json" and set(norm.keys()) == {"type"}:
            self._script_is_json_ld = True
        else:
            self._script_is_json_ld = False
            self._errors.append(f"{self._html_name}: inline executable <script> block not allowed (attrs={attrs!r})")

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag.lower() != "script":
            return
        self._errors.append(f"{self._html_name}: malformed self-closing <script> tag not allowed (attrs={attrs!r})")

    def handle_data(self, data: str) -> None:
        if self._in_script and self._script_is_json_ld:
            self._script_body.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() != "script":
            return
        if not self._in_script:
            self._errors.append(f"{self._html_name}: malformed or unclosed <script> tag")
            return
        if self._script_is_json_ld:
            body = "".join(self._script_body).strip()
            try:
                parsed = json.loads(body)
            except json.JSONDecodeError as exc:
                self._errors.append(f"{self._html_name}: invalid JSON-LD block: {exc}")
            else:
                if not isinstance(parsed, dict) or "@context" not in parsed:
                    self._errors.append(f"{self._html_name}: JSON-LD block missing @context object")
        self._in_script = False
        self._script_is_json_ld = False
        self._script_body = []

    def finalize(self) -> None:
        trailing_unclosed_tag = self.rawdata.lstrip().lower().startswith("<script")
        self.close()
        if self._in_script or trailing_unclosed_tag:
            self._errors.append(f"{self._html_name}: malformed or unclosed <script> tag")


class PageParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: list[str] = []
        self.refs: list[tuple[str, str]] = []
        self.local_refs: list[tuple[str, str, str]] = []
        self.inline_styles = 0
        self.inline_events: list[str] = []
        self.h1 = 0
        self.canonical: list[str] = []
        self.jsonld: list[str] = []
        self._in_jsonld = False
        self._buf: list[str] = []

    def handle_starttag(self, tag, attrs):
        a = {k.lower(): (v if v is not None else "") for k, v in attrs}
        for name, _val in attrs:
            low = name.lower()
            if low == "style":
                self.inline_styles += 1
            elif low.startswith("on") and len(low) > 2:
                self.inline_events.append(f"<{tag} {low}=...>")
        if a.get("id"):
            self.ids.append(a["id"])
        if tag == "h1":
            self.h1 += 1
        if tag == "link" and "canonical" in (a.get("rel") or "").split():
            self.canonical.append(a.get("href") or "")
        for attr in ("href", "src"):
            if a.get(attr):
                self.refs.append((tag, a[attr]))
        for attr in ("data-local-href", "data-local-src", "data-local-img", "data-img"):
            if a.get(attr):
                self.local_refs.append((tag, attr, a[attr]))
        if tag == "script" and (a.get("type") or "").lower() == "application/ld+json":
            self._in_jsonld, self._buf = True, []

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

    def handle_data(self, data):
        if self._in_jsonld:
            self._buf.append(data)

    def handle_endtag(self, tag):
        if tag == "script" and self._in_jsonld:
            self.jsonld.append("".join(self._buf))
            self._in_jsonld = False


def page_url(rel: str) -> str:
    return "/" if rel == "index.html" else "/" + rel[: -len("index.html")]


def resolve(root: Path, path: str) -> Path | None:
    root_resolved = root.resolve()
    rel = unquote(path).lstrip("/")
    target = root / rel
    try:
        target_resolved = target.resolve()
        if not target_resolved.is_relative_to(root_resolved):
            return None
    except (OSError, ValueError):
        return None
    if target_resolved.is_dir() or path.endswith("/"):
        target_resolved = (target_resolved / "index.html").resolve()
        if not target_resolved.is_relative_to(root_resolved):
            return None
    return target_resolved if target_resolved.is_file() else None


def check_public_hygiene(label: str, text: str, errors: list[str], *, strip_tags: bool = False) -> None:
    if "/releases/latest/download/" in text:
        errors.append(f"{label}: contains pre-release /releases/latest/download/ binary link during Alpha")
    leak = PRIVATE_LEAK_RE.search(text)
    if leak:
        errors.append(f"{label}: contains restricted internal/private reference {leak.group(0)!r}")
    for match in NA_PHONE_RE.finditer(text):
        digits = f"{match.group(1)}{match.group(2)}{match.group(3)}"
        if hashlib.sha256(digits.encode("ascii")).hexdigest() in RESTRICTED_PERSONAL_PHONE_SHA256:
            errors.append(f"{label}: contains restricted personal paolucci.ca phone number on a TitanHold property")
            break
    plain = re.sub(r"<[^>]+>", " ", text) if strip_tags else text
    if PAOLUCCI_ENG_RE.search(plain):
        errors.append(f"{label}: protected title violation ('engineer' near Paolucci)")
    if TITLE_ENG_RE.search(plain):
        errors.append(f"{label}: prohibited compound title containing 'engineer'")


def validate_security_txt(sec_path: Path, errors: list[str], now: datetime | None = None) -> None:
    sec_txt = sec_path.read_text(encoding="utf-8")
    if f"Canonical: {ORIGIN}/.well-known/security.txt" not in sec_txt:
        errors.append(".well-known/security.txt: missing Canonical URL")
    match = EXPIRES_RE.search(sec_txt)
    if not match:
        errors.append(".well-known/security.txt: missing Expires")
        return
    raw_expires = match.group(1).strip()
    try:
        expires_dt = datetime.fromisoformat(raw_expires.replace("Z", "+00:00"))
    except ValueError:
        errors.append(f".well-known/security.txt: invalid Expires timestamp: {raw_expires!r}")
        return
    if expires_dt.tzinfo is None:
        errors.append(f".well-known/security.txt: Expires missing timezone: {raw_expires!r}")
        return
    current_utc = now or datetime.now(timezone.utc)
    if expires_dt <= current_utc:
        errors.append(f".well-known/security.txt: Expires is in the past: {raw_expires!r}")


def validate_deploy_allowlist(root: Path, errors: list[str]) -> None:
    deploy_path = root / ".github/workflows/deploy.yml"
    if not deploy_path.is_file():
        errors.append("missing .github/workflows/deploy.yml")
        return
    txt = deploy_path.read_text(encoding="utf-8")
    if re.search(r"(?m)^\s*rsync\b", txt):
        errors.append("deploy.yml: denylist rsync staging is prohibited; use explicit allowlist cp")
    logical_lines: list[str] = []
    buf = ""
    for raw_line in txt.splitlines():
        stripped = raw_line.strip()
        if stripped.startswith("#"):
            continue
        if stripped.endswith("\\"):
            buf += stripped[:-1] + " "
        else:
            buf += stripped
            if buf.strip():
                logical_lines.append(buf.strip())
            buf = ""
    if buf.strip():
        logical_lines.append(buf.strip())
    staged: set[str] = set()
    for line in logical_lines:
        if not re.match(r"^cp\s+", line):
            continue
        try:
            tokens = shlex.split(line, comments=True)
        except ValueError:
            continue
        args = [t for t in tokens[1:] if not t.startswith("-")]
        for src in args[:-1]:
            staged.add(src.rstrip("/"))
    required_staged = (
        "index.html",
        "404.html",
        "_headers",
        "_redirects",
        "robots.txt",
        "sitemap.xml",
        "llms.txt",
        "llms-full.txt",
        "site.webmanifest",
        "favicon.ico",
        "favicon.svg",
        "apple-touch-icon.png",
        f"{INDEXNOW_KEY}.txt",
        ".well-known/security.txt",
        ".well-known/mta-sts.txt",
        "assets/guap-md3.css",
        "assets/guap-inline.css",
        "assets/guap-md3.js",
        "assets/js",
        "assets/icons",
        "assets/og",
        "assets/screenshots",
    )
    for req in required_staged:
        if req not in staged:
            errors.append(f"deploy.yml: required path missing from explicit allowlist: {req}")


def verify_repo(root: Path = ROOT, *, now: datetime | None = None) -> tuple[list[str], int]:
    errors: list[str] = []
    parsed: dict[str, PageParser] = {}
    texts: dict[str, str] = {}
    root_resolved = root.resolve()
    for rel in PAGES:
        path = root / rel
        if not path.is_file():
            errors.append(f"missing page {rel}")
            continue
        text = path.read_text(encoding="utf-8")
        texts[rel] = text
        sv = _ScriptTagValidator(rel, errors)
        sv.feed(text)
        sv.finalize()
        pp = PageParser()
        pp.feed(text)
        parsed[rel] = pp

    for rel, pp in parsed.items():
        dups = sorted({i for i in pp.ids if pp.ids.count(i) > 1})
        if dups:
            errors.append(f"{rel}: duplicate ids {dups[:5]}")
        if pp.inline_styles:
            errors.append(f"{rel}: {pp.inline_styles} inline style= attribute(s); use a class in assets/guap-inline.css")
        if pp.inline_events:
            errors.append(f"{rel}: {len(pp.inline_events)} inline event handler attribute(s) {pp.inline_events[:3]}; blocked by script-src-attr 'none'")
        if EXTERNAL_CDN_RE.search(texts[rel]):
            errors.append(f"{rel}: external CDN/font reference forbidden")
        if pp.h1 != 1:
            errors.append(f"{rel}: expected exactly one <h1>, found {pp.h1}")
        if rel == "404.html" and "noindex" not in texts[rel].lower():
            errors.append("404.html: missing <meta name='robots' content='noindex'>")
        for block in pp.jsonld:
            try:
                json.loads(block)
            except json.JSONDecodeError as exc:
                errors.append(f"{rel}: invalid JSON-LD ({exc})")
        if rel != "404.html":
            expected = ORIGIN + page_url(rel)
            if pp.canonical != [expected]:
                errors.append(f"{rel}: canonical {pp.canonical} should be [{expected!r}]")
            if not BANNER_RE.search(texts[rel]):
                errors.append(f"{rel}: missing the active-development banner")

        for tag, ref in pp.refs:
            parts = urlsplit(ref)
            scheme = parts.scheme.lower()
            if scheme in ("javascript", "data", "vbscript"):
                errors.append(f"{rel}: prohibited {scheme}: URI on <{tag}>: {ref!r}")
                continue
            if scheme in ("mailto", "tel"):
                continue
            if parts.netloc and parts.netloc.lower() != "guap.ca":
                if tag in ("script", "img") or (tag == "link" and "stylesheet" in ref.lower()):
                    errors.append(f"{rel}: external resource prohibited on <{tag}>: {ref!r}")
                continue
            if scheme in ("http", "https") and parts.netloc.lower() == "guap.ca" and scheme != "https":
                errors.append(f"{rel}: insecure self link {ref}")
            path = parts.path
            if not path:
                target = rel
            elif path.startswith("/"):
                hit = resolve(root, path)
                if hit is None:
                    errors.append(f"{rel}: broken or unsafe {tag} target {ref}")
                    continue
                target = hit.relative_to(root_resolved).as_posix()
            else:
                hit = (root / rel).parent / unquote(path)
                try:
                    hit_resolved = hit.resolve()
                    if not hit_resolved.is_relative_to(root_resolved):
                        errors.append(f"{rel}: unsafe relative {tag} target {ref}")
                        continue
                except (OSError, ValueError):
                    errors.append(f"{rel}: invalid relative {tag} target {ref}")
                    continue
                if hit_resolved.is_dir():
                    hit_resolved = (hit_resolved / "index.html").resolve()
                if not hit_resolved.is_relative_to(root_resolved) or not hit_resolved.is_file():
                    errors.append(f"{rel}: broken relative {tag} target {ref}")
                    continue
                target = hit_resolved.relative_to(root_resolved).as_posix()
            if is_immutable(target) and not re.fullmatch(r"v=\d+", parts.query or ""):
                errors.append(f"{rel}: {ref} is served immutable, so it must carry a ?v=N cache-buster")
            if parts.fragment and target in parsed and parts.fragment not in parsed[target].ids:
                errors.append(f"{rel}: broken anchor {ref}")

        for tag, attr, ref in pp.local_refs:
            parts = urlsplit(ref)
            if parts.scheme.lower() in ("javascript", "data", "vbscript"):
                errors.append(f"{rel}: prohibited {parts.scheme}: URI in {tag} {attr}: {ref!r}")
                continue
            path = parts.path
            if not path:
                continue
            if path.startswith("/"):
                hit = resolve(root, path)
            else:
                cand = (root / rel).parent / unquote(path)
                try:
                    cand_resolved = cand.resolve()
                    if cand_resolved.is_dir():
                        cand_resolved = (cand_resolved / "index.html").resolve()
                    hit = cand_resolved if cand_resolved.is_relative_to(root_resolved) and cand_resolved.is_file() else None
                except (OSError, ValueError):
                    hit = None
            if hit is None or not hit.is_file():
                errors.append(f"{rel}: broken {tag} {attr} target {ref}")

    # Sitemap parity with canonical pages
    try:
        locs = {
            (n.text or "").strip()
            for n in ET.parse(root / "sitemap.xml").getroot().iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")
        }
        expected_locs = {ORIGIN + page_url(r) for r in PAGES if r != "404.html"}
        for missing in sorted(expected_locs - locs):
            errors.append(f"sitemap.xml: missing {missing}")
        for extra in sorted(locs - expected_locs):
            errors.append(f"sitemap.xml: lists unknown URL {extra}")
    except (ET.ParseError, OSError) as exc:
        errors.append(f"sitemap.xml: {exc}")

    # Required root & .well-known discovery files staged by deploy.yml
    for req_rel in (".well-known/security.txt", ".well-known/mta-sts.txt", f"{INDEXNOW_KEY}.txt"):
        req_path = root / req_rel
        if not req_path.is_file():
            errors.append(f"missing required discovery file {req_rel}")
    sec_path = root / ".well-known/security.txt"
    if sec_path.is_file():
        validate_security_txt(sec_path, errors, now=now)
    key_path = root / f"{INDEXNOW_KEY}.txt"
    if key_path.is_file() and key_path.read_text(encoding="utf-8").strip() != INDEXNOW_KEY:
        errors.append(f"{INDEXNOW_KEY}.txt: contents do not match filename key")

    validate_deploy_allowlist(root, errors)

    hdr_path = root / "_headers"
    if not hdr_path.is_file():
        errors.append("missing _headers")
    else:
        hdr = hdr_path.read_text(encoding="utf-8")
        for needed in (
            "Content-Security-Policy:",
            "default-src 'none'",
            "Cross-Origin-Embedder-Policy: require-corp",
            "Strict-Transport-Security:",
            "X-Content-Type-Options: nosniff",
            "https://:project.pages.dev/*",
        ):
            if needed not in hdr:
                errors.append(f"_headers: missing {needed!r}")
        csp_match = re.search(r"^\s*Content-Security-Policy:\s*(.+)$", hdr, re.M)
        if csp_match:
            csp_val = csp_match.group(1)
            for forbidden in ("'unsafe-inline'", "'unsafe-eval'", "fonts.googleapis.com", "fonts.gstatic.com", "data:"):
                if forbidden in csp_val.lower():
                    errors.append(f"_headers: CSP must not contain {forbidden!r}")
        if re.search(r"(?m)^/assets/\*\s*$", hdr):
            errors.append("_headers: a blanket /assets/* rule would make unversioned images immutable")

    for css_path in sorted((root / "assets").rglob("*.css")):
        css_txt = css_path.read_text(encoding="utf-8")
        if CSS_EXT_URL_RE.search(css_txt):
            errors.append(f"{css_path.relative_to(root).as_posix()}: external or data: url() forbidden")
        if css_path.name == "guap-md3.css":
            crate_hdr = re.search(r"(?ms)\.crate-header\s*\{([^}]*)\}", css_txt)
            if not crate_hdr or "flex-wrap: wrap" not in crate_hdr.group(1):
                errors.append("assets/guap-md3.css: .crate-header must include flex-wrap: wrap for narrow viewports")

    for rel, html_txt in texts.items():
        if 'class="guap-eco-brand"' in html_txt:
            brand_block = re.search(r'<a[^>]*class="guap-eco-brand"[^>]*>(.*?)</a>', html_txt, re.S)
            if brand_block:
                for span_m in re.finditer(r"<span([^>]*)>", brand_block.group(1)):
                    attrs = span_m.group(1)
                    if "guap-eco-wordmark" not in attrs and "guap-brand-domain" not in attrs and "guap-eco-tagline" not in attrs:
                        errors.append(f"{rel}: .guap-eco-brand tagline span missing class='guap-eco-tagline'")
        for tbl_m in re.finditer(r'<table\b[^>]*class="[^"]*\bformats-table\b[^"]*"', html_txt):
            before = html_txt[max(0, tbl_m.start() - 180) : tbl_m.start()]
            if "mcp-table-wrap" not in before and "comparison-wrapper" not in before:
                errors.append(f"{rel}: <table class='formats-table'> must be wrapped in .mcp-table-wrap or .comparison-wrapper")

    # No Google Analytics, Google Tag Manager or Zaraz: analytics is Cloudflare Web Analytics only.
    tracker = re.compile(r"googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net|\bgtag\s*\(|\bzaraz\.track\b|\bG-[A-Z0-9]{8,12}\b|\bGTM-[A-Z0-9]{4,}\b")
    scan_paths = [p for p in [hdr_path, *sorted(root.rglob("*.html")), *sorted((root / "assets").rglob("*.js"))] if p.is_file()]
    for path in scan_paths:
        if ".git" in path.parts:
            continue
        hit = tracker.search(path.read_text(encoding="utf-8", errors="replace"))
        if hit:
            errors.append(f"{path.relative_to(root)}: Google tag or Zaraz reference {hit.group(0)!r}")

    # Enforce Active Development notice and public-comms hygiene across all llms*.txt manifests
    llms_files = [root / "llms.txt", root / "llms-full.txt"] + [root / s / "llms.txt" for s in SUITES]
    for lp in llms_files:
        rel_lp = lp.relative_to(root).as_posix()
        if not lp.is_file():
            errors.append(f"missing AEO manifest {rel_lp}")
        else:
            ltxt = lp.read_text(encoding="utf-8")
            if not BANNER_RE.search(ltxt):
                errors.append(f"{rel_lp}: missing active-development notice")
            check_public_hygiene(rel_lp, ltxt, errors, strip_tags=False)

    # Enforce zero orphaned per-portal sitemaps
    for orphan in ["sitemap-hub.xml"] + [f"{s}/sitemap.xml" for s in SUITES]:
        if (root / orphan).exists():
            errors.append(f"orphaned legacy sitemap present: {orphan}")

    # Enforce zero broken pre-release binary download links, internal/private leaks, or protected-title violations
    for rel, html_txt in texts.items():
        check_public_hygiene(rel, html_txt, errors, strip_tags=True)

    for js_path in sorted((root / "assets").rglob("*.js")):
        if ".git" in js_path.parts:
            continue
        check_public_hygiene(js_path.relative_to(root).as_posix(), js_path.read_text(encoding="utf-8"), errors, strip_tags=False)

    well_known_dir = root / ".well-known"
    if well_known_dir.is_dir():
        for wk_path in sorted(well_known_dir.iterdir()):
            if wk_path.is_file():
                check_public_hygiene(wk_path.relative_to(root).as_posix(), wk_path.read_text(encoding="utf-8"), errors, strip_tags=False)

    return errors, len(parsed)


def main() -> int:
    errors, page_count = verify_repo(ROOT)
    for err in errors:
        print(f"[FAIL] {err}")
    if errors:
        print(f"guap.ca verification failed with {len(errors)} error(s).")
        return 1
    print(f"[OK] guap.ca verification passed ({page_count} pages, links, anchors, ids, JSON-LD, canonicals, sitemap, cache-busters, headers).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
