/*
 * Produit docs/manuel-toolbox-<langue>.pdf (fr, nl, en, de) à partir de sources/manuel/manuel-<langue>.html et manuel.css.
 * Les captures d'écran sont refaites à chaque fois, dans la langue du manuel, sur les pages de ce dépôt (exemples fictifs uniquement).
 * Prérequis : Google Chrome installé et le module playwright-core (npm install --no-save playwright-core).
 * Usage : node sources/manuel/generer-manuel.js [fr nl en de]   (sans argument : les quatre langues)
 */
"use strict";
const fs = require("fs"), path = require("path"), os = require("os");
const { chromium } = require("playwright-core");
const RACINE = path.join(__dirname, "..", "..");
const url = x => "file:///" + RACINE.replace(/\\/g, "/") + "/" + x;
const version = require(path.join(RACINE, "package.json")).version;
// version de l'installateur publié (peut être plus ancienne que celle des pages)
const installateur = (fs.readFileSync(path.join(RACINE, "config.js"), "utf8").match(/installateur[\s\S]*?version:\s*"([^"]+)"/) || [])[1];
if (!installateur) throw new Error("version de l'installateur introuvable dans config.js");
const CSS = fs.readFileSync(path.join(__dirname, "manuel.css"), "utf8");

// textes propres à chaque langue : libellés de l'exemple à cliquer, format de date, pied de page
const LANGUES = {
  fr: { locale: "fr-BE", domaine: "Circulation", entite: "Prêt", de: "Membre", vers: "Document", terme: "Prêt", pied: "Toolbox données · manuel d'utilisation · version " },
  nl: { locale: "nl-BE", domaine: "Circulatie", entite: "Uitlening", de: "Lid", vers: "Document", terme: "Uitlening", pied: "Datatoolbox · gebruikershandleiding · versie " },
  en: { locale: "en-GB", domaine: "Circulation", entite: "Loan", de: "Member", vers: "Document", terme: "Loan", pied: "Data toolbox · user guide · version " },
  de: { locale: "de-BE", domaine: "Ausleihe", entite: "Ausleihe", de: "Mitglied", vers: "Dokument", terme: "Ausleihe", pied: "Daten-Toolbox · Benutzerhandbuch · Version " }
};

// petit dictionnaire fictif avec des erreurs, pour montrer le contrôle
const DEMO = {
  "Parameters.csv": "key;value\nSERVICE;DEMO_DBMS\nDATABASE;DEMO\n",
  "Schemas.csv": "schema;name_fr;name_nl;description_fr;description_nl\nSALES;Ventes;Verkoop;Commandes des clients.;Bestellingen van klanten.\n",
  "Tables.csv": "schema;table;name_fr;name_nl;description_fr;description_nl\nSALES;CUSTOMER;Client;Klant;Personne ou société qui commande.;Persoon of bedrijf dat bestelt.\nSALES;ORDER_LINE;Ligne de commande;;Un article commandé.;\nSALE;INVOICE;Facture;Factuur;;\n",
  "Columns.csv": "schema;table;column;data_type;length;primary_key;required;name_fr;name_nl\nSALES;CUSTOMER;CUSTOMER_ID;BIGINT;;Y;Y;Numéro du client;Klantnummer\nSALES;CUSTOMER;LAST NAME;VARCHAR;;N;Y;Nom;Naam\nSALES;ORDER_LINE;AMOUNT;DECIMAL;10,2;N;Y;Montant;Bedrag\n"
};

async function manuel(b, tmp, lg) {
  const L = LANGUES[lg], q = "?lang=" + lg;
  const cx = await b.newContext({ viewport: { width: 1360, height: 820 }, deviceScaleFactor: 1.5, locale: L.locale }), p = await cx.newPage();
  const images = {};
  const cap = async (n, clip) => { await p.waitForTimeout(900); images[n] = "data:image/jpeg;base64," + (await p.screenshot(Object.assign({ type: "jpeg", quality: 82 }, clip ? { clip } : {}))).toString("base64"); };
  const texte = t => p.locator("body").getByText(t, { exact: true });

  await p.goto(url("index.html" + q)); await cap("accueil");
  await p.mouse.click(5, 500); await p.evaluate(() => window.ToolboxMaj.proposer(() => {}, "1.5.4")); await p.waitForTimeout(400);
  const r = await p.locator("#majBandeau").boundingBox(); await cap("bandeau", { x: r.x - 20, y: r.y - 16, width: r.width + 40, height: r.height + 32 });

  await p.goto(url("outils/ontologie/index.html" + q + "&exemple=bibliotheque")); await p.waitForTimeout(2500);
  await texte(L.domaine).first().click(); await p.waitForTimeout(400);
  // en allemand, le domaine et l'entité portent le même nom : l'entité est la deuxième occurrence
  await (L.domaine === L.entite ? texte(L.entite).nth(1) : texte(L.entite).first()).click(); await cap("onto-detail");
  await p.goto(url("outils/ontologie/index.html" + q + "&exemple=bibliotheque")); await p.waitForTimeout(2500);
  await p.click("#btnChemin"); await p.fill("#chDe", L.de); await p.fill("#chVers", L.vers); await p.click("#chLancer"); await p.waitForTimeout(1200); await cap("onto-chemin");

  await p.goto(url("outils/catalogue/index.html" + q + "&exemple=bibliotheque")); await p.waitForTimeout(2000); await cap("cat-exemple");
  await texte(L.terme).first().click(); await cap("cat-fiche");

  await p.goto(url("outils/convertisseur-om/index.html" + q + "&exemple=bibliotheque")); await p.waitForTimeout(2000); await cap("dico-exemple");
  await texte("LOAN").first().click(); await cap("dico-table");
  await p.click("#tabOM"); await cap("dico-om");
  await p.goto(url("outils/convertisseur-om/index.html" + q)); await p.waitForTimeout(800);
  await p.locator("input[type=file]").first().setInputFiles(Object.keys(DEMO).map(n => path.join(tmp, n))); await p.waitForTimeout(1500);
  await p.click("#tabControle"); await cap("dico-erreurs");
  await cx.close();

  // remplissage du modèle puis impression
  const date = new Date().toLocaleDateString(L.locale, { day: "numeric", month: "long", year: "numeric" });
  let html = fs.readFileSync(path.join(__dirname, "manuel-" + lg + ".html"), "utf8").replace("{{CSS}}", CSS).replace(/\{\{INSTALLATEUR\}\}/g, installateur).replace(/\{\{VERSION\}\}/g, version).replace(/\{\{DATE\}\}/g, date);
  html = html.replace(/\{\{([a-z-]+)\}\}/g, (m, n) => { if (!images[n]) throw new Error(lg + " : capture absente : " + n); return images[n]; });
  const fichier = path.join(tmp, "manuel-" + lg + ".html"); fs.writeFileSync(fichier, html);
  const cd = await b.newContext(), d = await cd.newPage(); await d.goto("file:///" + fichier.replace(/\\/g, "/")); await d.waitForTimeout(500);
  const sortie = path.join(RACINE, "docs", "manuel-toolbox-" + lg + ".pdf");
  fs.mkdirSync(path.dirname(sortie), { recursive: true });
  const pied = (L.pied + version).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  await d.pdf({ path: sortie, format: "A4", printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true, headerTemplate: "<span></span>",
    footerTemplate: '<div style="width:100%;font:8px Segoe UI,sans-serif;color:#5a6678;padding:0 17mm;display:flex;justify-content:space-between"><span>' + pied + '</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>' });
  await cd.close();
  console.log("écrit :", path.relative(RACINE, sortie), Math.round(fs.statSync(sortie).size / 1024), "Ko");
}

(async () => {
  const langues = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(LANGUES);
  for (const lg of langues) if (!LANGUES[lg]) throw new Error("langue inconnue : " + lg);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "manuel-"));
  for (const [n, t] of Object.entries(DEMO)) fs.writeFileSync(path.join(tmp, n), t);
  const b = await chromium.launch({ channel: "chrome" });
  try { for (const lg of langues) await manuel(b, tmp, lg); }
  finally { await b.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
