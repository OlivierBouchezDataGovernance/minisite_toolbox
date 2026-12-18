/*
 * Toolbox données — application de bureau (Electron).
 * Ouvre le minisite dans une fenêtre, sans navigateur ni serveur.
 * Fichiers .ttl/.owl/.rdf/.nt/.trig/.n3 → visionneuse d'ontologie ; .csv → visionneuse de catalogue.
 * Mise à jour des pages : au démarrage puis toutes les 6 heures, l'application lit version.json sur le site.
 * Si une version plus récente existe, elle télécharge pages.json (toutes les pages en un fichier), vérifie les
 * empreintes SHA-256, l'écrit dans son dossier de données, puis la page se recharge (voir assets/maj.js).
 * Sans Internet, rien ne change.
 */
"use strict";
const { app, BrowserWindow, Menu, dialog, ipcMain, shell, net } = require("electron");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const RACINE_INSTALLEE = path.join(__dirname, "..");
const SITE = "https://olivier-bouchez.com/outils/toolbox/";
const DOSSIER_MAJ = () => path.join(app.getPath("userData"), "pages");
let RACINE = RACINE_INSTALLEE, versionPages = null, versionPrete = null, dernierFichier = null;
const PAGES = {
  accueil: "index.html",
  ontologie: "outils/ontologie/index.html",
  catalogue: "outils/catalogue/index.html",
  dictionnaire: "outils/convertisseur-om/index.html",
  apropos: "a-propos/index.html",
  aproposCatalogue: "a-propos/catalogue/index.html"
};
const EXT_ONTOLOGIE = [".ttl", ".owl", ".rdf", ".nt", ".trig", ".n3"];
const EXT_CATALOGUE = [".csv", ".tsv", ".txt"];

// tests uniquement : dossier de données séparé, pour ne pas toucher l'installation de l'utilisateur
if (process.env.TOOLBOX_DONNEES) app.setPath("userData", process.env.TOOLBOX_DONNEES);

let fenetre = null;
let fichierEnAttente = null;   // {nom, data} remis à la page qui le demande
let ouvertureDemarrage = null; // chemin reçu au lancement

function outilPour(chemin) {
  const ext = path.extname(chemin).toLowerCase();
  if (EXT_ONTOLOGIE.includes(ext)) return "ontologie";
  if (EXT_CATALOGUE.includes(ext)) return "catalogue";
  return null;
}

function cheminDansArgs(argv) {
  // le premier argument qui est un fichier existant reconnu (double-clic dans l'Explorateur, « Ouvrir avec »)
  for (const a of argv.slice(1)) {
    if (!a || a.startsWith("-")) continue;
    try { if (fs.statSync(a).isFile() && outilPour(a)) return a; } catch (e) {}
  }
  return null;
}

function pageCourante() {
  if (!fenetre) return null;
  const u = decodeURIComponent(fenetre.webContents.getURL()).replace(/\\/g, "/");
  // le chemin le plus long d'abord : toutes les pages finissent par index.html
  for (const [k, p] of Object.entries(PAGES).sort((x, y) => y[1].length - x[1].length)) if (u.split(/[?#]/)[0].endsWith("/" + p)) return k;
  return null;
}

function allerA(outil, garderFichier) {
  if (!garderFichier) dernierFichier = null;
  if (fenetre) fenetre.loadFile(path.join(RACINE, PAGES[outil]));
}

/* ---------- Mise à jour des pages ---------- */
function comparer(a, b) {
  const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number);
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}
const VERSION_OK = /^\d+\.\d+\.\d+$/;
function versionsTelechargees() {
  try {
    return fs.readdirSync(DOSSIER_MAJ()).filter(v => VERSION_OK.test(v) && fs.existsSync(path.join(DOSSIER_MAJ(), v, ".complet")));
  } catch (e) { return []; }
}
/* Au démarrage : la version la plus récente entre celle installée et celles déjà téléchargées. */
function choisirRacine() {
  versionPages = app.getVersion(); RACINE = RACINE_INSTALLEE;
  for (const v of versionsTelechargees()) if (comparer(v, versionPages) > 0) { versionPages = v; RACINE = path.join(DOSSIER_MAJ(), v); }
  // les autres versions téléchargées ne servent plus
  for (const v of fs.existsSync(DOSSIER_MAJ()) ? fs.readdirSync(DOSSIER_MAJ()) : [])
    if (v !== versionPages) try { fs.rmSync(path.join(DOSSIER_MAJ(), v), { recursive: true, force: true }); } catch (e) {}
}
function cheminSur(f) {
  return typeof f === "string" && /^[A-Za-z0-9][A-Za-z0-9._\/-]*$/.test(f) && !f.split("/").some(x => x === ".." || x === "");
}
async function lireEnLigne(url) {
  const r = await net.fetch(url, { cache: "no-store", signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(url + " : " + r.status);
  return Buffer.from(await r.arrayBuffer());
}
let verificationEnCours = false;
async function verifierMiseAJour() {
  if (verificationEnCours) return "occupe";
  if (!app.isPackaged && !process.env.TOOLBOX_MAJ) return "dev";
  verificationEnCours = true;
  const site = process.env.TOOLBOX_MAJ && /^(https:|http:\/\/(localhost|127\.0\.0\.1)[:/])/.test(process.env.TOOLBOX_MAJ) ? process.env.TOOLBOX_MAJ : SITE;
  try {
    const m = JSON.parse((await lireEnLigne(site + "version.json?t=" + Date.now())).toString("utf8"));
    const cible = versionPrete || versionPages;
    if (!VERSION_OK.test(m.version) || comparer(m.version, cible) <= 0) return "a-jour";
    if (m.application && comparer(m.application, app.getVersion()) > 0) return "installateur:" + m.version; // il faut un nouvel installateur
    if (!/^[0-9a-f]{64}$/.test(m.sha256) || !cheminSur(m.pages)) throw new Error("version.json invalide");
    const brut = await lireEnLigne(site + m.pages + "?v=" + m.version);
    if (crypto.createHash("sha256").update(brut).digest("hex") !== m.sha256) throw new Error("empreinte différente : " + m.pages);
    const paquet = JSON.parse(brut.toString("utf8")), fichiers = Object.entries(paquet.fichiers || {});
    if (paquet.version !== m.version || !fichiers.length || !fichiers.every(([f, x]) => cheminSur(f) && /^[0-9a-f]{64}$/.test(x.sha256))) throw new Error("pages.json invalide");
    const fin = path.join(DOSSIER_MAJ(), m.version), tmp = fin + ".tmp";
    fs.rmSync(tmp, { recursive: true, force: true });
    for (const [f, x] of fichiers) {
      const d = typeof x.texte === "string" ? Buffer.from(x.texte, "utf8") : Buffer.from(x.base64 || "", "base64");
      if (crypto.createHash("sha256").update(d).digest("hex") !== x.sha256) throw new Error("empreinte différente : " + f);
      fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true });
      fs.writeFileSync(path.join(tmp, f), d);
    }
    fs.writeFileSync(path.join(tmp, ".complet"), m.version);
    fs.rmSync(fin, { recursive: true, force: true });
    fs.renameSync(tmp, fin);
    versionPrete = m.version;
    if (fenetre) fenetre.webContents.send("nouvelle-version", m.version);
    return "telechargee:" + m.version;
  } catch (e) {
    console.log("Mise à jour non faite :", e.message);
    return "erreur:" + e.message;
  } finally { verificationEnCours = false; }
}
function passerALaNouvelleVersion() {
  if (!versionPrete) return;
  const page = pageCourante() || "accueil";
  versionPages = versionPrete; versionPrete = null; RACINE = path.join(DOSSIER_MAJ(), versionPages);
  if (dernierFichier && dernierFichier.outil === page) fichierEnAttente = dernierFichier.f; // le fichier ouvert depuis Windows est rouvert
  allerA(page, true);
}

function ouvrirFichier(chemin) {
  const outil = outilPour(chemin);
  if (!outil) { dialog.showErrorBox("Toolbox données", "Type de fichier non pris en charge : " + path.basename(chemin)); return; }
  let data;
  try { data = fs.readFileSync(chemin); } catch (e) { dialog.showErrorBox("Toolbox données", "Lecture impossible : " + e.message); return; }
  const f = { nom: path.basename(chemin), data: new Uint8Array(data) };
  dernierFichier = { outil, f };
  app.addRecentDocument(chemin);
  if (pageCourante() === outil && !fenetre.webContents.isLoading()) fenetre.webContents.send("ouvrir-fichier", f);
  else { fichierEnAttente = f; allerA(outil, true); }
  if (fenetre.isMinimized()) fenetre.restore();
  fenetre.focus();
}

async function dialogueOuvrir(filtre) {
  const filtres = {
    tous: [{ name: "Ontologies et catalogues", extensions: ["ttl", "owl", "rdf", "nt", "trig", "n3", "csv", "tsv", "txt"] }],
    ontologie: [{ name: "Ontologie RDF (Turtle, RDF/XML, N-Triples, TriG)", extensions: ["ttl", "owl", "rdf", "nt", "trig", "n3"] }],
    catalogue: [{ name: "Catalogue CSV", extensions: ["csv", "tsv", "txt"] }]
  };
  const r = await dialog.showOpenDialog(fenetre, { properties: ["openFile"], filters: filtres[filtre] || filtres.tous });
  if (!r.canceled && r.filePaths[0]) ouvrirFichier(r.filePaths[0]);
}

function construireMenu() {
  const modele = [
    { label: "&Fichier", submenu: [
      { label: "Ouvrir…", accelerator: "CmdOrCtrl+O", click: () => dialogueOuvrir("tous") },
      { label: "Ouvrir une ontologie (TTL, OWL)…", click: () => dialogueOuvrir("ontologie") },
      { label: "Ouvrir un catalogue (CSV)…", click: () => dialogueOuvrir("catalogue") },
      { type: "separator" },
      { label: "Accueil", accelerator: "Alt+Home", click: () => allerA("accueil") },
      { type: "separator" },
      { role: "quit", label: "Quitter" }
    ] },
    { label: "&Édition", submenu: [
      { role: "undo", label: "Annuler" }, { role: "redo", label: "Rétablir" }, { type: "separator" },
      { role: "cut", label: "Couper" }, { role: "copy", label: "Copier" }, { role: "paste", label: "Coller" }, { role: "selectAll", label: "Tout sélectionner" }
    ] },
    { label: "&Affichage", submenu: [
      { label: "Visionneuse d'ontologie", click: () => allerA("ontologie") },
      { label: "Visionneuse de catalogue", click: () => allerA("catalogue") },
      { label: "Dictionnaire de données → OpenMetadata", click: () => allerA("dictionnaire") },
      { type: "separator" },
      { role: "reload", label: "Recharger" },
      { role: "resetZoom", label: "Taille réelle" }, { role: "zoomIn", label: "Zoom avant" }, { role: "zoomOut", label: "Zoom arrière" },
      { role: "togglefullscreen", label: "Plein écran" },
      { type: "separator" },
      { role: "toggleDevTools", label: "Outils de développement" }
    ] },
    { label: "&Aide", submenu: [
      { label: "La visionneuse d'ontologie et sa licence", click: () => allerA("apropos") },
      { label: "La visionneuse de catalogue et sa licence", click: () => allerA("aproposCatalogue") },
      { label: "Manuel d'utilisation (PDF)", click: () => shell.openExternal(SITE + "docs/manuel-toolbox-fr.pdf") },
      { label: "Rechercher une mise à jour", click: async () => {
          const r = await verifierMiseAJour(), [k, d] = r.split(/:(.*)/s);
          const m = { "a-jour": "La toolbox est à jour (pages " + versionPages + ").", telechargee: "La version " + d + " est téléchargée. Choisissez « Recharger » dans le bandeau.",
            installateur: "La version " + d + " demande un nouvel installateur : voir la page d'accueil de la toolbox sur olivier-bouchez.com.",
            erreur: "Vérification impossible (pas de connexion ?).\n" + d, occupe: "Vérification déjà en cours.", dev: "Mise à jour désactivée en mode développement." }[k];
          dialog.showMessageBox(fenetre, { type: "info", title: "Mise à jour", message: m });
        } },
      { label: "À propos", click: () => dialog.showMessageBox(fenetre, {
          type: "info", title: "À propos", message: "Toolbox données " + app.getVersion() + (versionPages && versionPages !== app.getVersion() ? " (pages " + versionPages + ")" : ""),
          detail: "Visionneuse d'ontologie, visionneuse de catalogue et dictionnaire de données vers OpenMetadata, hors ligne.\n"
            + "Les pages se mettent à jour depuis olivier-bouchez.com quand une nouvelle version est publiée.\n"
            + "Outils fournis par olivier-bouchez.com, libres d'utilisation, tels quels, sans support ni maintenance planifiée.\n"
            + "Les fichiers ouverts restent sur ce poste.\n\nLogiciel libre, licence MIT. Bibliothèque N3.js (licence MIT). Electron " + process.versions.electron + "." }) }
    ] }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(modele));
}

function creerFenetre() {
  fenetre = new BrowserWindow({
    width: 1400, height: 900, minWidth: 900, minHeight: 600,
    title: "Toolbox données",
    icon: path.join(__dirname, "icone.png"),
    backgroundColor: "#f3f5f8",
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
  });
  // liens externes (http/https/mailto) : navigateur par défaut ; aucune autre fenêtre
  fenetre.webContents.setWindowOpenHandler(({ url }) => {
    if (/^(https?:|mailto:)/i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  fenetre.webContents.on("will-navigate", (e, url) => {
    if (/^(https?:|mailto:)/i.test(url)) { e.preventDefault(); shell.openExternal(url); }
  });
  if (ouvertureDemarrage) { const c = ouvertureDemarrage; ouvertureDemarrage = null; allerA("accueil"); ouvrirFichier(c); }
  else allerA("accueil");
}

ipcMain.handle("fichier-en-attente", () => { const f = fichierEnAttente; fichierEnAttente = null; return f; });
ipcMain.handle("version-prete", () => versionPrete);
ipcMain.on("recharger", () => passerALaNouvelleVersion());

// une seule fenêtre : un second lancement (double-clic sur un autre fichier) est transmis à la première
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", (e, argv) => {
    const c = cheminDansArgs(argv);
    if (c) ouvrirFichier(c);
    else if (fenetre) { if (fenetre.isMinimized()) fenetre.restore(); fenetre.focus(); }
  });
  app.on("open-file", (e, chemin) => { e.preventDefault(); if (fenetre) ouvrirFichier(chemin); else ouvertureDemarrage = chemin; }); // macOS
  ouvertureDemarrage = cheminDansArgs(process.argv);
  app.whenReady().then(() => {
    choisirRacine(); construireMenu(); creerFenetre();
    setTimeout(verifierMiseAJour, 5000);
    setInterval(verifierMiseAJour, 6 * 60 * 60 * 1000);
  });
  app.on("window-all-closed", () => app.quit());
}
