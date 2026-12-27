// Opens the ranking in a real browser and fails if any head is cut or covered.
// Usage: npm run check:cabecas -- http://localhost:3000/ranking
// Needs the site running and Edge or Chrome (path in BROWSER when it is somewhere else).
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const url = process.argv[2] ?? 'http://localhost:3000/ranking';
const SIZES = [[1920, 1080], [1440, 900], [1280, 720], [1024, 768], [768, 1024], [375, 812], [375, 667], [360, 640], [640, 360]];
const CORE = 'C:/Program Files (x86)/Microsoft/EdgeCore';
const browser = [
  process.env.BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  ...(existsSync(CORE) ? readdirSync(CORE).map(v => `${CORE}/${v}/msedge.exe`) : []),
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find(p => p && existsSync(p));
if (!browser) throw new Error('No browser found. Set BROWSER to its path.');

const proc = spawn(browser, ['--headless=new', '--remote-debugging-port=9366', `--user-data-dir=${mkdtempSync(path.join(tmpdir(), 'cabecas-'))}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let page;
for (let i = 0; i < 60 && !page; i++) {
  await sleep(250);
  page = await fetch('http://127.0.0.1:9366/json').then(r => r.json()).then(l => l.find(t => t.type === 'page')).catch(() => null);
}
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r => (ws.onopen = r));
let id = 0;
const waiting = new Map();
ws.onmessage = m => {
  const d = JSON.parse(m.data);
  waiting.get(d.id)?.(d.result);
  waiting.delete(d.id);
};
const send = (method, params = {}) => new Promise(r => (waiting.set(++id, r), ws.send(JSON.stringify({ id, method, params }))));
const run = async expression => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
  return r.result.value;
};

/** For everyone in turn in the middle: is a head past the box, past the side, or under something else? */
const LOOK = `(async () => {
  const box = document.querySelector('[aria-roledescription=carrossel]');
  if (!box) return ['no ranking on this page'];
  const settle = () => new Promise(r => setTimeout(r, 950));
  const bad = [];
  let seen = 0;
  const press = key => box.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  const name = () => box.querySelector('[class*=_column][data-centre=true]').innerText.replace(/\\n+/g, ' ');
  const cover = [...document.querySelectorAll('header h1, header p, header fieldset, [class*=leader], [class*=badges]:has(ul)')];
  const hit = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
  // A picture has empty margins: only the painted part counts.
  const seenArt = new Map();
  const inked = img => {
    if (!img.naturalWidth) return null;
    if (!seenArt.has(img.src)) {
      const w = 120, h = Math.round((120 * img.naturalHeight) / img.naturalWidth);
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d');
      c.drawImage(img, 0, 0, w, h);
      const px = c.getImageData(0, 0, w, h).data;
      let l = w, r = 0, t = h, b = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 128) (l = Math.min(l, x)), (r = Math.max(r, x + 1)), (t = Math.min(t, y)), (b = Math.max(b, y + 1));
      seenArt.set(img.src, r ? [l / w, r / w, t / h, b / h] : null);
    }
    const p = seenArt.get(img.src), q = img.getBoundingClientRect();
    return p && { left: q.left + q.width * p[0], right: q.left + q.width * p[1], top: q.top + q.height * p[2], bottom: q.top + q.height * p[3], width: q.width };
  };
  press('Home');
  for (let last = ''; ; press('ArrowRight')) {
    await settle();
    if (name() === last) break;
    last = name();
    seen++;
    const edge = box.getBoundingClientRect();
    for (const rider of box.querySelectorAll('[class*=_rider]')) {
      // The drawn shapes, not the frame around them: hats and ears count.
      const parts = [...rider.querySelectorAll('img')].map(inked).filter(r => r && r.width);
      const head = { left: Math.min(...parts.map(r => r.left)), right: Math.max(...parts.map(r => r.right)), top: Math.min(...parts.map(r => r.top)), bottom: Math.max(...parts.map(r => r.bottom)) };
      if (head.right <= edge.left + 6 || head.left >= edge.right - 6) continue;
      const who = rider.querySelector('[data-who]').dataset.who;
      if (head.top < edge.top) bad.push(last + ': ' + who + ' cut at the top by ' + Math.round(edge.top - head.top) + 'px');
      const side = Math.max(edge.left - head.left, head.right - edge.right);
      if (side > 8) bad.push(last + ': ' + who + ' cut at the side by ' + Math.round(side) + 'px');
      for (const c of cover) if (c.offsetParent && hit(head, c.getBoundingClientRect())) bad.push(last + ': ' + who + ' under ' + (c.className || c.tagName));
    }
    const small = box.querySelector('[class*=_column][data-centre=true] small').getBoundingClientRect();
    const badges = document.querySelector('[class*=badges]:has(ul)');
    if (badges && hit(small, badges.getBoundingClientRect())) bad.push(last + ': the text of the column is under the badges');
  }
  return seen > 1 ? bad : ['only ' + seen + ' column was looked at'];
})()`;

let failed = 0;
try {
  for (const [width, height] of SIZES) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 768 });
    await send('Page.navigate', { url });
    await sleep(2000);
    const bad = await run(LOOK);
    failed += bad.length;
    console.log(`${width}x${height}: ${bad.length ? `\n  ${bad.join('\n  ')}` : 'every head whole'}`);
  }
} finally {
  await send('Browser.close').catch(() => proc.kill());
}
process.exit(failed ? 1 : 0);
