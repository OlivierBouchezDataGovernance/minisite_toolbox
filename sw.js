/* Cache hors ligne de la toolbox (version web installable). Changer CACHE à chaque version. */
const CACHE = "toolbox-1.0.0";
const FICHIERS = [
 "./",
 "./assets/commun.css",
 "./assets/commun.js",
 "./assets/outils.js",
 "./catalogues/exemple-bibliotheque.js",
 "./config.js",
 "./index.html",
 "./outils/catalogue/index.html",
 "./outils/ontologie/exemples/exemple-data.js",
 "./outils/ontologie/icones/icone-180.png",
 "./outils/ontologie/icones/icone-192.png",
 "./outils/ontologie/icones/icone-512.png",
 "./outils/ontologie/icones/icone-masquable-512.png",
 "./outils/ontologie/icones/icone.svg",
 "./outils/ontologie/index.html",
 "./outils/ontologie/lib/n3.min.js",
 "./outils/ontologie/manifest.webmanifest"
];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("toolbox-") && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
