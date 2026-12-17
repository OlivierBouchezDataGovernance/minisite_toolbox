/*
 * Tests du moteur du convertisseur : node tests/convertisseur-om/tests.js
 * Les fichiers de référence sont dans reference/ ; pour les réécrire après un changement voulu : ajouter --ecrire.
 */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const OUTIL = path.join(__dirname, "../../outils/convertisseur-om"), REF = path.join(__dirname, "reference"), ECRIRE = process.argv.includes("--ecrire");
const C = require(path.join(OUTIL, "lib/convertisseur-om.js")), XLSX = require(path.join(OUTIL, "lib/xlsx.full.min.js"));
let ok = 0, ko = 0; const t = (nom, cond, detail) => { cond ? ok++ : ko++; if (!cond) console.log("ÉCHEC", nom, detail === undefined ? "" : JSON.stringify(detail).slice(0, 600)); };
const grilles = f => { const w = XLSX.read(fs.readFileSync(path.join(OUTIL, "modeles", f)), { type: "buffer" }), s = {}; for (const n of w.SheetNames) s[n] = XLSX.utils.sheet_to_json(w.Sheets[n], { header: 1, raw: true, defval: "", blankrows: true }); return s; };
const copie = o => JSON.parse(JSON.stringify(o));
const reference = (nom, texte) => { const f = path.join(REF, nom); if (ECRIRE) fs.writeFileSync(f, texte); t("référence " + nom, fs.existsSync(f) && fs.readFileSync(f, "utf8") === texte); };

/* OpenMetadata simulé : mêmes règles que le serveur pour ce que l'outil utilise (PUT = créer ou mettre à jour). */
function fauxOM(){
  const objets = new Map(), liens = new Map(), appels = []; let n = 0;
  const types = { "services/databaseServices": ["", "databaseService"], databases: ["service", "database"], databaseSchemas: ["database", "databaseSchema"], tables: ["databaseSchema", "table"], "services/pipelineServices": ["", "pipelineService"], pipelines: ["service", "pipeline"] };
  const rep = (code, corps) => ({ ok: code < 400, status: code, statusText: "", text: async () => JSON.stringify(corps) });
  const faux = async (url, o = {}) => {
    const u = new URL(url), p = u.pathname.replace("/api/v1/", ""), m = o.method || "GET"; appels.push({ m, p, o });
    if (!/^Bearer bon/.test((o.headers || {}).Authorization || "")) return rep(401, { code: 401, message: "Token refusé" });
    if (m === "GET"){
      const nom = /^(\w+)\/name\/(.+)$/.exec(p); if (nom){ const x = objets.get(nom[1].replace(/s$/, "") + ":" + decodeURIComponent(nom[2])); return x ? rep(200, x) : rep(404, { code: 404, message: nom[2] + " not found" }); }
      const de = u.searchParams.get(p === "databaseSchemas" ? "database" : "databaseSchema"), genre = types[p][1], tous = [...objets.values()].filter(x => x.genre === genre && x.parent === de), i = +(u.searchParams.get("after") || 0);
      return rep(200, { data: tous.slice(i, i + 2), paging: i + 2 < tous.length ? { after: String(i + 2) } : {} }); // pages de 2, pour tester la suite
    }
    const b = JSON.parse(o.body);
    if (p === "lineage"){ const e = b.edge, ids = [...objets.values()].map(x => x.id); if (![e.fromEntity, e.toEntity].every(x => ids.includes(x.id) && x.type)) return rep(404, { message: "entity not found" }); liens.set(e.fromEntity.id + ">" + e.toEntity.id, b); return rep(200, {}); }
    const [cleParent, genre] = types[p], parent = cleParent ? b[cleParent] : "", fqn = (parent ? parent + "." : "") + b.name;
    if (parent && ![...objets.values()].some(x => x.fullyQualifiedName === parent)) return rep(404, { message: parent + " not found" });
    if (genre === "table"){
      if (b.columns.filter(c => c.constraint === "PRIMARY_KEY").length > 1) return rep(400, { message: "Table can have only one column with PRIMARY_KEY" });
      for (const c of b.columns) if (/^(CHAR|VARCHAR|BINARY|VARBINARY)$/.test(c.dataType) && !c.dataLength) return rep(400, { message: "dataLength" });
      for (const c of b.tableConstraints || []) for (const r of c.referredColumns || []){ const x = objets.get("table:" + r.split(".").slice(0, -1).join(".")); if (!x || !x.columns.some(y => y.name === r.split(".").pop())) return rep(404, { message: r + " not found" }); }
    }
    const k = genre + ":" + fqn, avant = objets.get(k);
    objets.set(k, Object.assign({}, b, { id: avant ? avant.id : "id" + ++n, genre, parent, fullyQualifiedName: fqn, service: genre === "database" ? { name: b.service, displayName: objets.get("databaseService:" + b.service).displayName } : b.service, serviceType: b.serviceType || "CustomDatabase" }));
    return rep(avant ? 200 : 201, objets.get(k));
  };
  return { fetch: faux, objets, liens, appels };
}

(async () => {
  /* Modèle vierge et exemple */
  const vierge = C.lire(grilles("modele-dictionnaire-vierge.xlsx"));
  t("modèle vierge sans erreur", vierge.bloquants === 0, vierge.problemes);
  const E = grilles("exemple-bibliotheque.xlsx"), R = C.lire(E), M = R.modele;
  /* Le même dictionnaire avec les en-têtes dans chaque langue, sans les lignes d'explication. G : noms internes, pour les pièges. */
  const traduit = i => { const s = {}; for (const o in C.NOMS){ const n = i ? C.NOMS[o][i] : C.CONTRAT[o]; s[i ? C.NOMS[o][0][i - 1] : o] = [n.slice(), ...E[C.NOMS[o][0][0]].slice(5)]; } return s; }, G = traduit(0);
  for (const [l, i] of [["français", 0], ["anglais", 1], ["néerlandais", 2]]){ const x = C.lire(traduit(i)); t("en-têtes en " + l, !x.problemes.length && JSON.stringify(C.lotApi(x.modele)) === JSON.stringify(C.lotApi(M)), x.problemes); }
  for (const o in C.CONTRAT) t("autant de noms EN et NL que de colonnes : " + o, C.NOMS[o][1].length === C.CONTRAT[o].length && C.NOMS[o][2].length === C.CONTRAT[o].length);
  { const k = { BASE: "DATABANK", ENVOYER_DOMAINES: "DOMEINEN_VERSTUREN" }, d = copie(traduit(2)); d.Parameters.forEach(l => { if (l[0] === "DATABASE") l[0] = k.BASE; if (l[0] === "SEND_DOMAINS"){ l[0] = k.ENVOYER_DOMAINES; l[1] = "nee"; } }); t("paramètres en néerlandais", !C.lire(d).problemes.length, C.lire(d).problemes); }
  { const sans = l => l.map(x => x.replace("**FR**", "").replace("**NL**", "")).join(), b = JSON.stringify(C.lotApi(M)); t("aucune mention technique en français", !/Niveau de modèle|Liste de référence|Statut|Liens logiques|Via :|Clés |Lignage /.test(b), sans([b])); }
  t("exemple sans erreur ni avertissement", R.problemes.length === 0, R.problemes);
  t("exemple : 2 schémas, 6 tables, 30 colonnes, 2 flux", M.schemas.length === 2 && M.tables.length === 6 && M.tables.reduce((a, x) => a + x.colonnes.length, 0) === 30 && M.pipelines.length === 2, M.schemas.length);
  t("exemple : 4 clés étrangères", M.relations.filter(r => r.type === "FK").length === 4, M.relations.map(r => r.type));
  for (const s of M.schemas) reference("OM-import_" + s.nom + ".csv", C.csvImport(M, s.nom));
  const lot = C.lotApi(M); reference("OM-lot-api.json", JSON.stringify(lot, null, 1) + "\n");

  /* CSV : aller-retour, séparateurs, guillemets */
  const g = [["a", "b"], ['x "y"', "l1\nl2"], [" z ", "1,2;3"]];
  t("CSV aller-retour", JSON.stringify(C.lireCSV(C.ecrireCSV(g))) === JSON.stringify(g));
  t("CSV point-virgule", C.lireCSV("a;b\r\n1,5;2\r\n")[1][0] === "1,5");
  t("CSV précédé d'un titre", C.lireCSV("Export du jour\na;b\n1;2\n")[1].length === 2);
  const parCSV = {}; for (const o of Object.keys(E)) parCSV[o] = C.lireCSV(C.ecrireCSV(E[o]));
  for (const o of Object.keys(E)) t("CSV à point-virgule, comme Excel : " + o, JSON.stringify(C.lireCSV(E[o].map(l => l.map(v => /[;"\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : v).join(";")).join("\r\n"))) === JSON.stringify(E[o].map(l => l.map(String))));
  t("dictionnaire en CSV = dictionnaire Excel", JSON.stringify(C.lotApi(C.lire(parCSV).modele)) === JSON.stringify(lot));

  /* Un piège par contrôle */
  const col = (o, n) => C.CONTRAT[o].findIndex(x => x.replace("*", "") === n);
  const changer = (o, l, n, v) => d => { d[o][l][col(o, n)] = v; };
  const ajouter = (o, v) => d => { d[o].push(C.CONTRAT[o].map(c => v[c.replace("*", "")] || "")); };
  const param = (k, v) => d => { const l = d.Parametres.find(x => x[0] === k); if (l) l[1] = v; else d.Parametres.push([k, v, ""]); };
  const REL = { schema_source: "CATALOG", table_source: "WORK", colonnes_source: "AUTHOR_ID", schema_cible: "CATALOG", table_cible: "AUTHOR", type_relation: "Foreign key" };
  const PIEGES = {
    onglet_absent: d => { delete d.Tables; }, colonne_absente: d => { d.Tables[0][1] = ""; }, colonne_inconnue: d => { d.Tables[0].push("couleur"); }, onglet_inconnu: d => { d.Brouillon = []; },
    cle_inconnue: param("COULEUR", "bleu"), parametre_absent: param("DATABASE", ""), valeur_absente: changer("Colonnes", 1, "type_donnees", ""), code_invalide: changer("Tables", 1, "table", "MA TABLE"),
    doublon: d => { d.Schemas.push(d.Schemas[1]); }, schema_inconnu: changer("Tables", 1, "schema", "ABSENT"), table_inconnue: ajouter("Colonnes", { schema: "CATALOG", table: "ABSENTE", colonne: "X", nom_fr: "x", nom_nl: "x", type_donnees: "INT" }),
    table_sans_colonne: ajouter("Tables", { schema: "CATALOG", table: "VIDE", nom_fr: "v", nom_nl: "v" }), type_inconnu: changer("Colonnes", 1, "type_donnees", "TEXTE"), longueur_absente: d => { const l = d.Colonnes.find(x => x[col("Colonnes", "type_donnees")] === "VARCHAR"); l[col("Colonnes", "longueur")] = ""; },
    longueur_invalide: changer("Colonnes", 1, "longueur", "long"), ordre_invalide: changer("Colonnes", 1, "ordre", "premier"), oui_non: changer("Colonnes", 2, "obligatoire", "peut-être"), valeur_hors_liste: changer("Tables", 1, "type_table", "Tableau"),
    owner_invalide: changer("Tables", 1, "owner", "Équipe X"), cible_absente: ajouter("Relations", Object.assign({}, REL, { table_cible: "ABSENTE" })), colonne_relation: ajouter("Relations", Object.assign({}, REL, { colonnes_source: "ABSENTE" })),
    nombre_colonnes: ajouter("Relations", Object.assign({}, REL, { colonnes_source: "AUTHOR_ID|TITLE" })), cible_sans_cle: ajouter("Relations", Object.assign({}, REL, { schema_cible: "LENDING", table_cible: "V_OVERDUE_LOANS" })),
    noeud_invalide: ajouter("Lignage", { source_type: "fichier", source: "X", cible_type: "table", cible: "CATALOG.WORK" }), lignage_table: ajouter("Lignage", { source_type: "table", source: "CATALOG.ABSENTE", cible_type: "table", cible: "CATALOG.WORK" }),
    domaine_sans_om: d => { param("SEND_DOMAINS", "JA")(d); changer("Tables", 1, "domaine", "Inconnu")(d); }, nom_vide: changer("Tables", 1, "nom_nl", ""), vide: d => { for (const o of ["Schemas", "Tables", "Colonnes", "Relations", "Lignage"]) d[o] = d[o].slice(0, 1); }
  };
  t("un piège par contrôle", Object.keys(C.MESSAGES).every(k => PIEGES[k]), Object.keys(C.MESSAGES).filter(k => !PIEGES[k]));
  for (const k in PIEGES){
    const d = copie(G); PIEGES[k](d); const r = C.lire(d), p = r.problemes.find(x => x.code === k);
    t("piège " + k, !!p && p.gravite === C.MESSAGES[k][0], r.problemes.map(x => x.code));
    if (p) for (const l of ["FR", "NL", "EN", "DE"]) t("message " + k + " " + l, !/\{\d\}|undefined/.test(C.message(p, l)), C.message(p, l));
    if (C.MESSAGES[k][0] === "a") t("avertissement non bloquant " + k, r.bloquants === 0, r.problemes.filter(x => x.gravite === "b"));
  }
  { const d = copie(G); changer("Colonnes", 2, "type_donnees", "TEXTE")(d); const p = C.lire(d).problemes.find(x => x.code === "type_inconnu"); t("numéro de ligne Excel", p.ligne === 3, p); t("rapport CSV", C.lireCSV(C.rapportCSV([p], "FR"))[1].slice(0, 3).join() === "bloquant,Colonnes,3"); }

  /* Envoi à OpenMetadata, puis rejeu : pas de doublon */
  const om = fauxOM(), opt = { fetch: om.fetch, base: "http://om.test", jeton: "bon.jeton" };
  const blanc = await C.chargeur(lot, Object.assign({ aBlanc: true }, opt)); t("à blanc : aucun appel", om.appels.length === 0 && blanc.ok === lot.length);
  const b1 = await C.chargeur(lot, opt); t("envoi complet", b1.ok === lot.length && !b1.echecs.length, b1.echecs);
  const n = om.objets.size, l = om.liens.size; const b2 = await C.chargeur(lot, opt); t("rejeu sans doublon", b2.ok === lot.length && om.objets.size === n && om.liens.size === l, [n, om.objets.size]);
  t("clés étrangères envoyées", [...om.objets.values()].filter(x => x.genre === "table").flatMap(x => x.tableConstraints || []).filter(x => x.constraintType === "FOREIGN_KEY").length >= 4);
  const b3 = await C.chargeur(lot, Object.assign({}, opt, { jeton: "mauvais" })); t("jeton refusé : arrêt immédiat", b3.arrete && b3.fait === 1 && b3.echecs[0].code === 401, b3);
  const b4 = await C.chargeur(lot, Object.assign({}, opt, { fetch: async () => { throw new TypeError("Failed to fetch"); } })); t("serveur injoignable : arrêt immédiat", b4.arrete && b4.fait === 1);
  const stop = new AbortController(), b5 = await C.chargeur(lot, Object.assign({}, opt, { signal: stop.signal, suivi: (q, e, b) => { if (b.fait === 3) stop.abort(); } })); t("arrêt demandé", b5.arrete && b5.fait === 3, b5);

  /* Export depuis OpenMetadata : le dictionnaire relu redonne les mêmes structures */
  const appel = async c => { const r = await om.fetch("http://om.test" + c, { headers: { Authorization: "Bearer bon" } }), x = JSON.parse(await r.text()); if (!r.ok) throw new Error(x.message); return x; };
  const relu = C.lire(await C.depuisOM(appel, M.base)); t("export relu sans erreur bloquante", !relu.bloquants, relu.problemes);
  const forme = m => m.tables.map(x => [x.id, x.type, x.niveau_modele, x.description_fr, x.description_nl, x.cle, x.colonnes.map(c => [c.nom, c.typeAffiche, c.cle, c.obligatoire || c.cle, c.description_fr, c.description_nl, c.nom_fr, c.nom_nl])]);
  t("export = dictionnaire de départ", JSON.stringify(forme(relu.modele)) === JSON.stringify(forme(M)));

  /* Script console : même résultat, et aucun jeton dans les fichiers produits */
  const script = C.scriptConsole(lot, M.base, "NL"), executer = async (code, jeton) => {
    const faux = fauxOM(), journal = [], w = {}, cx = vm.createContext({ window: w, location: { origin: "http://om.test" }, console: { log: (...a) => journal.push(a.join(" ")), error: (...a) => journal.push(a.join(" ")), table(){} }, fetch: faux.fetch, localStorage: { getItem: () => null }, prompt: () => jeton, URL });
    await vm.runInContext(code.replace(/\}\)\((true|false)\);\s*$/, "})($1)"), cx); return { faux, journal, bilan: w.__omProg };
  };
  const e1 = await executer(script, ""); t("script à blanc par défaut", e1.faux.appels.length === 0 && e1.bilan.ok === lot.length);
  const e2 = await executer(script.replace(/\}\)\(true\);\s*$/, "})(false);"), "bon.secret"); t("script réel", e2.bilan.ok === lot.length && e2.faux.objets.size === n, e2.bilan); t("jeton absent du journal", !e2.journal.join().includes("bon.secret"));

  /* Liste de colonnes brute */
  const brut = C.lireCSV("TABLE_SCHEMA,TABLE_NAME,COLUMN_NAME,ORDINAL_POSITION,IS_NULLABLE,DATA_TYPE,CHARACTER_MAXIMUM_LENGTH,NUMERIC_PRECISION,NUMERIC_SCALE\nventes,client,id,1,NO,integer,,32,0\nventes,client,nom,2,YES,character varying,80,,\nventes,facture,total,1,YES,numeric,,10,2\n");
  const rb = C.lire(C.depuisListe(brut, C.devinerColonnes(brut[0]), { SERVICE: "S", BASE: "B" })); t("liste brute reconnue", !rb.bloquants && rb.modele.tables.length === 2 && rb.modele.parTable.get("ventes.client").parNom.get("nom").typeAffiche === "varchar(80)" && rb.modele.parTable.get("ventes.facture").parNom.get("total").typeAffiche === "numeric(10,2)", rb.problemes);

  t("noms tous vides : un seul avertissement par onglet", rb.problemes.filter(x => x.code === "nom_vide" && x.onglet === "Colonnes").length === 2, rb.problemes);

  { const e = ["schema", "table", "colonne", "type", "longueur", "description", "nul", "cle", "ordre"], h = ["owner", "table_name", "column_name", "data_type", "size", "remarks", "nullable", "pk", "position"], g = [h, ["S", "T", "C", "int", "", "texte", "N", "Y", "1"]], d = C.devinerColonnes(h);
    for (const [langue, champ] of [["FR", "description_fr"], ["NL", "description_nl"], ["", "description"]]){ const m = C.lire(C.depuisListe(g, d, { langue })).modele.tables[0].colonnes[0]; t("langue des descriptions : " + (langue || "autre"), m[champ] === "texte" && ["description_fr", "description_nl", "description"].filter(x => m[x]).length === 1, m); } }

  /* Volume : 5 000 colonnes en moins de 3 s */
  const gros = copie(G); gros.Schemas.push(["GROS", "g", "g"]); for (let i = 0; i < 250; i++){ ajouter("Tables", { schema: "GROS", table: "T" + i, nom_fr: "t", nom_nl: "t" })(gros); for (let j = 0; j < 20; j++) ajouter("Colonnes", { schema: "GROS", table: "T" + i, ordre: String(j + 1), colonne: "C" + j, nom_fr: "c", nom_nl: "c", type_donnees: "INT" })(gros); }
  const d0 = Date.now(), rg = C.lire(gros); for (const s of rg.modele.schemas) C.csvImport(rg.modele, s.nom); C.lotApi(rg.modele); t("5 000 colonnes en moins de 3 s", !rg.bloquants && Date.now() - d0 < 3000, Date.now() - d0);

  const jwt = e => "a." + Buffer.from(JSON.stringify({ exp: e })).toString("base64url") + ".c"; t("expiration du jeton", C.expiration(jwt(1e9)).getTime() === 1e12 && C.expiration("bot") === null);
  console.log(ok + " tests réussis, " + ko + " échec(s)"); process.exitCode = ko ? 1 : 0;
})();
