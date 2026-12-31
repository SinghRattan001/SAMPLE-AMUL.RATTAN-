# Rosé Milk — Amul Kool Rose Scroll Showcase

A static editorial showcase for **Amul Kool Rose Flavour Milk Drink**, featuring a 4K-ready scroll-driven 172-frame milk swirl animation at the top of the page transitioning seamlessly into the Rosewater Editorial product sections.

## Features
- **Scroll-synced 172-frame canvas hero** (`frames/ezgif-frame-001.jpg` – `ezgif-frame-172.jpg`) with priority preloading and nearest-frame fallback.
- **Zero-clutter experience:** No auto-scroll controls or bottom scrubbers—pure scroll interaction with a hairline top progress bar and editorial beats.
- **4K-ready rendering:** `<canvas>` backing store scales dynamically up to `3840×2160` (`imageSmoothingQuality: "high"`) with responsive wide-screen breakpoints.
- **Complete product showcase:** Overview hero, Craft story (`#story`), Packaging & Pricing (`#packaging`), Nutrition & Ingredients (`#nutrition`), and Serving Suggestions (`#serving`).
- **Zero build step:** Pure HTML, CSS, and vanilla JavaScript with relative asset paths.

## Project Structure
```text
.
├── index.html       # Main page markup & Tailwind config
├── styles.css       # Custom layout, scroll stage & 4K tuning
├── app.js           # Frame preloader, 4K canvas & scroll choreography
├── frames/          # 172 JPG animation frames (1280×720)
├── vercel.json      # Static CDN caching & security headers for Vercel
└── serve.ps1        # Zero-dependency local Windows HTTP server
```

## Run Locally (Windows)
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\serve.ps1 -Port 8123
```
Then open `http://localhost:8123/`.

## Deploy on Vercel
This repository is ready for zero-config static deployment on Vercel:
1. Import `SinghRattan001/SAMPLE-AMUL.RATTAN-` in the Vercel dashboard.
2. Keep the default settings:
   - **Framework Preset:** `Other`
   - **Build Command:** *(leave empty)*
   - **Output Directory:** `.` (or leave default root)
3. Click **Deploy**.

`vercel.json` automatically configures immutable CDN edge caching for `/frames/*` so the 172 frames load rapidly worldwide.

## Notes
- The included source JPG frames in `frames/` are natively `1280×720`; replacing them with 4K exports using the same filenames immediately upgrades the canvas to native 4K detail.
