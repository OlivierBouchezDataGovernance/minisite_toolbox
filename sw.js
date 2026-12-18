/* Cache hors ligne de la toolbox (version web installable). Changer CACHE à chaque version. */
const CACHE = "toolbox-1.5.4";
const FICHIERS = [
 "./",
 "./a-propos/",
 "./a-propos/index.html",
 "./a-propos/catalogue/",
 "./a-propos/catalogue/index.html",
 "./assets/a-propos.css",
 "./assets/a-propos.js",
 "./assets/commun.css",
 "./assets/commun.js",
 "./assets/maj.js",
 "./assets/outils.js",
 "./catalogues/exemple-bibliotheque.js",
 "./catalogues/exemple-statbel.js",
 "./config.js",
 "./images/logo-olivier-bouchez.svg",
 "./index.html",
 "./manifest.webmanifest",
 "./outils/catalogue/",
 "./outils/catalogue/index.html",
 "./outils/convertisseur-om/",
 "./outils/convertisseur-om/convertisseur.css",
 "./outils/convertisseur-om/index.html",
 "./outils/convertisseur-om/lib/convertisseur-om.js",
 "./outils/convertisseur-om/lib/xlsx.full.min.js",
 "./outils/convertisseur-om/modeles/modeles-data.js",
 "./outils/convertisseur-om/page.js",
 "./outils/convertisseur-om/textes.js",
 "./outils/ontologie/",
 "./outils/ontologie/exemples/exemple-data.js",
 "./outils/ontologie/exemples/exemple-statbel-data.js",
 "./outils/ontologie/icones/icone-180.png",
 "./outils/ontologie/icones/icone-192.png",
 "./outils/ontologie/icones/icone-512.png",
 "./outils/ontologie/icones/icone-masquable-512.png",
 "./outils/ontologie/icones/icone.svg",
 "./outils/ontologie/index.html",
 "./outils/ontologie/lib/n3.min.js",
 "./outils/ontologie/manifest.webmanifest"
];
/* Lit un fichier sur le réseau (sans le cache du navigateur). Un hébergeur peut rediriger index.html vers son dossier :
   une réponse redirigée ne peut pas servir à une navigation, elle est donc recopiée. */
async function lire(url){
  const r = await fetch(url, { cache: "reload" });
  if (!r.ok) throw new Error(url + " : " + r.status);
  return r.redirected ? new Response(await r.blob(), { status: 200, headers: r.headers }) : r;
}
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FICHIERS.map(async f => c.put(f, await lire(f))))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("toolbox-") && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
