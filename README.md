# Sri Bhanu Motor Driving School — website

*From First Gear to Fearless Driving.*

A single-page website for Sri Bhanu Motor Driving School, Chittoor (Andhra Pradesh), built with
React, TypeScript, Vite, Three.js (React Three Fiber) and GSAP. It is a fully static site: no backend,
no database, no API keys. Every enquiry goes straight to the school on **WhatsApp** or by **phone**.

## What's on the page

| Section | Highlights |
|---|---|
| Opening screen | "SRI BHANU / Motor Driving School" in gold with an animated lane marking and real loading progress. Shown once per browser session. |
| Hero | 3D training car revealed from darkness (headlights, gold light, slow camera move). The car rolls away as you scroll. |
| At a glance | 1,000+ students · established 2010 · 30-day programme · 1 hour daily · 3 languages (odometer-style rolling digits) |
| About | Story, owner (MD Vivek), highlights |
| Courses | Four-wheeler, Manual, Automatic, Refresher. No fees shown; every course has "Enquire for Pricing" (the form opens with that course preselected). |
| Facilities | Doorstep pickup and drop, dual controls, flexible timings, one-to-one lessons and more |
| Training Journey | Scroll-driven 3D drive through the 30-day programme: practice-ground slalom → reversing into a parking bay → night city with a red light and a hill start → sunrise highway. The progress bar (Days 01–07 → 22–30) follows the scroll in both directions. Indian left-hand traffic, right-hand-drive car. |
| Our Cars | 360° showroom: switch Alto / WagonR, drag or swipe to rotate, pinch or Ctrl/⌘+scroll to zoom, reset view, idle auto-rotation |
| Experience the Journey | Your videos and photos, picked up automatically from `public/assets` (see [ASSETS.md](ASSETS.md)) |
| RTO Services | Learner's licence, driving licence, renewal, other RTO help, each with its own enquiry button and a clear "not a government office" note |
| FAQs | 13 answers based only on confirmed information |
| Contact | Address, numbers, hours, Call / WhatsApp / Directions buttons, inline enquiry form, Google Map |
| Everywhere | Floating WhatsApp, call and back-to-top buttons; optional sound effects (off by default) |

**How enquiries work:** the form checks the details (name, Indian mobile number, course or service),
builds a WhatsApp message and opens `wa.me/918522810549` with the message ready. The visitor reviews it
and taps **send** in WhatsApp. Nothing is stored or sent anywhere else.

## Quick start

Requirements: **Node.js 20.19+ or 22.12+** (Vercel uses Node 22 by default).

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Type-check, then production build into `dist/` |
| `npm run preview` | Serve the production build at http://localhost:4173 |
| `npm run typecheck` | TypeScript check only |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Browser tests (Playwright). Run `npm run build` first. First time: `npx playwright install chromium` (or set `PW_CHANNEL=chrome` to use your installed Chrome). |
| `npm run test:all` | Everything above in order |

## Where to change things

| To change… | Edit |
|---|---|
| Phone numbers, WhatsApp numbers, address, hours, owner, languages, social links | `src/config/business.ts` (one place; every section, the form, the footer and the search data use it) |
| Page title, description, keywords, site address | `src/config/seo.ts` |
| Photo/video descriptions, owner photo, model orientation | `src/config/media.ts` |
| Courses, RTO services, FAQs, facilities, journey stages, cars | `src/data/*.ts` |
| Colours and fonts | `src/styles/index.css` (`@theme` block) |
| Logo | Drop `logo.svg` into `public/assets/branding/` ([ASSETS.md](ASSETS.md)) |

**About the first phone number:** `91777740549` has 11 digits. It is shown exactly as supplied but is
not clickable, because it cannot be dialled reliably. Calls and WhatsApp use the two 10-digit mobiles
(85228 10549 and 90006 56197). If the owner confirms a corrected number, update it in
`src/config/business.ts` and set `tel`/`whatsapp` like the other two.

## Deploying to Vercel

1. Push this folder to a GitHub repository (the `.gitignore` already excludes `node_modules`, `dist`, logs, test output and `.env` files).
2. In Vercel: **Add New → Project → Import** the repository. Vercel detects Vite; `vercel.json` already sets:
   - Build command: `npm run build`
   - Output directory: `dist`
   - Install command: default (`npm install`)
3. Click **Deploy**. No environment variables or API keys are needed.
4. Optional, once you have a custom domain: add `VITE_SITE_URL=https://your-domain` in
   *Project → Settings → Environment Variables* and redeploy. Without it, Vercel's production domain is
   used automatically for the canonical link, sharing tags, `robots.txt` and `sitemap.xml`.

Alternatively with the Vercel CLI: `npm i -g vercel`, then `vercel` (preview) and `vercel --prod`.

**Caching:** files in `/static/` (code, CSS, fonts) have content-hashed names and are cached for a year.
Your media in `/assets/` is cached for a day, so a replaced `1.jpg` shows up without renaming.

## 3D, performance and accessibility

- **One canvas at a time.** The hero, journey and showroom each render only while on screen. The 3D code
  (~290 KB gzipped) loads after the page is usable, and the journey scene loads only when you scroll near it.
- **Device-aware.** Phones and modest laptops get fewer objects, no real-time shadows and a lower pixel ratio.
  Devices without WebGL, with software-only graphics, or that cannot hold a steady frame rate switch
  automatically to 2D versions (illustrated hero, illustrated journey roadmap, car drawings). All text,
  enquiries and contact actions work the same.
- **Reduced motion** (operating-system setting): no intro animation, no camera moves, 2D journey.
- **Accessibility:** semantic sections and headings, skip link, visible focus, keyboard-operable menu,
  modal, accordion, gallery and showroom controls, native `<dialog>` focus handling, labelled form fields with
  error messages, alt text, sufficient contrast.
- **Testing flags** (add to the URL): `?3d=off` forces the 2D site, `?3d=force` renders 3D even on software
  graphics, `?tier=low|medium|high` forces a detail level.

Measured with Lighthouse 12 on the production build (headless Chrome, Lighthouse's default throttling):
mobile 91 performance / 100 accessibility / 100 best practices / 100 SEO; desktop 99 / 100 / 100 / 100;
no layout shift. Headless Chrome only has software WebGL, so these runs measured the 2D path. On real phones
with a GPU, the 3D hero loads after the first paint and figures will differ.

## SEO

Generated at build time from `src/config/seo.ts` and `src/config/business.ts` (`vite/seo.ts`):
title and description, canonical link, Open Graph and Twitter tags (`public/og-image.jpg`),
`LocalBusiness`/`DrivingSchool` JSON-LD (confirmed details only: no ratings, reviews, coordinates or
postal code), `robots.txt`, `sitemap.xml` (once the site URL is known) and a `<noscript>` block with
the address, numbers and hours.

## Project structure

```
├── public/                 static files (favicon, og-image, 404 page, manifest)
│   └── assets/             owner media: images/ videos/ models/ audio/ branding/
├── src/
│   ├── components/
│   │   ├── layout/         Navbar, MobileMenu, Footer, Logo
│   │   ├── sections/       Hero, Statistics, About, Courses, Facilities, TrainingJourney,
│   │   │                   Vehicles, TrainingVideos, RTOServices, FAQ, Contact
│   │   ├── three/          HeroScene, JourneyScene, JourneyController, CameraController,
│   │   │   │               SceneLighting, Traffic, VehicleModel, VehicleShowroom
│   │   │   ├── environments/  TrainingGround, ParkingEnvironment, CityEnvironment, HighwayEnvironment
│   │   │   └── core/       procedural car builder, route geometry, timeline, textures, instancing
│   │   ├── forms/          EnquiryForm, EnquiryModal
│   │   └── ui/             Button, LoadingScreen, SectionHeading, FloatingActions, SoundToggle, ErrorBoundary …
│   ├── config/             business.ts, seo.ts, assets.ts, media.ts
│   ├── data/               courses, services, faqs, facilities, trainingStages, vehicles, navigation
│   ├── context/ hooks/ animations/ utils/ styles/ types/
│   ├── App.tsx, main.tsx
├── vite/                   build plugins: media scanner + photo optimiser, SEO files
├── tests/unit/             Vitest
├── tests/e2e/              Playwright
├── ASSETS.md               how to add photos, videos, models, sounds and the logo
├── docs/REPORT.md          completion report, test results, requirement checklist
└── vercel.json
```

## Credits

Fonts: Manrope and Inter (SIL Open Font License), self-hosted via Fontsource. Icons: Lucide (ISC).
3D: three.js, React Three Fiber, drei (MIT). Animation: GSAP (free "no charge" licence).
The 3D cars are original stylized illustrations, not manufacturer models.
