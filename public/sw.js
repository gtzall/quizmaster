/*
 * What was opened once opens again without internet, and what was not is told in our own words.
 * Only pages that are the same for everyone are kept: anything the server marks as private never is.
 */
const PAGES = 'qm-paginas-v1';
const FILES = 'qm-arquivos-v1';
const OFFLINE = '/offline';
const DAY = 864e5;
const MAX = { [PAGES]: 60, [FILES]: 320 };

const trim = async name => {
  const box = await caches.open(name);
  const keys = (await box.keys()).filter(r => new URL(r.url).pathname !== OFFLINE);
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX[name])).map(k => box.delete(k)));
};
const shared = res => res.ok && !res.redirected && !/private|no-store/.test(res.headers.get('cache-control') ?? '') && (res.headers.get('content-type') ?? '').includes('text/html');

/** Keeps a page with the scripts, styles and fonts it names, so it opens whole. */
async function keep(path, res) {
  if (!shared(res)) return;
  const html = await res.clone().text();
  const files = await caches.open(FILES);
  const names = [...new Set(html.match(/\/_next\/static\/[\w\-./~%[\]()]+\.(?:js|css|woff2)/g) ?? [])];
  await Promise.all(names.map(async n => (await files.match(n)) || files.add(n).catch(() => undefined)));
  const pages = await caches.open(PAGES);
  await pages.delete(path);
  await pages.put(path, res);
  await Promise.all([trim(PAGES), trim(FILES)]);
}

self.addEventListener('install', e => {
  // Nothing of ours to do with these. Going through here while this worker sleeps, what a page sends as it closes could get lost.
  if (e.addRoutes) e.waitUntil(e.addRoutes({ condition: { urlPattern: '/api/*' }, source: 'network' }).catch(() => undefined));
  e.waitUntil(fetch(OFFLINE, { cache: 'reload' }).then(r => keep(OFFLINE, r)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e =>
  e.waitUntil(
    caches
      .keys()
      .then(all => Promise.all(all.filter(n => n.startsWith('qm-') && !(n in MAX)).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  )
);

/** The site moves between pages without asking for the document, so it says which ones to keep. */
self.addEventListener('message', e => {
  const paths = Array.isArray(e.data?.keep) ? e.data.keep.filter(p => typeof p === 'string' && p.startsWith('/') && !p.startsWith('//')) : [];
  e.waitUntil(
    (async () => {
      const pages = await caches.open(PAGES);
      for (const p of paths) {
        const had = await pages.match(p);
        if (had && Date.now() - Date.parse(had.headers.get('date') ?? 0) < DAY) continue;
        await fetch(p, { credentials: 'omit' }).then(r => keep(p, r)).catch(() => undefined);
      }
    })()
  );
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/_next/static/'))
    // The name of these files changes with what is in them.
    return e.respondWith(
      caches.match(url.pathname).then(
        had =>
          had ??
          fetch(e.request).then(res => {
            if (res.ok) {
              const copy = res.clone();
              e.waitUntil(caches.open(FILES).then(c => c.put(url.pathname, copy)));
            }
            return res;
          })
      )
    );
  if (e.request.mode === 'navigate')
    e.respondWith(
      (async () => {
        const pages = await caches.open(PAGES);
        const had = await pages.match(url.pathname);
        if (had && !navigator.onLine) return had;
        const stop = new AbortController();
        const asked = fetch(e.request, { signal: stop.signal }).then(res => {
          e.waitUntil(keep(url.pathname, res.clone()));
          return res;
        });
        // A connection that only pretends to work does not hold back a page that is already here.
        const wait = had && new Promise(done => setTimeout(done, 4000, had));
        return Promise.race([asked, ...(wait ? [wait] : [])]).then(res => (res === had && stop.abort(), res)).catch(async () => had ?? (await pages.match(OFFLINE)) ?? Response.error());
      })()
    );
});
