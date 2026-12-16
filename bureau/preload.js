/* Pont minimal entre l'application de bureau et les pages : réception des fichiers ouverts depuis Windows. */
"use strict";
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("toolboxBureau", {
  prendreFichier: () => ipcRenderer.invoke("fichier-en-attente"),
  surFichier: cb => ipcRenderer.on("ouvrir-fichier", (e, f) => cb(f))
});
