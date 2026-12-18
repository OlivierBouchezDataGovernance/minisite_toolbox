/* Page du convertisseur : ouverture des fichiers, vue d'ensemble → détail, contrôle, sorties vers OpenMetadata. */
(function(){
"use strict";
const C = window.ConvertisseurOM, TX = window.CONVERTISSEUR_TEXTES, $ = s => document.querySelector(s);
const t = (k, ...a) => { const x = TX[k]; return (x[Boite.ALL.indexOf(Boite.ui)] || x[0]).replace(/\{(\d)\}/g, (_, i) => a[i] === undefined ? "" : a[i]); };
const esc = s => String(s === null || s === undefined ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const CLE_JETON = "convertisseur.jeton";
let onglets = null, R = null, nomFichier = "", origine = "", lot = null, filtre = { g: "", q: "" }, essai = false, arret = null, cspBloque = false;

/* ---------- Outils ---------- */
const date = () => { const d = new Date(); return d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0"); };
function telecharger(nom, contenu, type){
  const a = document.createElement("a"); a.download = nom; a.href = URL.createObjectURL(new Blob([contenu], { type: type || "text/csv;charset=utf-8" }));
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const octets = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const propre = s => s.replace(/[^A-Za-z0-9_-]/g, "_");
/* Nom affiché : la langue de l'interface d'abord ; FR et NL ensemble en anglais et en allemand. */
const nomDe = o => Boite.ui === "FR" ? o.nom_fr || o.nom_nl || "" : Boite.ui === "NL" ? o.nom_nl || o.nom_fr || "" : o.libelle || "";
const descDe = o => (Boite.ui === "FR" ? o.description_fr || o.description_nl : Boite.ui === "NL" ? o.description_nl || o.description_fr : [o.description_fr, o.description_nl].filter((x, i, l) => x && l.indexOf(x) === i).join(" / ")) || o.description || "";
const lien = (...p) => "#/" + p.map(encodeURIComponent).join("/");

/* ---------- Ouverture ---------- */
function grilles(classeur){ // toutes les feuilles, en gardant les numéros de ligne d'Excel
  const s = {};
  for (const n of classeur.SheetNames){
    const f = classeur.Sheets[n]; if (!f || !f["!ref"]) { s[n] = []; continue; }
    const r = XLSX.utils.decode_range(f["!ref"]); r.s.r = 0; r.s.c = 0;
    const g = XLSX.utils.sheet_to_json(f, { header: 1, raw: true, defval: "", blankrows: true, range: r });
    while (g.length && !g[g.length - 1].some(x => x !== "")) g.pop();
    s[n] = g;
  }
  return s;
}
async function texteDe(f){ const b = await f.arrayBuffer(); try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch (e) { return new TextDecoder("windows-1252").decode(b); } }
/* Nom d'onglet lu dans le nom du fichier CSV (« Columns.csv », « export_Kolommen.csv ») : le nom réel est gardé pour le rapport. */
function ongletDuNom(nom){ const b = nom.replace(/\.[^.]+$/, ""), fin = b.split(/[_\-\s.]+/).pop(); return C.nomOnglet(b) ? b : C.nomOnglet(fin) ? fin : null; }

async function ouvrir(fichiers){
  fichiers = [...fichiers]; if (!fichiers.length) return;
  const nom = fichiers.map(f => f.name).join(", ");
  $("#nomFichier").textContent = t("lecture", nom); await new Promise(r => setTimeout(r, 20));
  try {
    let feuilles = {};
    for (const f of fichiers){
      if (/\.(csv|tsv|txt)$/i.test(f.name)) feuilles[ongletDuNom(f.name) || f.name] = C.lireCSV(await texteDe(f));
      else Object.assign(feuilles, grilles(XLSX.read(await f.arrayBuffer(), { type: "array", cellFormula: false, cellHTML: false })));
    }
    if (Object.keys(feuilles).filter(n => ["Schemas", "Tables", "Colonnes"].includes(C.nomOnglet(n))).length > 1){ montrer(feuilles, nom, "dictionnaire"); return; }
    for (const n in feuilles){ // une liste libre peut commencer par un titre : la ligne d'en-têtes est celle qui est la mieux reconnue
      const g = feuilles[n]; let m = 0, d = 0;
      g.slice(0, 15).forEach((l, i) => { const x = Object.values(C.devinerColonnes(l)).filter(v => v >= 0).length; if (x > m){ m = x; d = i; } });
      feuilles[n] = g.slice(d); if (feuilles[n].length < 2) delete feuilles[n];
    }
    if (!Object.keys(feuilles).length) throw new Error(t("errVide"));
    dialogueListe(feuilles, nom);
  } catch (e) { console.error(e); $("#nomFichier").textContent = t("errLecture", e.message); }
}
function montrer(g, nom, d){
  onglets = g; nomFichier = nom; origine = d; R = C.lire(g); lot = null; essai = false; filtre = { g: "", q: "" };
  $("#q").value = "";
  if (location.hash.length > 2) history.replaceState(null, "", location.pathname + location.search);
  rendre(); onglet(R.modele.tables.length || !R.problemes.length ? "Structure" : "Controle");
}

/* Liste de colonnes libre : correspondance à vérifier. */
function dialogueListe(feuilles, nom){
  const noms = Object.keys(feuilles), score = n => { const d = C.devinerColonnes(feuilles[n][0]); return ["table", "colonne", "type", "schema"].filter(k => d[k] >= 0).length; };
  let f = noms.slice().sort((a, b) => score(b) - score(a))[0];
  const dlg = $("#dlg"), form = $("#dlgForm"), codes = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9_]+/g, "_").replace(/^_+|_+$/g, "").toUpperCase() || "BASE";
  const dessiner = () => {
    const e = feuilles[f][0], d = C.devinerColonnes(e);
    form.innerHTML = "<h2>" + esc(t("mTitre")) + '</h2><p class="petit">' + esc(t("mIntro")) + "</p>"
      + (noms.length > 1 ? '<label>' + esc(t("mFeuille")) + ' <select id="mF">' + noms.map(n => "<option" + (n === f ? " selected" : "") + ">" + esc(n) + "</option>").join("") + "</select></label>" : "")
      + '<div class="corresp">' + Object.keys(d).map(k => "<label>" + esc(t("m_" + k)) + '<select data-k="' + k + '"><option value="-1">' + esc(t("mAucune")) + "</option>" + e.map((x, i) => String(x).trim() ? '<option value="' + i + '"' + (d[k] === i ? " selected" : "") + ">" + esc(x) + "</option>" : "").join("") + "</select></label>").join("") + "</div>"
      + '<div class="corresp"><label>' + esc(t("mService")) + '<input id="mS" value="MY_SERVICE"></label><label>' + esc(t("mBase")) + '<input id="mB" value="' + esc(codes(nom.split(",")[0])) + '"></label><label>' + esc(t("mSchemaDefaut")) + '<input id="mD" value="SCHEMA"></label><label>' + esc(t("mLangue")) + '<select id="mL"><option value="">' + esc(t("mLangueAutre")) + '</option><option>FR</option><option>NL</option></select></label></div>'
      + '<p class="avis b" id="mE" hidden></p><div class="boutons"><button class="btn primary" id="mOk" type="button">' + esc(t("valider")) + '</button><button class="btn" value="non">' + esc(t("annuler")) + "</button></div>";
    if ($("#mF")) $("#mF").onchange = ev => { f = ev.target.value; dessiner(); };
    $("#mOk").onclick = () => {
      const c = {}; form.querySelectorAll("select[data-k]").forEach(s => { c[s.dataset.k] = +s.value; });
      if (c.table < 0 || c.colonne < 0 || c.type < 0){ $("#mE").textContent = t("mManque"); $("#mE").hidden = false; return; }
      const o = C.depuisListe(feuilles[f], c, { SERVICE: $("#mS").value.trim(), BASE: $("#mB").value.trim(), schema: $("#mD").value.trim() || "SCHEMA", langue: $("#mL").value });
      dlg.close(); montrer(o, nom, "liste");
    };
  };
  dessiner(); $("#nomFichier").textContent = nomFichier; dlg.showModal();
}

function enregistrerExcel(){
  const w = XLSX.utils.book_new();
  for (const o of Object.keys(C.CONTRAT)){
    const brut = Object.keys(onglets).find(n => C.nomOnglet(n) === o), g = (brut ? onglets[brut] : [C.CONTRAT[o]]).map(l => l.slice());
    if (!g.length) g.push([]);
    g[0] = g[0].map(h => { const i = C.CONTRAT[o].findIndex(x => x.replace("*", "") === String(h).replace("*", "")); return i < 0 ? h : C.NOMS[o][1][i] + (C.CONTRAT[o][i].endsWith("*") ? "*" : ""); }); // en-têtes du modèle Excel
    const f = XLSX.utils.aoa_to_sheet(g); f["!cols"] = g[0].map(h => ({ wch: /description/.test(h) ? 45 : 20 }));
    XLSX.utils.book_append_sheet(w, f, C.NOMS[o][0][0]);
  }
  telecharger("data-dictionary_" + propre(R.modele.param.BASE || "base") + "_" + date() + ".xlsx", XLSX.write(w, { type: "array", bookType: "xlsx", compression: true }), XLSX_MIME);
}

/* ---------- Diagramme (SVG) : boîtes rangées en colonnes, de la source vers la cible ---------- */
function diagramme(noeuds, liens, ici){
  const L = 208, H = 48, DX = 78, DY = 14, MAX = 9, ids = new Map(noeuds.map(n => [n.id, n]));
  liens = liens.filter(l => ids.has(l.s) && ids.has(l.o) && l.s !== l.o);
  const sort = new Map(noeuds.map(n => [n.id, []])), lies = new Set(); for (const l of liens){ sort.get(l.s).push(l.o); lies.add(l.s); lies.add(l.o); }
  const rang = new Map(), etat = new Map(); // rang = longueur du plus long chemin restant ; les cycles sont coupés
  for (const n of noeuds){
    if (etat.has(n.id)) continue;
    const pile = [[n.id, 0]]; etat.set(n.id, 1);
    while (pile.length){
      const h = pile[pile.length - 1], v = sort.get(h[0]);
      if (h[1] < v.length){ const x = v[h[1]++]; if (!etat.has(x)){ etat.set(x, 1); pile.push([x, 0]); } }
      else { rang.set(h[0], Math.max(-1, ...v.filter(x => rang.has(x)).map(x => rang.get(x))) + 1); etat.set(h[0], 2); pile.pop(); }
    }
  }
  const max = Math.max(0, ...[...lies].map(x => rang.get(x))), colonnes = Array.from({ length: max + 1 }, () => []);
  for (const n of noeuds) if (lies.has(n.id)) colonnes[max - rang.get(n.id)].push(n.id);
  const pos = new Map(), ranger = () => colonnes.forEach(c => c.forEach((x, i) => pos.set(x, i / Math.max(1, c.length)))), voisins = new Map([...lies].map(x => [x, []]));
  for (const l of liens){ voisins.get(l.s).push(l.o); voisins.get(l.o).push(l.s); }
  ranger();
  for (let k = 0; k < 6; k++){ for (const c of colonnes){ const b = new Map(c.map(x => [x, voisins.get(x).reduce((a, y) => a + pos.get(y), 0) / voisins.get(x).length])); c.sort((x, y) => b.get(x) - b.get(y)); } ranger(); }
  const pl = new Map(); let x = 4, bas = 4;
  const col = [].concat(...colonnes.filter(c => c.length).map(c => { const s = []; for (let i = 0; i < c.length; i += MAX) s.push(c.slice(i, i + MAX)); return s; })), hMax = Math.max(0, ...col.map(c => c.length)) * (H + DY);
  for (const c of col){ c.forEach((id, i) => pl.set(id, [x, 4 + (hMax - c.length * (H + DY)) / 2 + i * (H + DY)])); x += L + DX; }
  if (hMax) bas = hMax + 18;
  const seuls = noeuds.filter(n => !lies.has(n.id)), parLigne = Math.max(3, col.length);
  seuls.forEach((n, i) => pl.set(n.id, [4 + (i % parLigne) * (L + (col.length ? DX : 16)), bas + Math.floor(i / parLigne) * (H + DY)]));
  const W = Math.max(...[...pl.values()].map(p => p[0])) + L + 6, HT = Math.max(...[...pl.values()].map(p => p[1])) + H + 8, coupe = (s, n) => s.length > n ? s.slice(0, n - 1) + "…" : s;
  return '<div class="schema"><svg width="' + W + '" height="' + HT + '" role="group"><defs><marker id="fl" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#7d8aa0"/></marker></defs>'
    + liens.map(l => { const a = pl.get(l.s), b = pl.get(l.o), av = b[0] > a[0], x1 = a[0] + (av ? L : 0), x2 = b[0] + (av ? 0 : b[0] === a[0] ? 0 : L), y1 = a[1] + H / 2, y2 = b[1] + H / 2, d = av ? Math.max(36, (x2 - x1) / 2) : -44;
        return '<path class="l' + (l.log ? " log" : "") + '" marker-end="url(#fl)" d="M' + x1 + " " + y1 + "C" + (x1 + d) + " " + y1 + " " + (x2 - (b[0] === a[0] ? -d : d)) + " " + y2 + " " + x2 + " " + y2 + '"><title>' + esc(l.titre || "") + "</title></path>"; }).join("")
    + noeuds.map(n => { const p = pl.get(n.id), g = '<g class="n ' + (n.classe || "") + (n.id === ici ? " ici" : "") + '"><title>' + esc(n.titre + (n.sous ? " — " + n.sous : "")) + '</title><rect x="' + p[0] + '" y="' + p[1] + '" width="' + L + '" height="' + H + '" rx="6"/><text x="' + (p[0] + 11) + '" y="' + (p[1] + 20) + '">' + esc(coupe(n.titre, 25)) + '</text><text class="s" x="' + (p[0] + 11) + '" y="' + (p[1] + 37) + '">' + esc(coupe(n.sous || "", 34)) + "</text></g>"; return n.href ? '<a href="' + n.href + '" aria-label="' + esc(n.titre) + '">' + g + "</a>" : g; }).join("") + "</svg></div>";
}
const boiteTable = x => ({ id: x.id, titre: x.nom, sous: nomDe(x) || x.schema, classe: x.type === "View" ? "vue" : "", href: lien(x.schema, x.nom) });
const lienRel = r => ({ s: r.source.id, o: r.cible.id, log: r.type === "POLY", titre: (r.nom ? r.nom + " : " : "") + r.source.id + " (" + r.colonnesSource.join(", ") + ") → " + r.cible.id + (r.colonnesCible.length ? " (" + r.colonnesCible.join(", ") + ")" : "") });
function diagFlux(lignes, ici){
  const m = R.modele, n = new Map(), cle = b => b.type + ":" + b.nom, ajouter = b => { if (!n.has(cle(b))){ if (b.type === "table") n.set(cle(b), Object.assign(boiteTable(m.parTable.get(b.nom)), { id: cle(b), sous: b.nom.split(".")[0] })); else { const p = m.pipelines.find(x => x.nom === b.nom); n.set(cle(b), { id: cle(b), titre: b.nom, sous: p && p.libelle, classe: "flux" }); } } return cle(b); };
  const l = []; for (const x of lignes){ const a = ajouter(x.source), b = ajouter(x.cible), ti = descDe(x) || x.via; if (x.viaFlux){ const v = ajouter({ type: "pipeline", nom: x.viaFlux }); l.push({ s: a, o: v, log: true, titre: ti }, { s: v, o: b, log: true, titre: ti }); } else l.push({ s: a, o: b, log: true, titre: ti }); }
  return diagramme([...n.values()], l, ici && "table:" + ici);
}

/* ---------- Vues ---------- */
const chips = l => '<div class="chips">' + l.filter(x => x[1] !== "" && x[1] !== undefined && x[1] !== null).map(([a, b]) => '<span class="chip">' + esc(a) + " <b>" + esc(b) + "</b></span>").join("") + "</div>";
const descriptions = o => o.description_fr || o.description_nl || o.description ? '<div class="langues">' + [["FR", o.description_fr], ["NL", o.description_nl], ["", o.description]].filter(x => x[1]).map(([l, d]) => "<div" + (l ? ' lang="' + l.toLowerCase() + '"><b>' + l + "</b>" : ">") + esc(d) + "</div>").join("") + "</div>" : '<p class="sous">' + esc(t("sansDesc")) + "</p>";
const nbCol = l => l.reduce((a, x) => a + x.colonnes.length, 0);
const owners = o => o.owners.map(w => w.nom).join(", ");
const LIMITE_DIAG = 80;
/* Sections repliables (+/−) : le choix vaut pour toutes les tables et tous les schémas, et il est mémorisé. */
const replies = new Set(Boite.store.get("omReplies", [])), titre = k => '<h3 data-s="' + k + '"><button class="plier" type="button"><span class="signe" aria-hidden="true"></span>' + esc(t(k)) + "</button></h3>";
function sections(){
  $("#vue").querySelectorAll("h3[data-s]").forEach(h => {
    const k = h.dataset.s, d = document.createElement("div"), b = h.querySelector("button"); while (h.nextSibling && !(h.nextSibling.matches && h.nextSibling.matches("h3"))) d.append(h.nextSibling); h.after(d);
    const maj = () => { const r = replies.has(k); d.hidden = r; b.setAttribute("aria-expanded", String(!r)); b.firstChild.textContent = r ? "+" : "−"; }; maj();
    b.onclick = () => { replies.has(k) ? replies.delete(k) : replies.add(k); Boite.store.set("omReplies", [...replies]); maj(); };
  });
}

function vueBase(){
  const m = R.modele, ponts = new Map();
  for (const r of m.relations) if (r.source.schema !== r.cible.schema){ const k = JSON.stringify([r.source.schema, r.cible.schema]); ponts.set(k, (ponts.get(k) || 0) + 1); }
  let h = "<h2>" + esc(m.param.BASE_DISPLAY || m.param.BASE || t("base")) + '</h2><p class="sous">' + esc([m.param.SERVICE_DISPLAY || m.param.SERVICE, m.param.BASE].filter(Boolean).join(" › ")) + "</p>"
    + chips([[t("schemas"), m.schemas.length], [t("tables"), m.tables.length], [t("colonnes"), nbCol(m.tables)], [t("relations"), m.relations.length], [t("flux"), m.pipelines.length]]);
  if (ponts.size) h += titre("lienSchemas") + "" + diagramme(m.schemas.map(s => ({ id: s.nom, titre: s.nom, sous: s.tables.length + " " + t("tables").toLowerCase(), href: lien(s.nom) })), [...ponts].map(([k, n]) => { const [s, o] = JSON.parse(k); return { s, o, titre: s + " → " + o + " : " + n + " " + t("relations").toLowerCase() }; }));
  h += titre("schemas") + '<div class="cartes">' + m.schemas.map(s => '<a class="carte" href="' + lien(s.nom) + '"><b>' + esc(s.nom) + "</b>" + esc(nomDe(s)) + "<p>" + esc(descDe(s)) + "</p>" + chips([[t("tables"), s.tables.length], [t("colonnes"), nbCol(s.tables)], [t("domaine"), s.domaine]]) + "</a>").join("") + "</div>";
  if (m.lignage.length) h += titre("lignage") + "" + (m.lignage.length > 150 ? '<p class="sous">' + esc(t("tropGrand", m.lignage.length)) + "</p>" : diagFlux(m.lignage));
  return h;
}
function vueSchema(s){
  const dedans = new Set(s.tables.map(x => x.id)), rel = R.modele.relations.filter(r => dedans.has(r.source.id) || dedans.has(r.cible.id)), n = new Map(s.tables.map(x => [x.id, x]));
  for (const r of rel) for (const x of [r.source, r.cible]) n.set(x.id, x); // tables d'autres schémas reliées à celui-ci
  return "<h2>" + esc(s.nom) + '</h2><p class="sous">' + esc(nomDe(s)) + "</p>" + chips([[t("tables"), s.tables.length], [t("colonnes"), nbCol(s.tables)], [t("domaine"), s.domaine], [t("owner"), owners(s)], [t("niveau"), s.niveau_modele], [t("source"), s.source], [t("statut"), s.statut]]) + descriptions(s)
    + (rel.length ? titre("lienTables") + "" + (n.size > LIMITE_DIAG ? '<p class="sous">' + esc(t("tropGrand", n.size)) + "</p>" : '<p class="petit">' + esc(t("aideDiag")) + "</p>" + diagramme([...n.values()].map(x => { const b = boiteTable(x); if (x.schema !== s.nom) b.sous = x.schema; return b; }), rel.map(lienRel))) : "")
    + titre("tables") + '<div class="defile"><table class="t"><thead><tr><th>' + [t("table"), t("libelle"), t("type"), t("colonnes"), t("desc")].map(esc).join("</th><th>") + "</th></tr></thead><tbody>"
    + s.tables.map(x => '<tr><td><a href="' + lien(x.schema, x.nom) + '"><b>' + esc(x.nom) + "</b></a></td><td>" + esc(nomDe(x)) + "</td><td>" + esc(typeTable(x)) + "</td><td>" + x.colonnes.length + "</td><td>" + esc(descDe(x)) + "</td></tr>").join("") + "</tbody></table></div>";
}
const typeTable = x => x.type === "View" ? t("vue") : x.type === "External" ? t("externe") : t("table");
function vueTable(x){
  const rel = x.sortantes.concat(x.entrantes.filter(r => r.source !== x)), n = new Map([[x.id, x]]); for (const r of rel) for (const y of [r.source, r.cible]) n.set(y.id, y);
  const flux = R.modele.lignage.filter(l => (l.source.type === "table" && l.source.nom === x.id) || (l.cible.type === "table" && l.cible.nom === x.id)), noms = new Set(); for (const l of flux) for (const b of [l.source, l.cible]) if (b.type === "pipeline") noms.add(b.nom);
  const autour = R.modele.lignage.filter(l => flux.includes(l) || [l.source, l.cible].some(b => b.type === "pipeline" && noms.has(b.nom)));
  const refs = c => c.refs.map(r => '<a href="' + lien(r.relation.cible.schema, r.relation.cible.nom) + '">' + esc(t("vers", r.relation.cible.id + (r.colonne ? "." + r.colonne : ""))) + "</a>").join("<br>");
  return "<h2>" + esc(x.nom) + '</h2><p class="sous">' + esc(nomDe(x)) + "</p>" + chips([[t("type"), typeTable(x)], [t("colonnes"), x.colonnes.length], [t("domaine"), x.domaine], [t("owner"), owners(x)], [t("niveau"), [x.niveau_modele, x.niveau_metier].filter(Boolean).join(" · ")], [t("tags"), x.tags.join(", ")], [t("termes"), x.termes.join(", ")], [t("source"), x.source], [t("statut"), x.statut]]) + descriptions(x)
    + titre("colonnes") + '<div class="defile"><table class="t" id="cols"><thead><tr><th>' + ["", t("nom"), t("type"), t("obligatoire"), t("libelle"), t("desc")].map(esc).join("</th><th>") + "</th></tr></thead><tbody>"
    + x.colonnes.map((c, i) => '<tr class="ligne" data-i="' + i + '" id="c-' + esc(c.nom) + '"><td>' + (c.cle ? '<span class="cle" title="' + esc(t("pk")) + '">PK</span>' : "") + (c.refs.length ? '<span class="cle e" title="' + esc(t("fk")) + '">FK</span>' : "") + '</td><td><button class="ouvre" type="button" aria-expanded="false">' + esc(c.nom) + "</button></td><td><code>" + esc(c.typeAffiche) + "</code></td><td>" + (c.obligatoire || c.cle ? esc(t("oui")) : "") + "</td><td>" + esc(nomDe(c)) + "</td><td>" + esc(descDe(c)) + (c.refs.length ? (descDe(c) ? "<br>" : "") + refs(c) : "") + "</td></tr>").join("") + "</tbody></table></div>"
    + (rel.length ? titre("voisinage") + '<p class="petit">' + esc(t("aideDiag")) + "</p>" + (n.size > LIMITE_DIAG ? '<p class="sous">' + esc(t("tropGrand", n.size)) + "</p>" : diagramme([...n.values()].map(y => Object.assign(boiteTable(y), { sous: y.schema })), rel.map(lienRel), x.id)) + "<ul>" + rel.map(r => "<li>" + (r.source === x ? esc(r.colonnesSource.join(", ")) + ' → <a href="' + lien(r.cible.schema, r.cible.nom) + '">' + esc(r.cible.id) + "</a>" : esc(t("depuis", "")) + '<a href="' + lien(r.source.schema, r.source.nom) + '">' + esc(r.source.id) + "</a> (" + esc(r.colonnesSource.join(", ")) + ")") + (descDe(r) ? " — " + esc(descDe(r)) : "") + "</li>").join("") + "</ul>" : "")
    + (autour.length ? titre("lignage") + "" + diagFlux(autour, x.id) : "");
}
function detailColonne(c){
  return descriptions(c) + chips([[t("libelle"), c.libelle], [t("listeRef"), c.liste_reference], [t("tags"), c.tags.join(", ")], [t("termes"), c.termes.join(", ")], [t("source"), c.source], [t("statut"), c.statut]]);
}

function chemin(){ try { return location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent); } catch (e) { return []; } }
function rendreVue(){
  if (!R) return;
  const [a, b] = chemin(), m = R.modele, s = a && m.parSchema.get(a), x = b && m.parTable.get(a + "." + b);
  $("#vue").innerHTML = '<div class="fil"><a href="#/">' + esc(m.param.BASE || t("base")) + "</a>" + (s ? ' › <a href="' + lien(s.nom) + '">' + esc(s.nom) + "</a>" : "") + (x ? " › " + esc(x.nom) : "") + "</div>" + (x ? vueTable(x) : s ? vueSchema(s) : vueBase());
  sections(); $("#vue").scrollTop = 0;
  const cols = $("#cols");
  if (cols) cols.onclick = e => {
    const l = e.target.closest("tr.ligne"); if (!l || e.target.closest("a")) return;
    const b = l.querySelector(".ouvre"), ouvert = b.getAttribute("aria-expanded") === "true"; b.setAttribute("aria-expanded", String(!ouvert));
    if (ouvert) l.nextElementSibling.remove(); else { const d = document.createElement("tr"); d.className = "detail"; d.innerHTML = '<td></td><td colspan="5">' + detailColonne(x.colonnes[+l.dataset.i]) + "</td>"; l.after(d); }
  };
  rendreArbre();
}
function rendreArbre(){
  const norm = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), q = norm($("#q").value.trim()), [a, b] = chemin(), m = R.modele;
  const lt = (x, sous) => '<li><a href="' + lien(x.schema, x.nom) + '"' + (a === x.schema && b === x.nom ? ' aria-current="page"' : "") + ">" + esc(x.nom) + " <small>" + esc(sous || nomDe(x)) + "</small></a></li>";
  if (q){
    const s = []; for (const x of m.tables){ const c = x.colonnes.filter(y => norm(y.nom + " " + y.libelle).includes(q)), parTable = norm(x.id + " " + x.libelle).includes(q); if (parTable || c.length) s.push([x, parTable ? "" : c.slice(0, 3).map(y => y.nom).join(", ") + (c.length > 3 ? "…" : "")]); }
    $("#liste").innerHTML = s.slice(0, 300).map(([x, c]) => lt(x, c || x.schema)).join("") + (s.length > 300 ? "<li><small>" + esc(t("autres", s.length - 300)) + "</small></li>" : "") || "<li><small>" + esc(t("rien")) + "</small></li>"; return;
  }
  $("#liste").innerHTML = '<li class="s"><a href="#/"' + (!a ? ' aria-current="page"' : "") + ">" + esc(m.param.BASE || t("base")) + "</a></li>"
    + m.schemas.map(s => '<li class="s"><a href="' + lien(s.nom) + '"' + (a === s.nom && !b ? ' aria-current="page"' : "") + ">" + esc(s.nom) + " <small>" + s.tables.length + "</small></a>" + (a === s.nom || m.schemas.length === 1 || m.tables.length <= 30 ? "<ul>" + s.tables.map(x => lt(x)).join("") + "</ul>" : "") + "</li>").join("");
}

/* ---------- Contrôle ---------- */
const resume = () => [R.bloquants ? t("bloquants", R.bloquants) : "", R.avertissements ? t("avertis", R.avertissements) : ""].filter(Boolean).join(" · ") || t("toutBon");
function rendreControle(){
  const p = $("#pControle"); if (!R){ p.innerHTML = '<p class="avis">' + esc(t("pasDico")) + "</p>"; return; }
  p.innerHTML = "<h2>" + esc(t("tControle")) + '</h2><p class="avis ' + (R.bloquants ? "b" : R.avertissements ? "a" : "ok") + '">' + esc(resume()) + (R.bloquants ? "<br>" + esc(t("bloque")) : "") + "</p>"
    + (R.problemes.length ? '<div class="filtres"><input type="search" id="fQ" placeholder="' + esc(t("filtrer")) + '" aria-label="' + esc(t("filtrer")) + '" value="' + esc(filtre.q) + '">' + [["", t("tous")], ["b", t("bloquants", R.bloquants)], ["a", t("avertis", R.avertissements)]].map(([g, l]) => '<button class="btn" type="button" data-g="' + g + '" aria-pressed="' + (filtre.g === g) + '">' + esc(l) + "</button>").join("") + '<button class="btn" type="button" id="telRapport">' + esc(t("rapport")) + '</button></div><div class="defile"><table class="t"><thead><tr><th>' + [t("gravite"), t("onglet"), t("ligne"), t("message")].map(esc).join("</th><th>") + '</th></tr></thead><tbody id="fT"></tbody></table></div><p class="petit" id="fN"></p>' : "");
  if (!R.problemes.length) return;
  const g = C.GRAVITES[Boite.ui], lignes = R.problemes.map(x => ({ p: x, m: C.message(x, Boite.ui) }));
  const remplir = () => {
    const q = filtre.q.toLowerCase(), l = lignes.filter(x => (!filtre.g || x.p.gravite === filtre.g) && (!q || (x.p.onglet + " " + x.p.ligne + " " + x.m).toLowerCase().includes(q)));
    $("#fT").innerHTML = l.slice(0, 500).map(x => '<tr><td><span class="grav ' + x.p.gravite + '">' + esc(x.p.gravite === "b" ? g[0] : g[1]) + "</span></td><td>" + esc(x.p.onglet) + "</td><td>" + esc(x.p.ligne) + "</td><td>" + esc(x.m) + "</td></tr>").join("");
    $("#fN").textContent = l.length > 500 ? t("autres", l.length - 500) : "";
  };
  remplir();
  $("#fQ").oninput = e => { filtre.q = e.target.value; remplir(); };
  p.querySelectorAll("[data-g]").forEach(b => b.onclick = () => { filtre.g = b.dataset.g; p.querySelectorAll("[data-g]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); remplir(); });
  $("#telRapport").onclick = () => telecharger("check-report_" + date() + ".csv", C.rapportCSV(R.problemes, Boite.ui));
}

/* ---------- OpenMetadata ---------- */
const jeton = { lire(){ try { return sessionStorage.getItem(CLE_JETON) || ""; } catch (e) { return ""; } }, ecrire(v){ try { v ? sessionStorage.setItem(CLE_JETON, v) : sessionStorage.removeItem(CLE_JETON); } catch (e) {} } };
function hote(){ // adresse nettoyée, sans « / » final ; "" si elle n'est pas valable
  try { const u = new URL($("#omHote").value.trim()); return /^https?:$/.test(u.protocol) && !u.username ? u.origin + u.pathname.replace(/\/+$/, "") : ""; } catch (e) { return ""; }
}
addEventListener("securitypolicyviolation", e => { if (/connect-src/.test(e.effectiveDirective || e.violatedDirective)) cspBloque = true; });
async function appel(chemin, signal){
  const r = await fetch(hote() + chemin, { headers: { Authorization: "Bearer " + jeton.lire(), Accept: "application/json" }, credentials: "omit", signal }), x = await r.text(); let j = null; try { j = JSON.parse(x); } catch (e) {}
  if (!r.ok || !j){ const e = new Error((j && j.message) || r.statusText || x.slice(0, 200)); e.code = r.status; throw e; }
  return j;
}
const signalCSP = () => new Promise(r => setTimeout(r, 100)); // le navigateur signale un blocage CSP juste après l'échec de fetch
const expliquer = async e => { if (e.name !== "TypeError") return t("refuse", e.code || "—", e.message); await signalCSP(); return t(cspBloque ? "csp" : "cors"); };
const avis = (id, classe, texte) => { const x = $(id); if (!x) return; x.className = "avis " + classe; x.textContent = texte; x.hidden = !texte; };
function pret(){ // adresse et clé utilisables ?
  if (!hote()){ avis("#omEtat", "b", t("hoteInvalide")); $("#omHote").focus(); return false; }
  const j = jeton.lire(), x = j && C.expiration(j);
  if (!j){ avis("#omEtat", "b", t("cleManque")); $("#omCle").focus(); return false; }
  if (x && x < new Date()){ avis("#omEtat", "b", t("expire", x.toLocaleString(Boite.ui.toLowerCase()))); return false; }
  return true;
}
function rendreOM(){
  const p = $("#pOM"), m = R && R.modele, ok = R && !R.bloquants && m.schemas.length; if (ok && !lot) lot = C.lotApi(m);
  p.innerHTML = "<h2>" + esc(t("tOM")) + "</h2>" + (ok ? "" : '<p class="avis ' + (R ? "b" : "") + '">' + esc(!R ? t("pasDico") : R.bloquants ? t("bloquants", R.bloquants) + ". " + t("bloque") : t("pasDico")) + (R && R.bloquants ? ' <button class="btn" type="button" id="voirC">' + esc(t("voirControle")) + "</button>" : "") + "</p>")
    + '<div class="champ"><label for="omHote">' + esc(t("hote")) + '</label><input id="omHote" type="url" placeholder="https://…" autocomplete="off" spellcheck="false"></div><p class="avis a" id="omClair" hidden></p>'
    + (ok ? '<div class="bloc"><h3>' + esc(t("aTitre")) + "</h3><p>" + esc(t("aIntro")) + "</p><ol><li>" + esc(t("a1", m.param.SERVICE, m.param.BASE)) + '<div class="boutons"><button class="btn" type="button" id="omOuvrir">' + esc(t("ouvrirOM")) + " ↗</button></div></li><li>" + esc(t("a2")) + '<div class="boutons">' + m.schemas.map((s, i) => '<button class="btn" type="button" data-csv="' + i + '">⤓ OM-import_' + esc(s.nom) + ".csv</button>").join("") + (m.schemas.length > 1 ? '<button class="btn" type="button" id="csvTous">⤓ ' + esc(t("toutTelecharger")) + "</button>" : "") + "</div></li><li>" + esc(t("a3")) + '<div class="boutons"><button class="btn primary" type="button" id="omImport">' + esc(t("ouvrirImport")) + ' ↗</button></div></li></ol><p class="petit">' + esc(t("aLimite")) + '</p><p class="avis b" id="omA" hidden></p>'
      + "<details><summary>" + esc(t("scriptTitre")) + "</summary><ol><li>" + esc(t("s1", lot.length)) + '<div class="boutons"><button class="btn" type="button" id="sCopier">' + esc(t("copier")) + '</button><button class="btn" type="button" id="sTel">⤓ ' + esc(t("telScript")) + "</button></div></li><li>" + esc(t("s2")) + "</li><li>" + esc(t("s3")) + "</li></ol></details>"
      + '<div class="boutons"><button class="btn" type="button" id="passer">' + esc(t("passerelle")) + "</button></div></div>" : "")
    + '<div class="bloc"><h3>' + esc(t("bTitre")) + "</h3><p>" + esc(t("bIntro")) + '</p><div class="champ"><label for="omCle">' + esc(t("cle")) + '</label><input id="omCle" type="password" autocomplete="off" spellcheck="false"><button class="btn" type="button" id="omOublier">' + esc(t("oublier")) + '</button></div><p class="petit">' + esc(t("cleAide")) + ' <span id="omExp"></span></p>'
      + '<div class="boutons"><button class="btn" type="button" id="omTester">' + esc(t("tester")) + "</button>" + (ok ? '<button class="btn" type="button" id="omBlanc">' + esc(t("aBlanc")) + '</button><button class="btn primary" type="button" id="omEnvoyer" disabled>' + esc(t("envoyer")) + '</button><button class="btn" type="button" id="omArreter" hidden>' + esc(t("arreter")) + '</button><button class="btn" type="button" id="telLot">⤓ ' + esc(t("telLot")) + "</button>" : "") + '</div><p class="avis" id="omEtat" role="status" hidden></p><progress id="omProg" hidden></progress><div id="omBilan"></div></div>'
    + '<div class="bloc"><h3>' + esc(t("cTitre")) + "</h3><p>" + esc(t("cIntro")) + '</p><div class="champ"><label for="omBase">' + esc(t("cBase")) + '</label><input id="omBase" spellcheck="false" value="' + esc(m && m.base || "") + '" placeholder="SERVICE.BASE"><button class="btn" type="button" id="omLire">' + esc(t("lireOM")) + '</button></div><p class="avis" id="omLu" role="status" hidden></p></div>';
  const h = $("#omHote"); h.value = Boite.store.get("omHote", "");
  const clair = () => { const u = hote(); avis("#omClair", "a", /^http:/.test(u) && !/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(u) ? t("hoteClair") : ""); };
  h.onchange = () => { if (hote()) Boite.store.set("omHote", hote()); clair(); }; clair();
  const expire = () => { const x = C.expiration(jeton.lire()); $("#omExp").textContent = x ? t(x < new Date() ? "expire" : "expirera", x.toLocaleString(Boite.ui.toLowerCase())) : ""; };
  const cle = $("#omCle"); cle.value = jeton.lire(); expire();
  cle.oninput = () => { jeton.ecrire(cle.value.trim()); expire(); };
  $("#omOublier").onclick = () => { jeton.ecrire(""); cle.value = ""; expire(); avis("#omEtat", "", ""); };
  if ($("#voirC")) $("#voirC").onclick = () => onglet("Controle");
  $("#omTester").onclick = async () => {
    if (!pret()) return; cspBloque = false;
    try { const v = await appel("/api/v1/system/version"), u = await appel("/api/v1/users/loggedInUser"); avis("#omEtat", "ok", t("connecte", v.version || "", u.displayName || u.name)); } catch (e) { avis("#omEtat", "b", await expliquer(e)); }
  };
  $("#omLire").onclick = async () => {
    const b = $("#omBase").value.trim(); if (!b){ $("#omBase").focus(); return; } if (!pret()) return; cspBloque = false; $("#omLire").disabled = true;
    try { const o = await C.depuisOM(appel, b, (x, y) => avis("#omLu", "", t("lu", x, y))); montrer(o, b + " (OpenMetadata)", "openmetadata"); } catch (e) { avis("#omLu", "b", await expliquer(e)); if ($("#omLire")) $("#omLire").disabled = false; }
  };
  if (!ok) return;

  const versOM = chemin => { const u = hote(); if (!u){ avis("#omA", "b", t("hoteInvalide")); h.focus(); return; } avis("#omA", "", ""); Boite.store.set("omHote", u); open(u + chemin, "_blank", "noopener"); };
  $("#omOuvrir").onclick = () => versOM("/settings/services/databases");
  $("#omImport").onclick = () => versOM("/bulk/import/database/" + encodeURIComponent(m.base));
  const csv = s => telecharger("OM-import_" + s.nom + ".csv", C.csvImport(m, s.nom));
  p.querySelectorAll("[data-csv]").forEach(b => b.onclick = () => csv(m.schemas[+b.dataset.csv]));
  if ($("#csvTous")) $("#csvTous").onclick = async () => { for (const s of m.schemas){ csv(s); await new Promise(r => setTimeout(r, 250)); } };
  const nomLot = "_" + m.param.BASE + "_" + date(), script = () => C.scriptConsole(lot, m.base, Boite.ui);
  $("#sTel").onclick = () => telecharger("OM-console-script" + nomLot + ".js", script(), "text/javascript;charset=utf-8");
  $("#telLot").onclick = () => telecharger("OM-api-batch" + nomLot + ".json", JSON.stringify(lot, null, 1), "application/json");
  $("#sCopier").onclick = async e => {
    const b = e.currentTarget, s = script();
    try { await navigator.clipboard.writeText(s); } catch (x) { const z = document.createElement("textarea"); z.value = s; document.body.append(z); z.select(); document.execCommand("copy"); z.remove(); }
    b.textContent = t("copie"); setTimeout(() => { b.textContent = t("copier"); }, 1800);
  };
  $("#passer").onclick = () => {
    const lignes = m.schemas.map((s, i) => { const c = C.lireCSV(C.csvImport(m, s.nom)); return i ? c.slice(1) : c; });
    try { sessionStorage.setItem("boite.passerelle", JSON.stringify({ nom: "OM-import_" + m.param.BASE + ".csv", csv: C.ecrireCSV([].concat(...lignes)) })); location.href = Boite.link("outils/catalogue/index.html?source=passerelle"); } catch (e) { avis("#omA", "b", t("tropGros")); }
  };
  const lancer = async aBlanc => {
    const boutons = ["#omBlanc", "#omEnvoyer", "#omTester", "#omLire"], prog = $("#omProg"); boutons.forEach(b => { $(b).disabled = true; });
    arret = new AbortController(); $("#omArreter").hidden = false; prog.hidden = false; prog.max = lot.length; prog.value = 0; $("#omBilan").innerHTML = ""; cspBloque = false;
    const b = await C.chargeur(lot, { fetch: (u, o) => fetch(u, o), base: hote(), jeton: jeton.lire(), aBlanc, signal: arret.signal, suivi: (q, e, x) => { if (aBlanc) return; prog.value = x.fait; avis("#omEtat", "", t("enCours", x.fait, x.total, q.label)); } });
    $("#omArreter").hidden = prog.hidden = true; boutons.forEach(x => { $(x).disabled = false; }); essai = essai || aBlanc; $("#omEnvoyer").disabled = !essai;
    const reseau = b.echecs.find(x => !x.code && b.arrete); if (reseau) await signalCSP();
    if (aBlanc){ avis("#omEtat", "ok", t("blancOk", b.ok)); $("#omBilan").innerHTML = "<details><summary>" + esc(t("lotVoir", lot.length)) + '</summary><div class="defile"><table class="t"><tbody>' + lot.slice(0, 500).map((q, i) => "<tr><td>" + (i + 1) + "</td><td>" + esc(q.label) + "</td><td><code>" + esc(q.method + " " + q.path) + "</code></td></tr>").join("") + "</tbody></table></div>" + (lot.length > 500 ? '<p class="petit">' + esc(t("autres", lot.length - 500)) + "</p>" : "") + "</details>"; return; }
    avis("#omEtat", b.echecs.length || b.arrete ? "b" : "ok", t("envoiFini", b.ok, b.echecs.length, b.total) + (b.arrete ? " " + t("envoiArrete") : "") + (reseau ? " " + t(cspBloque ? "csp" : "cors") : ""));
    if (b.echecs.length){
      const l = [[t("requete"), "URL", "HTTP", t("message")]].concat(b.echecs.map(x => [x.label, x.path, x.code || "—", x.message]));
      $("#omBilan").innerHTML = '<div class="defile"><table class="t"><thead><tr><th>' + l[0].map(esc).join("</th><th>") + "</th></tr></thead><tbody>" + l.slice(1, 201).map(x => "<tr><td>" + x.map(esc).join("</td><td>") + "</td></tr>").join("") + '</tbody></table></div><div class="boutons"><button class="btn" type="button" id="telBilan">⤓ ' + esc(t("rapport")) + "</button></div>";
      $("#telBilan").onclick = () => telecharger("send-report_" + date() + ".csv", C.ecrireCSV(l));
    }
  };
  $("#omEnvoyer").disabled = !essai;
  $("#omBlanc").onclick = () => lancer(true);
  $("#omEnvoyer").onclick = () => { if (pret() && confirm(t("confirmer", lot.length, hote()))) lancer(false); };
  $("#omArreter").onclick = () => arret && arret.abort();
}

/* ---------- Page ---------- */
const NOMS = ["Structure", "Controle", "OM"]; let actif = "Structure";
function onglet(n){ actif = n; for (const x of NOMS){ $("#p" + x).hidden = x !== n; const b = $("#tab" + x); b.setAttribute("aria-selected", String(x === n)); b.tabIndex = x === n ? 0 : -1; } }
function rendre(){
  document.title = t("sous"); $("#appSub").textContent = t("sous");
  document.querySelectorAll("[data-t]").forEach(e => { e.textContent = t(e.dataset.t); });
  $("#q").placeholder = t("chercher"); $("#q").setAttribute("aria-label", t("chercher"));
  $("#accueil").hidden = !!R; $("#structure").hidden = !R; $("#btnExcel").hidden = !R || origine === "dictionnaire";
  if (R){ $("#nomFichier").textContent = nomFichier; const x = $("#pastille"); x.hidden = false; x.className = "pastille " + (R.bloquants ? "b" : R.avertissements ? "a" : ""); x.textContent = R.bloquants || R.avertissements || "✓"; x.title = resume(); rendreVue(); }
  rendreControle(); if (!arret || $("#omArreter") === null || $("#omArreter").hidden) rendreOM(); // ne pas redessiner pendant un envoi
}
const exemple = () => montrer(grilles(XLSX.read(octets(window.CONVERTISSEUR_MODELES["exemple-bibliotheque.xlsx"]), { type: "array" })), t("exemple"), "dictionnaire");
NOMS.forEach((n, i) => { const b = $("#tab" + n); b.onclick = () => onglet(n); b.onkeydown = e => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d){ const x = NOMS[(i + d + 3) % 3]; onglet(x); $("#tab" + x).focus(); } }; });
$("#btnOuvrir").onclick = () => { $("#fichier").value = ""; $("#fichier").click(); };
$("#fichier").onchange = e => ouvrir(e.target.files);
$("#btnExemple").onclick = exemple;
$("#btnModele").onclick = () => telecharger("data-dictionary_FR-NL.xlsx", octets(window.CONVERTISSEUR_MODELES["modele-dictionnaire-vierge.xlsx"]), XLSX_MIME);
$("#btnExcel").onclick = enregistrerExcel;
$("#q").oninput = rendreArbre;
addEventListener("hashchange", rendreVue);
addEventListener("dragover", e => { e.preventDefault(); document.body.classList.add("depot"); });
addEventListener("dragleave", e => { if (!e.relatedTarget) document.body.classList.remove("depot"); });
addEventListener("drop", e => { e.preventDefault(); document.body.classList.remove("depot"); if (e.dataTransfer && e.dataTransfer.files.length) ouvrir(e.dataTransfer.files); });
Boite.onUi(rendre);
Boite.init(); onglet(actif);
if (new URLSearchParams(location.search).get("exemple") === "bibliotheque") exemple();
})();
