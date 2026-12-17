/*
 * Éléments communs à toutes les pages : configuration, langue d'interface, en-tête, pied de page.
 * Chaque page définit window.BOITE_RACINE (chemin vers la racine du site, ex. "../../") avant ce script.
 */
(function(){
"use strict";
const ALL = ["FR","NL","EN","DE"];
const NAMES = {FR:"Français",NL:"Nederlands",EN:"English",DE:"Deutsch"};
const VERSION = "1.5.2 · 17/12/2026";
const RACINE = window.BOITE_RACINE || "";
const store0 = {get(k){ try{ const v = localStorage.getItem("boite." + k); return v === null ? null : JSON.parse(v); }catch(e){ return null; } }};
/* Réglages locaux (page Configuration) : ils complètent config.js sur ce poste et dans ce navigateur. */
function deepMerge(a, b){
  if (!b || typeof b !== "object" || Array.isArray(b)) return b === undefined ? a : b;
  const out = Object.assign({}, a || {});
  for (const k in b) out[k] = (b[k] && typeof b[k] === "object" && !Array.isArray(b[k])) ? deepMerge(out[k], b[k]) : b[k];
  return out;
}
const confFichier = Object.assign({titre:{}, logo:"", portail:"", langueInterface:"auto", catalogue:{}, taxonomie:{}}, window.BOITE_CONFIG || {});
const confLocale = store0.get("configLocale");
const conf = confLocale ? deepMerge(confFichier, confLocale) : confFichier;
const TXT = {
  FR:{portal:"Retour au site", home:"Accueil", theme:"Thème clair / sombre", help:"Aide", config:"Configuration", localConf:"Réglages locaux actifs sur ce poste"},
  NL:{portal:"Terug naar de site", home:"Startpagina", theme:"Licht / donker thema", help:"Help", config:"Configuratie", localConf:"Lokale instellingen actief op deze computer"},
  EN:{portal:"Back to the site", home:"Home", theme:"Light / dark theme", help:"Help", config:"Configuration", localConf:"Local settings active on this computer"},
  DE:{portal:"Zurück zur Website", home:"Startseite", theme:"Helles / dunkles Design", help:"Hilfe", config:"Konfiguration", localConf:"Lokale Einstellungen auf diesem Rechner aktiv"}
};
/* Boîte « À propos » et liens du pied de page. [texte](adresse) devient un lien ; {legal} et {racine} sont remplacés. */
const CODE = "https://github.com/OlivierBouchezDataGovernance/minisite_toolbox";
const APROPOS = {
  FR:{pied:"Prototype, non officiel", titre:"À propos de la toolbox", fermer:"Fermer", parties:[
    ["apropos", "À propos", ["**Cette toolbox est un prototype.** Elle sert à montrer et à essayer des idées. Elle n'est pas conçue comme un outil officiel : vérifiez les résultats avant de vous en servir.", "Elle est développée avec l'IA (Claude) et fournie par [olivier-bouchez.com](https://olivier-bouchez.com).", "En détail : [visionneuse d'ontologie]({racine}a-propos/index.html), [visionneuse de catalogue]({racine}a-propos/catalogue/index.html)."]],
    ["licence", "Licence", ["Le [code est sur GitHub](" + CODE + "), sous licence MIT : vous pouvez le réutiliser gratuitement en gardant la mention de l'auteur. Le nom et le logo Olivier Bouchez ne sont pas couverts.", "Vous voulez reprendre ou adapter un outil dans votre organisation ? Prenez contact par [olivier-bouchez.com](https://olivier-bouchez.com).", "Bibliothèques : N3.js (MIT) et SheetJS (Apache 2.0). Exemple Statbel : source Statbel, CC BY 4.0."]],
    ["vie", "Vie privée", ["Les fichiers que vous ouvrez restent sur ce poste. Une seule exception : la connexion API du convertisseur OpenMetadata, si vous la lancez, envoie les données à l'instance que vous indiquez.", "Vos réglages et le dernier fichier ouvert dans la visionneuse d'ontologie sont gardés dans ce navigateur seulement.", "Aucune référence à une base de données de client n'est publiée.", "Sur le site en ligne, voir aussi la [page légale]({legal})."]],
    ["regles", "Règles d'utilisation", ["Utilisation libre et gratuite, telle quelle, sans garantie, sans support ni maintenance planifiée.", "Avant d'ouvrir des données confidentielles ou d'envoyer quelque chose vers OpenMetadata, suivez les règles de votre organisation."]]]},
  NL:{pied:"Prototype, niet officieel", titre:"Over de toolbox", fermer:"Sluiten", parties:[
    ["apropos", "Over", ["**Deze toolbox is een prototype.** Ze dient om ideeën te tonen en uit te proberen. Ze is niet bedoeld als officieel hulpmiddel: controleer de resultaten voordat u ze gebruikt.", "Ze is ontwikkeld met AI (Claude) en wordt aangeboden door [olivier-bouchez.com](https://olivier-bouchez.com).", "Meer details: [ontologieviewer]({racine}a-propos/index.html), [catalogusviewer]({racine}a-propos/catalogue/index.html)."]],
    ["licence", "Licentie", ["De [code staat op GitHub](" + CODE + "), onder de MIT-licentie: u mag ze gratis hergebruiken als u de vermelding van de auteur behoudt. De naam en het logo Olivier Bouchez vallen er niet onder.", "Wilt u een hulpmiddel overnemen of aanpassen in uw organisatie? Neem contact op via [olivier-bouchez.com](https://olivier-bouchez.com).", "Bibliotheken: N3.js (MIT) en SheetJS (Apache 2.0). Voorbeeld Statbel: bron Statbel, CC BY 4.0."]],
    ["vie", "Privacy", ["De bestanden die u opent, blijven op deze computer. Er is één uitzondering: de API-verbinding van de OpenMetadata-omzetter verstuurt, als u ze start, de gegevens naar de instantie die u opgeeft.", "Uw instellingen en het laatst geopende bestand in de ontologieviewer worden alleen in deze browser bewaard.", "Er wordt geen enkele verwijzing naar een databank van een klant gepubliceerd.", "Zie voor de onlineversie ook de [juridische pagina]({legal})."]],
    ["regles", "Gebruiksregels", ["Vrij en gratis te gebruiken, zoals ze is, zonder garantie, ondersteuning of gepland onderhoud.", "Volg de regels van uw organisatie voordat u vertrouwelijke gegevens opent of iets naar OpenMetadata verstuurt."]]]},
  EN:{pied:"Prototype, not official", titre:"About the toolbox", fermer:"Close", parties:[
    ["apropos", "About", ["**This toolbox is a prototype.** It is meant to show and try out ideas. It is not designed as an official tool: check the results before you rely on them.", "It is developed with AI (Claude) and provided by [olivier-bouchez.com](https://olivier-bouchez.com).", "More details: [ontology viewer]({racine}a-propos/index.html), [catalogue viewer]({racine}a-propos/catalogue/index.html)."]],
    ["licence", "Licence", ["The [code is on GitHub](" + CODE + ") under the MIT licence: you may reuse it free of charge if you keep the author's copyright notice. The Olivier Bouchez name and logo are not covered.", "Would you like to reuse or adapt a tool in your organisation? Get in touch through [olivier-bouchez.com](https://olivier-bouchez.com).", "Libraries: N3.js (MIT) and SheetJS (Apache 2.0). Statbel example: source Statbel, CC BY 4.0."]],
    ["vie", "Privacy", ["The files you open stay on this computer. There is one exception: the API connection of the OpenMetadata converter, if you start it, sends the data to the instance you specify.", "Your settings and the last file opened in the ontology viewer are kept in this browser only.", "No reference to any customer database is published.", "For the online version, see also the [legal page]({legal})."]],
    ["regles", "Terms of use", ["Free to use, as is, without warranty, support or scheduled maintenance.", "Follow your organisation's rules before you open confidential data or send anything to OpenMetadata."]]]},
  DE:{pied:"Prototyp, nicht offiziell", titre:"Über die Toolbox", fermer:"Schließen", parties:[
    ["apropos", "Über", ["**Diese Toolbox ist ein Prototyp.** Sie dient dazu, Ideen zu zeigen und auszuprobieren. Sie ist nicht als offizielles Werkzeug gedacht: Prüfen Sie die Ergebnisse, bevor Sie sie verwenden.", "Sie wurde mit KI (Claude) entwickelt und wird von [olivier-bouchez.com](https://olivier-bouchez.com) bereitgestellt.", "Mehr dazu: [Ontologie-Viewer]({racine}a-propos/index.html), [Katalog-Viewer]({racine}a-propos/catalogue/index.html)."]],
    ["licence", "Lizenz", ["Der [Code ist auf GitHub](" + CODE + "), unter der MIT-Lizenz: Sie dürfen ihn kostenlos wiederverwenden, wenn Sie den Urheberrechtshinweis beibehalten. Name und Logo Olivier Bouchez sind nicht erfasst.", "Möchten Sie ein Werkzeug in Ihrer Organisation übernehmen oder anpassen? Kontakt über [olivier-bouchez.com](https://olivier-bouchez.com).", "Bibliotheken: N3.js (MIT) und SheetJS (Apache 2.0). Beispiel Statbel: Quelle Statbel, CC BY 4.0."]],
    ["vie", "Datenschutz", ["Die Dateien, die Sie öffnen, bleiben auf diesem Rechner. Es gibt eine Ausnahme: Die API-Verbindung des OpenMetadata-Konverters sendet, wenn Sie sie starten, die Daten an die von Ihnen angegebene Instanz.", "Ihre Einstellungen und die zuletzt im Ontologie-Viewer geöffnete Datei werden nur in diesem Browser gespeichert.", "Es wird kein Verweis auf Kundendatenbanken veröffentlicht.", "Für die Online-Version siehe auch die [rechtliche Seite]({legal})."]],
    ["regles", "Nutzungsregeln", ["Frei und kostenlos nutzbar, ohne Gewähr, ohne Support und ohne geplante Wartung.", "Beachten Sie die Regeln Ihrer Organisation, bevor Sie vertrauliche Daten öffnen oder etwas an OpenMetadata senden."]]]}
};
function texteApropos(s){ // texte fixe de ce fichier, jamais une donnée ouverte par l'utilisateur
  return s.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, x, u) => {
    const interne = u.startsWith("{racine}"); u = interne ? Boite.link(u.slice(8)) : u.replace("{legal}", "https://olivier-bouchez.com/" + ({FR:"legal-fr", NL:"legal-nl"}[Boite.ui] || "legal"));
    return '<a href="' + u + '"' + (interne ? "" : ' target="_blank" rel="noopener"') + ">" + x + "</a>"; });
}
function pied(p){
  const a = APROPOS[Boite.ui];
  p.innerHTML = "<b>" + a.pied + "</b>" + a.parties.map(([id, nom]) => '<button type="button" data-ap="' + id + '">' + nom + "</button>").join("");
  p.onclick = e => { const b = e.target.closest("button"); if (b) ouvrirApropos(b.dataset.ap); };
}
function ouvrirApropos(id){
  const a = APROPOS[Boite.ui]; let d = document.getElementById("boiteApropos");
  if (!d){ d = document.createElement("dialog"); d.id = "boiteApropos"; d.setAttribute("aria-labelledby", "apTitre"); d.onclick = e => { if (e.target === d || e.target.closest(".ap-fermer")) d.close(); }; document.body.append(d); }
  d.innerHTML = '<div class="ap-in"><h2 id="apTitre">' + a.titre + "</h2>" + a.parties.map(([k, nom, l]) => '<section id="ap-' + k + '" tabindex="-1"><h3>' + nom + "</h3>" + l.map(x => "<p>" + texteApropos(x) + "</p>").join("") + "</section>").join("") + '<p class="ap-bas"><span>v' + VERSION + '</span><button type="button" class="btn primary ap-fermer">' + a.fermer + "</button></p></div>";
  d.showModal(); const s = document.getElementById("ap-" + id); s.focus(); s.scrollIntoView({ block: "nearest" }); if (id === "apropos") d.scrollTop = 0;
}
const store = {
  get(k,d){ try{ const v = localStorage.getItem("boite."+k); return v===null?d:JSON.parse(v);}catch(e){return d;} },
  set(k,v){ try{ localStorage.setItem("boite."+k, JSON.stringify(v)); }catch(e){} }
};
function initialUi(){
  try { const p = new URLSearchParams(location.search).get("lang"); if (p && ALL.includes(p.toUpperCase())) return p.toUpperCase(); } catch(e){}
  const s = store.get("ui", null); if (s && ALL.includes(s)) return s;
  const c = String(conf.langueInterface || "auto").toUpperCase(); if (ALL.includes(c)) return c;
  const n = (navigator.language || "en").slice(0,2).toUpperCase(); return ALL.includes(n) ? n : "EN";
}
const listeners = [];
const Boite = {
  ALL, NAMES, VERSION, RACINE, conf, confFichier, confLocale, store, deepMerge,
  /* Fichier par défaut enregistré localement (page Configuration) : {nom, date, csv} ou null. */
  defautLocal(cle){ const v = store.get("defaut." + cle, null); return v && typeof v === "object" ? v : null; },
  ui: initialUi(),
  txt(k){ return (TXT[Boite.ui] && TXT[Boite.ui][k]) || TXT.FR[k] || k; },
  titre(){ return (conf.titre && conf.titre[Boite.ui]) || conf.titre.FR || "Toolbox"; },
  pick(obj){ return obj ? (obj[Boite.ui] || obj.FR || Object.values(obj)[0] || "") : ""; },
  onUi(cb){ listeners.push(cb); },
  setUi(L){ if (!ALL.includes(L)) return; Boite.ui = L; store.set("ui", L); Boite.refresh(); },
  link(href){ return RACINE + href + (href.includes("?") ? "&" : "?") + "lang=" + Boite.ui; },
  refresh(){
    document.documentElement.lang = Boite.ui.toLowerCase();
    const q = s => document.querySelector(s);
    if (q("#siteTitle")) q("#siteTitle").textContent = Boite.titre();
    if (q("#uiLangs")) q("#uiLangs").innerHTML = ALL.map(L => '<button type="button" data-u="' + L + '" lang="' + L.toLowerCase() + '" title="' + NAMES[L] + '" aria-pressed="' + (Boite.ui === L) + '">' + L + "</button>").join("");
    if (q("#btnHome")){ q("#btnHome").textContent = "⌂ " + Boite.txt("home"); q("#btnHome").href = Boite.link("index.html"); }
    const home = q("#brandLink"); if (home) home.href = Boite.link("index.html");
    if (q("#btnTheme")){ q("#btnTheme").title = Boite.txt("theme"); q("#btnTheme").setAttribute("aria-label", Boite.txt("theme")); }
    if (q("#btnHelp")){ q("#btnHelp").title = Boite.txt("help"); q("#btnHelp").setAttribute("aria-label", Boite.txt("help")); }
    if (q("#disclaimer")) pied(q("#disclaimer"));
    if (q("#ver")) q("#ver").textContent = "v" + VERSION + (confLocale ? " · ⚙ " + Boite.txt("localConf") : "");
    if (q("#btnConfig")){ q("#btnConfig").title = Boite.txt("config"); q("#btnConfig").setAttribute("aria-label", Boite.txt("config")); q("#btnConfig").href = Boite.link("configuration.html"); }
    listeners.forEach(cb => { try { cb(Boite.ui); } catch(e){ console.error(e); } });
  },
  init(){
    const q = s => document.querySelector(s);
    const th = store.get("theme", ""); if (th) document.documentElement.dataset.theme = th;
    const img = q("#logo");
    const logo = store.get("logoDataUrl", "") || (conf.logo ? (/^(data:|https?:)/.test(conf.logo) ? conf.logo : RACINE + conf.logo) : "");
    if (img && logo){ img.src = logo; img.hidden = false; img.alt = ""; img.onerror = () => { img.hidden = true; }; }
    const top = q(".top-in");
    /* Lien de retour vers le portail qui héberge la boîte à outils , si configuré. */
    if (top && conf.portail && !q("#btnPortail")){
      const a = document.createElement("a"); a.className = "iconbtn"; a.id = "btnPortail";
      a.textContent = "← " + (conf.portailNom || "Site");
      a.href = /^(https?:|file:)/.test(conf.portail) ? conf.portail : RACINE + conf.portail;
      a.title = Boite.txt("portal"); top.insertBefore(a, q(".spacer") ? q(".spacer").nextSibling : top.firstChild);
    }
    if (top && conf.pageConfiguration && !q("#btnConfig")){
      const a = document.createElement("a"); a.className = "iconbtn"; a.id = "btnConfig"; a.textContent = "⚙"; a.href = RACINE + "configuration.html";
      const th = q("#btnTheme"); top.insertBefore(a, th || null);
    }
    if (q("#uiLangs")) q("#uiLangs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) Boite.setUi(b.dataset.u); });
    if (q("#btnTheme")) q("#btnTheme").onclick = () => {
      const r = document.documentElement, dark = r.dataset.theme === "dark";
      r.dataset.theme = dark ? "light" : "dark"; store.set("theme", r.dataset.theme);
    };
    Boite.refresh();
  }
};
window.Boite = Boite;
})();
