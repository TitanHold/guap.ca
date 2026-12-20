#!/usr/bin/env python3
"""Deterministic unit tests for scripts/verify_site.py and scripts/submit_indexnow.py."""

from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

import submit_indexnow
import verify_site


class VerifySiteTests(unittest.TestCase):
    def test_live_repo_passes(self) -> None:
        errors, page_count = verify_site.verify_repo(verify_site.ROOT)
        self.assertEqual(errors, [])
        self.assertEqual(page_count, 13)

    def test_page_parser_catches_single_quoted_style_and_inline_event(self) -> None:
        pp = verify_site.PageParser()
        pp.feed("<h1 style='color:red' onclick=\"alert(1)\">Hi</h1>")
        self.assertEqual(pp.inline_styles, 1)
        self.assertEqual(pp.inline_events, ["<h1 onclick=...>"])

    def test_public_hygiene_catches_leaks_and_protected_title(self) -> None:
        errors: list[str] = []
        verify_site.check_public_hygiene(
            "index.html",
            "<p>Plane 2 guap-ai <REDACTED_PHONE> Andrew Paolucci engineer /releases/latest/download/a.zip</p>",
            errors,
            strip_tags=True,
        )
        joined = "\n".join(errors)
        self.assertIn("/releases/latest/download/", joined)
        self.assertIn("restricted internal/private reference", joined)
        self.assertIn("<REDACTED_PHONE>", joined)
        self.assertIn("protected title violation", joined)

    def test_public_hygiene_allows_clean_text(self) -> None:
        errors: list[str] = []
        verify_site.check_public_hygiene(
            "index.html",
            "<p>Andrew D. Paolucci — TitanHold (+1-437-332-1211 via Telegram or Signal)</p>",
            errors,
            strip_tags=True,
        )
        self.assertEqual(errors, [])


class SubmitIndexNowTests(unittest.TestCase):
    def test_load_key_and_sitemap_urls(self) -> None:
        key_file = verify_site.ROOT / f"{verify_site.INDEXNOW_KEY}.txt"
        sitemap = verify_site.ROOT / "sitemap.xml"
        key = submit_indexnow.load_key(key_file)
        self.assertEqual(key, verify_site.INDEXNOW_KEY)
        urls = submit_indexnow.load_sitemap_urls(sitemap, "guap.ca", [])
        self.assertEqual(len(urls), 12)
        self.assertIn("https://guap.ca/", urls)

    def test_load_key_rejects_filename_mismatch(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            bad = Path(tmp) / "00000000000000000000000000000000.txt"
            bad.write_text(verify_site.INDEXNOW_KEY + "\n", encoding="utf-8")
            with self.assertRaises(ValueError):
                submit_indexnow.load_key(bad)

    def test_load_sitemap_rejects_foreign_host(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            sm = Path(tmp) / "sitemap.xml"
            sm.write_text(
                '<?xml version="1.0" encoding="UTF-8"?>'
                '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
                "<url><loc>https://evil.example/</loc></url></urlset>",
                encoding="utf-8",
            )
            with self.assertRaises(ValueError):
                submit_indexnow.load_sitemap_urls(sm, "guap.ca", [])


if __name__ == "__main__":
    unittest.main()
