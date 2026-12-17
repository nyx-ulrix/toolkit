# Toolkit

**Live: [toolkit.liewjiaen.com](https://toolkit.liewjiaen.com)** · fourteen file tools that run entirely in the browser. AI background removal, image / document / ebook / font / audio / video converters, PNG / JPG / PDF compression, PDF OCR, pixel art and halftone. No file is ever uploaded, and there is no server code.

![Remove background: AI cutout, scribble fixes and the compare slider](docs/media/toolkit-demo.gif)

> **Skills demonstrated:** TypeScript (strict), Vite, WebAssembly (ffmpeg.wasm, Tesseract, onnxruntime-web, woff2), on-device ML inference with WebGPU and a WASM fallback (U²-Net-P / MODNet / IS-Net), Canvas 2D image processing (median-cut quantisation, Floyd–Steinberg dithering, CMYK and risograph halftone screens, CIE Lab edge-aware masking), PDF generation and parsing (pdf-lib, pdf.js), lazy code-splitting to a ~100 KB first load, Firebase Hosting, and Playwright end-to-end recording.

Full walkthrough of every tool (3 min, no sound): [docs/media/toolkit-demo.mp4](docs/media/toolkit-demo.mp4)

## Contents

- [Features](#features)
- [Screens](#screens)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Run it locally](#run-it-locally)
- [Hosting and costs](#hosting-and-costs)
- [Licences](#licences)
- Docs: [Architecture](docs/ARCHITECTURE.md) · [Tool reference and API](docs/REFERENCE.md) · [Tutorials and how-to guides](docs/HOW-TO.md) · [Troubleshooting and FAQ](docs/TROUBLESHOOTING.md)

## Features

| Group | Tool | What it does | Engine |
| --- | --- | --- | --- |
| Image | **Remove background** | AI cutout with an editor: Remove / Keep brushes that snap to edges, undo and redo, compare slider, crop to subject, solid colour fill, PNG / WebP / JPG, batch and zip | onnxruntime-web (WebGPU, WASM fallback) with U²-Net-P (built in), MODNet or IS-Net |
| Convert | **Image converter** | PNG, JPG, WebP, BMP, ICO, SVG (traced) and PDF | Canvas, hand-written BMP / ICO encoders, imagetracerjs, pdf-lib |
| Convert | **Vector converter** | SVG to PNG / JPG / WebP / PDF at any size, or raster to SVG | Canvas, imagetracerjs, pdf-lib |
| Convert | **Document converter** | Word (.docx) and PDF to Markdown, and Markdown / HTML / text between each other; Word images come out in a zip | mammoth, pdf.js (with heading and list recovery), turndown, marked |
| Convert | **Ebook converter** | EPUB to Markdown / text / HTML, and Markdown / HTML / text / Word to EPUB 3 with a chapter list | JSZip |
| Convert | **Font converter** | TTF, OTF, WOFF, WOFF2 to WOFF2, WOFF, TTF, EOT, SVG font | fonteditor-core + woff2 wasm |
| Convert | **Audio converter** | MP3, M4A, OGG, Opus, WAV, FLAC; pulls audio out of video | ffmpeg.wasm |
| Convert | **Video converter** | MP4, WebM, MKV, MOV, animated GIF; quality and resolution | ffmpeg.wasm |
| Optimize | **Compress PNG** | Palette quantisation (32 to 256 colours) or lossless | UPNG |
| Optimize | **Compress JPG** | Quality slider, resize, WebP output | Canvas |
| Optimize | **Compress PDF** | Light (rewrite, keeps text) or strong (pages to JPEG at a chosen dpi, optional greyscale) | pdf-lib, pdf.js |
| Optimize | **PDF OCR** | Scanned PDFs and photos to a searchable PDF and a .txt, 15 languages | tesseract.js, pdf.js, pdf-lib |
| Create | **Image to pixel art** | Chunky pixels, median-cut or fixed palettes (Game Boy, PICO-8), dithering | Canvas |
| Create | **Image to dot matrix & lines** | Halftone dots or engraving lines in CMYK, two-ink risograph or one ink; SVG and PNG | Canvas, SVG |

Every input and every result gets an inline preview (pictures, audio, video, PDF pages, rendered Markdown and HTML, font samples, EPUB chapters, zip contents). Several files can be queued at once, results download one by one or as a zip, and you can drop, pick or paste files.

## Screens

| | |
| --- | --- |
| ![Home](docs/media/screens/home.webp) Home: tools grouped into Image, Convert, Optimize, Create | ![Remove background](docs/media/screens/remove-background.webp) Remove background: the cutout editor |
| ![Compare](docs/media/screens/remove-background-compare.webp) Compare slider, original on the left | ![Colour fill](docs/media/screens/remove-background-colour.webp) Solid colour background |
| ![Image converter](docs/media/screens/image-converter.webp) Image converter: PNG and SVG traced to SVG | ![Vector converter](docs/media/screens/vector-converter.webp) Vector converter: SVG to PDF |
| ![Document converter](docs/media/screens/document-converter.webp) Document converter: Word, PDF and Markdown to HTML | ![Document converter to Markdown](docs/media/screens/document-converter-md.webp) The same files to Markdown |
| ![Ebook converter](docs/media/screens/ebook-converter.webp) Ebook converter: Markdown and Word to EPUB | ![EPUB back to Markdown](docs/media/screens/ebook-converter-back.webp) And the EPUB back to Markdown |
| ![Font converter](docs/media/screens/font-converter.webp) Font converter: WOFF2 to TTF with a type sample | ![Audio converter](docs/media/screens/audio-converter.webp) Audio converter: WAV to MP3 |
| ![Video converter](docs/media/screens/video-converter.webp) Video converter: GIF to MP4 | ![Compress PNG](docs/media/screens/compress-png.webp) Compress PNG: 256-colour palette, -45% |
| ![Compress JPG](docs/media/screens/compress-jpg.webp) Compress JPG: quality 0.5, -65% | ![Compress PDF](docs/media/screens/compress-pdf.webp) Compress PDF: strong mode, -89% |
| ![PDF OCR](docs/media/screens/pdf-ocr.webp) PDF OCR: scanned PDF and photo to searchable PDF and text | ![Pixel art](docs/media/screens/pixel-art.webp) Pixel art: PICO-8 palette with dithering |
| ![Dot matrix](docs/media/screens/dot-matrix.webp) Dot matrix: two-ink risograph halftone | |

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Visitor's browser (everything runs here)"]
    direction TB
    Main["main.ts<br/>hash router + home page"] --> Registry["tools/index.ts<br/>Tool[] registry"]
    Registry --> UI["ui.ts mountTool()<br/>drop zone, options, queue, results, zip"]
    Registry --> BgEd["tools/bgeditor.ts<br/>cutout editor (own page)"]
    UI --> Preview["preview.ts<br/>inline previews"]
    UI -->|"run(file, options, ctx)"| Tools["tools/*.ts<br/>image · docs · ebook · font · media · pdf · art"]
    BgEd --> BgRm["tools/bgremove.ts<br/>predict() / aiAlpha()"]
    Tools -.->|"dynamic import()"| Engines["Engines (lazy chunks)<br/>pdf-lib · pdf.js · mammoth · turndown · marked<br/>JSZip · UPNG · imagetracerjs · fonteditor-core"]
    Tools -.-> Wasm["WASM workers<br/>ffmpeg.wasm · tesseract.js"]
    BgRm -.-> Ort["onnxruntime-web<br/>WebGPU → WASM fallback"]
  end
  Firebase["Firebase Hosting<br/>static dist/ + u2netp.onnx"] -->|"page, JS chunks, built-in model"| Main
  CDN["jsDelivr<br/>ffmpeg core · ORT wasm · Tesseract"] -.->|"first use, then cached"| Wasm
  CDN -.-> Ort
  HF["Hugging Face<br/>MODNet · IS-Net models"] -.->|"on demand"| BgRm
```

A tool is one object: `{ id, group, title, desc, accept, opts, run(file, opts, ctx) }`. `ui.ts` builds the whole page from it (options panel, queue, progress, previews, zip), so adding a converter is one file and one line in the registry. Heavy libraries are imported inside `run()`, which keeps the home page at about 100 KB; engines too big for the site come from public CDNs and are cached by the browser. More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Tech stack

- **Language / build:** TypeScript 7 (strict), Vite 8, no framework: a 20-line `h()` DOM helper
- **ML:** onnxruntime-web 1.31 (WebGPU and WASM), U²-Net-P / MODNet / IS-Net (Apache-2.0)
- **WASM engines:** ffmpeg.wasm 0.12, tesseract.js 7, fonteditor-core woff2
- **Documents:** pdf-lib, pdf.js 6, mammoth, turndown + GFM, marked, DOMPurify, JSZip
- **Images:** Canvas 2D, UPNG, imagetracerjs
- **Look:** Cormorant Garamond and Geist (self-hosted via Fontsource), one vermilion accent, light and dark by system setting
- **Hosting:** Firebase Hosting (static), CDNs for the big engines
- **Testing / demo:** Playwright script that drives every tool and records it ([scripts/demo](scripts/demo))

## Run it locally

Needs Node 20+.

```bash
npm install
npm run dev      # http://localhost:5180
npm run build    # typecheck + production build into dist/ (~9 MB)
npm run preview  # serve dist/ on http://localhost:4173
npm run deploy   # build + firebase deploy (project liewjiaen-toolkit, needs `firebase login`)
```

There are no environment variables and no API keys: every tool runs on the visitor's device, so there is nothing to bring a key for.

## Hosting and costs

- The site is plain static files on Firebase Hosting (project `liewjiaen-toolkit`, default address https://liewjiaen-toolkit.web.app, custom domain https://toolkit.liewjiaen.com). The free Spark plan includes 10 GB of storage and about 10 GB of transfer a month; this site is about 9 MB. Config is in `firebase.json` (long caching for hashed assets, no caching for the page).
- Engines too big to ship with the site come from public CDNs, set in `src/config.ts`: the ffmpeg core (31 MB) and onnxruntime wasm (27 MB) from jsDelivr, and the 26 MB / 179 MB cutout models from Hugging Face. `scripts/prune.mjs` removes the onnxruntime wasm that Vite copies into `dist/`. Hosting those yourself would count against the free transfer, so a bucket with free egress (Cloudflare R2) is the better place if you ever want to.

## Licences

All runtime libraries are MIT, BSD, Apache-2.0 or Unlicense. Cutout models are Apache-2.0: U²-Net-P (`public/models/u2netp.onnx`, from BritishWerewolf/U-2-Netp), MODNet (Xenova/modnet) and IS-Net (jellybox/isnet-general-use). `@ffmpeg/core` is GPL-2.0 (it includes x264); it is loaded unmodified from jsDelivr, source at https://github.com/ffmpegwasm/ffmpeg.wasm. Do not add AGPL packages such as `@imgly/background-removal`: serving them to visitors obliges publishing this repo's source.
