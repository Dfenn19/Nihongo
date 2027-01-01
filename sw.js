// Offline support. CACHE changes with every release; audio and fonts live in their own caches that updates never clear.
const CACHE = "jp-practice-l1s43";
const AUDIO = "nihongo-audio-v1", FONTS = "nihongo-fonts-v1";
const SHELL = ["./", "index.html", "core.js", "lessons.js", "kanji.js", "speak.js", "convo.js", "insights.js", "drills.js", "explain.js", "mine.js", "fold.js", "whys.json", "quick.json", "readings.json", "lessons.json", "n4.json", "listening.json", "voices/index.json", "grammar.json", "verbs.json", "phrases.json", "n5.json", "exam5.json", "exam4.json", "counters.json", "speak.json", "kanji.json", "audio/index.json", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable.png", "apple-touch-icon.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, {cache: "reload"})).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys(), audio = await caches.open(AUDIO);
    for (const k of keys) {
      if (!k.startsWith("jp-practice-") || k === CACHE) continue;
      // Move any recordings saved by older versions into the permanent audio cache before clearing the old one.
      const old = await caches.open(k);
      for (const req of await old.keys()) if (/\/audio\/[0-9a-f]{8}\.mp3$/.test(req.url) && !(await audio.match(req))) { const r = await old.match(req); if (r && r.status === 200) await audio.put(req, r); }
      await caches.delete(k);
    }
    await self.clients.claim();
  })());
});
// Network first, but give up after a few seconds so bad Wi-Fi falls back to the saved copy quickly.
function timed(req, ms) {
  return new Promise((res, rej) => { const t = setTimeout(() => rej(new Error("timeout")), ms); fetch(req, {cache: "no-store"}).then(r => { clearTimeout(t); res(r); }, err => { clearTimeout(t); rej(err); }); });
}
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (/\/audio\/[0-9a-f]{8}\.mp3$/.test(url.pathname)) {
      // Recordings never change (their names are content hashes), so the saved copy always wins.
      e.respondWith(caches.open(AUDIO).then(c => c.match(url.href).then(hit => hit || fetch(url.href).then(r => { if (r.status === 200) c.put(url.href, r.clone()); return r; }))));
      return;
    }
    e.respondWith(timed(req, 3500).then(r => {
      if (r.ok && r.status === 200) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); return r; }
      return caches.match(req, {ignoreSearch: true}).then(h => h || r);
    }).catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || (req.mode === "navigate" ? caches.match("index.html") : Response.error()))));
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open(FONTS).then(c => c.match(req).then(r => r || fetch(req).then(n => { if (n.ok || n.type === "opaque") c.put(req, n.clone()); return n; }))));
  }
});
