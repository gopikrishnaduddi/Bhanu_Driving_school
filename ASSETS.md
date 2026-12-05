# Assets guide — photos, videos, 3D models, sounds and logo

Everything the owner supplies goes into **`public/assets/`**. You never need to edit code to add files:
the site scans these folders every time it is built, and shows whatever it finds.

```
public/assets/
├── images/     1.jpg, 2.jpg, 3.jpg …        → photo gallery ("Experience the Journey")
├── videos/     1.mp4, 2.mp4 …               → training / vehicle videos
│               1.jpg (optional)             → poster (thumbnail) for 1.mp4
├── models/     alto.glb, wagonr.glb         → real 3D cars (replace the placeholders)
├── audio/      engine-start.mp3, gear-shift.mp3, road-ambient.mp3
└── branding/   logo.svg (or logo.png / logo.webp)
```

After adding or replacing files: commit them and push (Vercel rebuilds automatically), or run
`npm run build` locally. While `npm run dev` is running, new files appear after a page reload.

---

## 1. Photos — `public/assets/images/`

| | |
|---|---|
| **File names** | Numbers: `1.jpg`, `2.jpg`, `3.jpg` … They are shown in number order (1, 2, … 9, 10, 11). |
| **Formats** | `.jpg` `.jpeg` `.png` `.webp` `.avif` (upper-case extensions such as `.JPG` are fine). |
| **Not supported** | `.heic` (iPhone default) and `.mov`. The build prints a warning and skips them. On iPhone use *Settings → Camera → Formats → Most Compatible*, or export as JPEG. |
| **Size** | Any size works. When the site is built, every photo is automatically converted to small WebP copies (640, 1280 and 1920 px wide) and phones download only the size they need. The original stays as a fallback. Keep originals under ~4 MB; the build warns about larger files. |
| **Orientation** | Portrait and landscape both work; the gallery adapts. |

**Descriptions (recommended).** Add a short description for each photo in `src/config/media.ts`.
It is read aloud by screen readers and helps Google:

```ts
photos: {
  '1': { alt: 'Learner practising steering on the training ground', caption: 'Week one practice' },
  '2': { alt: 'Maruti Suzuki WagonR training car outside the school' },
},
```

Without a description, the photo is labelled "Photo 1 from Sri Bhanu Motor Driving School".

**Owner photograph.** Upload it as a numbered photo (for example `7.jpg`), then set
`ownerPortrait: '7'` in `src/config/media.ts`. It then appears in the About section and is not repeated in the gallery.
Please use a real photograph of MD Vivek. Do not use an AI-generated portrait.

---

## 2. Videos — `public/assets/videos/`

| | |
|---|---|
| **File names** | Numbers: `1.mp4`, `2.mp4` … shown in number order. |
| **Formats** | `.mp4` (H.264 + AAC, plays everywhere). Optionally add a `.webm` with the same number (`1.webm`); browsers that support it will use the smaller file. |
| **Poster (thumbnail)** | Optional: put an image with the same number in the **videos** folder (`videos/1.jpg`). Without one, the first frame is shown. |
| **Size** | Aim for **under 20–30 MB per video** (GitHub refuses files over 100 MB). The build warns above 40 MB. |
| **Behaviour** | Videos never autoplay and never play loudly by themselves. They load only when scrolled near, show native controls (play/pause, mute, full screen) and keep their real shape (portrait phone videos are shown upright). A video that fails to load shows a short message instead of a broken player. |

**Titles (optional)** in `src/config/media.ts`:

```ts
videos: {
  '1': { title: 'A morning lesson on Vellore Road', description: 'Clutch control and smooth starts.' },
},
```

**Compressing a phone video** (free tool [ffmpeg](https://ffmpeg.org)):

```bash
# 720p, good quality, small file, fast start for the web
ffmpeg -i input.mov -vf "scale=-2:720" -c:v libx264 -crf 26 -preset slow -c:a aac -b:a 96k -movflags +faststart 1.mp4
# optional extra WebM version
ffmpeg -i 1.mp4 -c:v libvpx-vp9 -crf 36 -b:v 0 -c:a libopus 1.webm
# poster image from the 2-second mark
ffmpeg -ss 2 -i 1.mp4 -frames:v 1 -q:v 3 1.jpg
```

When there are no videos and no photos yet, the section shows a tidy "Training films and photos are on their way" panel.

---

## 3. 3D car models — `public/assets/models/`

| | |
|---|---|
| **Required file names** | `alto.glb` and `wagonr.glb` (`.gltf` also works; keep its `.bin`/texture files in the same folder). |
| **What happens** | The showroom and the hero use the real model automatically. It is scaled to the car's real length, placed on the floor and centred, so any export scale works. If a file is missing or fails to load, the stylized placeholder car is shown instead. The page never breaks. |
| **Orientation** | If a model faces the wrong way, set `models: { alto: { rotationY: Math.PI } }` in `src/config/media.ts` (`Math.PI` = half turn, `Math.PI / 2` = quarter turn). |
| **Size** | Aim for under 5 MB per model (the build warns above 8 MB). |
| **The training journey** | The scroll-driven journey always uses the stylized car, because its wheels and steering are animated. |

**Optimising a model** (free [gltf-transform](https://gltf-transform.dev)):

```bash
npx @gltf-transform/cli optimize alto-original.glb alto.glb --texture-compress webp --texture-size 2048
```

Draco- and Meshopt-compressed models are supported. Draco decoding is fetched from Google's public decoder
CDN only when a Draco model is used.

Until real models are supplied, the placeholders are labelled as 3D illustrations on the page
("Colours and details may differ from the school's cars"), so nobody mistakes them for photographs of the fleet.

---

## 4. Sounds — `public/assets/audio/`

| File name | Used for |
|---|---|
| `engine-start.mp3` | Plays once when a visitor turns sound on |
| `gear-shift.mp3` | Plays when the training journey moves to a new stage |
| `road-ambient.mp3` | Soft loop while the 3D training journey is on screen |

`.mp3`, `.m4a`, `.ogg` and `.wav` are accepted (`engine.mp3`, `gear.mp3` and `ambient.mp3` also work).
Keep each under 1 MB; ambience can be a short (10–20 s) seamless loop.

Sound is **off by default**. The speaker button appears in the navigation bar only when at least one
sound file exists. Nothing plays until the visitor clicks it, and the choice is remembered on that device.

---

## 5. Logo — `public/assets/branding/`

Add `logo.svg` (best), `logo.png` or `logo.webp`. It replaces the text logo in the navigation and footer
automatically. Use a version that reads well on a black background; about 3:1 (wide) works best.

To update the browser tab icon too, replace `public/favicon.svg`, `public/favicon-32.png`,
`public/apple-touch-icon.png` (180×180), `public/icon-192.png` and `public/icon-512.png`.
The social-sharing image is `public/og-image.jpg` (1200×630).

---

## Currently missing (waiting for the owner)

| Asset | Status | What the site does meanwhile |
|---|---|---|
| Photos (`images/1.jpg` …) | Not supplied | Gallery hidden; "on their way" panel shown |
| Videos (`videos/1.mp4` …) | Not supplied | "On their way" panel shown |
| `models/alto.glb`, `models/wagonr.glb` | Not supplied | Stylized procedural 3D cars |
| `audio/*.mp3` | Not supplied | Sound button hidden |
| `branding/logo.svg` | Not supplied | Text logo "SRI BHANU · Motor Driving School" |
| Owner photograph | Not supplied | Placeholder frame with "Owner photograph to follow" |
| Social media links | Not supplied | Instagram / Facebook / YouTube shown as non-clickable "coming soon" labels. Add the URLs in `src/config/business.ts` → `social` |

## Checking what the build found

`npm run build` prints a warning for every skipped or very large file, for example:

```
[plugin sri-bhanu:media-manifest] public/assets/images/IMG_0042.HEIC is not a supported format and was skipped
[plugin sri-bhanu:media-manifest] public/assets/videos/3.mp4 is 64.2 MB. Compress it for faster loading
```
