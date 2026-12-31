# G.U.A.P. — Generalized Utility & Administration Platform
### Zero-Bloat Pure-Rust Systems Utilities & Offline AI Administration (`TitanHold`)

> [!WARNING]
> **Status: Alpha — Active Development, Not Ready for Public Use.** GUAP is currently under active development; APIs, CLI flags, profiles, and packaging formats are subject to change and are not yet ready for production or public use. Beta builds are planned for Q1 2027.

> Official public web hub and deep-dive technical documentation for **mail2rust**, **mail2mail**, **chrome2rust**, **robocopy2rust**, **android2rust**, **forensics2rust**, **winctl2rust**, **net2rust**, **sys2rust**, and **fs2rust** — powered by **guap-kit**, verified by **guap-e2e**, and unified by the **`guap`** single-machine offline AI administration appliance (`v0.1.0`).

---

## Live URLs & Pure Static Path-Based Architecture

This repository powers the entire **guap.ca** platform hosted strictly on **pure static Cloudflare Pages** (zero Cloudflare Workers, zero serverless compute, zero billing risk). Canonical URLs live under `https://guap.ca/<suite>/` on a single origin for instant HTTP/3 navigation and consolidated SEO, while legacy `https://<suite>.guap.ca/*` subdomains remain active as **stateless 301 Single Redirect** edge forwards (`http_request_dynamic_redirect`) alongside `_redirects` short aliases.

| Canonical URL | Purpose | File Served |
|---|---|---|
| **[guap.ca](https://guap.ca/)** | Main Platform Hub & Shared Infrastructure (`guap-kit`, `guap-e2e`) | `index.html` |
| **[guap.ca/guap/](https://guap.ca/guap/)** | Flagship Offline AI + Human IT Administration Appliance (`v0.1.0`, 7 Crates, 6-Meta-Tool Lazy Router) | `guap/index.html` |
| **[guap.ca/mail2rust/](https://guap.ca/mail2rust/)** | Pure-Rust `[MS-PST]` Engine, `.NK2`/Office Add-ins, Dual GUIs & 15-Tool MCP | `mail2rust/index.html` |
| **[guap.ca/mail2mail/](https://guap.ca/mail2mail/)** | Python Email, JMAP, Native Picker & Forensic Migration Suite + 8-Tool MCP | `mail2mail/index.html` |
| **[guap.ca/chrome2rust/](https://guap.ca/chrome2rust/)** | Multi-Browser Cache/DB Inspector, EXIF/Video Carving, Dual GUIs & 29-Tool MCP | `chrome2rust/index.html` |
| **[guap.ca/robocopy2rust/](https://guap.ca/robocopy2rust/)** | Native Win32 (`WinSafe`) & Iced `0.14` GUI + 9-Tool MCP for Robocopy | `robocopy2rust/index.html` |
| **[guap.ca/android2rust/](https://guap.ca/android2rust/)** | ADB/Fastboot GUI, Offline APK/`.ab`/ABX Forensics, WPD/MTP Search & 13-Tool MCP | `android2rust/index.html` |
| **[guap.ca/forensics2rust/](https://guap.ca/forensics2rust/)** | 45-Tool Strictly Read-Only Windows DFIR Suite (EVTX, `regf`, ESE, Artifacts, MDMP) | `forensics2rust/index.html` |
| **[guap.ca/winctl2rust/](https://guap.ca/winctl2rust/)** | 22-Tool Non-Hooking Windows Control, CoreAudio, DDC/CI & VESA EDID Suite + 40-Tool MCP | `winctl2rust/index.html` |
| **[guap.ca/net2rust/](https://guap.ca/net2rust/)** | 55-Tool Socket/NDIS-ETW Capture/LAN/OSINT/Wi-Fi-BLE Suite + 68-Tool MCP | `net2rust/index.html` |
| **[guap.ca/sys2rust/](https://guap.ca/sys2rust/)** | 48-Tool Process/Firmware/Shell/PE32+/`.NET` Suite + 70-Tool MCP | `sys2rust/index.html` |
| **[guap.ca/fs2rust/](https://guap.ca/fs2rust/)** | 24-Tool Search/Multi-Hash/NTFS-`$UsnJrnl`-SMART/EXIF-Data Suite + 32-Tool MCP | `fs2rust/index.html` |

---

## Flagship Control Plane: `guap` Offline AI Appliance (`v0.1.0`)

- **Strictly Single-Machine & Portable (`MSI` / `guap-portable` USB):** Per-host execution with zero cloud SaaS, zero listening network daemon, and zero Bun/Node/Python runtime dependencies on target machines.
- **Bundled Offline Inference (`guap-llm`):** Pairs CPU/Vulkan `llama-server` with a compact `guap-admin` GGUF and `guap-mcp` `stdio` exposure for external MCP clients.
- **`~800`-Token Lazy Router (`guap-router`) & 7 Deterministic Runbooks (`guap-runbooks`):** Runs deterministic offline Rust IT runbooks first (`health_and_security_posture`, `slowdown_and_startup_triage`, `crash_and_event_postmortem`, `storage_and_backup_audit`, `network_and_lan_triage`, `mail_browser_device_rescue`), lazy-loads `1..=5` matching tool schemas across the 329-tool index, and caps payloads with `GuapQuery`.
- **Tiered Autonomy, Schema Validation & Compensating Rollback:** Read-only endpoints (`250`) run freely; mutating actions (`79`) pass pre-execution JSON Schema validation (`-32003` policy refusal evaluated before `-32602` invalid-params), `dry_run`, and capture a reversible pre-fix `RollbackSnapshot` in a Merkle `CustodyManifest` before human **Approval Card** sign-off (`guap approvals approve <card_id>`). Executed reversible cards support `guap/rollback` compensating undo, mid-flight batch recovery, Cockpit `1-Click Undo` (`router.rollback_card`), and `guap approvals rollback <card_id> [--dry-run]`, while unattended OS Task Scheduler jobs execute only pre-approved deterministic **Job Profiles**.
- **Shared Verification (`guap-e2e`):** Cross-workspace harness materializing **79 synthetic binary fixtures** (`65` positive + `14` corrupt), running **396 opaque-box Tier 1–4 checks**, and enforcing **56 automated R4 clean-room compliance rules** (`0` violations).
- **Dual-Mode Architecture (`live-host` + `usb-forensics`):** `guap` provides a hard-locked read-only Live-Boot-USB forensic profile (`usb-forensics.toml`, `-32003` refusal on writes, fail-closed `ro,noexec,nosuid,nodev` evidence mount verification via `guap-volume`), Runbook #7 (`usb_offline_triage`), Tier-4 zero-write verification in `guap-e2e`, and pre-boot to post-boot Merkle custody chaining (`guap/ROADMAP.md`).

---

## Analytics, SEO & Continuous Deployment (CI/CD)

- **Analytics & Telemetry**: Cookieless Cloudflare Web Analytics only (auto-injected by Cloudflare Pages). There is no Google Analytics, Google Tag Manager or Zaraz, and `scripts/verify_site.py` fails the build if a Google tag host or `zaraz.track` reappears.
- **Sitemaps & Crawling**: `sitemap.xml` serves as a single unified `<urlset>` covering `https://guap.ca/`, `https://guap.ca/guap/`, and all 10 canonical `https://guap.ca/<suite>/` portals.
- **Deployment**: Automated via GitHub Actions (`.github/workflows/deploy.yml`) staging static assets (excluding `README.md` and `.git`/`.github`) and running `wrangler pages deploy` on every push to `main`.

---

## Local Development

Run `python3 scripts/verify_site.py` before pushing; the same check gates pull requests (`.github/workflows/verify.yml`) and production deploys. Page scripts live in `assets/js/` and former inline styles in `assets/guap-inline.css`: keep new code out of inline `<script>` blocks and `style=""` attributes (the verifier rejects both), and bump the `?v=N` query on any changed CSS/JS, since those files are served `immutable`.

Open `index.html` or any `<project>/index.html` directly in your browser. All pages are self-contained and rewrite `data-local-href` / `data-local-src` attributes automatically when opened over `file://`.

---

## Pure-Static Web, Client JS & Python Verifier Best Practices

- **100% Pure-Static Cloudflare Pages (Zero Compute):** `guap.ca` MUST remain pure static with zero `_worker.js`, zero `wrangler.*` (`wrangler.toml`, `wrangler.jsonc`, `wrangler.json`), and zero Pages Functions (`functions/`). `.github/workflows/deploy.yml` stages only explicit `cp` allowlist targets (denylist `rsync` staging is rejected by `scripts/verify_site.py`).
- **Strict Self-Only CSP & Cross-Origin Isolation (`_headers`):** `_headers` enforces `default-src 'none'`, `script-src 'self' https://static.cloudflareinsights.com`, `script-src-attr 'none'`, `style-src 'self'`, `style-src-attr 'none'`, `object-src 'none'`, `frame-ancestors 'none'`, `Cross-Origin-Embedder-Policy: require-corp`, `COOP: same-origin`, `CORP: same-origin`, HSTS preload, and `X-Robots-Tag: noindex, nofollow` on `*.pages.dev`, with zero `'unsafe-inline'`, `'unsafe-eval'`, `data:`, or external CDNs/fonts. Only cache-busted (`?v=N`) CSS and JS assets carry `immutable` caching.
- **Zero Inline JS & Client JavaScript Quality:** Keep all executable JavaScript in `assets/guap-md3.js` and `assets/js/*.js` (zero inline `<script>` blocks, zero `style=""` or `on*=` attributes; non-executable `application/ld+json` only) and avoid unsafe DOM sinks (`innerHTML`, `eval`, `new Function`). Verify syntax with `node --check` and target **Biome** or **Oxlint** static linting plus `node --test` unit coverage for client helpers.
- **HTML, CSS & Python Verification Standards:** Run `py scripts/verify_site.py` (or `python3 scripts/verify_site.py`) and `py -m unittest discover -s scripts -p "test_*.py" -v` before committing, maintaining BOM-free UTF-8 with Unix LF (`\n`). Target CI quality gates add The Nu Html Checker (`vnu`) or `HTMLHint` for HTML5/ARIA validation, **Stylelint** (`stylelint-config-standard`) for `assets/*.css`, **`ruff`** (`ruff check` + `ruff format --check`) for `scripts/*.py`, and **`zizmor`** static workflow auditing across `.github/workflows/*.yml` (with full-SHA pinned actions).
