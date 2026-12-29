#!/usr/bin/env python3
"""Deterministic unit tests for scripts/verify_site.py and scripts/submit_indexnow.py."""

from __future__ import annotations

import hashlib
import tempfile
import unittest
from pathlib import Path
from unittest import mock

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
        synthetic_digest = hashlib.sha256(b"5550199999").hexdigest()
        with mock.patch.object(
            verify_site,
            "RESTRICTED_PERSONAL_PHONE_SHA256",
            frozenset({synthetic_digest}),
        ):
            verify_site.check_public_hygiene(
                "index.html",
                "<p>Plane 2 guap-ai 555-019-9999 Andrew Paolucci engineer /releases/latest/download/a.zip</p>",
                errors,
                strip_tags=True,
            )
        joined = "\n".join(errors)
        self.assertIn("/releases/latest/download/", joined)
        self.assertIn("restricted internal/private reference", joined)
        self.assertIn("contains restricted personal paolucci.ca phone number on a TitanHold property", joined)
        self.assertNotIn("555-019-9999", joined)
        self.assertIn("protected title violation", joined)

    def test_public_hygiene_catches_formatted_restricted_phone_variants(self) -> None:
        synthetic_digest = hashlib.sha256(b"5550199999").hexdigest()
        with mock.patch.object(
            verify_site,
            "RESTRICTED_PERSONAL_PHONE_SHA256",
            frozenset({synthetic_digest}),
        ):
            for variant in ("(555) 019-9999", "+1-555-019-9999", "tel:+15550199999", "555.019.9999"):
                errors: list[str] = []
                verify_site.check_public_hygiene("index.html", f"<p>Call {variant}</p>", errors, strip_tags=True)
                self.assertEqual(
                    errors,
                    ["index.html: contains restricted personal paolucci.ca phone number on a TitanHold property"],
                    f"Expected variant {variant!r} to be flagged",
                )

    def test_public_hygiene_allows_clean_text(self) -> None:
        errors: list[str] = []
        verify_site.check_public_hygiene(
            "index.html",
            "<p>Andrew D. Paolucci — TitanHold (+1-437-332-1211 via Telegram or Signal)</p>",
            errors,
            strip_tags=True,
        )
        self.assertEqual(errors, [])

    def test_resolve_blocks_path_traversal(self) -> None:
        self.assertIsNone(verify_site.resolve(verify_site.ROOT, "/../README.md"))
        self.assertIsNone(verify_site.resolve(verify_site.ROOT, "/%2e%2e/index.html"))

    def test_script_validator_catches_evasion_and_external(self) -> None:
        errors: list[str] = []
        sv = verify_site._ScriptTagValidator("bad.html", errors)
        sv.feed('<script title="a>b">alert(1)</script><script src="https://evil.example/a.js"></script>')
        sv.finalize()
        self.assertTrue(any("inline executable <script>" in e for e in errors), errors)
        self.assertTrue(any("external or unsafe <script" in e for e in errors), errors)

    def test_security_txt_rejects_expired(self) -> None:
        from datetime import datetime, timezone

        errors: list[str] = []
        verify_site.validate_security_txt(
            verify_site.ROOT / ".well-known/security.txt",
            errors,
            now=datetime(2028, 1, 1, tzinfo=timezone.utc),
        )
        self.assertTrue(any("in the past" in e for e in errors), errors)

    def test_mobile_layout_hygiene_checks_catch_regressions(self) -> None:
        import shutil

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for item in verify_site.ROOT.iterdir():
                if item.name in {".git", "__pycache__"}:
                    continue
                target = root / item.name
                if item.is_dir():
                    shutil.copytree(item, target)
                else:
                    shutil.copy2(item, target)
            guap_idx = root / "guap/index.html"
            guap_idx.write_text(
                guap_idx.read_text(encoding="utf-8").replace('class="guap-eco-tagline"', ""),
                encoding="utf-8",
            )
            m2m_idx = root / "mail2mail/index.html"
            m2m_idx.write_text(
                m2m_idx.read_text(encoding="utf-8").replace('class="mcp-table-wrap"', 'class="plain-box"'),
                encoding="utf-8",
            )
            errors, _ = verify_site.verify_repo(root)
            self.assertTrue(any("guap-eco-tagline" in e for e in errors), errors)
            self.assertTrue(any("formats-table" in e for e in errors), errors)


class SubmitIndexNowTests(unittest.TestCase):
    def test_endpoint_validation_no_redirect_and_closes_http_error(self) -> None:
        import io
        import urllib.error

        for bad in (
            "http://api.indexnow.org/indexnow",
            "file:///etc/passwd",
            "https://evil.example/indexnow",
            "https://user:pass@api.indexnow.org/indexnow",
        ):
            with self.assertRaises(ValueError, msg=bad):
                submit_indexnow.validate_endpoint(bad)
        self.assertIsNone(
            submit_indexnow._NoRedirectHandler().redirect_request(None, None, 307, "Temp", {}, "https://evil.example/")
        )
        closed = {"flag": False}

        class TrackingHTTPError(urllib.error.HTTPError):
            def close(self) -> None:
                closed["flag"] = True
                super().close()

        err = TrackingHTTPError("https://api.indexnow.org/indexnow", 429, "Rate", hdrs=None, fp=io.BytesIO(b"slow"))
        fake_opener = mock.Mock()
        fake_opener.open.side_effect = err
        with mock.patch.object(submit_indexnow, "_build_opener", return_value=fake_opener):
            status, body = submit_indexnow.submit("https://api.indexnow.org/indexnow", {"host": "guap.ca"}, 5.0)
        self.assertEqual((status, body), (429, "slow"))
        self.assertTrue(closed["flag"])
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
