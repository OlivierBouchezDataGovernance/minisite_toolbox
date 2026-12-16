/* Affichage commun aux pages « À propos » des deux visionneuses (après commun.js). */
(function(){
"use strict";
const lien = (url, texte) => '<a href="' + url + '" target="_blank" rel="noopener">' + texte + "</a>";
const COMMUN = {
  FR:{eyebrow:"Logiciel libre et open source", ouvrir:"Ouvrir la visionneuse", code:"Code source sur GitHub"},
  NL:{eyebrow:"Vrije en opensourcesoftware", ouvrir:"De viewer openen", code:"Broncode op GitHub"},
  EN:{eyebrow:"Free and open-source software", ouvrir:"Open the viewer", code:"Source code on GitHub"},
  DE:{eyebrow:"Freie Open-Source-Software", ouvrir:"Viewer öffnen", code:"Quellcode auf GitHub"}
};
window.APropos = {
  lien, SITE: lien("https://olivier-bouchez.com/", "olivier-bouchez.com"),
  /* textes : par langue ; outil et autre : chemins depuis la racine de la toolbox */
  afficher(textes, outil, autre){
    Boite.onUi(() => {
      const t = Object.assign({}, COMMUN[Boite.ui] || COMMUN.FR, textes[Boite.ui] || textes.FR), id = x => document.getElementById(x);
      document.title = t.h + " — Olivier Bouchez";
      for (const k of ["eyebrow", "h", "lead", "ouvrir", "code", "autre"]) id(k).textContent = t[k];
      id("ouvrir").href = Boite.link(outil); id("autre").href = Boite.link(autre);
      id("texte").innerHTML = t.parties.map(([titre, par, liste, fin]) => "<h3>" + titre + "</h3>" + par.map(p => "<p>" + p + "</p>").join("")
        + (liste ? "<ul>" + liste.map(x => "<li>" + x + "</li>").join("") + "</ul>" : "") + (fin ? "<p>" + fin + "</p>" : "")).join("");
    });
    Boite.init();
  }
};
})();
