# Architecture

Toolkit is a static single-page app. There is no backend: the page, its JavaScript chunks and the built-in cutout model come from Firebase Hosting, the large engines come from public CDNs on first use, and every byte of the visitor's files stays inside their browser tab.

## Source map

```
index.html            shell: one #app div and the module script
src/
  main.ts             hash router (#/tool-id), home page, header and footer, Esc-to-go-back
  ui.ts               h() DOM helper, drop zone, option fields, mountTool(): the generic tool page
  preview.ts          inline preview for any blob (image, audio, video, PDF, font, md, html, epub, zip)
  types.ts            Tool, Opt, Out, Ctx
  config.ts           CDN locations of ffmpeg core, onnxruntime wasm, Tesseract language data
  style.css           the whole look (editorial type, one accent, light and dark)
  lib/
    img.ts            loadImage, toCanvas, encode (PNG/JPG/WebP/BMP/ICO/PDF), traceSvg
    docs.ts           htmlToMd, mdToHtml, htmlToText, textToHtml, pdfToMd (structure recovery)
    pdfjs.ts          pdf.js worker setup, openPdf, renderPage
  tools/
    index.ts          the registry: Tool[] in display order, and the group names
    image.ts          image converter, vector converter, PNG and JPG compressors (one factory each)
    docs.ts           document converter
    ebook.ts          EPUB reader and writer
    font.ts           font converter
    media.ts          audio and video converters (one shared ffmpeg.wasm instance)
    pdf.ts            Compress PDF, PDF OCR
    art.ts            pixel art, dot matrix and line engraving
    bgremove.ts       the cutout model runner (predict, aiAlpha, trim) and the plain tool definition
    bgeditor.ts       the cutout editor page (brushes, undo, compare, batch)
public/models/u2netp.onnx   the built-in 4.6 MB cutout model
scripts/prune.mjs           drops the unused onnxruntime wasm from dist/
scripts/demo/               sample generator and Playwright recorder (smoke test for every tool)
```

## Request flow

```mermaid
sequenceDiagram
  actor U as Visitor
  participant R as main.ts router
  participant P as ui.ts mountTool
  participant T as tool.run()
  participant E as Engine (lazy chunk / wasm)
  participant V as preview.ts
  U->>R: open #/compress-pdf
  R->>P: mountTool(main, pdfCompress)
  P-->>U: drop zone, options panel (built from tool.opts)
  U->>P: drop / pick / paste files
  P->>V: preview(file) for each queued input
  U->>P: Convert
  loop each queued file
    P->>T: run(file, {...options}, ctx)
    T->>E: await import('pdf-lib'), import('../lib/pdfjs')
    T-->>P: ctx.progress(fraction, message)
    T-->>P: Out[] = [{ name, blob, note? }]
    P->>V: preview(out.blob) for each result
  end
  U->>P: Download / Download all (.zip)
```

1. **Routing.** `main.ts` reads `location.hash`. `#/<tool-id>` mounts a tool; anything else shows the home page, and `#g-<group>` or `#index` scrolls to that part of it. Every navigation calls `resetPage()`, which aborts an `AbortController` so the previous page's paste and key listeners are removed.
2. **Generic tool page.** `mountTool()` turns `tool.opts` into form fields (select, range with a readout, number, checkbox, colour), hides fields whose `show(values)` returns false, keeps a queue of files with input previews, and runs `tool.run()` file by file with a progress bar and a status line. Results get a download link, size change against the input, an optional note and a lazy preview. Two or more results enable "Download all (.zip)" (names are de-duplicated).
3. **Own page.** A tool with `mount()` (only Remove background) renders itself instead.
4. **Lazy engines.** Each `run()` imports what it needs, so Vite splits every engine into its own chunk. The home page loads about 100 KB of JS; pdf.js, ffmpeg.wasm or onnxruntime are only fetched when a tool that needs them runs.

## The cutout editor (Remove background)

```mermaid
flowchart TB
  F[Photo] --> L[loadImage + toCanvas<br/>capped at 4096 px]
  L --> M{Model}
  M -->|fast| U2[U²-Net-P 320² · built in]
  M -->|portrait| MO[MODNet 512² · 26 MB]
  M -->|quality| IS[IS-Net 1024² · 180 MB]
  U2 & MO & IS --> S[onnxruntime session<br/>WebGPU, else WASM; a failed GPU run retries on CPU]
  S --> A[min-max normalise + contrast stretch<br/>alpha mask, up to 2048 px]
  A --> Ed[Editor]
  Ed -->|Remove / Keep scribble| Mk[Edge-aware mark:<br/>CIE Lab k-means of colours under the mark,<br/>flood across similar colour, stop at edges, feather]
  Mk --> Ed
  Ed -->|Undo / Redo| Snap[alpha snapshots]
  Ed -->|Download| Out[original × mask → crop? → fill? → PNG / WebP / JPG]
```

- Downloaded model bytes and open sessions are cached per model for the life of the tab; the browser's HTTP cache keeps the model files across visits.
- Every scribble is stored as a `Mark` (points, radius, keep or erase, tolerance). Running a different model replays all marks on top of the fresh mask, so manual fixes survive a model change.
- "Paint exactly" switches off edge snapping and paints a soft brush instead.

## Engine notes

- **ffmpeg.wasm** runs single-threaded (no `SharedArrayBuffer`, so no cross-origin isolation headers are needed). One instance is shared by the audio and video tools; its 31 MB core is fetched from jsDelivr as blob URLs on first use. Input and output live in ffmpeg's in-memory file system and are deleted after each job.
- **Tesseract** creates one worker per OCR job and terminates it afterwards. PDF pages are rendered at 3× (216 dpi) for recognition; with "Make searchable PDF" on, Tesseract's per-page PDFs (image plus invisible text) are merged with pdf-lib.
- **pdf.js** renders with the `print` intent, which does not wait on `requestAnimationFrame`, so long jobs keep running in a background tab.
- **PDF to Markdown** groups text items into lines by baseline, finds the body font size (the size with the most characters), and treats lines at 1.15×, 1.5× and 2× that size as `###`, `##` and `#` headings; bullets and numbered lines become list items, and large vertical gaps split paragraphs.
- **Halftone** draws each ink as a rotated grid of dots (or ribbons whose thickness follows ink coverage) at the conventional screen angles (C 15°, M 75°, Y 0°, K 45°) with `mix-blend-mode: multiply`. The SVG is the master; the PNG is the SVG rasterised by the browser.

## Hosting

`npm run build` runs `tsc`, `vite build` and `scripts/prune.mjs`, producing `dist/` (about 9 MB). `firebase.json` serves `dist/` with a year of immutable caching for hashed `/assets/**`, 30 days for `/models/**`, and `no-cache` for the page itself so a deploy shows up on the next visit.
