#!/usr/bin/env python3
"""
Pre-deploy / pull-request verification for guap.ca (stdlib only).

Checks every HTML page for: well-formed internal links and #anchors, duplicate ids,
valid JSON-LD, a single <h1>, canonical + sitemap parity, cache-busted (?v=N) CSS/JS
references (they are served `immutable`), the active-development banner, and
`_headers` sanity. Exits 1 on any error.
"""

from __future__ import annotations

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


def is_immutable(target_rel: str) -> bool:
    return target_rel in IMMUTABLE_ASSETS or target_rel.startswith(IMMUTABLE_PREFIXES)


class PageParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: list[str] = []
        self.refs: list[tuple[str, str]] = []
        self.h1 = 0
        self.canonical: list[str] = []
        self.jsonld: list[str] = []
        self._in_jsonld = False
        self._buf: list[str] = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"):
            self.ids.append(a["id"])
        if tag == "h1":
            self.h1 += 1
        if tag == "link" and "canonical" in (a.get("rel") or "").split():
            self.canonical.append(a.get("href") or "")
        for attr in ("href", "src"):
            if a.get(attr):
                self.refs.append((tag, a[attr]))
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


def resolve(path: str) -> Path | None:
    rel = unquote(path).lstrip("/")
    target = ROOT / rel
    if target.is_dir() or path.endswith("/"):
        target = target / "index.html"
    return target if target.is_file() else None


def main() -> int:
    errors: list[str] = []
    parsed: dict[str, PageParser] = {}
    texts: dict[str, str] = {}
    for rel in PAGES:
        path = ROOT / rel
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
        inline_styles = len(re.findall(r'\sstyle="', texts[rel]))
        if inline_styles:
            errors.append(f"{rel}: {inline_styles} inline style= attribute(s); use a class in assets/guap-inline.css")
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
                hit = resolve(path)
                if hit is None:
                    errors.append(f"{rel}: broken {tag} target {ref}")
                    continue
                target = hit.relative_to(ROOT).as_posix()
            else:
                hit = (ROOT / rel).parent / unquote(path)
                if hit.is_dir():
                    hit = hit / "index.html"
                if not hit.is_file():
                    errors.append(f"{rel}: broken relative {tag} target {ref}")
                    continue
                target = hit.resolve().relative_to(ROOT).as_posix()
            if is_immutable(target) and not re.fullmatch(r"v=\d+", parts.query or ""):
                errors.append(f"{rel}: {ref} is served immutable, so it must carry a ?v=N cache-buster")
            if parts.fragment and target in parsed and parts.fragment not in parsed[target].ids:
                errors.append(f"{rel}: broken anchor {ref}")

    # Sitemap parity with canonical pages
    try:
        locs = {
            (n.text or "").strip()
            for n in ET.parse(ROOT / "sitemap.xml").getroot().iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")
        }
        expected_locs = {ORIGIN + page_url(r) for r in PAGES if r != "404.html"}
        for missing in sorted(expected_locs - locs):
            errors.append(f"sitemap.xml: missing {missing}")
        for extra in sorted(locs - expected_locs):
            errors.append(f"sitemap.xml: lists unknown URL {extra}")
    except (ET.ParseError, OSError) as exc:
        errors.append(f"sitemap.xml: {exc}")

    hdr = (ROOT / "_headers").read_text(encoding="utf-8")
    for needed in ("Content-Security-Policy:", "Strict-Transport-Security:", "X-Content-Type-Options: nosniff",
                   "https://:project.pages.dev/*"):
        if needed not in hdr:
            errors.append(f"_headers: missing {needed!r}")
    if re.search(r"(?m)^/assets/\*\s*$", hdr):
        errors.append("_headers: a blanket /assets/* rule would make unversioned images immutable")

    # No Google Analytics, Google Tag Manager or Zaraz: analytics is Cloudflare Web Analytics only.
    tracker = re.compile(r"googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net|\bgtag\s*\(|\bzaraz\.track\b|\bG-[A-Z0-9]{8,12}\b|\bGTM-[A-Z0-9]{4,}\b")
    for path in [ROOT / "_headers", *sorted(ROOT.rglob("*.html")), *sorted((ROOT / "assets").rglob("*.js"))]:
        if ".git" in path.parts:
            continue
        hit = tracker.search(path.read_text(encoding="utf-8", errors="replace"))
        if hit:
            errors.append(f"{path.relative_to(ROOT)}: Google tag or Zaraz reference {hit.group(0)!r}")


    # Enforce Active Development notice across all llms*.txt manifests
    llms_files = [ROOT / "llms.txt", ROOT / "llms-full.txt"] + [ROOT / s / "llms.txt" for s in SUITES]
    for lp in llms_files:
        if not lp.is_file():
            errors.append(f"missing AEO manifest {lp.relative_to(ROOT)}")
        elif not BANNER_RE.search(lp.read_text(encoding="utf-8")):
            errors.append(f"{lp.relative_to(ROOT)}: missing active-development notice")

    # Enforce zero orphaned per-portal sitemaps
    for orphan in ["sitemap-hub.xml"] + [f"{s}/sitemap.xml" for s in SUITES]:
        if (ROOT / orphan).exists():
            errors.append(f"orphaned legacy sitemap present: {orphan}")

    # Enforce zero broken pre-release binary download links, internal codenames, or protected-title violations
    paolucci_eng_re = re.compile(r"(?:paolucci.{0,180}\bengineers?\b|\bengineers?\b.{0,180}paolucci)", re.I | re.S)
    for rel, html_txt in texts.items():
        if "/releases/latest/download/" in html_txt:
            errors.append(f"{rel}: contains pre-release /releases/latest/download/ binary link during Alpha")
        if "Argon 4" in html_txt:
            errors.append(f"{rel}: contains internal model codename 'Argon 4'")
        if paolucci_eng_re.search(re.sub(r"<[^>]+>", " ", html_txt)):
            errors.append(f"{rel}: protected title violation ('engineer' near Paolucci)")

    for err in errors:
        print(f"[FAIL] {err}")
    if errors:
        print(f"guap.ca verification failed with {len(errors)} error(s).")
        return 1
    print(f"[OK] guap.ca verification passed ({len(parsed)} pages, links, anchors, ids, JSON-LD, canonicals, sitemap, cache-busters, headers).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
