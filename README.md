# G.U.A.P. — General Utilities & Application Protocols
### Open-Source Systems Software Showcase (`@adpaolucci`)

> Official public web hub and deep-dive technical documentation for **mail2rust**, **mail2mail**, **chrome2rust**, **robocopy2rust**, and **android2rust**.

---

## Live URLs & Pure Static Routing Architecture

This repository powers the entire **guap.ca** web ecosystem hosted strictly on **pure static Cloudflare Pages** (zero Cloudflare Workers, zero serverless compute, zero billing risk). Subdomain root routing (`https://<project>.guap.ca/` → `/<project>`) runs natively at the Cloudflare CDN edge via **Dynamic Redirect Rules** paired with client-side `<head>` fallback in `index.html`.

| Domain / URL | Purpose | File Served |
|---|---|---|
| **[guap.ca](https://guap.ca)** | Main Portfolio Hub & Acronym Breakdown | `index.html` / `guap.ca.html` |
| **[mail2rust.guap.ca](https://mail2rust.guap.ca)** | Pure-Rust Zero-Copy `[MS-PST]` Engine, Native Win32 (WinSafe) & Iced 0.14 GUI + MCP | `mail2rust.html` / `mail2rust/index.html` |
| **[mail2mail.guap.ca](https://mail2mail.guap.ca)** | Python Email, JMAP, Native Picker & Forensic Migration Suite + MCP | `mail2mail.html` / `mail2mail/index.html` |
| **[chrome2rust.guap.ca](https://chrome2rust.guap.ca)** | Pure-Rust Chromium Cache Inspector, Native Win32 (WinSafe) & Iced 0.14 GUI + MCP | `chrome2rust.html` / `chrome2rust/index.html` |
| **[robocopy2rust.guap.ca](https://robocopy2rust.guap.ca)** | Native Win32 (WinSafe) & Iced 0.14 GUI + MCP for Robocopy | `robocopy2rust.html` / `robocopy2rust/index.html` |
| **[android2rust.guap.ca](https://android2rust.guap.ca)** | Native Win32 (WinSafe) & Iced 0.14 GUI, ADB/Fastboot & Offline Forensics + MCP | `android2rust.html` / `android2rust/index.html` |
| `guap.ca/mail2rust` | Direct clean route rewrite | `mail2rust/index.html` |
| `guap.ca/mail2mail` | Direct clean route rewrite | `mail2mail/index.html` |
| `guap.ca/chrome2rust` | Direct clean route rewrite | `chrome2rust/index.html` |
| `guap.ca/robocopy2rust` | Direct clean route rewrite | `robocopy2rust/index.html` |
| `guap.ca/android2rust` | Direct clean route rewrite | `android2rust/index.html` |

---

## Continuous Deployment (CI/CD)

Deployments are automated via GitHub Actions (`.github/workflows/deploy.yml`) running `wrangler pages deploy . --project-name=guap` on every push to `main`.

---

## Local Development

Open any `.html` file directly in your browser. All pages are self-contained and rewrite `data-local-href` navigation links automatically when opened over `file://`.
