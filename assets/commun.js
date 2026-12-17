/*
 * Éléments communs à toutes les pages : configuration, langue d'interface, en-tête, pied de page.
 * Chaque page définit window.BOITE_RACINE (chemin vers la racine du site, ex. "../../") avant ce script.
 */
(function(){
"use strict";
const ALL = ["FR","NL","EN","DE"];
const NAMES = {FR:"Français",NL:"Nederlands",EN:"English",DE:"Deutsch"};
const VERSION = "1.5.1 · 17/12/2026";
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
  FR:{portal:"Retour au site", home:"Accueil", theme:"Thème clair / sombre", help:"Aide", config:"Configuration", localConf:"Réglages locaux actifs sur ce poste",
      disclaimer:"Outils développés avec l'IA (Claude) et fournis par olivier-bouchez.com, libres d'utilisation, tels quels, sans support ni maintenance planifiée. Les fichiers ouverts restent sur ce poste. Code sur GitHub. Aucune référence à une base de données de client n'est publiée."},
  NL:{portal:"Terug naar de site", home:"Startpagina", theme:"Licht / donker thema", help:"Help", config:"Configuratie", localConf:"Lokale instellingen actief op deze computer",
      disclaimer:"Hulpmiddelen ontwikkeld met AI (Claude) en aangeboden door olivier-bouchez.com, vrij te gebruiken, zoals ze zijn, zonder ondersteuning of gepland onderhoud. Geopende bestanden blijven op deze computer. Code op GitHub. Er wordt geen enkele verwijzing naar een databank van een klant gepubliceerd."},
  EN:{portal:"Back to the site", home:"Home", theme:"Light / dark theme", help:"Help", config:"Configuration", localConf:"Local settings active on this computer",
      disclaimer:"Tools developed with AI (Claude) and provided by olivier-bouchez.com, free to use, as is, without support or scheduled maintenance. Opened files stay on this computer. Code on GitHub. No reference to any customer database is published."},
  DE:{portal:"Zurück zur Website", home:"Startseite", theme:"Helles / dunkles Design", help:"Hilfe", config:"Konfiguration", localConf:"Lokale Einstellungen auf diesem Rechner aktiv",
      disclaimer:"Werkzeuge, mit KI (Claude) entwickelt und bereitgestellt von olivier-bouchez.com, frei nutzbar, ohne Gewähr, ohne Support und ohne geplante Wartung. Geöffnete Dateien bleiben auf diesem Rechner. Code auf GitHub. Es wird kein Verweis auf Kundendatenbanken veröffentlicht."}
};
const store = {
  get(k,d){ try{ const v = localStorage.getItem("boite."+k); return v===null?d:JSON.parse(v);}catch(e){return d;} },
  set(k,v){ try{ localStorage.setItem("boite."+k, JSON.stringify(v)); }catch(e){} }
};
function initialUi(){
  try { const p = new URLSearchParams(location.search).get("lang"); if (p && ALL.includes(p.toUpperCase())) return p.toUpperCase(); } catch(e){}
  const s = store.get("ui", null); if (s && ALL.includes(s)) return s;
  const c = String(conf.langueInterface || "auto").toUpperCase(); if (ALL.includes(c)) return c;
  const n = (navigator.language || "fr").slice(0,2).toUpperCase(); return ALL.includes(n) ? n : "FR";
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
    if (q("#disclaimer")){ // le mot « GitHub » devient un lien vers le code
      const [avant, apres] = Boite.txt("disclaimer").split("GitHub"), a = document.createElement("a");
      a.href = "https://github.com/OlivierBouchezDataGovernance/minisite_toolbox"; a.target = "_blank"; a.rel = "noopener"; a.textContent = "GitHub";
      q("#disclaimer").replaceChildren(avant, a, apres);
    }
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
