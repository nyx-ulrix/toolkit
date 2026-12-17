// End-to-end smoke test and demo recorder: drives every tool against a running build, one recorded Chrome context per
// tool, and writes screenshots, .webm clips and report.json to demo-out/. See docs/HOW-TO.md ("Re-record the demo").
// Usage: TOOLKIT_URL=http://localhost:4173/ node scripts/demo/record.mjs [toolId...]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.TOOLKIT_URL ?? 'http://localhost:4173/';
const S = (f) => path.resolve('demo-out/samples', f);
const OUT = path.resolve('demo-out');
fs.mkdirSync(OUT + '/video', { recursive: true });
fs.mkdirSync(OUT + '/shots', { recursive: true });
const only = process.argv.slice(2);
const report = [];

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-webgpu'] });
const W = { width: 1440, height: 900 };

async function session(name, fn) {
  if (only.length && !only.includes(name)) return;
  const ctx = await browser.newContext({ viewport: W, recordVideo: { dir: OUT + '/video/' + name, size: W }, colorScheme: 'light' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text()));
  const t0 = Date.now();
  let res;
  try {
    res = await fn(page);
  } catch (e) {
    res = 'THREW ' + e.message.split('\n')[0];
  }
  report.push({ name, secs: ((Date.now() - t0) / 1000).toFixed(1), res, errors: errors.slice(0, 5) });
  console.log(name, JSON.stringify(report.at(-1)));
  await ctx.close();
}

const pause = (p, ms = 700) => p.waitForTimeout(ms);
async function setOpt(page, label, value) {
  const f = page.locator('.panel label.field', { hasText: label }).first();
  const sel = f.locator('select');
  if (await sel.count()) return sel.selectOption(value);
  const inp = f.locator('input');
  const type = await inp.getAttribute('type');
  if (type === 'checkbox') return value ? inp.check() : inp.uncheck();
  await inp.fill(String(value));
  await inp.dispatchEvent('input');
}
async function glide(page) {
  // Slow scroll through the results so the recording shows them.
  const hgt = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < hgt; y += 260) (await page.mouse.wheel(0, 260), await pause(page, 220));
  await pause(page, 600);
}

async function generic(page, id, files, opts = {}, timeout = 240000) {
  await page.goto(BASE + '#/' + id);
  await pause(page, 900);
  for (const [k, v] of Object.entries(opts)) (await setOpt(page, k, v), await pause(page, 400));
  await page.locator('.drop input[type=file]').setInputFiles(files.map(S));
  await pause(page, 1200);
  await page.getByRole('button', { name: 'Convert' }).click();
  await page.waitForFunction((n) => document.querySelectorAll('.status.ok, .status.err').length >= n, files.length, { timeout });
  await page.waitForFunction(() => ![...document.querySelectorAll('.result-body .pv-more')].some((e) => e.textContent.startsWith('Preparing')), null, { timeout: 30000 }).catch(() => {});
  await pause(page, 1500);
  const statuses = await page.locator('.status').allTextContents();
  const outs = await page.locator('.result-head').evaluateAll((els) => els.map((e) => e.querySelector('b').textContent + ' ' + e.querySelector('small').textContent));
  await page.screenshot({ path: `${OUT}/shots/${id}.png`, fullPage: false });
  await page.screenshot({ path: `${OUT}/shots/${id}-full.png`, fullPage: true });
  await glide(page);
  return { statuses, outs };
}

async function saveResult(page, nameRe, to) {
  const href = await page.locator('.result-head a', { hasText: 'Download' }).filter({ has: page.locator('xpath=..') }).evaluateAll((as, re) => as.find((a) => new RegExp(re).test(a.getAttribute('download')))?.href, nameRe);
  const b64 = await page.evaluate(async (u) => {
    const buf = new Uint8Array(await (await fetch(u)).arrayBuffer());
    let s = '';
    for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(s);
  }, href);
  fs.writeFileSync(to, Buffer.from(b64, 'base64'));
}

await session('home', async (page) => {
  await page.goto(BASE);
  await pause(page, 1200);
  await page.screenshot({ path: `${OUT}/shots/home.png` });
  await page.screenshot({ path: `${OUT}/shots/home-full.png`, fullPage: true });
  await glide(page);
  return 'ok';
});

await session('remove-background', async (page) => {
  await page.goto(BASE + '#/remove-background');
  await pause(page, 900);
  await page.locator('.drop input[type=file]').setInputFiles([S('mug-photo.jpg')]);
  await page.waitForFunction(() => { const o = document.querySelector('.bg-overlay'); return o && o.hidden && !document.querySelector('.bg-wrap.empty'); }, null, { timeout: 180000 });
  await pause(page, 1500);
  await page.screenshot({ path: `${OUT}/shots/remove-background-top.png` });
  await page.locator('.bg-toolbar').evaluate((e) => window.scrollTo({ top: e.getBoundingClientRect().top + scrollY - 16, behavior: 'smooth' }));
  await pause(page, 1200);
  await page.screenshot({ path: `${OUT}/shots/remove-background.png` });
  // Scribble "Remove" across the shadow under the mug.
  const box = await page.locator('canvas.bg-canvas').boundingBox();
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.86);
  await page.mouse.down();
  for (let i = 0; i <= 20; i++) await page.mouse.move(box.x + box.width * (0.3 + i * 0.02), box.y + box.height * 0.87, { steps: 3 });
  await page.mouse.up();
  await pause(page, 1000);
  await page.getByRole('button', { name: 'Compare' }).click();
  await pause(page, 800);
  await page.keyboard.press('ArrowLeft');
  await page.locator('.bg-split').focus();
  for (let i = 0; i < 6; i++) (await page.keyboard.press('ArrowLeft'), await pause(page, 120));
  await page.screenshot({ path: `${OUT}/shots/remove-background-compare.png` });
  await pause(page, 800);
  await page.keyboard.press('Escape');
  await pause(page, 500);
  const compareOff = await page.locator('.bg-split').isHidden();
  const stillHere = page.url().includes('remove-background');
  await page.getByRole('button', { name: 'Undo' }).click();
  await pause(page, 600);
  await page.getByRole('button', { name: 'Redo' }).click();
  await setOpt(page, 'Background', 'color');
  await pause(page, 1000);
  await page.screenshot({ path: `${OUT}/shots/remove-background-colour.png` });
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download', exact: true }).click();
  const d = await dl;
  return { compareOffAfterEsc: compareOff, stayedOnPage: stillHere, download: d.suggestedFilename() };
});

await session('image-converter', (p) => generic(p, 'image-converter', ['mug-photo.png', 'logo.svg'], { 'Convert to': 'svg', 'Colours when tracing': 12 }));
await session('vector-converter', (p) => generic(p, 'vector-converter', ['logo.svg'], { 'Convert to': 'pdf' }));
await session('document-converter', async (p) => {
  const a = await generic(p, 'document-converter', ['quarterly-report.docx', 'memo.pdf', 'field-notes.md'], { 'Convert to': 'html' });
  // Second pass on the same page: every format to Markdown.
  await setOpt(p, 'Convert to', 'md');
  await p.getByRole('button', { name: 'Regenerate' }).click();
  await p.waitForFunction(() => document.querySelectorAll('.status.ok, .status.err').length >= 3 && !document.querySelector('.status:not(.ok):not(.err)'), null, { timeout: 60000 });
  await pause(p, 1500);
  await p.screenshot({ path: `${OUT}/shots/document-converter-md.png` });
  await glide(p);
  return a;
});
await session('ebook-converter', async (p) => {
  const a = await generic(p, 'ebook-converter', ['field-notes.md', 'quarterly-report.docx'], { 'Convert to': 'epub' });
  await saveResult(p, '^field-notes\\.epub$', S('field-notes.epub'));
  await p.locator('.actions .btn.quiet').click();
  await setOpt(p, 'Convert to', 'md');
  await p.locator('.drop input[type=file]').setInputFiles([S('field-notes.epub')]);
  await pause(p, 800);
  await p.getByRole('button', { name: 'Convert' }).click();
  await p.waitForSelector('.status.ok, .status.err');
  await pause(p, 1500);
  await p.screenshot({ path: `${OUT}/shots/ebook-converter-back.png` });
  return { ...a, back: await p.locator('.result-head small').allTextContents(), backStatus: await p.locator('.status').allTextContents() };
});
await session('font-converter', (p) => generic(p, 'font-converter', ['geist.woff2'], { 'Convert to': 'ttf' }));
await session('audio-converter', (p) => generic(p, 'audio-converter', ['chime.wav'], { 'Convert to': 'mp3' }));
await session('video-converter', (p) => generic(p, 'video-converter', ['bouncing-ball.gif'], { 'Convert to': 'mp4' }));
await session('compress-png', (p) => generic(p, 'compress-png', ['mug-photo.png']));
await session('compress-jpg', (p) => generic(p, 'compress-jpg', ['mug-photo.jpg'], { Quality: 0.5 }));
await session('compress-pdf', (p) => generic(p, 'compress-pdf', ['brochure.pdf']));
await session('pdf-ocr', (p) => generic(p, 'pdf-ocr', ['scanned-receipt.pdf', 'scanned-receipt.png']));
await session('pixel-art', (p) => generic(p, 'pixel-art', ['mug-photo.jpg'], { Palette: 'pico8', Dithering: true }));
await session('dot-matrix', (p) => generic(p, 'dot-matrix', ['mug-photo.jpg'], { Colour: 'riso', Spacing: 9 }));
await session('esc-back', async (page) => {
  await page.goto(BASE + '#/compress-png');
  await pause(page, 500);
  await page.keyboard.press('Escape');
  await pause(page, 500);
  const home = page.url();
  await page.goto(BASE + '#/compress-png');
  await page.locator('.drop input[type=file]').setInputFiles([S('mug-photo.png')]);
  page.once('dialog', (d) => d.dismiss());
  await page.keyboard.press('Escape');
  await pause(page, 500);
  return { emptyPageEsc: home, withFilesDismissed: page.url() };
});

await browser.close();
fs.writeFileSync(OUT + '/report.json', JSON.stringify(report, null, 2));
