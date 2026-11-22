# G.U.A.P. — General Utilities & Application Protocols
### Open-Source Systems Software Showcase (`@adpaolucci`)

> Official public web hub and deep-dive technical documentation for **mail2rust**, **mail2mail**, **chrome2rust**, **robocopy2rust**, and **android2rust**.

---

## Live URLs & Pure Static Routing Architecture

This repository powers the entire **guap.ca** web ecosystem hosted strictly on **pure static Cloudflare Pages** (zero Cloudflare Workers, zero serverless compute, zero billing risk). Subdomain root routing (`https://<project>.guap.ca/` → `/<project>/`) runs natively at the Cloudflare CDN edge via **URL Rewrite Transform Rules** (`http_request_transform`) paired with **301 Single Redirect** canonical consolidation rules and a client-side `<head>` fallback in `index.html`.

| Domain / URL | Purpose | Canonical File Served |
|---|---|---|
| **[guap.ca](https://guap.ca/)** | Main Portfolio Hub & Acronym Breakdown | `index.html` |
| **[mail2rust.guap.ca](https://mail2rust.guap.ca/)** | Pure-Rust Zero-Copy `[MS-PST]` Engine, Native Win32 (WinSafe) & Iced 0.14 GUI + MCP | `mail2rust/index.html` |
| **[mail2mail.guap.ca](https://mail2mail.guap.ca/)** | Python Email, JMAP, Native Picker & Forensic Migration Suite + MCP | `mail2mail/index.html` |
| **[chrome2rust.guap.ca](https://chrome2rust.guap.ca/)** | Pure-Rust Chromium Cache Inspector, Native Win32 (WinSafe) & Iced 0.14 GUI + MCP | `chrome2rust/index.html` |
| **[robocopy2rust.guap.ca](https://robocopy2rust.guap.ca/)** | Native Win32 (WinSafe) & Iced 0.14 GUI + MCP for Robocopy | `robocopy2rust/index.html` |
| **[android2rust.guap.ca](https://android2rust.guap.ca/)** | Native Win32 (WinSafe) & Iced 0.14 GUI, ADB/Fastboot & Offline Forensics + MCP | `android2rust/index.html` |

---

## Analytics, SEO & Continuous Deployment (CI/CD)

- **Analytics & Telemetry**: Privacy-preserving Cloudflare Web Analytics (auto-injected by Cloudflare Pages) paired with Cloudflare Zaraz GA4 (`G-G27V7DTCCN`) and custom interaction tracking via `/assets/guap-analytics.js`.
- **Sitemaps & Crawling**: `sitemap.xml` serves as a sitemap index referencing `sitemap-hub.xml` and per-subdomain `/<project>/sitemap.xml` manifests.
- **Deployment**: Automated via GitHub Actions (`.github/workflows/deploy.yml`) running `wrangler pages deploy . --project-name=guap` on every push to `main`.

---

## Local Development

Open `index.html` or any `<project>/index.html` directly in your browser. All pages are self-contained and rewrite `data-local-href` / `data-local-src` attributes automatically when opened over `file://`.
