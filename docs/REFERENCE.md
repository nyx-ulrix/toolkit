# Tool reference and API

Each tool lives at `https://toolkit.liewjiaen.com/#/<id>`. Options below are listed as *label (key): values, default*. Output names keep the input's base name.

## Image

### Remove background `#/remove-background`
Input: any image the browser can decode. Output: `<name>-cutout.png|webp|jpg`.

| Control | Values |
| --- | --- |
| Remove / Keep | brush mode (shortcuts **R** / **K**) |
| Undo / Redo | **Ctrl+Z**, **Ctrl+Y** or **Ctrl+Shift+Z** |
| Start over | back to the untouched AI mask |
| Compare | split view, original left (**C** toggles, **←/→** move the divider, **Esc** closes) |
| Brush size | 8–200, default 40 (**[** / **]** step by 8) |
| Edge sensitivity | 8–80, default 30: how far a mark spreads across similar colour |
| Paint exactly, no edge snapping | off; when on, *Edge softness* 0–100 appears |
| Zoom | 100–400 % |
| Preview | Cutout, Original, Removed area in red |
| Background | Transparent, Solid colour (+ colour picker) |
| Crop to subject | off |
| Download as | PNG, WebP, JPG (white or chosen colour behind) |
| Model | Fast: U²-Net-P (built in), Portrait: MODNet (26 MB), Best quality: IS-Net (180 MB) |

Several photos can be dropped at once; each is cut out in turn, and "Download all (.zip)" appears once two are ready.

## Convert

| Tool | id | Accepts | Options |
| --- | --- | --- | --- |
| Image converter | `image-converter` | `image/*`, .svg, .bmp, .ico, .avif | Convert to (`format`): png, jpg, webp, bmp, ico, svg, pdf; default png · Quality (`quality`) 0.1–1, 0.92, for jpg/webp/pdf · Longest side (`maxSide`) px, 0 = original · Fill transparent areas with (`bg`) #ffffff for jpg/bmp/pdf · Colours when tracing (`colors`) 2–64, 16, for svg |
| Vector converter | `vector-converter` | .svg, `image/*` | same as above, formats png, jpg, webp, pdf, svg; `maxSide` defaults to 2048 and SVG input is scaled *up* to it |
| Document converter | `document-converter` | .docx, .pdf, .html, .htm, .md, .markdown, .txt | Convert to (`format`): md, html, txt; default md · Keep images (`images`) on: Word images go in a zip under `images/` |
| Ebook converter | `ebook-converter` | .epub, .md, .markdown, .txt, .html, .htm, .docx | Convert to (`format`): epub, md, txt, html; default epub. EPUB output splits chapters at `h1` (or `h2` if there is no `h1`) |
| Font converter | `font-converter` | .ttf, .otf, .woff, .woff2, .eot, .svg | Convert to (`format`): woff2, woff, ttf, eot, svg; default woff2. OTF (CFF) outlines become TrueType |
| Audio converter | `audio-converter` | `audio/*`, `video/*`, .mp3 .wav .flac .ogg .opus .m4a .aac .wma .aiff | Convert to (`format`): mp3, m4a, ogg, opus, wav, flac; default mp3 · Bitrate (`bitrate`) 96–320 kbps, 192, lossy formats only |
| Video converter | `video-converter` | `video/*`, .mp4 .mov .mkv .webm .avi .flv .wmv .gif | Convert to (`format`): mp4 (H.264), webm (VP9), mkv, mov, gif; default mp4 · Quality (`quality`) High (CRF 20), Balanced (26), Small file (32) · Resolution (`height`) original, 1080p, 720p, 480p, 360p · GIF frames per second (`fps`) 5–30, 12 |

## Optimize

| Tool | id | Accepts | Options |
| --- | --- | --- | --- |
| Compress PNG | `compress-png` | .png | Output format (`format`) png, jpg, webp · PNG palette (`colors`): lossless, 256, 128, 64, 32; default 256 · Quality (`quality`) 0.1–1, 0.75, jpg/webp · Longest side (`maxSide`) · Fill (`bg`) for jpg |
| Compress JPG | `compress-jpg` | .jpg, .jpeg | same options, default format jpg |
| Compress PDF | `compress-pdf` | .pdf | Mode (`mode`): light (rewrite with object streams, keeps text) or strong (default: every page to JPEG) · Resolution (`dpi`) 72, 110, 150, 200; default 110 · JPEG quality (`quality`) 0.2–0.95, 0.6 · Black & white pages (`gray`) off |
| PDF OCR | `pdf-ocr` | .pdf, `image/*` | Language (`lang`): eng, chi_sim, chi_tra, msa, tam, hin, jpn, kor, spa, fra, deu, por, ita, rus, ara · Make searchable PDF (`outPdf`) on. Outputs `<name>-ocr.pdf` and `<name>.txt` |

A compressor that cannot make a file smaller returns the original with the note "already as small as it gets" (images) or "could not be made smaller" (PDF).

## Create

| Tool | id | Options |
| --- | --- | --- |
| Image to pixel art | `pixel-art` | Pixels across (`cells`) 8–256, 64 · Palette (`palette`): full, 8, 16 (default), 32 (median cut), gameboy, pico8, bw · Dithering (`dither`) Floyd–Steinberg, off · Upscale to (`scale`): big (~1024 px, nearest neighbour) or 1:1 |
| Image to dot matrix & lines | `dot-matrix` | Colour (`mode`): full (CMYK), riso (two inks), mono · Riso inks (`inks`): pink-blue, orange-teal, yellow-blue, sun-green · Style (`style`): dots, lines · Spacing (`spacing`) 4–48 px, 10 · Angle (`angle`) 0–90°, 45, mono only · Contrast (`contrast`) 0.5–3, 1.1 · Ink grain and slight misregistration (`grain`) riso, on · Light on dark (`invert`) mono · Ink colour (`ink`) · Paper colour (`paper`) · Transparent paper (`transparent`). Outputs SVG and PNG |

## Keyboard

| Key | Where | Does |
| --- | --- | --- |
| Esc | any tool page | back to the tool list (asks first if files are on the page); in the cutout editor it closes Compare first |
| Enter / Space | drop zone | open the file picker |
| Ctrl+V | any tool page | add pasted files |
| R, K, C, [, ], Ctrl+Z, Ctrl+Y | cutout editor | see Remove background above |

## Writing a new tool (developer API)

`src/types.ts`:

```ts
export type Values = Record<string, any>;
export type Out = { name: string; blob: Blob; note?: string };
export type Ctx = { progress: (fraction: number, message?: string) => void };

export type Opt = {
  key: string; label: string;
  type: 'select' | 'range' | 'number' | 'checkbox' | 'color';
  value: string | number | boolean;           // default
  choices?: [value: string, label: string][]; // for select
  min?: number; max?: number; step?: number;   // for range / number
  hint?: string;
  show?: (o: Values) => boolean;               // hide unless true
};

export interface Tool {
  id: string; group: string; title: string; desc: string;
  accept: string;           // <input accept>, e.g. 'image/*,.svg'
  note?: string;            // shown under the description
  opts?: Opt[];
  run(file: File, o: Values, ctx: Ctx): Promise<Out[]>;
  mount?(root: HTMLElement): void; // optional: render a custom page instead
}
```

A minimal tool (greyscale an image):

```ts
// src/tools/grey.ts
import type { Tool } from '../types';
import { canvasToBlob, loadImage, toCanvas } from '../lib/img';
import { rename } from '../ui';

export const grey: Tool = {
  id: 'greyscale', group: 'Create', title: 'Greyscale', desc: 'Drain the colour out of a picture.',
  accept: 'image/*',
  opts: [{ key: 'amount', label: 'Amount', type: 'range', value: 1, min: 0, max: 1, step: 0.05 }],
  async run(file, o, ctx) {
    ctx.progress(0.3, 'Decoding…');
    const c = toCanvas(await loadImage(file));
    const g = c.getContext('2d')!;
    g.filter = `grayscale(${o.amount})`;
    g.drawImage(c, 0, 0);
    return [{ name: rename(file.name, 'png', '-grey'), blob: await canvasToBlob(c) }];
  },
};
```

Then add `grey` to the array in `src/tools/index.ts`. Rules of thumb: import heavy libraries inside `run()` with `await import()`, report progress through `ctx.progress`, throw an `Error` with a plain-English message on failure (the page shows it as "Failed: …"), and return the input file itself if the result would be no better.

### Shared helpers

| Function | File | Purpose |
| --- | --- | --- |
| `loadImage(blob, fallbackSize?)` | lib/img.ts | decode any browser-readable image, including SVG without a size |
| `toCanvas(d, maxSide?, bg?, grow?)` | lib/img.ts | draw with a size cap, optional background, optional upscale |
| `encode(canvas, fmt, quality?)` | lib/img.ts | PNG, JPG, WebP, BMP, ICO, PDF, SVG |
| `traceSvg(canvas, colours?)` | lib/img.ts | raster to SVG |
| `htmlToMd`, `mdToHtml`, `htmlToText`, `textToHtml`, `wrapHtml`, `pdfToMd` | lib/docs.ts | document conversions |
| `openPdf(buffer)`, `renderPage(pdf, n, scale)` | lib/pdfjs.ts | pdf.js wrappers |
| `h(tag, attrs, ...kids)`, `rename(name, ext, suffix?)`, `download(blob, name)`, `fmtBytes(n)` | ui.ts | DOM and file helpers |
| `preview(blob, name, compact?)` | preview.ts | inline preview element for any result |
