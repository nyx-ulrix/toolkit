# Troubleshooting and FAQ

## FAQ

**Are my files uploaded anywhere?**
No. Every conversion runs in your browser tab. The only downloads are the page itself and, on first use of some tools, an engine or AI model (ffmpeg, Tesseract language data, onnxruntime, the larger cutout models). Those are code and model weights, not your files, and the browser caches them. Close the tab and your files are gone.

**Which browsers work?**
Current Chrome, Edge and Firefox on desktop (the site says so too). Safari and phones are not tested; expect the big video jobs and the 180 MB cutout model to run out of memory on a phone.

**Does it work offline?**
Partly. Once a tool's engine has been cached, it keeps working with no connection as long as the page itself is still open or cached.

**Is there an API or a key to set?**
No. There is no server and no AI service behind it; nothing to sign up for and nothing to pay.

**Why is there no .doc, MOBI or AZW3 support?**
There is no reliable browser-side reader for them. Save .doc as .docx in Word or LibreOffice, and convert Kindle formats to EPUB with Calibre first.

## Problems

| Symptom | Cause | Fix |
| --- | --- | --- |
| "Downloading converter engine" sits at the start | The 31 MB ffmpeg core is downloading from jsDelivr | Wait on the first use; later runs start at once. If a firewall blocks `cdn.jsdelivr.net`, the audio and video tools cannot start |
| Video conversion fails or the tab crashes | ffmpeg.wasm keeps the whole file in memory | Use a lower resolution, close other tabs, or split the video. Files over ~1 GB rarely fit |
| Background removal is slow | No WebGPU, so it runs on the CPU | Use Chrome or Edge with a graphics card; the Fast model is fine on a CPU |
| "This browser could not start the AI model" | Neither WebGPU nor WASM could open the model (very old browser, or blocked `cdn.jsdelivr.net`) | Update the browser; allow jsDelivr |
| "Could not download the MODNet / IS-Net model" | Hugging Face unreachable | Retry, or use the built-in Fast model |
| Document converter says "No text found" | The PDF is a scan (pictures of pages) | Run PDF OCR first, then convert the OCR'd PDF |
| PDF to Markdown headings look wrong | Headings are guessed from font size | Edit the Markdown; PDFs with one font size have no detectable headings |
| OCR text is poor | Low resolution, skew or the wrong language | Scan at 200–300 dpi, pick the right language, crop to the text |
| "already as small as it gets, kept the original" | Re-encoding would make the file bigger | Lower the quality or palette, or set a smaller longest side |
| Compress PDF "could not be made smaller" | Light mode on an already optimised PDF | Use Strong mode |
| The traced SVG is huge or blobby | Photos have too many colours for tracing | Use fewer colours, or keep photos as raster |
| Font converter fails on an OTF | Unusual CFF font | Convert it to TTF with another tool first, then to WOFF2 here |
| "This browser can't read that image format" | HEIC, TIFF or RAW in a browser that can't decode them | Export to JPG or PNG first |
| Esc asks "Leave this tool?" | Files are queued on the page | Stay (or Esc) keeps them; Leave (or Enter) clears them and goes back to the tool list |

## For developers

| Symptom | Fix |
| --- | --- |
| `npm run build` fails in `tsc` | Run `npx tsc --noEmit` for the full error list; the project is strict TypeScript |
| ffmpeg hangs in `npm run dev` | Keep `@ffmpeg/ffmpeg` and `@ffmpeg/util` in `optimizeDeps.exclude` in `vite.config.ts`; pre-bundling breaks its worker URL |
| onnxruntime wasm 404 after upgrading `onnxruntime-web` | Update `ORT_WASM_PATH` in `src/config.ts` to the same version |
| `firebase deploy` says not logged in | `firebase login`, then `npm run deploy` |
| Demo recorder can't find Chrome | It launches the installed Google Chrome (`channel: 'chrome'`); install Chrome or change `channel` in `scripts/demo/record.mjs` |
