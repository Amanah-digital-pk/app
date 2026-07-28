# Amanah App v4.5 — Deployment Guide

## Local validation

```bash
npm install
npm run typecheck
npm run build
npm run dev
```

Stop the development server with `Ctrl+C`.

For a production-style local preview:

```bash
npm run build
npm run preview
```

## GitHub repository

Create a separate public repository:

```text
Amanah-digital-pk/app
```

The published address will be:

```text
https://amanah-digital-pk.github.io/app/
```

## GitHub Pages

The included workflow `.github/workflows/deploy.yml` builds and deploys the app.

After the first push, open:

```text
Amanah-digital-pk/app
→ Settings
→ Pages
→ Source: GitHub Actions
```

Then open **Actions** and confirm that `Deploy Amanah app` succeeds.
