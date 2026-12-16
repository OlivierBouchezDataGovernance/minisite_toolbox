/*
 * Toolbox données — application de bureau (Electron).
 * Ouvre le minisite dans une fenêtre, sans navigateur ni serveur.
 * Fichiers .ttl/.owl/.rdf/.nt/.trig/.n3 → visionneuse d'ontologie ; .csv → visionneuse de catalogue.
 */
"use strict";
const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require("electron");
const path = require("path");
const fs = require("fs");

const RACINE = path.join(__dirname, "..");
const PAGES = {
  accueil: "index.html",
  ontologie: "outils/ontologie/index.html",
  catalogue: "outils/catalogue/index.html",
  apropos: "a-propos/index.html",
  aproposCatalogue: "a-propos/catalogue/index.html"
};
const EXT_ONTOLOGIE = [".ttl", ".owl", ".rdf", ".nt", ".trig", ".n3"];
const EXT_CATALOGUE = [".csv", ".tsv", ".txt"];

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
  for (const [k, p] of Object.entries(PAGES)) if (u.split("?")[0].endsWith("/" + p)) return k;
  return null;
}

function allerA(outil) {
  if (fenetre) fenetre.loadFile(path.join(RACINE, PAGES[outil]));
}

function ouvrirFichier(chemin) {
  const outil = outilPour(chemin);
  if (!outil) { dialog.showErrorBox("Toolbox données", "Type de fichier non pris en charge : " + path.basename(chemin)); return; }
  let data;
  try { data = fs.readFileSync(chemin); } catch (e) { dialog.showErrorBox("Toolbox données", "Lecture impossible : " + e.message); return; }
  const f = { nom: path.basename(chemin), data: new Uint8Array(data) };
  app.addRecentDocument(chemin);
  if (pageCourante() === outil && !fenetre.webContents.isLoading()) fenetre.webContents.send("ouvrir-fichier", f);
  else { fichierEnAttente = f; allerA(outil); }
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
      { label: "À propos", click: () => dialog.showMessageBox(fenetre, {
          type: "info", title: "À propos", message: "Toolbox données " + app.getVersion(),
          detail: "Visionneuse d'ontologie (TTL) et visionneuse de catalogue OpenMetadata (CSV), hors ligne.\n"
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
  app.whenReady().then(() => { construireMenu(); creerFenetre(); });
  app.on("window-all-closed", () => app.quit());
}
