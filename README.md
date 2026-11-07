# G.U.A.P. — General Utilities & Application Protocols
### Modern Engineering Showcase by Andrew Paolucci (`@adpaolucci`)

> Official public web hub and deep-dive technical documentation for **mail2mail** and **mail2rust** email forensic & migration software suites.

---

## 🌐 Live URLs & Routing Architecture

This repository powers the entire **guap.ca** web ecosystem hosted on **Cloudflare Pages**, featuring zero-latency edge subdomain routing via Cloudflare Pages Functions:

| Domain / URL | Purpose | File Served |
|---|---|---|
| **[guap.ca](https://guap.ca)** | Main Portfolio Hub & Acronym Breakdown | `index.html` |
| **[mail2mail.guap.ca](https://mail2mail.guap.ca)** | Python Email & Forensic Migration Suite | `mail2mail.html` |
| **[mail2rust.guap.ca](https://mail2rust.guap.ca)** | Pure-Rust Zero-Copy MAPI/PST Migration Engine | `mail2rust.html` |
| `guap.ca/mail2mail` | Direct clean route rewrite | `mail2mail.html` |
| `guap.ca/mail2rust` | Direct clean route rewrite | `mail2rust.html` |

---

## 📁 Repository Structure

```
.
├── .github/
│   └── workflows/
│       └── deploy.yml          # Automated CI/CD deployment via Wrangler Action
├── assets/
│   └── screenshots/            # High-res GUI screenshots of mail2rust & mail2mail
│       ├── desktop-main.png
│       ├── auto-split-modal.png
│       ├── direct-pst-modal.png
│       ├── export-report-modal.png
│       ├── forensics-modal.png
│       ├── imap-modal.png
│       ├── mapi-inspector.png
│       └── rust-codebase-modal.png
├── functions/
│   └── _middleware.js          # Cloudflare Edge Middleware for subdomain rewriting
├── _redirects                  # Cloudflare Pages path rewrites
├── index.html                  # guap.ca landing page
├── guap.ca.html                # Single-file mirror of hub
├── mail2mail.html              # mail2mail standalone landing page
├── mail2mail.guap.ca.html      # Single-file mirror of mail2mail
├── mail2rust.html              # mail2rust standalone landing page
├── mail2rust.guap.ca.html      # Single-file mirror of mail2rust
├── style.css                   # Global stylesheet
└── script.js                   # Interactive client-side enhancements
```

---

## 🚀 Continuous Deployment (CI/CD)

Deployments are 100% automated via GitHub Actions:
- Whenever changes are pushed to `main`, `.github/workflows/deploy.yml` triggers.
- It authenticates to Cloudflare using repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
- Cloudflare Pages builds and deploys the prebuilt assets and edge functions instantaneously across Cloudflare's global network.

---

## 🛠️ Local Development

Open any `.html` file directly in your browser. All pages are self-contained and support offline execution.
To test Cloudflare Functions edge routing locally:
```bash
npx wrangler pages dev .
```
