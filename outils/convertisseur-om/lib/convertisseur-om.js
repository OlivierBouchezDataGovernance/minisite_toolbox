/*
 * Convertisseur de dictionnaire → OpenMetadata : moteur.
 * Sans dépendance au DOM ni à une bibliothèque : le même fichier sert à la page, aux tests (Node) et à un usage en ligne de commande.
 *
 * Entrée  : des onglets { nom: [[cellule, …], …] } (la première ligne contient les en-têtes).
 * Modèle  : { param, schemas, tables, relations, lignage, pipelines } — voir lire().
 * Sorties : CSV d'import récursif, lot de requêtes API, script console, rapport de contrôle.
 */
(function(racine, fabrique){
  if (typeof module === "object" && module.exports) module.exports = fabrique();
  else racine.ConvertisseurOM = fabrique();
})(typeof self !== "undefined" ? self : this, function(){
"use strict";

/* ---------- Contrat du dictionnaire ---------- */
const CONTRAT = {
  Parametres: ["cle*", "valeur", "commentaire_fr", "commentaire_nl"],
  Schemas: ["schema*", "nom_fr", "nom_nl", "description_fr", "description_nl", "domaine", "owner", "niveau_modele", "source", "statut"],
  Tables: ["schema*", "table*", "nom_fr", "nom_nl", "description_fr", "description_nl", "type_table", "niveau_modele", "niveau_metier", "domaine", "owner", "tags", "termes_glossaire", "source", "statut"],
  Colonnes: ["schema*", "table*", "ordre", "colonne*", "nom_fr", "nom_nl", "type_donnees*", "longueur", "cle_primaire", "obligatoire", "description_fr", "description_nl", "liste_reference", "tags", "termes_glossaire", "source", "statut"],
  Relations: ["nom", "schema_source*", "table_source*", "colonnes_source*", "schema_cible*", "table_cible*", "colonnes_cible", "type_relation", "description_fr", "description_nl", "source"],
  Lignage: ["source_type*", "source*", "libelle_source_fr", "libelle_source_nl", "cible_type*", "cible*", "via", "description_fr", "description_nl", "source_doc"],
  Listes: ["type_donnees", "oui_non", "type_table", "niveau_modele", "type_relation", "type_noeud", "domaine", "nom_domaine_om"]
};
/* Colonnes de texte sans langue indiquée : acceptées partout, absentes du modèle Excel (qui a une colonne par langue). */
const SANS_LANGUE = { Parametres: ["commentaire"], Schemas: ["description"], Tables: ["description"], Colonnes: ["description"], Relations: ["description"], Lignage: ["libelle_source", "description"], Listes: [] };
/* Aucune langue n'est privilégiée : onglets et colonnes s'écrivent en anglais (modèle Excel), en français (CONTRAT) ou en néerlandais, sans distinction. */
const NOMS = {
  Parametres: [["Parameters", "Parameters"], "key value comment_fr comment_nl", "sleutel waarde commentaar_fr commentaar_nl"],
  Schemas: [["Schemas", "Schema's"], "schema name_fr name_nl description_fr description_nl domain owner model_level source status", "schema naam_fr naam_nl beschrijving_fr beschrijving_nl domein eigenaar modelniveau bron status"],
  Tables: [["Tables", "Tabellen"], "schema table name_fr name_nl description_fr description_nl table_type model_level business_level domain owner tags glossary_terms source status", "schema tabel naam_fr naam_nl beschrijving_fr beschrijving_nl type_tabel modelniveau bedrijfsniveau domein eigenaar tags woordenlijsttermen bron status"],
  Colonnes: [["Columns", "Kolommen"], "schema table order column name_fr name_nl data_type length primary_key required description_fr description_nl reference_list tags glossary_terms source status", "schema tabel volgorde kolom naam_fr naam_nl gegevenstype lengte primaire_sleutel verplicht beschrijving_fr beschrijving_nl referentielijst tags woordenlijsttermen bron status"],
  Relations: [["Relations", "Relaties"], "name source_schema source_table source_columns target_schema target_table target_columns relation_type description_fr description_nl source", "naam bronschema brontabel bronkolommen doelschema doeltabel doelkolommen type_relatie beschrijving_fr beschrijving_nl bron"],
  Lignage: [["Lineage", "Herkomst"], "source_type source source_label_fr source_label_nl target_type target via description_fr description_nl source_document", "brontype bron bronlabel_fr bronlabel_nl doeltype doel via beschrijving_fr beschrijving_nl brondocument"],
  Listes: [["Lists", "Lijsten"], "data_type yes_no table_type model_level relation_type node_type domain om_domain_name", "gegevenstype ja_nee type_tabel modelniveau type_relatie type_knooppunt domein om_domeinnaam"]
};
for (const o in NOMS) for (const i of [1, 2]) NOMS[o][i] = NOMS[o][i].split(" ");
const NOMS_SANS_LANGUE = { commentaire: ["comment", "commentaar"], description: ["description", "beschrijving"], libelle_source: ["source_label", "bronlabel"] };
const CLES_AUTRES = { BASE: ["DATABASE", "DATABANK"], BASE_DISPLAY: ["DATABASE_DISPLAY", "DATABANK_DISPLAY"], BASE_DISPLAY_FR: ["DATABASE_DISPLAY_FR", "DATABANK_DISPLAY_FR"], BASE_DISPLAY_NL: ["DATABASE_DISPLAY_NL", "DATABANK_DISPLAY_NL"],
  TAG_NIVEAU_MODELE: ["MODEL_LEVEL_TAG", "TAG_MODELNIVEAU"], ENVOYER_DOMAINES: ["SEND_DOMAINS", "DOMEINEN_VERSTUREN"], VERSION_OM: ["OM_VERSION", "OM_VERSIE"] };
/* Nom interne d'une colonne écrite dans l'une des trois langues, ou null. */
function colonneInterne(o, e){
  const cles = tete(o); if (cles.includes(e) || SANS_LANGUE[o].includes(e)) return e;
  for (const i of [1, 2]){ const j = NOMS[o][i].indexOf(e); if (j >= 0) return cles[j]; }
  return SANS_LANGUE[o].find(c => NOMS_SANS_LANGUE[c].includes(e)) || null;
}
const enAnglais = (o, c) => { const i = tete(o).indexOf(c); return i >= 0 ? NOMS[o][1][i] : CLES_AUTRES[c] ? CLES_AUTRES[c][0] : c; };
const ONGLETS_OBLIGATOIRES = ["Parametres", "Schemas", "Tables", "Colonnes"];
const CLES = ["SERVICE", "SERVICE_DISPLAY_FR", "SERVICE_DISPLAY_NL", "SERVICE_DISPLAY", "SERVICE_TYPE", "BASE", "BASE_DISPLAY_FR", "BASE_DISPLAY_NL", "BASE_DISPLAY", "PIPELINE_SERVICE", "TAG_NIVEAU_MODELE", "ENVOYER_DOMAINES", "VERSION_OM"];
/* Types acceptés : ceux d'OpenMetadata, sans ARRAY, MAP, STRUCT et UNION, qui demandent une structure imbriquée. */
const TYPES = ["BIGINT", "BINARY", "BIT", "BLOB", "BOOLEAN", "BYTEA", "CHAR", "CLOB", "DATE", "DATETIME", "DECIMAL", "DOUBLE", "ENUM", "FLOAT", "GEOGRAPHY", "GEOMETRY", "IMAGE", "INT", "INTERVAL", "JSON", "LONGBLOB", "MEDIUMTEXT", "MONEY", "NTEXT", "NUMBER", "NUMERIC", "ROWID", "SMALLINT", "STRING", "TEXT", "TIME", "TIMESTAMP", "TIMESTAMPZ", "TINYINT", "UNKNOWN", "UUID", "VARBINARY", "VARCHAR", "XML", "YEAR"];
const LONGUEUR_DEFAUT = { CHAR: 1, VARCHAR: 255, BINARY: 1, VARBINARY: 255 };
const TYPES_TABLE = ["Regular", "View", "External"];
const TYPES_RELATION = { FK: "Foreign key", LISTE: "Reference list", POLY: "Logical link" };
const CODE = /^[A-Za-z0-9_]+$/;
const ENTETE_CSV = ["name*", "displayName", "description", "owner", "tags", "glossaryTerms", "tiers", "certification", "retentionPeriod", "sourceUrl", "domains", "extension", "entityType*", "fullyQualifiedName", "column.dataTypeDisplay", "column.dataType", "column.arrayDataType", "column.dataLength", "storedProcedure.code", "storedProcedure.language"];

/* ---------- Messages de contrôle (b : bloquant, a : avertissement) : FR, NL, EN, DE ---------- */
const MESSAGES = {
  onglet_absent: ["b", "Onglet obligatoire absent : {0}", "Verplicht tabblad ontbreekt: {0}", "Required sheet missing: {0}", "Pflichtblatt fehlt: {0}"],
  colonne_absente: ["b", "Colonne obligatoire absente : {0}", "Verplichte kolom ontbreekt: {0}", "Required column missing: {0}", "Pflichtspalte fehlt: {0}"],
  colonne_inconnue: ["a", "Colonne inconnue, ignorée : {0}", "Onbekende kolom, genegeerd: {0}", "Unknown column, ignored: {0}", "Unbekannte Spalte, ignoriert: {0}"],
  onglet_inconnu: ["a", "Onglet inconnu, ignoré : {0}", "Onbekend tabblad, genegeerd: {0}", "Unknown sheet, ignored: {0}", "Unbekanntes Blatt, ignoriert: {0}"],
  cle_inconnue: ["a", "Paramètre inconnu, ignoré : {0}", "Onbekende parameter, genegeerd: {0}", "Unknown parameter, ignored: {0}", "Unbekannter Parameter, ignoriert: {0}"],
  parametre_absent: ["b", "Paramètre obligatoire absent ou vide : {0}", "Verplichte parameter ontbreekt of is leeg: {0}", "Required parameter missing or empty: {0}", "Pflichtparameter fehlt oder ist leer: {0}"],
  valeur_absente: ["b", "Valeur obligatoire vide : {0}", "Verplichte waarde is leeg: {0}", "Required value is empty: {0}", "Pflichtwert ist leer: {0}"],
  code_invalide: ["b", "{0} « {1} » : seuls les caractères A-Z, a-z, 0-9 et _ sont admis", "{0} “{1}”: alleen de tekens A-Z, a-z, 0-9 en _ zijn toegelaten", "{0} “{1}”: only the characters A-Z, a-z, 0-9 and _ are allowed", "{0} „{1}“: nur die Zeichen A-Z, a-z, 0-9 und _ sind erlaubt"],
  doublon: ["b", "Doublon : {0} (déjà défini ligne {1})", "Dubbel: {0} (al gedefinieerd op rij {1})", "Duplicate: {0} (already defined on row {1})", "Doppelt: {0} (bereits in Zeile {1} definiert)"],
  schema_inconnu: ["b", "Schéma inconnu : {0}", "Onbekend schema: {0}", "Unknown schema: {0}", "Unbekanntes Schema: {0}"],
  table_inconnue: ["b", "Table inconnue : {0}", "Onbekende tabel: {0}", "Unknown table: {0}", "Unbekannte Tabelle: {0}"],
  table_sans_colonne: ["b", "Table sans colonne : {0} (OpenMetadata en exige au moins une)", "Tabel zonder kolom: {0} (OpenMetadata vereist er minstens één)", "Table without columns: {0} (OpenMetadata requires at least one)", "Tabelle ohne Spalte: {0} (OpenMetadata verlangt mindestens eine)"],
  type_inconnu: ["b", "Type de données hors liste : {0}", "Gegevenstype niet in de lijst: {0}", "Data type not in the list: {0}", "Datentyp nicht in der Liste: {0}"],
  longueur_absente: ["a", "{0} sans longueur : {1} appliqué par défaut", "{0} zonder lengte: standaard {1} toegepast", "{0} without length: default {1} applied", "{0} ohne Länge: Standardwert {1} verwendet"],
  longueur_invalide: ["b", "Longueur non valable : {0}", "Ongeldige lengte: {0}", "Invalid length: {0}", "Ungültige Länge: {0}"],
  ordre_invalide: ["a", "Ordre non numérique, ignoré : {0}", "Volgorde is geen getal, genegeerd: {0}", "Order is not a number, ignored: {0}", "Reihenfolge ist keine Zahl, ignoriert: {0}"],
  oui_non: ["a", "{0} : « {1} » n'est ni O ni N, lu comme N", "{0}: “{1}” is geen O of N, gelezen als N", "{0}: “{1}” is neither O nor N, read as N", "{0}: „{1}“ ist weder O noch N, als N gelesen"],
  valeur_hors_liste: ["a", "{0} : « {1} » hors liste, remplacé par « {2} »", "{0}: “{1}” niet in de lijst, vervangen door “{2}”", "{0}: “{1}” not in the list, replaced by “{2}”", "{0}: „{1}“ nicht in der Liste, ersetzt durch „{2}“"],
  owner_invalide: ["b", "Propriétaire « {0} » : écrire team:NOM ou user:login", "Eigenaar “{0}”: schrijf team:NAAM of user:login", "Owner “{0}”: write team:NAME or user:login", "Eigentümer „{0}“: team:NAME oder user:login schreiben"],
  cible_absente: ["a", "Relation ignorée, table cible absente : {0}", "Relatie genegeerd, doeltabel ontbreekt: {0}", "Relation ignored, target table missing: {0}", "Beziehung ignoriert, Zieltabelle fehlt: {0}"],
  colonne_relation: ["b", "Relation : colonne inconnue {0}", "Relatie: onbekende kolom {0}", "Relation: unknown column {0}", "Beziehung: unbekannte Spalte {0}"],
  nombre_colonnes: ["b", "Relation : {0} colonne(s) source pour {1} colonne(s) cible", "Relatie: {0} bronkolom(men) voor {1} doelkolom(men)", "Relation: {0} source column(s) for {1} target column(s)", "Beziehung: {0} Quellspalte(n) für {1} Zielspalte(n)"],
  cible_sans_cle: ["a", "Relation ignorée : {0} n'a pas de clé primaire et target_columns est vide", "Relatie genegeerd: {0} heeft geen primaire sleutel en target_columns is leeg", "Relation ignored: {0} has no primary key and target_columns is empty", "Beziehung ignoriert: {0} hat keinen Primärschlüssel und target_columns ist leer"],
  noeud_invalide: ["b", "{0} : « {1} » doit être « pipeline » ou « table »", "{0}: “{1}” moet “pipeline” of “table” zijn", "{0}: “{1}” must be “pipeline” or “table”", "{0}: „{1}“ muss „pipeline“ oder „table“ sein"],
  lignage_table: ["b", "Lignage vers une table inconnue : {0}", "Lineage naar een onbekende tabel: {0}", "Lineage to an unknown table: {0}", "Lineage zu einer unbekannten Tabelle: {0}"],
  domaine_sans_om: ["a", "Domaine sans correspondance dans l'onglet Lists : {0}", "Domein zonder overeenkomst in tabblad Lists: {0}", "Domain without a match in the Lists sheet: {0}", "Domäne ohne Entsprechung im Blatt Lists: {0}"],
  nom_vide: ["a", "{0} vide (FR et NL sont à égalité)", "{0} leeg (FR en NL zijn gelijkwaardig)", "{0} empty (FR and NL have equal status)", "{0} leer (FR und NL sind gleichrangig)"],
  vide: ["a", "Le dictionnaire ne contient encore aucun schéma", "Het woordenboek bevat nog geen enkel schema", "The dictionary does not contain any schema yet", "Das Verzeichnis enthält noch kein Schema"]
};
const RANG = { FR: 1, NL: 2, EN: 3, DE: 4 };
function message(p, langue){ const m = MESSAGES[p.code]; return m[RANG[langue] || 1].replace(/\{(\d)\}/g, (_, i) => p.args[i] === undefined ? "" : p.args[i]); }

/* ---------- Petits outils ---------- */
const txt = v => v === null || v === undefined ? "" : String(v).replace(/\r\n?/g, "\n").trim();
const plat = s => txt(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const cleEntete = s => plat(s).replace(/\*/g, "").trim().replace(/[\s-]+/g, "_");
const liste = (s, sep) => txt(s).split(sep).map(x => x.trim()).filter(Boolean);
const bilingue = (fr, nl) => fr && nl && fr !== nl ? fr + " / " + nl : fr || nl || "";
const tete = o => CONTRAT[o].map(c => c.replace("*", ""));

/* ---------- CSV ---------- */
function lireCSV(texte){
  texte = String(texte).replace(/^\ufeff/, "");
  const sepLigne = /^sep=(.)\r?\n/i.exec(texte);
  if (sepLigne) texte = texte.slice(sepLigne[0].length);
  let d = sepLigne ? sepLigne[1] : "";
  if (!d){ // séparateur présent dans le plus de lignes (sur 20), hors guillemets ; à égalité, le plus fréquent dans la première de ces lignes
    const s = [",", ";", "\t", "|"], n = { ",": 0, ";": 0, "\t": 0, "|": 0 }, vu = {}, premier = {}; let q = false, k = 0;
    const fin = () => { for (const c of s) if (n[c]){ vu[c] = (vu[c] || 0) + 1; if (!premier[c]) premier[c] = n[c]; n[c] = 0; } };
    for (const c of texte){ if (c === '"') q = !q; else if (!q && c === "\n"){ fin(); if (++k === 20) break; } else if (!q && c in n) n[c]++; }
    fin(); d = s.sort((a, b) => (vu[b] || 0) - (vu[a] || 0) || (premier[b] || 0) - (premier[a] || 0))[0];
  }
  const lignes = []; let l = [], v = "", q = false;
  for (let i = 0; i < texte.length; i++){
    const c = texte[i];
    if (q){ if (c === '"'){ if (texte[i + 1] === '"'){ v += '"'; i++; } else q = false; } else v += c; }
    else if (c === '"' && v === "") q = true;
    else if (c === d){ l.push(v); v = ""; }
    else if (c === "\n" || c === "\r"){ if (c === "\r" && texte[i + 1] === "\n") i++; l.push(v); lignes.push(l); l = []; v = ""; }
    else v += c;
  }
  if (v !== "" || l.length){ l.push(v); lignes.push(l); }
  return lignes;
}
const celluleCSV = v => { const s = v === null || v === undefined ? "" : String(v); return /[",\n\r]/.test(s) || /^\s|\s$/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const ecrireCSV = lignes => "\ufeff" + lignes.map(l => l.map(celluleCSV).join(",")).join("\r\n") + "\r\n";

/* ---------- Lecture et contrôles ---------- */
function nomOnglet(nom){ const n = plat(nom).replace(/[^a-z]/g, ""); return Object.keys(CONTRAT).find(o => plat(o) === n || NOMS[o][0].some(x => plat(x).replace(/[^a-z]/g, "") === n)) || null; }

/* Lit un onglet en objets { colonne: valeur, _l: numéro de ligne }. Des lignes d'explication peuvent précéder les en-têtes :
   ceux-ci sont la ligne, parmi les 15 premières, où le plus de noms de colonnes sont reconnus (la dernière à égalité). */
function objets(nom, grille, prob, infos){
  const attendues = CONTRAT[nom], cles = tete(nom).concat(SANS_LANGUE[nom]);
  const lireTete = l => (l || []).map(cleEntete).map(e => colonneInterne(nom, e) || e), sortie = [];
  let d = 0, mieux = 0; for (let i = 0; i < Math.min(15, grille.length); i++){ const n = new Set(lireTete(grille[i]).filter(e => cles.includes(e))).size; if (n && n >= mieux){ mieux = n; d = i; } }
  const entetes = lireTete(grille[d]), noms = {}; entetes.forEach((e, i) => { noms[e] = noms[e] || txt(grille[d][i]).replace(/\*/g, "").trim(); });
  infos[nom] = { tete: d + 1, noms };
  entetes.forEach((e, i) => { if (e && !cles.includes(e)) prob("colonne_inconnue", nom, d + 1, txt(grille[d][i])); });
  let complet = true;
  for (const c of attendues) if (c.endsWith("*") && !entetes.includes(c.slice(0, -1))){ prob("colonne_absente", nom, d + 1, c.slice(0, -1)); complet = false; }
  if (!complet) return sortie;
  for (let i = d + 1; i < grille.length; i++){
    const g = grille[i] || [], o = { _l: i + 1 }; let plein = false;
    entetes.forEach((e, j) => { if (!cles.includes(e) || o[e]) return; o[e] = txt(g[j]); if (o[e]) plein = true; });
    if (!plein) continue;
    for (const c of cles) if (o[c] === undefined) o[c] = "";
    sortie.push(o);
  }
  return sortie;
}

/* Lit les onglets, les contrôle et renvoie { modele, problemes, bloquants, avertissements }. */
function lire(onglets){
  const problemes = [], prob = (code, onglet, ligne, ...args) => problemes.push({ gravite: MESSAGES[code][0], code, onglet, ligne: ligne || "", args });
  const G = {}, nomsReels = {}, infos = {};
  for (const [nom, grille] of Object.entries(onglets)){
    const o = nomOnglet(nom);
    if (o){ G[o] = grille; nomsReels[o] = nom; } else if (!/lisez.?moi|lees.?mij|read.?me|lies.?mich|^guide|^gids/.test(plat(nom))) prob("onglet_inconnu", nom, "", nom);
  }
  for (const o of ONGLETS_OBLIGATOIRES) if (!G[o]) prob("onglet_absent", o, "", o);
  const L = {}; for (const o of Object.keys(CONTRAT)) L[o] = G[o] ? objets(o, G[o], prob, infos) : [];

  /* Paramètres */
  const param = {}, ligneParam = {}, nomParam = {};
  for (const r of L.Parametres){
    const k0 = r.cle.toUpperCase(), k = CLES.find(x => (CLES_AUTRES[x] || []).includes(k0)) || k0;
    if (!CLES.includes(k)){ prob("cle_inconnue", "Parametres", r._l, r.cle); continue; }
    param[k] = r.valeur; ligneParam[k] = r._l; nomParam[k] = r.cle;
  }
  if (G.Parametres) for (const k of ["SERVICE", "BASE"]) if (!param[k]) prob("parametre_absent", "Parametres", ligneParam[k], k);
  for (const k of ["SERVICE", "BASE", "PIPELINE_SERVICE"]) if (param[k] && !CODE.test(param[k])) prob("code_invalide", "Parametres", ligneParam[k], k, param[k]);
  for (const k of ["SERVICE_DISPLAY", "BASE_DISPLAY"]) param[k] = bilingue(param[k + "_FR"], param[k + "_NL"]) || param[k];
  param.SERVICE_TYPE = param.SERVICE_TYPE || "CustomDatabase";
  const envoyerDomaines = /^(oui|ja|yes|o|j|y)$/.test(plat(param.ENVOYER_DOMAINES));
  const domaineOM = new Map(); for (const r of L.Listes) if (r.domaine && r.nom_domaine_om) domaineOM.set(plat(r.domaine), r.nom_domaine_om);

  /* Contrôles partagés */
  const code = (o, r, c) => { if (!r[c]){ prob("valeur_absente", o, r._l, c); return false; } if (!CODE.test(r[c])){ prob("code_invalide", o, r._l, c, r[c]); return false; } return true; };
  const tousVides = {}; // une colonne de noms entièrement vide donne un seul avertissement, sur la ligne d'en-têtes
  const noms = (o, r) => { for (const c of ["nom_fr", "nom_nl"]) if (!r[c]){ const k = o + "." + c; if (!(k in tousVides)){ tousVides[k] = L[o].length > 1 && L[o].every(x => !x[c]); if (tousVides[k]) prob("nom_vide", o, infos[o].tete, c); } if (!tousVides[k]) prob("nom_vide", o, r._l, c); } };
  const ouiNon = (o, r, c) => { const v = plat(r[c]); if (/^(o|oui|j|ja|y|yes|x|1|true|vrai)$/.test(v)) return true; if (v && !/^(n|non|nee|no|0|false|faux)$/.test(v)) prob("oui_non", o, r._l, c, r[c]); return false; };
  const owners = (o, r) => liste(r.owner, ";").filter(w => /^(team|user)\s*:\s*[^:]+$/.test(w) || (prob("owner_invalide", o, r._l, w), false)).map(w => { const [t, n] = w.split(":"); return { type: t.trim(), nom: n.trim() }; });
  const domaines = (o, r) => { if (!r.domaine) return []; const d = domaineOM.get(plat(r.domaine)); if (envoyerDomaines && !d) prob("domaine_sans_om", o, r._l, r.domaine); return envoyerDomaines && d ? [d] : []; };
  const niveau = v => /^(physi|fysi)/.test(plat(v)) ? "Physical" : /^logi/.test(plat(v)) ? "Logical" : v;
  const commun = r => ({ ligne: r._l, nom_fr: r.nom_fr, nom_nl: r.nom_nl, libelle: bilingue(r.nom_fr, r.nom_nl), description_fr: r.description_fr, description_nl: r.description_nl, description: r.description, source: r.source, statut: r.statut });

  /* Schémas */
  const schemas = [], parSchema = new Map();
  for (const r of L.Schemas){
    if (!code("Schemas", r, "schema")) continue;
    if (parSchema.has(r.schema)){ prob("doublon", "Schemas", r._l, r.schema, parSchema.get(r.schema).ligne); continue; }
    noms("Schemas", r);
    const s = Object.assign(commun(r), { nom: r.schema, domaine: r.domaine, domainesOM: domaines("Schemas", r), owners: owners("Schemas", r), niveau_modele: niveau(r.niveau_modele), tables: [] });
    schemas.push(s); parSchema.set(s.nom, s);
  }

  /* Tables */
  const tables = [], parTable = new Map();
  for (const r of L.Tables){
    const a = code("Tables", r, "schema"), b = code("Tables", r, "table"); if (!a || !b) continue;
    const id = r.schema + "." + r.table, s = parSchema.get(r.schema);
    if (!s){ prob("schema_inconnu", "Tables", r._l, r.schema); continue; }
    if (parTable.has(id)){ prob("doublon", "Tables", r._l, id, parTable.get(id).ligne); continue; }
    noms("Tables", r);
    let type = TYPES_TABLE.find(x => plat(x) === plat(r.type_table));
    if (!type){ if (r.type_table) prob("valeur_hors_liste", "Tables", r._l, "type_table", r.type_table, "Regular"); type = "Regular"; }
    const t = Object.assign(commun(r), { id, schema: r.schema, nom: r.table, type, niveau_modele: niveau(r.niveau_modele), niveau_metier: r.niveau_metier, domaine: r.domaine, domainesOM: domaines("Tables", r), owners: owners("Tables", r),
      tags: liste(r.tags, ";"), termes: liste(r.termes_glossaire, ";"), colonnes: [], parNom: new Map(), cle: [], sortantes: [], entrantes: [], liens: [] });
    tables.push(t); parTable.set(id, t); s.tables.push(t);
  }

  /* Colonnes */
  const tablesInconnues = new Set();
  for (const r of L.Colonnes){
    const a = code("Colonnes", r, "schema"), b = code("Colonnes", r, "table"), c = code("Colonnes", r, "colonne"); if (!a || !b || !c) continue;
    const id = r.schema + "." + r.table, t = parTable.get(id);
    if (!t){ if (!tablesInconnues.has(id)){ tablesInconnues.add(id); prob("table_inconnue", "Colonnes", r._l, id); } continue; }
    if (t.parNom.has(r.colonne)){ prob("doublon", "Colonnes", r._l, id + "." + r.colonne, t.parNom.get(r.colonne).ligne); continue; }
    noms("Colonnes", r);
    const type = r.type_donnees.toUpperCase();
    if (!type) prob("valeur_absente", "Colonnes", r._l, "type_donnees"); else if (!TYPES.includes(type)) prob("type_inconnu", "Colonnes", r._l, r.type_donnees);
    let longueur = null, echelle = null;
    if (r.longueur){ // « 50 », ou « 10,2 » pour un nombre décimal
      const m = /^(\d+)(?:\.0+)?$/.exec(r.longueur) || /^(\d+)\s*[,;.]\s*(\d+)$/.exec(r.longueur);
      if (!m || +m[1] < 1 || (m[2] !== undefined && +m[2] > +m[1])) prob("longueur_invalide", "Colonnes", r._l, r.longueur);
      else { longueur = +m[1]; if (m[2] !== undefined) echelle = +m[2]; }
    } else if (LONGUEUR_DEFAUT[type]){ longueur = LONGUEUR_DEFAUT[type]; prob("longueur_absente", "Colonnes", r._l, type, longueur); }
    if (r.ordre && !/^\d+(\.0+)?$/.test(r.ordre)) prob("ordre_invalide", "Colonnes", r._l, r.ordre);
    const col = Object.assign(commun(r), { nom: r.colonne, type, longueur, echelle, ordre: /^\d+(\.0+)?$/.test(r.ordre) ? parseInt(r.ordre, 10) : null, cle: ouiNon("Colonnes", r, "cle_primaire"), obligatoire: ouiNon("Colonnes", r, "obligatoire"),
      liste_reference: r.liste_reference, tags: liste(r.tags, ";"), termes: liste(r.termes_glossaire, ";"), refs: [] });
    col.typeAffiche = type.toLowerCase() + (longueur ? "(" + longueur + (echelle !== null ? "," + echelle : "") + ")" : "");
    t.colonnes.push(col); t.parNom.set(col.nom, col);
  }
  for (const t of tables){
    const rang = c => c.ordre === null ? 1e9 : c.ordre;
    t.colonnes = t.colonnes.map((c, i) => [c, i]).sort((x, y) => rang(x[0]) - rang(y[0]) || x[1] - y[1]).map(x => x[0]);
    t.cle = t.colonnes.filter(c => c.cle).map(c => c.nom);
    if (!t.colonnes.length && G.Colonnes) prob("table_sans_colonne", "Tables", t.ligne, t.id);
  }

  /* Relations */
  const relations = [];
  for (const r of L.Relations){
    const vides = ["schema_source", "table_source", "colonnes_source", "schema_cible", "table_cible"].filter(c => !r[c]);
    if (vides.length){ prob("valeur_absente", "Relations", r._l, vides.join(", ")); continue; }
    const s = r.schema_source + "." + r.table_source, c = r.schema_cible + "." + r.table_cible, ts = parTable.get(s), tc = parTable.get(c);
    if (!ts){ prob("table_inconnue", "Relations", r._l, s); continue; }
    if (!tc){ prob("cible_absente", "Relations", r._l, c); continue; }
    const p = plat(r.type_relation);
    let type = !p || /etrangere|foreign|vreemde|^fk$/.test(p) ? "FK" : /polymorph|logique|logisch|logical/.test(p) ? "POLY" : /list|lijst|reference/.test(p) ? "LISTE" : "";
    if (!type){ prob("valeur_hors_liste", "Relations", r._l, "type_relation", r.type_relation, TYPES_RELATION.FK); type = "FK"; }
    const cs = liste(r.colonnes_source, "|"); let cc = liste(r.colonnes_cible, "|");
    const inconnues = cs.filter(x => !ts.parNom.has(x)).map(x => s + "." + x).concat(cc.filter(x => !tc.parNom.has(x)).map(x => c + "." + x));
    if (inconnues.length){ prob("colonne_relation", "Relations", r._l, inconnues.join(", ")); continue; }
    if (!cc.length && type !== "POLY"){ cc = tc.cle.slice(); if (!cc.length){ prob("cible_sans_cle", "Relations", r._l, c); continue; } }
    if (cc.length && cs.length !== cc.length){ prob("nombre_colonnes", "Relations", r._l, cs.length, cc.length); continue; }
    const rel = { ligne: r._l, nom: r.nom, type, source: ts, cible: tc, colonnesSource: cs, colonnesCible: cc, description_fr: r.description_fr, description_nl: r.description_nl, description: bilingue(r.description_fr, r.description_nl) || r.description, sourceDoc: r.source };
    relations.push(rel);
    if (type === "POLY") ts.liens.push(rel);
    ts.sortantes.push(rel); tc.entrantes.push(rel);
    cs.forEach((x, i) => ts.parNom.get(x).refs.push({ relation: rel, colonne: cc[i] || "" }));
  }

  /* Lignage */
  const lignage = [], pipelines = new Map();
  const pipeline = (nom, libelle) => { if (!pipelines.has(nom)) pipelines.set(nom, { nom, libelle: "" }); const p = pipelines.get(nom); if (libelle && !p.libelle) p.libelle = libelle; };
  for (const r of L.Lignage){
    let ok = true; const bouts = {};
    for (const [cote, ct, cv] of [["source", "source_type", "source"], ["cible", "cible_type", "cible"]]){
      const ty = plat(r[ct]), v = r[cv];
      if (!v){ prob("valeur_absente", "Lignage", r._l, cv); ok = false; }
      else if (ty === "pipeline"){ if (!CODE.test(v)){ prob("code_invalide", "Lignage", r._l, cv, v); ok = false; } else bouts[cote] = { type: "pipeline", nom: v }; }
      else if (ty === "table"){ if (!parTable.has(v)){ prob("lignage_table", "Lignage", r._l, v); ok = false; } else bouts[cote] = { type: "table", nom: v }; }
      else { prob("noeud_invalide", "Lignage", r._l, ct, r[ct]); ok = false; }
    }
    if (!ok) continue;
    for (const cote of ["source", "cible"]) if (bouts[cote].type === "pipeline") pipeline(bouts[cote].nom, cote === "source" ? bilingue(r.libelle_source_fr, r.libelle_source_nl) || r.libelle_source : "");
    /* « via » : entre deux tables, un code désigne le flux qui les relie ; tout autre texte reste une description. */
    const viaFlux = r.via && CODE.test(r.via) && bouts.source.type === "table" && bouts.cible.type === "table" ? r.via : "";
    if (viaFlux) pipeline(viaFlux, "");
    lignage.push({ ligne: r._l, source: bouts.source, cible: bouts.cible, via: r.via, viaFlux, description_fr: r.description_fr, description_nl: r.description_nl, description: bilingue(r.description_fr, r.description_nl) || r.description, sourceDoc: r.source_doc });
  }
  if (pipelines.size && !param.PIPELINE_SERVICE) prob("parametre_absent", "Parametres", ligneParam.PIPELINE_SERVICE, "PIPELINE_SERVICE");
  if (!L.Schemas.length && !L.Tables.length && !L.Colonnes.length && ONGLETS_OBLIGATOIRES.every(o => G[o])) prob("vide", "Schemas", "");

  const ordre = Object.keys(CONTRAT), rangO = o => { const i = ordre.indexOf(o); return i < 0 ? 99 : i; };
  problemes.sort((a, b) => (a.gravite < b.gravite ? 1 : a.gravite > b.gravite ? -1 : 0) || rangO(a.onglet) - rangO(b.onglet) || (+a.ligne || 0) - (+b.ligne || 0));
  /* Le rapport reprend les mots du fichier : nom réel de l'onglet et des colonnes. Pour ce qui manque dans le fichier : le nom anglais du modèle. */
  const AVEC_COLONNE = ["colonne_absente", "valeur_absente", "code_invalide", "oui_non", "valeur_hors_liste", "noeud_invalide", "nom_vide", "parametre_absent"];
  for (const p of problemes){
    const o = p.onglet; if (!CONTRAT[o]) continue;
    if (AVEC_COLONNE.includes(p.code)) p.args[0] = p.args[0].split(", ").map(c => nomParam[c] && o === "Parametres" ? nomParam[c] : infos[o] && infos[o].noms[c] || enAnglais(o, c)).join(", ");
    if (p.code === "onglet_absent") p.args[0] = NOMS[o][0][0];
    p.onglet = nomsReels[o] || NOMS[o][0][0];
  }
  const modele = { param, base: [param.SERVICE, param.BASE].filter(Boolean).join("."), schemas, tables, relations, lignage, pipelines: [...pipelines.values()], parTable, parSchema };
  const bloquants = problemes.filter(p => p.gravite === "b").length;
  return { modele, problemes, bloquants, avertissements: problemes.length - bloquants };
}

/* ---------- Textes composés ---------- */
const META = [["niveau_modele", "Model level", "Niveau de modèle"], ["niveau_metier", "Business level", "Niveau métier"], ["liste_reference", "Reference list", "Liste de référence"], ["source", "Source", "Source"], ["statut", "Status", "Statut"]]; // le 3e nom : ancienne écriture, encore lue par decomposer()
function description(o, extra){
  const meta = META.filter(([k]) => o[k]).map(([k, n]) => n + ": " + o[k]);
  return [o.description_fr && "**FR** " + o.description_fr, o.description_nl && "**NL** " + o.description_nl, o.description, extra, meta.length && "_" + meta.join(" · ") + "_"].filter(Boolean).join("\n\n");
}
function descriptionTable(t){
  const l = t.liens.map(r => "- " + r.colonnesSource.join(", ") + " → " + r.cible.id + (r.colonnesCible.length ? " (" + r.colonnesCible.join(", ") + ")" : "") + (r.description ? ": " + r.description.replace(/\n/g, " ") : ""));
  return description(t, l.length ? "**Logical links**\n\n" + l.join("\n") : "");
}
const niveauTag = (m, o) => { const c = txt(m.param.TAG_NIVEAU_MODELE), n = plat(o.niveau_modele); return c && (n === "physical" || n === "logical") ? [c + "." + (n === "physical" ? "Physical" : "Logical")] : []; };

/* ---------- CSV d'import récursif (un fichier par schéma) ---------- */
function csvImport(m, nomSchema){
  const s = m.parSchema.get(nomSchema), lignes = [ENTETE_CSV], fs = m.base + "." + s.nom;
  const ligne = (nom, o, type, fqn, tags, desc, col) => lignes.push([nom, o.libelle, desc, (o.owners || []).map(w => w.type + ":" + w.nom).join(";"), tags.join(";"), (o.termes || []).join(";"), "", "", "", "", (o.domainesOM || []).join(";"), "",
    type, fqn, col ? col.typeAffiche : "", col ? col.type : "", "", col && col.longueur && col.echelle === null ? col.longueur : "", "", ""]);
  ligne(s.nom, s, "databaseSchema", fs, niveauTag(m, s), description(s));
  for (const t of s.tables){
    ligne(t.nom, t, "table", fs + "." + t.nom, t.tags.concat(niveauTag(m, t)), descriptionTable(t));
    for (const c of t.colonnes) ligne(c.nom, c, "column", fs + "." + t.nom + "." + c.nom, c.tags, description(c), c);
  }
  return ecrireCSV(lignes);
}

/* ---------- Lot de requêtes API ---------- */
function lotApi(m){
  const p = m.param, req = [];
  const net = o => { const b = {}; for (const k in o) if (o[k] !== undefined && o[k] !== "" && o[k] !== null && !(Array.isArray(o[k]) && !o[k].length)) b[k] = o[k]; return b; };
  const put = (label, path, body) => req.push({ method: "PUT", path: "/api/v1/" + path, label, body: net(body) });
  const ref = (type, fqn) => ({ $ref: type + ":" + fqn });
  const owners = o => o.owners.map(w => ref(w.type, w.nom));
  const etiquettes = (cl, gl) => cl.map(t => [t, "Classification"]).concat((gl || []).map(t => [t, "Glossary"])).map(([t, s]) => ({ tagFQN: t, source: s, labelType: "Manual", state: "Confirmed" }));
  put("Service " + p.SERVICE, "services/databaseServices", { name: p.SERVICE, displayName: p.SERVICE_DISPLAY, serviceType: p.SERVICE_TYPE });
  put("Database " + p.BASE, "databases", { name: p.BASE, displayName: p.BASE_DISPLAY, service: p.SERVICE });
  for (const s of m.schemas) put("Schema " + s.nom, "databaseSchemas", { name: s.nom, displayName: s.libelle, description: description(s), database: m.base, tags: etiquettes(niveauTag(m, s)), owners: owners(s), domains: s.domainesOM });
  const corps = t => ({
    name: t.nom, displayName: t.libelle, description: descriptionTable(t), databaseSchema: m.base + "." + t.schema, tableType: t.type,
    columns: t.colonnes.map((c, i) => net({ name: c.nom, displayName: c.libelle, dataType: c.type, dataTypeDisplay: c.typeAffiche, description: description(c), ordinalPosition: i + 1,
      dataLength: c.echelle === null ? c.longueur : null, precision: c.echelle === null ? null : c.longueur, scale: c.echelle,
      constraint: c.cle && t.cle.length === 1 ? "PRIMARY_KEY" : c.obligatoire ? "NOT_NULL" : "", tags: etiquettes(c.tags, c.termes) })),
    tableConstraints: t.cle.length > 1 ? [{ constraintType: "PRIMARY_KEY", columns: t.cle }] : [],
    tags: etiquettes(t.tags.concat(niveauTag(m, t)), t.termes), owners: owners(t), domains: t.domainesOM });
  for (const t of m.tables) put("Table " + t.id, "tables", corps(t));
  for (const t of m.tables){ // second passage : toutes les tables visées par les clés étrangères existent alors
    const vues = new Set(), fk = [];
    for (const r of t.sortantes){
      if (r.type === "POLY") continue;
      const c = { constraintType: "FOREIGN_KEY", columns: r.colonnesSource, referredColumns: r.colonnesCible.map(x => m.base + "." + r.cible.id + "." + x) }, k = JSON.stringify(c);
      if (!vues.has(k)){ vues.add(k); fk.push(c); }
    }
    if (fk.length){ const b = corps(t); b.tableConstraints = b.tableConstraints.concat(fk); put("Keys " + t.id, "tables", b); }
  }
  if (m.pipelines.length){
    put("Pipeline service " + p.PIPELINE_SERVICE, "services/pipelineServices", { name: p.PIPELINE_SERVICE, serviceType: "CustomPipeline" });
    for (const x of m.pipelines) put("Pipeline " + x.nom, "pipelines", { name: x.nom, displayName: x.libelle, service: p.PIPELINE_SERVICE });
  }
  const noeud = n => n.type === "table" ? ref("table", m.base + "." + n.nom) : ref("pipeline", p.PIPELINE_SERVICE + "." + n.nom);
  for (const l of m.lignage){
    const d = [l.description, l.via && !l.viaFlux && "Via: " + l.via, l.sourceDoc && "Source: " + l.sourceDoc].filter(Boolean).join(" · ");
    put("Lineage " + l.source.nom + " → " + l.cible.nom, "lineage", { edge: { fromEntity: noeud(l.source), toEntity: noeud(l.cible),
      lineageDetails: net({ source: "Manual", description: d, pipeline: l.viaFlux ? ref("pipeline", p.PIPELINE_SERVICE + "." + l.viaFlux) : null }) } });
  }
  return req;
}

/* ---------- Chargeur : envoie un lot. Autonome, car son texte est recopié dans le script console. ---------- */
async function chargeur(lot, opt){
  const URLS = { table: "tables", pipeline: "pipelines", team: "teams", user: "users" }, ids = new Map();
  const bilan = { total: lot.length, fait: 0, ok: 0, echecs: [], aBlanc: !!opt.aBlanc, arrete: false };
  const appel = async (methode, chemin, corps) => {
    const r = await opt.fetch(opt.base + chemin, { method: methode, headers: Object.assign({ Authorization: "Bearer " + opt.jeton, Accept: "application/json" }, corps ? { "Content-Type": "application/json" } : {}), body: corps ? JSON.stringify(corps) : undefined, credentials: "omit", signal: opt.signal });
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
    if (!r.ok){ const e = new Error((j && (j.message || j.responseMessage)) || t.slice(0, 300) || r.statusText); e.code = r.status; throw e; }
    return j;
  };
  const resoudre = async v => {
    if (Array.isArray(v)){ const s = []; for (const x of v) s.push(await resoudre(x)); return s; }
    if (!v || typeof v !== "object") return v;
    if (typeof v.$ref === "string"){
      const i = v.$ref.indexOf(":"), type = v.$ref.slice(0, i), fqn = v.$ref.slice(i + 1);
      if (!ids.has(v.$ref)){ if (!URLS[type]) throw new Error("$ref: " + v.$ref); ids.set(v.$ref, (await appel("GET", "/api/v1/" + URLS[type] + "/name/" + encodeURIComponent(fqn))).id); }
      return { id: ids.get(v.$ref), type };
    }
    const s = {}; for (const k in v) s[k] = await resoudre(v[k]); return s;
  };
  for (const q of lot){
    if (opt.signal && opt.signal.aborted){ bilan.arrete = true; break; }
    let err = null;
    try {
      if (q.method !== "PUT" || !/^\/api\/v1\/[\w/]+$/.test(q.path)) throw new Error("request refused: " + q.method + " " + q.path);
      if (!opt.aBlanc) await appel("PUT", q.path, await resoudre(q.body));
      bilan.ok++;
    } catch (e) {
      if (e.name === "AbortError"){ bilan.arrete = true; break; }
      err = e; bilan.echecs.push({ label: q.label, path: q.path, code: e.code || 0, message: String(e.message || e) });
    }
    bilan.fait++;
    if (opt.suivi) await opt.suivi(q, err, bilan);
    if (err && (err.code === 401 || err.name === "TypeError")){ bilan.arrete = true; break; } // jeton refusé ou serveur injoignable : inutile d'insister
  }
  return bilan;
}

/* Jeton de la session OpenMetadata ouverte dans l'onglet (console seulement). OpenMetadata 2.x : IndexedDB, sinon localStorage. */
async function jetonSession(){
  let s = null;
  try {
    s = await new Promise((ok, ko) => {
      const r = indexedDB.open("AppDataStore");
      r.onupgradeneeded = () => { r.transaction.abort(); };
      r.onerror = () => ko(r.error);
      r.onsuccess = () => { const b = r.result; try { const q = b.transaction("keyValueStore", "readonly").objectStore("keyValueStore").get("app_state"); q.onsuccess = () => { b.close(); ok(q.result); }; q.onerror = () => { b.close(); ko(q.error); }; } catch (e) { b.close(); ko(e); } };
    });
  } catch (e) {}
  for (const x of [s, localStorage.getItem("app_state"), localStorage.getItem("om-session")]){
    try { const o = typeof x === "string" ? JSON.parse(x) : x, j = o && (o.primary || o.oidcIdToken || (o.state && o.state.oidcIdToken)); if (j) return j; } catch (e) {}
  }
  return "";
}

const TEXTES_SCRIPT = {
  FR: ["chargement de « {0} » ({1} requêtes).", "1. Ouvrir OpenMetadata et se connecter. 2. Console (F12) : coller ce script, Entrée. Il tourne à blanc : rien n'est envoyé.", "3. Pour envoyer vraiment : remplacer « true » par « false » sur la dernière ligne, puis exécuter de nouveau.", "Le jeton est celui de la session ouverte ; il n'est ni affiché ni enregistré. Bilan : window.__omProg", "Jeton OpenMetadata (non conservé) :", "Aucun jeton : rien n'a été envoyé.", "[à blanc] ", "Essai à blanc, rien n'a été envoyé. ", "Terminé. ", "réussite(s)", "échec(s) sur", "arrêté avant la fin"],
  NL: ["“{0}” laden ({1} aanvragen).", "1. Open OpenMetadata en meld u aan. 2. Console (F12): plak dit script, Enter. Het draait als test: er wordt niets verstuurd.", "3. Om echt te versturen: vervang “true” door “false” op de laatste regel en voer opnieuw uit.", "Het token is dat van de open sessie; het wordt niet getoond of bewaard. Resultaat: window.__omProg", "OpenMetadata-token (wordt niet bewaard):", "Geen token: er is niets verstuurd.", "[test] ", "Testrun, er is niets verstuurd. ", "Klaar. ", "gelukt", "mislukt van", "gestopt vóór het einde"],
  EN: ["loading “{0}” ({1} requests).", "1. Open OpenMetadata and sign in. 2. Console (F12): paste this script, Enter. It does a dry run: nothing is sent.", "3. To really send: replace “true” with “false” on the last line, then run it again.", "The token is the one of the open session; it is neither displayed nor stored. Result: window.__omProg", "OpenMetadata token (not kept):", "No token: nothing was sent.", "[dry run] ", "Dry run, nothing was sent. ", "Done. ", "succeeded", "failed out of", "stopped before the end"],
  DE: ["„{0}“ laden ({1} Anfragen).", "1. OpenMetadata öffnen und anmelden. 2. Konsole (F12): dieses Skript einfügen, Enter. Es läuft als Probelauf: Es wird nichts gesendet.", "3. Zum echten Senden: „true“ in der letzten Zeile durch „false“ ersetzen und erneut ausführen.", "Das Token stammt aus der offenen Sitzung; es wird weder angezeigt noch gespeichert. Ergebnis: window.__omProg", "OpenMetadata-Token (wird nicht gespeichert):", "Kein Token: Es wurde nichts gesendet.", "[Probelauf] ", "Probelauf, es wurde nichts gesendet. ", "Fertig. ", "erfolgreich", "fehlgeschlagen von", "vorzeitig gestoppt"]
};
function scriptConsole(lot, nom, langue){
  const T = TEXTES_SCRIPT[langue] || TEXTES_SCRIPT.EN, J = JSON.stringify;
  const json = JSON.stringify(lot, null, 1);
  return `/*
 * OpenMetadata: ${T[0].replace("{0}", txt(nom).replace(/\*\//g, "")).replace("{1}", lot.length)}
 * ${T[1]}
 * ${T[2]}
 * ${T[3]}
 */
(async function(aBlanc){
"use strict";
const LOT = ${json};
${jetonSession.toString()}
${chargeur.toString()}
let jeton = "";
if (!aBlanc){
  jeton = await jetonSession() || (prompt(${J(T[4])}) || "").trim();
  if (!jeton){ console.error(${J(T[5])}); return; }
}
const bilan = await chargeur(LOT, { fetch: (u, o) => fetch(u, o), base: location.origin, jeton, aBlanc,
  suivi: (q, e, b) => { window.__omProg = b; console[e ? "error" : "log"]((aBlanc ? ${J(T[6])} : "") + b.fait + "/" + b.total + " " + q.method + " " + q.path + " — " + q.label + (e ? " — " + (e.code || "") + " " + e.message : "")); } });
window.__omProg = bilan;
console.log((aBlanc ? ${J(T[7])} : ${J(T[8])}) + bilan.ok + " " + ${J(T[9])} + ", " + bilan.echecs.length + " " + ${J(T[10])} + " " + bilan.total + (bilan.arrete ? " — " + ${J(T[11])} : ""));
if (bilan.echecs.length) console.table(bilan.echecs);
})(true);
`;
}

/* ---------- Rapport ---------- */
const GRAVITES = { FR: ["bloquant", "avertissement"], NL: ["blokkerend", "waarschuwing"], EN: ["blocking", "warning"], DE: ["blockierend", "Warnung"] };
const ENTETE_RAPPORT = { FR: ["gravité", "onglet", "ligne", "message"], NL: ["ernst", "tabblad", "rij", "bericht"], EN: ["severity", "sheet", "row", "message"], DE: ["Schwere", "Blatt", "Zeile", "Meldung"] };
function rapportCSV(problemes, langue){
  const g = GRAVITES[langue] || GRAVITES.FR, sur = v => /^[=+\-@\t]/.test(v) ? "'" + v : v; // ouvert dans Excel : un texte ne doit pas devenir une formule
  return ecrireCSV([ENTETE_RAPPORT[langue] || ENTETE_RAPPORT.FR].concat(problemes.map(p => [p.gravite === "b" ? g[0] : g[1], sur(p.onglet), p.ligne, sur(message(p, langue))])));
}

/* ---------- Liste de colonnes brute (catalogue système d'une base, ou tout tableau avec une ligne par colonne) ---------- */
const DEVINER = {
  schema: [/^(table_)?schema(_name)?$/, /^owner$/, /^tab(le)?_?schem$/, /^nspname$/, /^schemaname$/, /schema/],
  table: [/^table(_name)?$/, /^tabname$/, /^relname$/, /^tab(le)?_?name$/, /^nom_(de_)?(la_)?table$/, /^tabel(naam)?$/, /^tabelle(nname)?$/, /^entit(e|y|eit)$/, /table(?!.*(type|schema|desc|comment))/],
  colonne: [/^column(_name)?$/, /^colname$/, /^attname$/, /^nom_(de_)?(la_)?colonne$/, /^colonne$/, /^kolom(naam)?$/, /^(field|champ|veld|spalte|feld)(_?name)?$/, /^attribut/],
  type: [/^data_?type$/, /^type(_donnees|_name)?$/, /^typename$/, /^type_de_donnees$/, /^gegevenstype$/, /^datentyp$/, /^format_type$/],
  longueur: [/^character_maximum_length$/, /^char(acter)?_length$/, /^data_length$/, /^(max_)?length$/, /^longueur$/, /^lengte$/, /^lange$/, /^column_size$/, /^size$/, /^taille$/],
  precision: [/^numeric_precision$/, /^data_precision$/, /^precision$/],
  echelle: [/^numeric_scale$/, /^data_scale$/, /^scale$/, /^echelle$/],
  nul: [/^(is_)?nullable$/, /^nulls?$/],
  obligatoire: [/^obligatoire$/, /^mandatory$/, /^required$/, /^not_null$/, /^verplicht$/],
  cle: [/^cle_primaire$/, /^(is_)?primary_key$/, /^(is_)?pk$/, /^primaire_sleutel$/, /^column_key$/, /^constraint_type$/],
  ordre: [/^ordinal_position$/, /^column_id$/, /^colno$/, /^ordre$/, /^position$/, /^attnum$/],
  description: [/^(column_)?(comments?|description|remarks)$/, /^description_fr$/, /^commentaire$/, /^definition$/, /^omschrijving$/, /^beschreibung$/],
  description_table: [/^table_(comments?|description|remarks)$/, /^description_table$/],
  type_table: [/^table_type$/, /^type_table$/]
};
function devinerColonnes(entetes){
  const e = entetes.map(cleEntete), pris = new Set(), s = {};
  for (const k in DEVINER){ s[k] = -1; for (const rx of DEVINER[k]){ const i = e.findIndex((x, j) => x && !pris.has(j) && rx.test(x)); if (i >= 0){ s[k] = i; pris.add(i); break; } } }
  return s;
}
const ALIAS = { VARCHAR2: "VARCHAR", NVARCHAR2: "VARCHAR", NVARCHAR: "VARCHAR", "CHARACTER VARYING": "VARCHAR", "CHAR VARYING": "VARCHAR", NAME: "VARCHAR", CHARACTER: "CHAR", NCHAR: "CHAR", BPCHAR: "CHAR", INTEGER: "INT", INT2: "SMALLINT", INT4: "INT", INT8: "BIGINT", MEDIUMINT: "INT", SERIAL: "INT", BIGSERIAL: "BIGINT",
  BOOL: "BOOLEAN", "DOUBLE PRECISION": "DOUBLE", REAL: "FLOAT", FLOAT4: "FLOAT", FLOAT8: "DOUBLE", BINARY_DOUBLE: "DOUBLE", BINARY_FLOAT: "FLOAT", DEC: "DECIMAL", SMALLMONEY: "MONEY", DATETIME2: "DATETIME", SMALLDATETIME: "DATETIME", DATETIMEOFFSET: "TIMESTAMPZ", TIMESTAMPTZ: "TIMESTAMPZ",
  "TIMESTAMP WITH TIME ZONE": "TIMESTAMPZ", "TIMESTAMP WITH LOCAL TIME ZONE": "TIMESTAMPZ", "TIMESTAMP WITHOUT TIME ZONE": "TIMESTAMP", "TIME WITHOUT TIME ZONE": "TIME", "TIME WITH TIME ZONE": "TIME", ROWVERSION: "BINARY", UNIQUEIDENTIFIER: "UUID", JSONB: "JSON", NCLOB: "CLOB", LONGTEXT: "TEXT", TINYTEXT: "TEXT", LONG: "TEXT", RAW: "VARBINARY", "LONG RAW": "BLOB", TINYBLOB: "BLOB", MEDIUMBLOB: "BLOB", BFILE: "BLOB", XMLTYPE: "XML", SDO_GEOMETRY: "GEOMETRY" };
function typeOM(brut){
  const m = /^([^(]+?)\s*(?:\(\s*(\d+|max|\*)\s*(?:char|byte)?\s*(?:,\s*(\d+))?\s*\))?(\s+with(?:out)?\s.*)?$/i.exec(txt(brut)); if (!m) return { type: "UNKNOWN", l: "", e: "" };
  const nom = (m[1] + (m[4] || "")).toUpperCase().replace(/\s+/g, " ").replace(/ UNSIGNED$| IDENTITY$/, "").trim(), type = TYPES.includes(nom) ? nom : ALIAS[nom] || "UNKNOWN";
  return { type, l: /^\d+$/.test(m[2] || "") ? m[2] : "", e: m[3] || "" };
}
/* Transforme une liste de colonnes en onglets du dictionnaire. corresp : { schema, table, colonne, type, … } → indice de colonne (-1 : absent). */
function depuisListe(grille, corresp, defauts){
  const d = Object.assign({ SERVICE: "MY_SERVICE", BASE: "MY_DATABASE", schema: "SCHEMA" }, defauts), val = (r, k) => corresp[k] >= 0 ? txt(r[corresp[k]]) : "";
  const L = d.langue, fr = v => L === "FR" ? v : "", nl = v => L === "NL" ? v : "", sans = v => L === "FR" || L === "NL" ? "" : v;
  const schemas = new Map(), tables = new Map(), colonnes = [], texte = /^(CHAR|VARCHAR|BINARY|VARBINARY)$/, decimal = /^(NUMBER|DECIMAL|NUMERIC)$/, n = v => /^\d+(\.0+)?$/.test(v) ? String(parseInt(v, 10)) : "";
  const oui = /^(o|oui|y|yes|ja|j|x|1|true|vrai)$/;
  for (const r of grille.slice(1)){
    if (!r || !r.some(x => txt(x))) continue;
    const s = val(r, "schema") || d.schema, t = val(r, "table"), y = typeOM(val(r, "type")), id = JSON.stringify([s, t]), tt = plat(val(r, "type_table"));
    if (!schemas.has(s)) schemas.set(s, [s, "", "", "", "", "", "", "Physical", "", "", ""]);
    if (t && !tables.has(id)) tables.set(id, [s, t, "", "", fr(val(r, "description_table")), nl(val(r, "description_table")), /view|vue/.test(tt) ? "View" : /extern|foreign/.test(tt) ? "External" : "Regular", "Physical", "", "", "", "", "", "", "", sans(val(r, "description_table"))]);
    let l = "";
    if (texte.test(y.type)) l = y.l || n(val(r, "longueur"));
    else if (decimal.test(y.type)){ const p = y.l || n(val(r, "precision")), e = y.e || n(val(r, "echelle")); l = p && p !== "0" ? p + (e && +e <= +p ? "," + e : "") : ""; }
    if (l === "0") l = "";
    const k = plat(val(r, "cle"));
    colonnes.push([s, t, n(val(r, "ordre")), val(r, "colonne"), "", "", y.type, l, oui.test(k) || /^(pri|p|pk|primary key)$/.test(k) ? "O" : "N", /^(n|no|non|nee|0|false|not null)$/.test(plat(val(r, "nul"))) || oui.test(plat(val(r, "obligatoire"))) ? "O" : "N", fr(val(r, "description")), nl(val(r, "description")), "", "", "", "", "", sans(val(r, "description"))]);
  }
  return { Parametres: [tete("Parametres"), ["SERVICE", d.SERVICE], ["SERVICE_TYPE", "CustomDatabase"], ["BASE", d.BASE]], Schemas: [tete("Schemas").concat("description"), ...schemas.values()], Tables: [tete("Tables").concat("description"), ...tables.values()], Colonnes: [tete("Colonnes").concat("description"), ...colonnes] };
}

/* ---------- Export depuis OpenMetadata vers les onglets du dictionnaire ---------- */
function decomposer(desc){
  const r = { fr: "", nl: "", autre: "", niveau_modele: "", niveau_metier: "", liste_reference: "", source: "", statut: "" }, noms = META.map(x => x[1] + "|" + x[2]).join("|");
  let d = txt(desc);
  const meta = new RegExp("(?:^|\\n\\n)_((?:" + noms + ") ?: [^\\n]*)_$").exec(d);
  if (meta){
    d = d.slice(0, meta.index).trim();
    for (const x of meta[1].split(new RegExp(" · (?=(?:" + noms + ") ?: )"))){ const i = x.indexOf(": "), n = x.slice(0, i).trim(); r[META.find(y => y[1] === n || y[2] === n)[0]] = x.slice(i + 2); }
  }
  d = d.replace(/(?:^|\n\n)\*\*(?:Liens logiques|Logical links)\*\*[\s\S]*$/, "").trim();
  const m = /^(?:\*\*FR\*\* ([\s\S]*?))?(?:(?:^|\n\n)\*\*NL\*\* ([\s\S]*))?$/.exec(d);
  if (m && (m[1] || m[2])){ r.fr = txt(m[1]); r.nl = txt(m[2]); } else r.autre = d;
  return r;
}
/* appel(chemin) → JSON. Renvoie les onglets Parametres, Schemas, Tables, Colonnes, Relations (et Listes s'il y a des domaines). */
async function depuisOM(appel, fqnBase, suivi){
  const libelles = s => { s = txt(s); const i = s.indexOf(" / "); return i < 0 ? [s, s] : [s.slice(0, i), s.slice(i + 3)]; };
  const pages = async chemin => { let apres = "", s = []; do { const r = await appel(chemin + (apres ? "&after=" + encodeURIComponent(apres) : "")); s = s.concat(r.data || []); apres = r.paging && r.paging.after; } while (apres); return s; };
  const tags = (l, src) => (l || []).filter(t => t.source === src && t.labelType !== "Derived" && t.labelType !== "Propagated" && !/^(Tier|Certification)\./.test(t.tagFQN)).map(t => t.tagFQN).join(";");
  const owner = o => (o.owners || []).filter(x => !x.inherited).map(x => x.type + ":" + x.name).join(";"), domaine = o => (o.domains || []).filter(x => !x.inherited).map(x => x.fullyQualifiedName || x.name)[0] || "";
  const couper = fqn => { const s = []; let v = "", q = false; for (const c of fqn){ if (c === '"') q = !q; else if (c === "." && !q){ s.push(v); v = ""; } else v += c; } s.push(v); return s; };
  const base = await appel("/api/v1/databases/name/" + encodeURIComponent(fqnBase)), service = base.service || {}, dom = new Set();
  const O = { Parametres: [tete("Parametres"), ["SERVICE", service.name || fqnBase.split(".")[0], ""], ["SERVICE_DISPLAY", service.displayName || "", ""], ["SERVICE_TYPE", base.serviceType || "CustomDatabase", ""], ["BASE", base.name, ""], ["BASE_DISPLAY", base.displayName || "", ""]],
    Schemas: [tete("Schemas").concat("description")], Tables: [tete("Tables").concat("description")], Colonnes: [tete("Colonnes").concat("description")], Relations: [tete("Relations")] };
  for (const s of await pages("/api/v1/databaseSchemas?limit=100&fields=owners,domains,tags&database=" + encodeURIComponent(base.fullyQualifiedName))){
    const d = decomposer(s.description); if (domaine(s)) dom.add(domaine(s));
    O.Schemas.push([s.name, ...libelles(s.displayName), d.fr, d.nl, domaine(s), owner(s), d.niveau_modele, d.source, d.statut, d.autre]);
    for (const t of await pages("/api/v1/tables?limit=50&fields=columns,tableConstraints,tags,owners,domains&databaseSchema=" + encodeURIComponent(s.fullyQualifiedName))){
      const e = decomposer(t.description), ct = t.tableConstraints || [], cle = new Set(); if (domaine(t)) dom.add(domaine(t));
      for (const c of ct) if (c.constraintType === "PRIMARY_KEY") c.columns.forEach(x => cle.add(x));
      O.Tables.push([s.name, t.name, ...libelles(t.displayName), e.fr, e.nl, TYPES_TABLE.includes(t.tableType) ? t.tableType : /view/i.test(t.tableType || "") ? "View" : "Regular", e.niveau_modele, e.niveau_metier, domaine(t), owner(t), tags(t.tags, "Classification"), tags(t.tags, "Glossary"), e.source, e.statut, e.autre]);
      (t.columns || []).forEach((c, i) => {
        const f = decomposer(c.description), l = c.precision ? c.precision + (c.scale === undefined || c.scale === null ? "" : "," + c.scale) : c.dataLength > 1 || (c.dataLength === 1 && LONGUEUR_DEFAUT[c.dataType]) ? c.dataLength : "";
        O.Colonnes.push([s.name, t.name, i + 1, c.name, ...libelles(c.displayName), c.dataType, l, c.constraint === "PRIMARY_KEY" || cle.has(c.name) ? "O" : "N", c.constraint === "NOT_NULL" || c.constraint === "PRIMARY_KEY" ? "O" : "N", f.fr, f.nl, f.liste_reference, tags(c.tags, "Classification"), tags(c.tags, "Glossary"), f.source, f.statut, f.autre]);
      });
      for (const c of ct) if (c.constraintType === "FOREIGN_KEY" && (c.referredColumns || []).length){
        const r = c.referredColumns.map(couper);
        O.Relations.push(["", s.name, t.name, c.columns.join("|"), r[0][2], r[0][3], r.map(x => x.slice(4).join(".")).join("|"), TYPES_RELATION.FK, "", "", ""]);
      }
      if (suivi) suivi(O.Tables.length - 1, O.Colonnes.length - 1);
    }
  }
  if (dom.size){ O.Parametres.push(["ENVOYER_DOMAINES", "OUI", ""]); O.Listes = [["domaine", "nom_domaine_om"], ...[...dom].map(d => [d, d])]; }
  return O;
}

/* Date d'expiration d'un jeton JWT (Date), ou null si elle n'est pas lisible. */
function expiration(jeton){
  try { const p = jeton.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"), j = JSON.parse(atob(p + "===".slice((p.length + 3) % 4))); return typeof j.exp === "number" ? new Date(j.exp * 1000) : null; } catch (e) { return null; }
}

return { CONTRAT, NOMS, CLES, CLES_AUTRES, SANS_LANGUE, enAnglais, TYPES, TYPES_TABLE, TYPES_RELATION, ENTETE_CSV, MESSAGES, GRAVITES, message, nomOnglet, lireCSV, ecrireCSV, lire, csvImport, lotApi, chargeur, scriptConsole, rapportCSV, devinerColonnes, depuisListe, depuisOM, decomposer, expiration, typeOM };
});
