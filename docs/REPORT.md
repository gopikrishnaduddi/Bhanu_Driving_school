# Completion report — Sri Bhanu Motor Driving School website

Built and tested: 5 December 2026. Not deployed (no Vercel account was authorised). See "Deploy on Vercel" below.

## 1. Implemented features

- **Single-page site** in React 19 + TypeScript + Vite 8, Tailwind CSS 4, Three.js r187 via React Three Fiber 9 and drei 10, GSAP 3.15 + ScrollTrigger, Lucide icons. Static output only: no backend, database, API keys, payments, authentication, dashboards, mock tests or road-sign module.
- **Opening screen** painted from `index.html` before the JavaScript arrives: "SRI BHANU" in gold, "Motor Driving School", an animated gold lane marking and real progress (app mounted, fonts loaded, hero scene compiled and drawn, any GLB downloads). Leaves as soon as everything is ready (4.5 s maximum, 9 s CSS failsafe if scripts fail). Skipped on repeat visits in the same session; static under reduced motion.
- **Navigation:** sticky and transparent over the hero, dark after scrolling, active-section highlight (dashed lane underline), smooth scrolling with focus moved to the section, "Start Your Journey" CTA, full-screen mobile menu on a native `<dialog>` with WhatsApp, Call and enquiry actions.
- **Hero:** 3D training car (roof sign "SRI BHANU", learner L-plates, right-hand-drive interior) revealed from darkness. Lights ramp up, the headlights flicker on, the camera glides to its framing, with idle drift and mouse parallax on desktop. The car rolls forward as you scroll. Headline, copy, both CTAs and the three facts as specified. An illustrated 2D night-road backdrop shows instantly and remains as the fallback.
- **Statistics:** the five confirmed figures as odometer read-outs (digits roll when first seen). The years figure is computed from 2010; nothing invented.
- **About:** the supplied text, highlights, and an owner card for MD Vivek with a placeholder frame (no AI portrait; real photo via `src/config/media.ts`).
- **Courses:** asymmetric spec-sheet layout with line drawings (steering wheel, H-pattern gate, P-R-N-D selector, speedometer), and a 30-dash programme strip (one dash per day, grouped by stage). No fees. "Enquire for Pricing" preselects the course: manual/automatic courses fix the transmission, the others ask for it.
- **Facilities:** all ten confirmed facilities in a bento layout (lead item with an animated pickup route).
- **3D Training Journey (signature):** a 680 vh scroll track with a sticky canvas. A paused GSAP timeline is set to the eased scroll progress every frame, so forwards and backwards scrolling always match.
  - Stage 1 (Days 1–7): floodlit practice ground, start box, slalom through cones.
  - Stage 2 (Days 8–14): S-bend with dashed edges and barriers, then a top-down view of the car **reversing into a parking bay** (wheels turn backwards, front wheels steer) and pulling out. Parking bays, parked cars and an H-shaped reversing track are in the scene.
  - Stage 3 (Days 15–21): night city with procedural lit windows, shops, black-and-white kerbs, sodium street lamps, oncoming traffic on the right (we keep left), a zebra crossing and a **red light** (the car stops, cross traffic passes, the signal turns green), then a **hill start** on a slope.
  - Stage 4 (Days 22–30): sunrise dual-carriageway highway with crash barrier, median lamps, trees, traffic and hills. Ends on a crane shot towards the sun.
  - DAY milestone stones at each stage, the sky shifting dusk → night → sunrise, a progress indicator (Days 01–07 → 08–14 → 15–21 → 22–30) with a live day counter and click-to-jump, and text cards that reveal per stage.
  - The 2D fallback is a stage-by-stage roadmap with illustrations and the same indicator.
- **Our Cars:** 360° showroom with a turntable, gold ring and reflective floor. Alto/WagonR switch with a "car lift" transition, drag or swipe to rotate (vertical swipes still scroll the page on phones), pinch, Ctrl/⌘+scroll or buttons to zoom within limits, reset view, auto-rotation that pauses during interaction. Supplied `alto.glb`/`wagonr.glb` replace the placeholders automatically, with an error fallback. No transmission is assigned to either car.
- **Experience the Journey:** numbered photos (`1.jpg`, `2.jpg` …) and videos (`1.mp4` …) are discovered at build time. Photos get WebP copies at 640/1280/1920 px, a masonry gallery and an accessible lightbox. Videos load lazily with native controls, preload metadata, use posters, keep their real aspect ratio, never autoplay, and show a message instead of a broken player if a file fails. A designed placeholder appears while there is no media.
- **RTO Services:** four services, each with an "Enquire" button that preselects the service (and skips the transmission, time and pickup questions), plus a clear note: assistance only, not a government office, approval not guaranteed.
- **FAQs:** 13 answers from confirmed information, with an accessible animated accordion and WhatsApp/directions links where relevant.
- **Enquiry form** (modal and inline in Contact): required name, Indian mobile (optional +91/0 prefix) and course/service, with conditional transmission, one-hour time slots inside 6 AM–8 PM, pickup location and message. Validation messages, focus on the first error, length limits. On submit it builds the specified message, encodes it with `encodeURIComponent`, opens `https://wa.me/918522810549?text=…` and shows "Continue to WhatsApp to send your enquiry." with a fallback link. Nothing is stored or sent elsewhere.
- **Contact:** address, all three numbers (the 11-digit one exactly as supplied and not linked), hours, Call Now / WhatsApp Us / Get Directions / Start Your Journey, the inline form, and a lazy, dark-styled Google Maps embed (address query, no API key).
- **Floating actions:** WhatsApp (primary and alternative), Call (both numbers) and back-to-top. They step aside over forms, video players, showroom controls, journey cards and the hero. Vertical stack on desktop, compact row on phones.
- **Footer:** name, tagline, address, numbers, hours, quick links, non-clickable Instagram/Facebook/YouTube "links coming soon" placeholders, © with the current year, and a privacy note.
- **Sound:** off by default, toggle shown only when audio files exist, starts only on click, remembered locally, ambience while the journey is visible, pauses when the tab is hidden.
- **SEO:** title, description, keywords, canonical (when the URL is known), Open Graph/Twitter with a 1200×630 image rendered from the 3D scene, `DrivingSchool` + `LocalBusiness` JSON-LD, `robots.txt`, `sitemap.xml`, `<noscript>` business details, web manifest, favicon placeholders and a branded 404 page.
- **Resilience:** WebGL probe, software-renderer detection, frame-rate guard, context-loss handler and error boundaries all switch to the 2D versions without losing content.

## 2. Testing results

| Check | Result |
|---|---|
| TypeScript (`tsc -b`, TypeScript 7.0.2, strict) | **0 errors** |
| Unit tests (Vitest, 5 files) | **73 / 73 passed**: WhatsApp message and URL encoding (including `& # ? =`, Telugu and emoji), Indian mobile validation (formats accepted and rejected, including the 11-digit number), names in Telugu and Tamil script, business-hours slots, media scanner (natural order, format preference, HEIC warning, video/poster grouping, WebP plan), SEO generators (no invented ratings/geo/postal code), journey route continuity (every segment join, the reverse into the bay, keeping left, the hill), stage/day mapping in both directions, phone-number rules |
| Browser tests (Playwright 1.65, Chrome 158 headless) | **31 / 31 passed**: page loads with no console errors and no failed requests; every navigation link scrolls to its section; CTAs open the form; Escape closes it and focus returns; course and RTO preselection with the right transmission behaviour; required-field and mobile validation; the exact WhatsApp message and encoding sent to 918522810549; inline contact form; `tel:` links for the two mobiles and no link for the 11-digit number; directions link and lazy map embed; floating actions (both numbers each, back to top, hidden over the form); FAQ by mouse and keyboard; honest placeholders (no social links, media placeholder, no sound button without files); robots.txt; no horizontal overflow at **360, 390, 768, 1024, 1440 px**; mobile menu (open, navigate, Escape, enquiry); WebGL unavailable → full 2D site; `?3d=off`; reduced motion; automatic software-renderer fallback; intro skipped on repeat visit; 3D hero; **journey scrolled forwards and backwards with the indicator in sync**; stage jump buttons; scene changes with scroll; showroom car switch, drag-rotate, zoom and reset |
| Supplied-asset run (separate build with test files) | Numbered photos (one 4000 px, 1.07 MB) → WebP 24–84 KB with srcset, width/height set; HEIC skipped with a warning; landscape and portrait MP4s with native controls, paused, `preload="metadata"`, optimised poster, correct aspect ratios; lightbox keyboard navigation; logo replaced the text logo; sound toggle appeared, off by default, remembered when on; `alto.glb` loaded and fitted in the showroom; **no console errors** |
| Visual review | Screenshots at 390, 1280 and 1440 px (plus the automated widths above) of every section, the journey at 12 scroll positions on desktop and 4 on mobile, the menu, the modal and the showroom. Fixed during review: oversized hero headline, car framing, journey cards covering the progress bar, car hidden behind cards, noisy window shader, mirrored START marking, lamp arm at eye level, overlapping closing cards, floating buttons covering text on phones, progress bar leaking below the journey, React being bundled into the 3D chunk, low-contrast footer text |
| Lighthouse 12 (production build) | Mobile: **91** performance, **100** accessibility, **100** best practices, **100** SEO (FCP 1.9 s, LCP 2.6 s, TBT 220 ms, CLS 0). Desktop: **99 / 100 / 100 / 100** (LCP 0.6 s, TBT 10 ms, CLS 0). Measured in headless Chrome, whose WebGL is software-only, so the site served its 2D path; the 3D path was not part of these scores. |

Not covered by automated tests: Safari/iOS and Firefox, real phones and GPUs, the Google Map tiles and the WhatsApp app itself (the test browser has no internet access). Please check these on a phone after deploying.

## 3. Production build

`npm run build` succeeds (Vite 8.4.1, about 1 s).

| Loaded | Files | Size (gzip) |
|---|---|---|
| First load | app + React + GSAP + CSS | ~36 + 68 + 45 + 14 KB |
| Heading font (preloaded) | Manrope latin | 25 KB |
| Only when 3D is used | three.js / R3F / drei vendor chunk | ~291 KB |
| Per scene | hero 3 KB, journey 11 KB, showroom 2.5 KB, shared scene code 9 KB | |

## 4. Missing user-supplied assets

Photos (`images/1.jpg` …), videos (`videos/1.mp4` …), `models/alto.glb` and `models/wagonr.glb`, `audio/engine-start.mp3`, `gear-shift.mp3` and `road-ambient.mp3`, `branding/logo.svg`, the owner photograph and the Instagram/Facebook/YouTube URLs. Each has a working placeholder. See [ASSETS.md](../ASSETS.md).

## 5. Remaining limitations

1. The 3D cars are stylized procedural placeholders, not exact replicas of the school's cars (labelled as illustrations on the page). Supplied GLB models replace them in the hero and showroom. The journey keeps the stylized car because its wheels and steering are animated.
2. The Google Maps short link could not be resolved here, so the embedded map uses an address search ("Sri Bhanu Motor Driving School, Vellore Road, Greamspet, Chittoor") and may show the search result rather than the owner's exact pin. "Get Directions" always uses the owner's link.
3. `91777740549` is displayed exactly as supplied but not linked. Please confirm the correct 10-digit number.
4. Automated tests ran in Chromium only, with software WebGL. Frame rates on real low-end Android phones were not measured; the frame-rate guard switches such devices to 2D.
5. Draco-compressed GLB models load their decoder from Google's public CDN (`gstatic.com`). Uncompressed and Meshopt models need nothing external.
6. The `sitemap.xml` and canonical link are generated once the site URL is known (automatic on Vercel, or set `VITE_SITE_URL`).

## 6. Run locally

```bash
npm install
npm run dev          # development, http://localhost:5173
npm run build        # production build into dist/
npm run preview      # serve the build, http://localhost:4173
npm test             # unit tests
npm run test:e2e     # browser tests (after build; first time: npx playwright install chromium)
```

Node.js 20.19+ or 22.12+.

## 7. Deploy on Vercel

1. Push the project to a GitHub repository.
2. Vercel → **Add New → Project → Import** the repository (framework: Vite; build `npm run build`; output `dist`; already set in `vercel.json`).
3. **Deploy**. No environment variables are required.
4. Optional: set `VITE_SITE_URL` to your custom domain and redeploy.
5. To add media later: put files in `public/assets/…`, commit and push. Vercel rebuilds and the new photos and videos appear.

## Requirement checklist

| § | Requirement | Status |
|---|---|---|
| 1 | Complete, implemented, built and tested project (not a plan) | ✅ |
| 2 | Business information as supplied; 11-digit number preserved and unlinked; 10-digit numbers clickable; both WhatsApp numbers; maps link; hours; languages; English-only site | ✅ |
| 3 | Frontend only; none of the excluded features; no fabricated testimonials; WhatsApp/phone enquiries; static Vercel deploy; single page | ✅ |
| 4 | React, TypeScript, Vite, Three.js, R3F, drei, GSAP, ScrollTrigger, Tailwind, Lucide | ✅ |
| 5 | Luxury automotive direction, editorial asymmetric layouts, no template card grids | ✅ |
| 6 | Palette and typography as specified (Manrope + Inter); gold buttons, outlined buttons, lane-marking dividers and progress; text logo that is easy to replace | ✅ |
| 7 | One continuous story through four scroll-driven environments; usable without animation or WebGL | ✅ |
| 8 | Opening screen sequence, real progress, no artificial delay, failsafe, reduced motion, not repeated each visit | ✅ (short minimum so the title reveal can finish; skipped on repeat visits) |
| 9 | Sticky nav, transparent → dark, active section, CTA opens the form, mobile menu, smooth scroll | ✅ (full links from 1280 px; below that the menu button is used) |
| 10 | Hero 3D reveal sequence, copy, CTAs, facts; readable; scroll transition | ✅ |
| 11 | Statistics with animated counters; nothing invented | ✅ |
| 12 | About copy, owner card without AI portrait, highlights | ✅ |
| 13 | Four courses, 30 days / 1 hour / 30 hours, no fees, Enquire for Pricing with preselection, non-identical layout | ✅ |
| 14 | 3D journey: four stages, environments, camera, wheel rotation, environment transitions, roadside movement, text reveals, stage and day indicators, both directions, consistent scale, left-hand traffic, RHD, 2D fallback | ✅ |
| 15 | Alto and WagonR showroom: switch, drag, touch, transition, zoom limits, reset, idle auto-rotate, GLB support, no fake fleet photos | ✅ |
| 16 | All ten facilities, bento layout, readable on mobile | ✅ |
| 17 | Video section: controls, posters, lazy, metadata preload, responsive, no loud autoplay, placeholder | ✅ |
| 18 | Four RTO services with preselected enquiries, no government claims | ✅ |
| 19 | Enquiry form fields, conditional transmission, validation, WhatsApp message with `encodeURIComponent`, not auto-sent, honest status, no data stored | ✅ |
| 20 | 13 FAQs from confirmed info, accessible animated accordion | ✅ |
| 21 | Contact details, four buttons, tel links, directions link, address-based map embed without paid APIs | ✅ (see limitation 2) |
| 22 | Floating WhatsApp/Call/Top with both numbers, compact, never covering forms/CTAs/video controls | ✅ |
| 23 | Footer contents, social placeholders without fake links, copyright year, privacy notice | ✅ |
| 24 | Optional sound: off by default, toggle, user-initiated, subtle, paused when hidden, remembered, hidden without files | ✅ |
| 25 | Asset folders, numbered photos/videos as requested, central asset config, ASSETS.md, honest illustrations | ✅ |
| 26 | R3F, reusable vehicle, GLTF loading, procedural environments, camera path, GSAP-driven progression, instancing, refs (no per-frame React state), disposal, one active canvas, lazy scenes, ScrollTrigger cleanup | ✅ |
| 27 | Mobile-optimised 3D (detail tiers, DPR caps, no shadows), performance fallback, reduced motion, no horizontal scroll, touch-friendly | ✅ |
| 28 | Lazy 3D chunks, cached hashed assets, WebP photos, lazy video, no 3D before the hero is usable, scores reported only as measured | ✅ |
| 29 | Accessibility list (semantics, labels, focus, keyboard, modal focus, Escape, contrast, accordion, reduced motion, works without WebGL/audio/video/models) | ✅ (Lighthouse accessibility 100) |
| 30 | Local SEO: title, description, keywords, canonical, OG, robots, sitemap, favicon, JSON-LD with confirmed data only, configurable URL | ✅ (robots/sitemap generated at build time rather than stored in `public/`) |
| 31 | Folder structure | ✅ (followed, with an added `three/core/` for shared 3D code) |
| 32 | Phases 1–10 | ✅ |
| 33 | Testing list, including 360–1440 px | ✅ (Chromium; see "Not covered") |
| 34 | Vercel-ready: build/output/dev/preview commands, no env vars, no absolute paths, no localhost | ✅ |
| 35 | Deliverables 1–20 | ✅ |
| 36 | Execution rules (nothing invented, no fees, no fake links, placeholders documented) | ✅ |
