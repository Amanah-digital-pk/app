# Amanah Application

Responsive bilingual web application for **Amanah Digital**.

> **Building Pakistan's trusted workforce network.**

The application is designed for households, businesses, and service professionals. Urdu is the default language, with a complete English interface.

## Public address

https://amanah-digital-pk.github.io/app/

## Main features

- Urdu-first bilingual interface
- Responsive smartphone, tablet, laptop, and desktop layouts
- Service discovery and city-oriented search structure
- Trusted professional profile previews
- Amanah Trust Passport concept
- Direct bilingual link to the public Amanah Vision page
- Separate household and professional onboarding paths
- Assisted onboarding and digital-support messaging
- GitHub Pages deployment through GitHub Actions
- Capacitor configuration for future Android and iOS packaging

## Local development

```bash
npm install
npm run typecheck
npm run build
npm run dev
```

Open the local URL shown by Vite.

## Production preview

```bash
npm run build
npm run preview
```

## Deployment

Push to the `main` branch of:

https://github.com/Amanah-digital-pk/app

The workflow in `.github/workflows/deploy.yml` builds and publishes the application to GitHub Pages.

## Mobile packaging

```bash
npm run cap:sync
npm run android
npm run ios
```

Android Studio or Xcode is required for native packaging.

## Website integration

The “Learn about Amanah” action opens the bilingual public Vision page:

https://amanah-digital-pk.github.io/vision.html

The current Urdu or English selection is passed to the website.

## Status

This is a public prototype. Profiles, trust scores, availability, and onboarding actions are illustrative.

## Copyright

Copyright © Amanah Digital. All rights reserved.


## Public-prototype boundaries

- Service profiles, availability, completed-job counts, and trust scores are fictional demonstration data.
- The current release does not collect, store, or verify CNIC images or biometric data.
- The onboarding and verification screens demonstrate a planned staged process only.
- NADRA, police, or third-party verification must not be described as active until formal agreements, legal review, consent design, and secure data controls are in place.
