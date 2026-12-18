/*
 * Produit docs/manuel-toolbox-fr.pdf à partir de sources/manuel/manuel-fr.html.
 * Les captures d'écran sont refaites à chaque fois, sur les pages de ce dépôt (exemples fictifs uniquement).
 * Prérequis : Google Chrome installé et le module playwright-core (npm install --no-save playwright-core).
 * Usage : node sources/manuel/generer-manuel.js
 */
"use strict";
const fs = require("fs"), path = require("path"), os = require("os");
const { chromium } = require("playwright-core");
const RACINE = path.join(__dirname, "..", ".."), SORTIE = path.join(RACINE, "docs", "manuel-toolbox-fr.pdf");
const url = x => "file:///" + RACINE.replace(/\\/g, "/") + "/" + x;
const version = require(path.join(RACINE, "package.json")).version;

// petit dictionnaire fictif avec des erreurs, pour montrer le contrôle
const DEMO = {
  "Parameters.csv": "key;value\nSERVICE;DEMO_DBMS\nDATABASE;DEMO\n",
  "Schemas.csv": "schema;name_fr;name_nl;description_fr;description_nl\nSALES;Ventes;Verkoop;Commandes des clients.;Bestellingen van klanten.\n",
  "Tables.csv": "schema;table;name_fr;name_nl;description_fr;description_nl\nSALES;CUSTOMER;Client;Klant;Personne ou société qui commande.;Persoon of bedrijf dat bestelt.\nSALES;ORDER_LINE;Ligne de commande;;Un article commandé.;\nSALE;INVOICE;Facture;Factuur;;\n",
  "Columns.csv": "schema;table;column;data_type;length;primary_key;required;name_fr;name_nl\nSALES;CUSTOMER;CUSTOMER_ID;BIGINT;;Y;Y;Numéro du client;Klantnummer\nSALES;CUSTOMER;LAST NAME;VARCHAR;;N;Y;Nom;Naam\nSALES;ORDER_LINE;AMOUNT;DECIMAL;10,2;N;Y;Montant;Bedrag\n"
};

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "manuel-"));
  for (const [n, t] of Object.entries(DEMO)) fs.writeFileSync(path.join(tmp, n), t);
  const b = await chromium.launch({ channel: "chrome" });
  const cx = await b.newContext({ viewport: { width: 1360, height: 820 }, deviceScaleFactor: 1.5, locale: "fr-BE" }), p = await cx.newPage();
  const images = {};
  const cap = async (n, clip) => { await p.waitForTimeout(900); images[n] = "data:image/jpeg;base64," + (await p.screenshot(Object.assign({ type: "jpeg", quality: 82 }, clip ? { clip } : {}))).toString("base64"); console.log("capture", n); };

  await p.goto(url("index.html?lang=fr")); await cap("accueil");
  await p.mouse.click(5, 500); await p.evaluate(() => window.ToolboxMaj.proposer(() => {}, "1.5.4")); await p.waitForTimeout(400);
  const r = await p.locator("#majBandeau").boundingBox(); await cap("bandeau", { x: r.x - 20, y: r.y - 16, width: r.width + 40, height: r.height + 32 });

  await p.goto(url("outils/ontologie/index.html?lang=fr&exemple=bibliotheque")); await p.waitForTimeout(2500);
  await p.click("text=Circulation >> nth=0"); await p.waitForTimeout(400);
  await p.locator("body").getByText("Prêt", { exact: true }).first().click(); await cap("onto-detail");
  await p.goto(url("outils/ontologie/index.html?lang=fr&exemple=bibliotheque")); await p.waitForTimeout(2500);
  await p.click("#btnChemin"); await p.fill("#chDe", "Membre"); await p.fill("#chVers", "Document"); await p.click("#chLancer"); await p.waitForTimeout(1200); await cap("onto-chemin");

  await p.goto(url("outils/catalogue/index.html?lang=fr&exemple=bibliotheque")); await p.waitForTimeout(2000); await cap("cat-exemple");
  await p.getByText("Prêt", { exact: true }).first().click(); await cap("cat-fiche");

  await p.goto(url("outils/convertisseur-om/index.html?lang=fr&exemple=bibliotheque")); await p.waitForTimeout(2000); await cap("dico-exemple");
  await p.getByText("LOAN", { exact: true }).first().click(); await cap("dico-table");
  await p.click("#tabOM"); await cap("dico-om");
  await p.goto(url("outils/convertisseur-om/index.html?lang=fr")); await p.waitForTimeout(800);
  await p.locator("input[type=file]").first().setInputFiles(Object.keys(DEMO).map(n => path.join(tmp, n))); await p.waitForTimeout(1500);
  await p.click("#tabControle"); await cap("dico-erreurs");

  // remplissage du modèle puis impression
  const date = new Date().toLocaleDateString("fr-BE", { day: "numeric", month: "long", year: "numeric" });
  let html = fs.readFileSync(path.join(__dirname, "manuel-fr.html"), "utf8").replace(/\{\{VERSION\}\}/g, version).replace(/\{\{DATE\}\}/g, date);
  html = html.replace(/\{\{([a-z-]+)\}\}/g, (m, n) => { if (!images[n]) throw new Error("capture absente : " + n); return images[n]; });
  const fichier = path.join(tmp, "manuel.html"); fs.writeFileSync(fichier, html);
  const d = await (await b.newContext()).newPage(); await d.goto("file:///" + fichier.replace(/\\/g, "/")); await d.waitForTimeout(500);
  fs.mkdirSync(path.dirname(SORTIE), { recursive: true });
  await d.pdf({ path: SORTIE, format: "A4", printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true, headerTemplate: "<span></span>",
    footerTemplate: '<div style="width:100%;font:8px Segoe UI,sans-serif;color:#5a6678;padding:0 17mm;display:flex;justify-content:space-between"><span>Toolbox données · manuel d\'utilisation · version ' + version + '</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>' });
  await b.close(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log("écrit :", path.relative(RACINE, SORTIE), Math.round(fs.statSync(SORTIE).size / 1024), "Ko");
})().catch(e => { console.error(e); process.exit(1); });
