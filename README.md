# G.U.A.P. — General Utilities & Application Protocols
### Open-Source Systems Software Showcase (`@adpaolucci`)

> Official public web hub and deep-dive technical documentation for **mail2rust**, **mail2mail**, **chrome2rust**, **robocopy2rust**, **android2rust**, **forensics2rust**, **winctl2rust**, **net2rust**, **sys2rust**, and **fs2rust**, powered by **guap-kit** and verified by **guap-e2e**.

---

## Live URLs & Pure Static Routing Architecture

This repository powers the entire **guap.ca** web ecosystem hosted strictly on **pure static Cloudflare Pages** (zero Cloudflare Workers, zero serverless compute, zero billing risk). Subdomain root routing (`https://<project>.guap.ca/` → `/<project>/`) runs natively at the Cloudflare CDN edge via **URL Rewrite Transform Rules** (`http_request_transform`) paired with **301 Single Redirect** canonical consolidation rules, `_redirects` short-route aliases, and a client-side `<head>` fallback in `index.html`.

| Domain / URL | Purpose | Canonical File Served |
|---|---|---|
| **[guap.ca](https://guap.ca/)** | Main Portfolio Hub & Shared Infrastructure (`guap-kit`, `guap-e2e`) | `index.html` |
| **[mail2rust.guap.ca](https://mail2rust.guap.ca/)** | Pure-Rust `[MS-PST]` Engine, `.NK2`/Office Add-ins, Dual GUIs & 15-Tool MCP | `mail2rust/index.html` |
| **[mail2mail.guap.ca](https://mail2mail.guap.ca/)** | Python Email, JMAP, Native Picker & Forensic Migration Suite + 5-Tool MCP | `mail2mail/index.html` |
| **[chrome2rust.guap.ca](https://chrome2rust.guap.ca/)** | Multi-Browser Cache/DB Inspector, EXIF/Video Carving, Dual GUIs & 29-Tool MCP | `chrome2rust/index.html` |
| **[robocopy2rust.guap.ca](https://robocopy2rust.guap.ca/)** | Native Win32 (`WinSafe`) & Iced `0.14` GUI + 9-Tool MCP for Robocopy | `robocopy2rust/index.html` |
| **[android2rust.guap.ca](https://android2rust.guap.ca/)** | ADB/Fastboot GUI, Offline APK/`.ab`/ABX Forensics, WPD/MTP Search & 13-Tool MCP | `android2rust/index.html` |
| **[forensics2rust.guap.ca](https://forensics2rust.guap.ca/)** | 45-Tool Strictly Read-Only Windows DFIR Suite (EVTX, `regf`, ESE, Artifacts, MDMP) | `forensics2rust/index.html` |
| **[winctl2rust.guap.ca](https://winctl2rust.guap.ca/)** | 22-Tool Non-Hooking Windows Control, CoreAudio, DDC/CI & VESA EDID Suite + 40-Tool MCP | `winctl2rust/index.html` |
| **[net2rust.guap.ca](https://net2rust.guap.ca/)** | 55-Tool Socket/NDIS-ETW Capture/LAN/OSINT/Wi-Fi-BLE Suite + 68-Tool MCP | `net2rust/index.html` |
| **[sys2rust.guap.ca](https://sys2rust.guap.ca/)** | 48-Tool Process/Firmware/Shell/PE32+/`.NET` Suite + 70-Tool MCP | `sys2rust/index.html` |
| **[fs2rust.guap.ca](https://fs2rust.guap.ca/)** | 24-Tool Search/Multi-Hash/NTFS-`$UsnJrnl`-SMART/EXIF-Data Suite + 32-Tool MCP | `fs2rust/index.html` |

---

## Analytics, SEO & Continuous Deployment (CI/CD)

- **Analytics & Telemetry**: Privacy-preserving Cloudflare Web Analytics (auto-injected by Cloudflare Pages) paired with Cloudflare Zaraz GA4 (`G-G27V7DTCCN`) and custom interaction tracking via `/assets/guap-analytics.js`.
- **Sitemaps & Crawling**: `sitemap.xml` serves as a sitemap index referencing `sitemap-hub.xml` and all 10 per-subdomain `/<project>/sitemap.xml` manifests.
- **Deployment**: Automated via GitHub Actions (`.github/workflows/deploy.yml`) running `wrangler pages deploy . --project-name=guap` on every push to `main`.

---

## Local Development

Open `index.html` or any `<project>/index.html` directly in your browser. All pages are self-contained and rewrite `data-local-href` / `data-local-src` attributes automatically when opened over `file://`.
