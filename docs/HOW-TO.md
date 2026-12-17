# Tutorials and how-to guides

## Tutorial: cut a product out of a photo

1. Open [toolkit.liewjiaen.com/#/remove-background](https://toolkit.liewjiaen.com/#/remove-background).
2. Drop a photo (or click the box, or paste one). The built-in model cuts it out in a second or two; the first run also starts the AI engine.
3. Something left behind, like a shadow? Pick **Remove** and scribble over it. The mark spreads across similar colour and stops at edges, so a rough stroke is enough. Part of the subject missing? Pick **Keep** and scribble on it.
4. Press **Compare** (or **C**) and drag the divider to check the edges against the original. **Esc** closes the compare view.
5. Optional: **Background → Solid colour** for a catalogue look, **Crop to subject** to trim the empty space.
6. Choose **Download as** PNG (transparent), WebP (smaller, transparent) or JPG, then **Download**.

Hair and fur look better with **Model → Portrait** (people) or **Best quality**; these download once (26 MB / 180 MB) and then stay cached. Your scribbles are re-applied when you switch model and press "Cut out again with this model".

## Tutorial: make a scanned receipt searchable

1. Open **PDF OCR** and drop the scanned PDF or a photo of the page.
2. Pick the **Language** (the language data downloads the first time, a few MB).
3. Press **Convert**. You get `<name>-ocr.pdf` (the same pages with an invisible text layer, so you can search and copy) and `<name>.txt`.
4. If the PDF is large, run **Compress PDF** afterwards with **Light** mode, which keeps the text layer.

## How to…

**Convert a Word file to Markdown with its images.** Document converter → Convert to *Markdown* → keep *Keep images* on. The result is a zip with the `.md` and an `images/` folder that the Markdown links to.

**Turn notes into an ebook.** Ebook converter → Convert to *EPUB* → drop a `.md`, `.html`, `.txt` or `.docx`. Each top-level heading becomes a chapter in the reader's contents.

**Get the text out of an EPUB.** Ebook converter → Convert to *Markdown* or *Plain text* → drop the `.epub`.

**Make a favicon.** Image converter → Convert to *ICO*. The icon is capped at 256 px and stores a PNG inside, which every browser and Windows Vista+ reads.

**Export a logo at print size.** Vector converter → drop the SVG → Convert to *PNG* or *PDF* → set *Longest side* (for example 4000). SVGs are scaled up, not just down.

**Trace a flat logo into SVG.** Image converter → Convert to *SVG* → lower *Colours when tracing* for cleaner shapes. It suits logos and flat art far better than photos.

**Self-host a web font.** Font converter → drop the `.ttf` or `.otf` → *WOFF2*. The result preview shows a type sample so you can check it.

**Make a GIF from a screen recording.** Video converter → *Animated GIF* → set *Resolution* to 480p or 360p and *GIF frames per second* to 10–15. The palette is generated per clip for clean colour.

**Shrink a phone video for email.** Video converter → *MP4* → *Quality: Small file* → *Resolution: 720p*.

**Pull the audio out of a video.** Audio converter → drop the video → *MP3* or *M4A*.

**Shrink a scanned PDF a lot.** Compress PDF → *Strong* → 110 dpi → quality around 0.6, and tick *Black & white pages* for text-only scans. Run PDF OCR afterwards if you need selectable text back.

**Make a risograph-style poster.** Image to dot matrix & lines → *Risograph (two inks)* → pick the ink pair → *Spacing* 8–12 for a poster, larger for a bold look. The SVG goes straight to a plotter or vinyl cutter; the PNG is for screens.

**Batch everything.** Drop several files at once; each is processed in turn and "Download all (.zip)" appears when there are two or more results. Change an option and press **Regenerate** to redo the whole batch.

## Developer how-tos

**Run locally.** `npm install`, then `npm run dev` (http://localhost:5180).

**Deploy.** `firebase login` once, then `npm run deploy` (builds, then deploys `dist/` to the `liewjiaen-toolkit` Firebase project, which serves toolkit.liewjiaen.com).

**Move the big engines off public CDNs.** Upload the ffmpeg core, the onnxruntime wasm files and the two large models to your own bucket (Cloudflare R2 has free egress), then change the URLs in `src/config.ts` and the `MODELS` table in `src/tools/bgremove.ts`.

**Add a tool.** See "Writing a new tool" in [REFERENCE.md](REFERENCE.md).

**Re-record the demo and smoke-test every tool.** Needs Python with Pillow and python-docx, and Google Chrome.

```bash
npm run build && npm run preview          # serves dist/ on :4173 (leave it running)
python scripts/demo/make-samples.py       # writes demo-out/samples/
npm i --no-save playwright
node scripts/demo/record.mjs              # or: node scripts/demo/record.mjs pdf-ocr dot-matrix
```

It drives every tool with the sample files, prints one JSON line per tool (statuses, outputs, console errors), and writes `demo-out/report.json`, screenshots in `demo-out/shots/` and one `.webm` per tool in `demo-out/video/`. `demo-out/` is git-ignored. To rebuild the README media, join the clips with ffmpeg:

```bash
cd demo-out
for n in home remove-background image-converter vector-converter document-converter ebook-converter font-converter audio-converter video-converter compress-png compress-jpg compress-pdf pdf-ocr pixel-art dot-matrix; do echo "file '$(ls -t video/$n/*.webm | head -1)'"; done > list.txt
ffmpeg -f concat -safe 0 -i list.txt -vf "fps=30,scale=1280:-2" -c:v libx264 -crf 28 -preset slow -pix_fmt yuv420p -movflags +faststart -an ../docs/media/toolkit-demo.mp4
ffmpeg -i "$(ls -t video/remove-background/*.webm | head -1)" -vf "setpts=0.6*PTS,fps=10,scale=720:-1:flags=lanczos,split[x][y];[x]palettegen=max_colors=96[p];[y][p]paletteuse=dither=bayer:bayer_scale=4" ../docs/media/toolkit-demo.gif
```
