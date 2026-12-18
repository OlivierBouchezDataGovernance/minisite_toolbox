/* Pont minimal entre l'application de bureau et les pages : fichiers ouverts depuis Windows, nouvelle version des pages. */
"use strict";
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("toolboxBureau", {
  prendreFichier: () => ipcRenderer.invoke("fichier-en-attente"),
  surFichier: cb => ipcRenderer.on("ouvrir-fichier", (e, f) => cb(f)),
  surVersion: cb => { ipcRenderer.on("nouvelle-version", (e, v) => cb(v)); ipcRenderer.invoke("version-prete").then(v => { if (v) cb(v); }); },
  recharger: () => ipcRenderer.send("recharger")
});
