"""Génère les exemples « Statbel » des deux visionneuses (TTL, domaines CSV, catalogue CSV et leurs versions .js).

Usage : python sources/generer-exemple-statbel.py <page HTML du catalogue Statbel>

La page d'entrée est celle que produit un lecteur du catalogue DCAT de Statbel : elle contient un bloc JSON
<script id="catalog-data"> avec les jeux de données (titres, descriptions) et les fichiers Excel de description
des variables. Les textes de Statbel sont repris tels quels, dans les langues publiées ; rien n'est traduit.
Les textes rédigés pour l'exemple (domaines, dimensions partagées) portent la mention « olivier-bouchez.com ».

Source des données : Statbel (Direction générale Statistique - Statistics Belgium), CC BY 4.0.
"""
import csv
import io
import json
import re
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
LANGS = ["FR", "NL", "EN", "DE"]
NS = "https://olivier-bouchez.com/outils/toolbox/exemples/statbel#"
LICENCE = "https://creativecommons.org/licenses/by/4.0/"
NOM = "Exemple Statbel : catalogue de 14 jeux de données ouvertes (CC BY 4.0)"

ATTRIBUTION = {
    "FR": "Source : Statbel (Direction générale Statistique - Statistics Belgium), données ouvertes, licence CC BY 4.0. Modifications : sélection de 14 jeux de données, descriptions abrégées, mise en forme, regroupement en domaines. Libellés repris tels quels dans les langues publiées par Statbel. Les textes marqués « olivier-bouchez.com » ne viennent pas de Statbel. Statbel n'a ni validé ni approuvé cet exemple.",
    "NL": "Bron: Statbel (Algemene Directie Statistiek - Statistics Belgium), open data, licentie CC BY 4.0. Wijzigingen: selectie van 14 datasets, ingekorte beschrijvingen, opmaak, groepering in domeinen. Labels letterlijk overgenomen in de door Statbel gepubliceerde talen. De teksten met vermelding « olivier-bouchez.com » komen niet van Statbel. Statbel heeft dit voorbeeld niet gevalideerd of goedgekeurd.",
    "EN": "Source: Statbel (Directorate-General Statistics - Statistics Belgium), open data, licence CC BY 4.0. Changes: selection of 14 datasets, shortened descriptions, layout, grouping into domains. Labels are copied as is, in the languages published by Statbel. Texts marked “olivier-bouchez.com” do not come from Statbel. Statbel has neither validated nor endorsed this example.",
    "DE": "Quelle: Statbel (Generaldirektion Statistik - Statistics Belgium), offene Daten, Lizenz CC BY 4.0. Änderungen: Auswahl von 14 Datensätzen, gekürzte Beschreibungen, Aufbereitung, Gruppierung in Domänen. Bezeichnungen unverändert in den von Statbel veröffentlichten Sprachen. Texte mit dem Vermerk „olivier-bouchez.com“ stammen nicht von Statbel. Statbel hat dieses Beispiel weder geprüft noch gebilligt.",
}
PROPRE = {"FR": "Rédaction olivier-bouchez.com, pas un texte de Statbel.", "NL": "Tekst van olivier-bouchez.com, niet van Statbel.",
          "EN": "Written by olivier-bouchez.com, not a Statbel text.", "DE": "Text von olivier-bouchez.com, nicht von Statbel."}

# domaine : (libellés, définitions, jeux de données Statbel)
DOMAINES = {
    "POP": (("Population", "Bevolking", "Population", "Bevölkerung"),
            ("Habitants, naissances, cohabitation et causes de décès.", "Inwoners, geboorten, samenwoning en doodsoorzaken.", "Inhabitants, births, cohabitation and causes of death.", "Einwohner, Geburten, Zusammenleben und Todesursachen."),
            ["5718", "5716", "4239", "2680"]),
    "ECO": (("Entreprises et prix", "Ondernemingen en prijzen", "Enterprises and prices", "Unternehmen und Preise"),
            ("Vie des entreprises, commerce de détail et prix à la consommation.", "Levensloop van ondernemingen, detailhandel en consumptieprijzen.", "Life of enterprises, retail trade and consumer prices.", "Lebenszyklus der Unternehmen, Einzelhandel und Verbraucherpreise."),
            ["6890", "4027", "5726", "5719"]),
    "EMP": (("Emploi", "Werk", "Employment", "Beschäftigung"),
            ("Taux d'emploi et de chômage.", "Werkgelegenheids- en werkloosheidsgraad.", "Employment and unemployment rates.", "Beschäftigungs- und Erwerbslosenquote."),
            ["5720", "5759"]),
    "BAT": (("Bâtiments", "Gebouwen", "Buildings", "Gebäude"),
            ("Parc de bâtiments et permis de bâtir.", "Gebouwenpark en bouwvergunningen.", "Building stock and building permits.", "Gebäudebestand und Baugenehmigungen."),
            ["5748", "3461"]),
    "TRA": (("Transport et sécurité routière", "Vervoer en verkeersveiligheid", "Transport and road safety", "Verkehr und Verkehrssicherheit"),
            ("Transport maritime et accidents de la circulation.", "Zeevervoer en verkeersongevallen.", "Maritime transport and road accidents.", "Seeverkehr und Verkehrsunfälle."),
            ["6608", "4713"]),
}
COMMUN = (("Dimensions partagées", "Gedeelde dimensies", "Shared dimensions", "Gemeinsame Dimensionen"),
          ("Axes d'analyse communs à plusieurs jeux de données, et listes de valeurs publiées par Statbel.", "Analyseassen die in meerdere datasets voorkomen, en waardelijsten gepubliceerd door Statbel.", "Analysis axes common to several datasets, and value lists published by Statbel.", "Analyseachsen mehrerer Datensätze und von Statbel veröffentlichte Wertelisten."))
DIMENSIONS = {
    "Territoire": (("Territoire", "Grondgebied", "Territory", "Gebiet"),
                   ("Unité géographique identifiée par un code Refnis ou NUTS : pays, région, province, arrondissement ou commune.", "Geografische eenheid met een Refnis- of NUTS-code: land, gewest, provincie, arrondissement of gemeente.", "Geographical unit identified by a Refnis or NUTS code: country, region, province, district or municipality.", "Geografische Einheit mit Refnis- oder NUTS-Code: Land, Region, Provinz, Bezirk oder Gemeinde."),
                   r"REFNIS|NUTS|^CD_NIS$|^CD_REGION$|^CD_REF_AREA$"),
    "Periode": (("Période de référence", "Referentieperiode", "Reference period", "Bezugszeitraum"),
                ("Année, trimestre ou mois auquel se rapporte la mesure.", "Jaar, kwartaal of maand waarop de meting betrekking heeft.", "Year, quarter or month to which the measure relates.", "Jahr, Quartal oder Monat, auf das sich die Messung bezieht."),
                r"^(CD_YEAR|YYYY|YEAR|NM_YR|MM|MONTH|CD_MONTH|NM_MTH|CD_PERIOD|CD_QUARTER|DT_TIME_PERIOD|DT_(YEAR|MONTH)_COLLISION)$"),
    "ActiviteEconomique": (("Activité économique (NACE)", "Economische activiteit (NACE)", "Economic activity (NACE)", "Wirtschaftszweig (NACE)"),
                           ("Branche d'activité selon la nomenclature NACE, de la section à la classe.", "Bedrijfstak volgens de NACE-nomenclatuur, van sectie tot klasse.", "Branch of activity in the NACE classification, from section to class.", "Wirtschaftszweig nach der NACE-Klassifikation, vom Abschnitt bis zur Klasse."),
                           r"NACE|^CD_ACTIVITY$"),
    "GroupePopulation": (("Groupe de population", "Bevolkingsgroep", "Population group", "Bevölkerungsgruppe"),
                         ("Ensemble de personnes défini par le sexe, l'âge, la nationalité, le pays de naissance ou le niveau d'instruction.", "Groep personen bepaald door geslacht, leeftijd, nationaliteit, geboorteland of onderwijsniveau.", "Set of persons defined by sex, age, nationality, country of birth or level of education.", "Personengruppe nach Geschlecht, Alter, Staatsangehörigkeit, Geburtsland oder Bildungsstand."),
                         r"^(CD_SEX|MS_SEX_|CD_AGE|CD_EMPMT_AGE|CD_NATLTY|CD_CNTRY_BTH|CD_ISCED_2011)$"),
}
# listes de valeurs : nom -> (jeu, feuille, variable qui l'utilise)
LISTES = {"ChapitresCIM10": ("2680", "CHAP_COD_", "CHAP_COD"), "MarchandisesNST2007": ("6608", "CD_goods (NST2007)", "cd_goods"),
          "TypesDeFret": ("6608", "CD_lod_type", "cd_lod_type"), "MembreEEE": ("6608", "EEA", "EEA")}
# nombre de phrases de la description à garder (toutes si le jeu n'est pas cité)
PHRASES = {"4713": 2}
# colonnes de langue par jeu (index dans la feuille) : nom, type, FR, NL, EN, DE (None = langue non publiée)
TEXTE = re.compile(r"^(TX_|TF_|DESCR_)|_(FR|NL|EN|DE)$|_DESCR")   # colonnes de libellé qui doublent un code
NACE_CODE = re.compile(r"^TX_NACE_REV2_(CLASS|GROUP|DIVISION|SECTION)$")


def net(s):
    return re.sub(r"\s+", " ", (s or "").replace("\xa0", " ").replace("\u202f", " ")).strip()


def colonnes(entetes):
    """Repère les colonnes nom, type et langue d'une feuille de variables d'après ses en-têtes."""
    c = {}
    for i, h in enumerate(entetes):
        x = net(h)
        if i == 0 and not x.startswith("#") or x in ("Variable",):
            c["nom"] = i
        if x in ("Type", "TX_VAR_TYPE"): c["type"] = i
        elif re.search(r"(^|[ _])EN$", x): c["EN"] = i
        elif re.search(r"(^|[ _])DE$", x) or x == "Umschreibung": c["DE"] = i
        elif re.search(r"(^|[ _])FR$", x) or x == "Description": c["FR"] = i
        elif re.search(r"(^|[ _])NL$", x) or x in ("Beschrijving", "Omschrijving"): c["NL"] = i
    return c


def lire(page):
    m = re.search(r'<script id="catalog-data"[^>]*>(.*?)</script>', Path(page).read_text(encoding="utf-8"), re.S)
    d = json.loads(m.group(1))
    parid = {x["id"]: x for x in d["datasets"]}
    jeux = {}
    for dom in DOMAINES.values():
        for i in dom[2]:
            x = parid[i]
            assert x["license"]["url"] == LICENCE, i
            j = {"id": i, "titre": {k.upper(): net(v) for k, v in x["title"].items()}, "landing": x["landing"], "debut": x["start"], "fin": x["end"], "champs": [], "listes": {}}
            j["desc"] = {}
            for k, v in x["description"].items():
                v = re.sub(r"^\s*(Description|Beschrijving|Beschreibung)\s*:\s*", "", v.replace("\xa0", " ").replace("\u202f", " "))
                # première ligne seulement ; pour certains jeux, seulement les premières phrases (PHRASES)
                phrases = re.split(r"(?<=\.) ", net(v.split("\n")[0]).rstrip("<").strip())
                j["desc"][k.upper()] = " ".join(phrases[:PHRASES.get(i)])
            for doc in x["docs"]:
                feuilles = d["docs"].get(doc["url"], {}).get("sheets", [])
                if not feuilles: continue
                f = feuilles[0]; c = colonnes(f["headers"])
                for r in f["rows"]:
                    nom = net(r[c["nom"]])
                    if not re.match(r"^[A-Za-z][\w ]*$", nom): continue
                    j["champs"].append({"nom": nom, "type": net(r[c["type"]]).upper() if "type" in c else "", "lib": {L: net(r[c[L]]) for L in LANGS if L in c and net(r[c[L]])}})
                for nl, (ji, feuille, _) in LISTES.items():
                    if ji != i: continue
                    g = next(s for s in feuilles if s["name"] == feuille)
                    # ordre des colonnes publiées : NL, FR, EN, DE
                    j["listes"][nl] = [(net(r[0]), dict(zip(["NL", "FR", "EN", "DE"], map(net, r[1:5])))) for r in g["rows"] if re.match(r"^[\dA-Z][\dA-Z\-]*$", net(r[0])) and net(r[4])]
                break
            assert j["champs"], i
            jeux[i] = j
    return jeux


# ------------------------------------------------------------------ TTL
def lit(s): return '"' + s.replace("\\", "\\\\").replace('"', '\\"') + '"'
def multi(d): return ",\n        ".join("%s@%s" % (lit(d[L]), L.lower()) for L in LANGS if d.get(L))
def quatre(t): return dict(zip(LANGS, t))
def bloc(sujet, paires): return sujet + " " + " ;\n    ".join(p + " " + o for p, o in paires if o) + " .\n"
def avec_mention(t): return {L: "%s (%s)" % (v, PROPRE[L]) for L, v in quatre(t).items()}


def iri(*parts): return "<%s%s>" % (NS, "/".join(re.sub(r"\W+", "_", p) for p in parts))


def turtle(jeux):
    o = ["# " + ATTRIBUTION["EN"], "# https://statbel.fgov.be/en/open-data  -  https://statbel.fgov.be/en/cc-40", ""]
    o += ["@prefix sb: <%s> ." % NS, "@prefix owl: <http://www.w3.org/2002/07/owl#> .", "@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .",
          "@prefix skos: <http://www.w3.org/2004/02/skos/core#> .", "@prefix xsd: <http://www.w3.org/2001/XMLSchema#> .", "@prefix dct: <http://purl.org/dc/terms/> .", ""]
    o.append(bloc("<%s>" % NS.rstrip("#"), [("a", "owl:Ontology"),
        ("rdfs:label", multi(quatre(("Données ouvertes Statbel (exemple)", "Open data van Statbel (voorbeeld)", "Statbel open data (example)", "Offene Daten von Statbel (Beispiel)")))),
        ("dct:license", "<%s>" % LICENCE), ("dct:source", "<https://statbel.fgov.be/en/open-data>"), ("rdfs:comment", multi(ATTRIBUTION))]))
    for n, t in (("redaction", ("rédaction", "redactie", "written by", "Redaktion")), ("listeDeValeurs", ("liste de valeurs", "waardelijst", "value list", "Werteliste")),
                 ("traductionMachine", ("traduction machine", "machinevertaling", "machine translation", "maschinelle Übersetzung"))):
        o.append(bloc("sb:" + n, [("a", "owl:AnnotationProperty"), ("rdfs:label", multi(quatre(t)))]))
    for n, (l, d, _) in DIMENSIONS.items():
        o.append(bloc("sb:" + n, [("a", "owl:Class"), ("rdfs:label", multi(quatre(l))), ("skos:definition", multi(avec_mention(d))),
                                  ("sb:redaction", lit("olivier-bouchez.com")), ("sb:traductionMachine", lit("NL EN DE"))]))
    for j in jeux.values():
        s = "sb:jeu_" + j["id"]
        o.append(bloc(s, [("a", "owl:Class"), ("rdfs:label", multi(j["titre"])), ("skos:definition", multi(j["desc"])), ("skos:notation", lit(j["id"])),
                          ("dct:source", ",\n        ".join("<%s>" % u for u in sorted(j["landing"].values()))), ("dct:temporal", lit("%s / %s" % (j["debut"], j["fin"])))]))
        for c in j["champs"]:
            nom = c["nom"]
            if TEXTE.search(nom) and not NACE_CODE.match(nom): continue
            p = iri("jeu_" + j["id"], nom)
            liste = next((n for n, (ji, _, v) in LISTES.items() if ji == j["id"] and v == nom), None)
            dim = next((n for n, v in DIMENSIONS.items() if re.search(v[2], nom)), None)
            base = [("rdfs:label", multi(c["lib"])), ("rdfs:domain", s)]
            if liste: o.append(bloc(p, [("a", "owl:ObjectProperty")] + base + [("rdfs:range", "skos:Concept"), ("sb:listeDeValeurs", "sb:" + liste), ("skos:notation", lit(nom))]))
            elif dim: o.append(bloc(p, [("a", "owl:ObjectProperty")] + base + [("rdfs:range", "sb:" + dim), ("skos:notation", lit(nom))]))
            else: o.append(bloc(p, [("a", "owl:DatatypeProperty")] + base + [("rdfs:range", {"NUM": "xsd:decimal", "CHAR": "xsd:string"}.get(c["type"])), ("skos:notation", lit(nom))]))
        for n, valeurs in j["listes"].items():
            lib = next(c["lib"] for c in j["champs"] if c["nom"] == LISTES[n][2])
            o.append(bloc("sb:" + n, [("a", "skos:ConceptScheme"), ("skos:prefLabel", multi(lib)), ("skos:notation", lit(n)), ("dct:source", "<%s>" % j["landing"]["fr"])]))
            for code, t in valeurs:
                o.append(bloc(iri(n, code), [("a", "skos:Concept"), ("skos:inScheme", "sb:" + n), ("skos:topConceptOf", "sb:" + n), ("skos:notation", lit(code)), ("skos:prefLabel", multi(t))]))
    return "\n".join(o)


def domaines_csv():
    out = io.StringIO(); w = csv.writer(out, delimiter=";", lineterminator="\r\n")
    ordre = ["FR", "NL", "DE", "EN"]
    w.writerow(["id"] + ["libelle_" + L.lower() for L in ordre] + ["definition_" + L.lower() for L in ordre] + ["listes", "entites"])
    def ligne(i, l, d, listes, ent): w.writerow([i] + [quatre(l)[L] for L in ordre] + [avec_mention(d)[L] for L in ordre] + [listes, " ".join(ent)])
    for i, (l, d, ids) in DOMAINES.items(): ligne(i, l, d, "", ["jeu_" + x for x in ids])
    ligne("COM", *COMMUN, "oui", list(DIMENSIONS))
    return out.getvalue()


# ------------------------------------------------------------------ catalogue CSV (format d'import de glossaire OpenMetadata)
def extension(paires):
    r = []
    for k, v in paires:
        if not v: continue
        s = "%s:%s" % (k, v)
        r.append('"' + s.replace('"', '""') + '"' if ";" in s or '"' in s else s)
    return ";".join(r)


def catalogue_csv(jeux):
    out = io.StringIO(); w = csv.writer(out, lineterminator="\n")
    w.writerow(["parent", "name*", "displayName", "description", "synonyms", "relatedTerms", "references", "tags", "reviewers", "owner", "glossaryStatus", "extension"])
    n = 0
    def ligne(parent, nom, lib, desc, source, ref="", propre=False, plus=()):
        nonlocal n; n += 1
        p = []
        for L in LANGS: p += [("DisplayName" + L, lib.get(L)), ("Description" + L, desc.get(L))]
        if propre: p += [("LangueMaitre", "FR")] + [("StatutTraduction" + L, "Proposé") for L in LANGS[1:]]
        p += [("Redaction", source)] + list(plus)
        une = lambda d: next((d[L] for L in LANGS if d.get(L)), "")
        w.writerow([parent, nom, une(lib) or nom, une(desc), "", "", ref, "", "", "", "Draft", extension(p)])
    ob = "olivier-bouchez.com"
    ligne("", "A_PROPOS", quatre(("À propos de cet exemple", "Over dit voorbeeld", "About this example", "Über dieses Beispiel")), ATTRIBUTION, ob, "Statbel open data;https://statbel.fgov.be/en/open-data", True, [("Licence", LICENCE)])
    for i, (l, d, ids) in DOMAINES.items():
        ligne("", i, quatre(l), avec_mention(d), ob, propre=True)
        for x in ids:
            j = jeux[x]; nom = "jeu_" + x
            url = j["landing"].get("fr") or next(iter(j["landing"].values()))
            ligne("Statbel." + i, nom, j["titre"], j["desc"], "Statbel", "Statbel;" + url, plus=[("Periode", "%s / %s" % (j["debut"], j["fin"])), ("Licence", "CC BY 4.0")])
            for c in j["champs"]:
                ligne("Statbel.%s.%s" % (i, nom), c["nom"], c["lib"], {}, "Statbel", plus=[("TypeDonnee", c["type"])])
    return out.getvalue(), n


def js(chemin, entete, variable, obj):
    chemin.write_text("/* %s */\n%s = %s;\n" % (entete, variable, json.dumps(obj, ensure_ascii=False).replace("</script", "<\\/script")), encoding="utf-8", newline="\n")


if __name__ == "__main__":
    jeux = lire(sys.argv[1])
    ttl, dom, (cat, n) = turtle(jeux), domaines_csv(), catalogue_csv(jeux)
    entete = "Source : Statbel (Direction générale Statistique - Statistics Belgium), CC BY 4.0, https://statbel.fgov.be/en/cc-40 . Sélection et mise en forme : olivier-bouchez.com."
    for dossier in (RACINE / "catalogues", RACINE / "outils/ontologie/exemples"):
        (dossier / "exemple-statbel.ttl").write_text(ttl, encoding="utf-8", newline="\n")
        (dossier / "exemple-statbel_domaines.csv").write_text(dom, encoding="utf-8-sig", newline="")
    (RACINE / "catalogues/exemple-statbel.csv").write_text(cat, encoding="utf-8-sig", newline="")
    js(RACINE / "catalogues/exemple-statbel.js", entete, "window.VISIONNEUSE_CATALOGUE", {"nom": NOM, "date": "2026-12-16", "csv": cat})
    js(RACINE / "outils/ontologie/exemples/exemple-statbel-data.js", entete, "window.VISIONNEUSE_EXEMPLE",
       {"nom": "exemple-statbel.ttl", "ttl": ttl, "nomDomaines": "exemple-statbel_domaines.csv", "domainesCSV": dom})
    print("%d jeux, %d lignes de catalogue, %d listes (%s)" % (len(jeux), n, len(LISTES), ", ".join("%s %d" % (k, len(v)) for j in jeux.values() for k, v in j["listes"].items())))
