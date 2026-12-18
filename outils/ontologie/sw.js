/* Service worker : met l'application en cache pour l'usage hors ligne. Changer VERSION à chaque mise en ligne. */
const PREFIXE = "visionneuse-ontologie-";
const VERSION = PREFIXE + "1.5.4";
const FICHIERS = ["./", "index.html", "manifest.webmanifest", "lib/n3.min.js", "exemples/exemple-data.js", "exemples/exemple-statbel-data.js",
  "../../images/logo-olivier-bouchez.svg", "../../assets/maj.js",
  "icones/icone.svg", "icones/icone-180.png", "icones/icone-192.png", "icones/icone-512.png", "icones/icone-masquable-512.png"];
/* Une réponse redirigée (index.html vers son dossier) ne peut pas servir à une navigation : elle est recopiée. */
async function lire(url) {
  const r = await fetch(url, { cache: "reload" });
  if (!r.ok) throw new Error(url + " : " + r.status);
  return r.redirected ? new Response(await r.blob(), { status: 200, headers: r.headers }) : r;
}
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => Promise.all(FICHIERS.map(async f => c.put(f, await lire(f))))).then(() => self.skipWaiting())); });
// ne supprimer que ses propres anciens caches : ceux de la toolbox et du site sont partagés par la même origine
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIXE) && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // réseau d'abord pour la page (mises à jour), cache d'abord pour le reste
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then(r => { if (r.ok && !r.redirected) { const c = r.clone(); caches.open(VERSION).then(x => x.put("index.html", c)); } return r; })
      .catch(() => caches.open(VERSION).then(x => x.match("index.html"))));
    return;
  }
  e.respondWith(caches.open(VERSION).then(x => x.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
