# PBIS Command Center — Interactive Portfolio Demo

An interactive, static portfolio showcase of a multi-role K–12 **PBIS (Positive Behavioral Interventions & Supports) Command Center**, built for **Oakridge High School (OHS — Titans)** using 100% synthetic student, staff, and behavioral data.

> **Privacy Notice:** All student names, IDs, staff emails, referrals, attendance logs, and school branding in this demo are completely fictional and generated deterministically in-browser. No real student, staff, or district records exist anywhere in this repository.

## Features Showcased
- **Multi-Role Switching:** Jump seamlessly between Admin, Teacher, Counselor, Tier 1 PBIS Meeting, LOP Workspace, Attendance, SPED, Security Pass, and SNIC views via the top Demo Switcher bar—no login required.
- **Full Client-Side Interactivity:** Search, filter, inspect Student 360 & Discipline modals, review LOP cases, log referrals/detentions, and explore Year-over-Year analytics. Changes persist in your browser (`localStorage`) and can be reset anytime.
- **Zero-Backend Architecture for Demo:** Production dashboards originally powered by Google Apps Script (`google.script.run`) are compiled into static pages with a client-side `Proxy` RPC shim and deterministic synthetic database.

## Local Development

```bash
# Recompile dashboards from the sibling production repo and run privacy audit
npm run build

# Start local preview server (http://localhost:4173)
npm run serve

# Run standalone privacy audit on docs/
npm run lint:privacy
```

## Deploying to GitHub Pages
1. Push this repository to a **public** GitHub repository named `pbis-dashboard-demo`.
2. Open **Settings → Pages** and select **GitHub Actions** (or **Deploy from a branch → `main` / `/docs`**).
3. Your live portfolio demo will be published at `https://<your-username>.github.io/pbis-dashboard-demo/`.
