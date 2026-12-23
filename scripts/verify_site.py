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

import hashlib
import json
import re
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
INLINE_EXEC_RE = re.compile(r"<script(?![^>]*\bsrc=)(?![^>]*type=\"application/(?:ld\+)?json\")[^>]*>", re.I)
INDEXNOW_KEY = "0f85466a71e1ecfb3990175cbf93243f"
PAOLUCCI_ENG_RE = re.compile(r"(?:paolucci.{0,180}\bengineers?\b|\bengineers?\b.{0,180}paolucci)", re.I | re.S)
NA_PHONE_RE = re.compile(r"\b(?:\+?1[-.\s]?)?\(?(\d{3})\)?[-.\s]?(\d{3})[-.\s]?(\d{4})\b")
RESTRICTED_PERSONAL_PHONE_SHA256 = frozenset({
    "5b918063475c4ab77de2dbe76bb21602320a21d40278ae76ad1fc69f86f27a2e",
})
PRIVATE_LEAK_RE = re.compile(r"\b(?:Argon 4|guap-ai|Plane\s*2)\b", re.I)


def is_immutable(target_rel: str) -> bool:
    return target_rel in IMMUTABLE_ASSETS or target_rel.startswith(IMMUTABLE_PREFIXES)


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
        a = dict(attrs)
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
    rel = unquote(path).lstrip("/")
    target = root / rel
    if target.is_dir() or path.endswith("/"):
        target = target / "index.html"
    return target if target.is_file() else None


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


def verify_repo(root: Path = ROOT) -> tuple[list[str], int]:
    errors: list[str] = []
    parsed: dict[str, PageParser] = {}
    texts: dict[str, str] = {}
    for rel in PAGES:
        path = root / rel
        if not path.is_file():
            errors.append(f"missing page {rel}")
            continue
        text = path.read_text(encoding="utf-8")
        texts[rel] = text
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
        inline_exec = INLINE_EXEC_RE.findall(texts[rel])
        if inline_exec:
            errors.append(f"{rel}: {len(inline_exec)} inline executable <script> block(s); move them to assets/js/")
        if pp.h1 != 1:
            errors.append(f"{rel}: expected exactly one <h1>, found {pp.h1}")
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
            if parts.scheme in ("mailto", "tel", "data", "javascript") or (parts.netloc and parts.netloc != "guap.ca"):
                continue
            if parts.scheme in ("http", "https") and parts.netloc == "guap.ca" and parts.scheme != "https":
                errors.append(f"{rel}: insecure self link {ref}")
            path = parts.path
            if not path:
                target = rel
            elif path.startswith("/"):
                hit = resolve(root, path)
                if hit is None:
                    errors.append(f"{rel}: broken {tag} target {ref}")
                    continue
                target = hit.relative_to(root).as_posix()
            else:
                hit = (root / rel).parent / unquote(path)
                if hit.is_dir():
                    hit = hit / "index.html"
                if not hit.is_file():
                    errors.append(f"{rel}: broken relative {tag} target {ref}")
                    continue
                target = hit.resolve().relative_to(root.resolve()).as_posix()
            if is_immutable(target) and not re.fullmatch(r"v=\d+", parts.query or ""):
                errors.append(f"{rel}: {ref} is served immutable, so it must carry a ?v=N cache-buster")
            if parts.fragment and target in parsed and parts.fragment not in parsed[target].ids:
                errors.append(f"{rel}: broken anchor {ref}")

        for tag, attr, ref in pp.local_refs:
            parts = urlsplit(ref)
            path = parts.path
            if not path:
                continue
            hit = resolve(root, path) if path.startswith("/") else ((root / rel).parent / unquote(path))
            if hit is not None and hit.is_dir():
                hit = hit / "index.html"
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
    key_path = root / f"{INDEXNOW_KEY}.txt"
    if key_path.is_file() and key_path.read_text(encoding="utf-8").strip() != INDEXNOW_KEY:
        errors.append(f"{INDEXNOW_KEY}.txt: contents do not match filename key")

    hdr_path = root / "_headers"
    if not hdr_path.is_file():
        errors.append("missing _headers")
    else:
        hdr = hdr_path.read_text(encoding="utf-8")
        for needed in ("Content-Security-Policy:", "Strict-Transport-Security:", "X-Content-Type-Options: nosniff",
                       "https://:project.pages.dev/*"):
            if needed not in hdr:
                errors.append(f"_headers: missing {needed!r}")
        if re.search(r"(?m)^/assets/\*\s*$", hdr):
            errors.append("_headers: a blanket /assets/* rule would make unversioned images immutable")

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
