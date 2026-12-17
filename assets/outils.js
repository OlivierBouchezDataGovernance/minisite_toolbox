/*
 * Liste des outils affichés sur la page d'accueil.
 * Pour ajouter un outil : créer outils/<nom>/index.html puis ajouter une entrée ci-dessous.
 */
window.BOITE_OUTILS = [
  {
    id: "ontologie",
    lien: "outils/ontologie/index.html",
    icone: "graph",
    nom: { FR: "Visionneuse d'ontologie (TTL, OWL)", NL: "Ontologieviewer (TTL, OWL)", EN: "Ontology viewer (TTL, OWL)", DE: "Ontologie-Viewer (TTL, OWL)" },
    description: {
      FR: "Ouvrir une ontologie RDF (fichiers .ttl, .owl, .rdf ; OWL, SKOS) : graphe des relations, arborescence domaine → entité → attribut, listes SKOS, propriétés, recherche, libellés FR/NL/DE/EN. Domaines chargeables en CSV.",
      NL: "Een RDF-ontologie (.ttl-, .owl- en .rdf-bestanden; OWL, SKOS) openen: relatiegraaf, boomstructuur domein → entiteit → attribuut, SKOS-lijsten, eigenschappen, zoeken, labels NL/FR/DE/EN. Domeinen laden via CSV.",
      EN: "Open an RDF ontology (.ttl, .owl and .rdf files; OWL, SKOS): relation graph, domain → entity → attribute tree, SKOS lists, properties, search, FR/NL/DE/EN labels. Domains can be loaded from CSV.",
      DE: "Eine RDF-Ontologie (.ttl-, .owl- und .rdf-Dateien; OWL, SKOS) öffnen: Beziehungsgraph, Baum Domäne → Entität → Attribut, SKOS-Listen, Eigenschaften, Suche, Bezeichnungen DE/FR/NL/EN. Domänen per CSV ladbar."
    }
  },
  {
    id: "catalogue",
    lien: "outils/catalogue/index.html",
    icone: "tree",
    nom: { FR: "Visionneuse de catalogue (CSV)", NL: "Catalogusviewer (CSV)", EN: "Catalogue viewer (CSV)", DE: "Katalog-Viewer (CSV)" },
    description: {
      FR: "Afficher un export CSV de glossaire ou de catalogue OpenMetadata en arborescence, en FR, NL, EN et DE, avec la langue qui fait foi, la recherche, la couverture des traductions et des modèles CSV vides.",
      NL: "Een CSV-export van een OpenMetadata-woordenlijst of -catalogus als boomstructuur tonen, in het NL, FR, EN en DE, met de rechtsgeldige taal, zoeken, de dekking van de vertalingen en lege CSV-sjablonen.",
      EN: "Show an OpenMetadata glossary or catalogue CSV export as a tree, in FR, NL, EN and DE, with the prevailing language, search, translation coverage and empty CSV templates.",
      DE: "Einen CSV-Export eines OpenMetadata-Glossars oder -Katalogs als Baum anzeigen, auf DE, FR, NL und EN, mit maßgeblicher Sprache, Suche, Übersetzungsabdeckung und leeren CSV-Vorlagen."
    }
  },
  {
    id: "convertisseur-om",
    lien: "outils/convertisseur-om/index.html",
    icone: "db",
    nom: { FR: "Dictionnaire de données → OpenMetadata", NL: "Gegevenswoordenboek → OpenMetadata", EN: "Data dictionary → OpenMetadata", DE: "Datenverzeichnis → OpenMetadata" },
    description: {
      FR: "Ouvrir la description d'une base de données en Excel ou en CSV : vue d'ensemble des schémas, puis tables, colonnes, clés et lignage. Contrôle du contenu, puis fichiers d'import ou envoi direct vers OpenMetadata.",
      NL: "De beschrijving van een databank in Excel of CSV openen: overzicht van de schema's, daarna tabellen, kolommen, sleutels en lineage. Controle van de inhoud, daarna importbestanden of rechtstreeks versturen naar OpenMetadata.",
      EN: "Open the description of a database in Excel or CSV: overview of the schemas, then tables, columns, keys and lineage. Content check, then import files or direct sending to OpenMetadata.",
      DE: "Die Beschreibung einer Datenbank in Excel oder CSV öffnen: Überblick über die Schemas, dann Tabellen, Spalten, Schlüssel und Lineage. Inhaltsprüfung, danach Importdateien oder direktes Senden an OpenMetadata."
    }
  }
];
