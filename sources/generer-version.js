/*
 * Paquet des pages pour l'application Windows.
 * pages.json   : tous les fichiers publiés (texte tel quel, binaires en base64) et leur empreinte SHA-256.
 * version.json : petit fichier lu en premier : version, empreinte et taille de pages.json.
 * Un seul fichier JSON, car l'hébergeur peut modifier les pages HTML qu'il sert (script ajouté), pas le JSON.
 * Usage : node sources/generer-version.js            (écrit les deux fichiers)
 *         node sources/generer-version.js --verifier (échoue s'ils ne sont pas à jour)
 * « application » : version minimale de l'application Windows capable d'afficher ces pages.
 */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const RACINE = path.join(__dirname, ".."), APPLICATION = "1.5.3";
const PUBLIES = ["index.html", "config.js", "manifest.webmanifest", "a-propos", "assets", "outils", "catalogues", "images"];
const TEXTE = /\.(html|js|css|json|svg|webmanifest|txt|md|csv|ttl)$/i;
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const fichiers = {};
function parcourir(rel) {
  const p = path.join(RACINE, rel);
  if (fs.statSync(p).isDirectory()) { for (const n of fs.readdirSync(p).sort()) if (!n.startsWith(".")) parcourir(rel + "/" + n); return; }
  const b = fs.readFileSync(p), t = TEXTE.test(rel) && b.toString("utf8");
  fichiers[rel] = Object.assign({ sha256: sha(b) }, t !== false && Buffer.from(t, "utf8").equals(b) ? { texte: t } : { base64: b.toString("base64") });
}
for (const f of PUBLIES) parcourir(f);
const version = require(path.join(RACINE, "package.json")).version;
const pages = Buffer.from(JSON.stringify({ version, fichiers }) + "\n", "utf8");
const info = Buffer.from(JSON.stringify({ version, application: APPLICATION, pages: "pages.json", sha256: sha(pages), octets: pages.length }, null, 1) + "\n", "utf8");
const lire = f => fs.existsSync(path.join(RACINE, f)) ? fs.readFileSync(path.join(RACINE, f)) : Buffer.alloc(0);
if (process.argv.includes("--verifier")) {
  const ok = lire("pages.json").equals(pages) && lire("version.json").equals(info);
  console.log(ok ? "pages.json et version.json à jour (" + Object.keys(fichiers).length + " fichiers)" : "pages.json ou version.json n'est pas à jour : lancer node sources/generer-version.js");
  process.exit(ok ? 0 : 1);
}
fs.writeFileSync(path.join(RACINE, "pages.json"), pages);
fs.writeFileSync(path.join(RACINE, "version.json"), info);
console.log("version " + version + " : " + Object.keys(fichiers).length + " fichiers, pages.json " + Math.round(pages.length / 1024) + " Ko");
