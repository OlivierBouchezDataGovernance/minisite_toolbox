"""Textes du modèle Excel « dictionnaire de données » : français et néerlandais à égalité (ordre alphabétique des codes), mode d'emploi aussi en anglais.

COLONNES : (onglet, colonne interne) ou colonne seule -> (libellé FR, libellé NL, explication FR, explication NL, exemple).
"""
SITE = 'https://olivier-bouchez.com/outils/toolbox/'
OUTIL = SITE + 'outils/convertisseur-om/index.html'

# Explication en haut de chaque onglet
ONGLETS = {
    'Parametres': (
        "PARAMÈTRES. Cette page dit où ranger vos tables dans OpenMetadata : un service, qui contient une base de données. Remplissez seulement la colonne « value ». SERVICE et DATABASE sont obligatoires. Les autres lignes peuvent rester vides.",
        "PARAMETERS. Deze pagina zegt waar uw tabellen in OpenMetadata komen: een service, die een databank bevat. Vul alleen de kolom “value” in. SERVICE en DATABASE zijn verplicht. De andere rijen mogen leeg blijven."),
    'Schemas': (
        "SCHÉMAS. Un schéma regroupe des tables, par exemple toutes celles d'une application. Une ligne par schéma. Si votre base n'a pas de schémas, créez-en un seul, par exemple MAIN.",
        "SCHEMA'S. Een schema groepeert tabellen, bijvoorbeeld alle tabellen van een toepassing. Eén rij per schema. Heeft uw databank geen schema's, maak er dan één, bijvoorbeeld MAIN."),
    'Tables': (
        "TABLES. Une ligne par table ou par vue. Le code écrit dans « schema » doit déjà exister dans la page Schemas. Chaque table doit avoir au moins une colonne dans la page Columns.",
        "TABELLEN. Eén rij per tabel of view. De code in “schema” moet al op de pagina Schemas staan. Elke tabel heeft minstens één kolom nodig op de pagina Columns."),
    'Colonnes': (
        "COLONNES. Une ligne par colonne de table. « schema » et « table » doivent être écrits exactement comme dans la page Tables. C'est la page la plus longue : vous pouvez copier la liste des colonnes depuis votre base de données.",
        "KOLOMMEN. Eén rij per kolom van een tabel. Schrijf “schema” en “table” precies zoals op de pagina Tables. Dit is de langste pagina: u kunt de kolommenlijst uit uw databank kopiëren."),
    'Relations': (
        "RELATIONS (facultatif). Une ligne par lien entre deux tables. La source est la table qui contient la référence ; la cible est la table visée. Exemple : un prêt (source) indique son lecteur (cible).",
        "RELATIES (optioneel). Eén rij per verband tussen twee tabellen. De bron is de tabel die de verwijzing bevat; het doel is de tabel waarnaar wordt verwezen. Voorbeeld: een uitlening (bron) vermeldt de lezer (doel)."),
    'Lignage': (
        "LIGNAGE (facultatif). D'où viennent les données et où vont-elles ? Une ligne par étape, de la source vers la cible. Un traitement s'appelle ici « pipeline ». Table → pipeline → table s'écrit donc sur deux lignes.",
        "HERKOMST (optioneel). Waar komen de gegevens vandaan en waar gaan ze naartoe? Eén rij per stap, van bron naar doel. Een verwerking heet hier “pipeline”. Tabel → pipeline → tabel schrijft u dus op twee rijen."),
    'Listes': (
        "LISTES. Valeurs proposées dans les menus déroulants : ne les modifiez pas. Seules les colonnes « domain » et « om_domain_name » sont à remplir, et seulement si vous envoyez les domaines.",
        "LIJSTEN. Waarden in de keuzelijsten: wijzig ze niet. Alleen de kolommen “domain” en “om_domain_name” vult u in, en enkel als u de domeinen verstuurt."),
}

CODE_FR = "Lettres sans accent, chiffres et _ seulement, sans espace."
CODE_NL = "Alleen letters zonder accent, cijfers en _, zonder spatie."
COLONNES = {
    # communes
    'schema': ('Schéma', 'Schema', "Code du schéma. " + CODE_FR, "Code van het schema. " + CODE_NL, 'LENDING'),
    'table': ('Table', 'Tabel', "Nom technique de la table. " + CODE_FR, "Technische naam van de tabel. " + CODE_NL, 'LOAN'),
    'nom_fr': ('Nom en français', 'Naam in het Frans', "Nom lisible en français. S'il est vide, l'outil donne un avertissement.", "Leesbare naam in het Frans. Is hij leeg, dan geeft het hulpmiddel een waarschuwing.", 'Prêt'),
    'nom_nl': ('Nom en néerlandais', 'Naam in het Nederlands', "Nom lisible en néerlandais. S'il est vide, l'outil donne un avertissement.", "Leesbare naam in het Nederlands. Is hij leeg, dan geeft het hulpmiddel een waarschuwing.", 'Uitlening'),
    'description_fr': ('Description en français', 'Beschrijving in het Frans', "Une ou deux phrases simples : ce que c'est et à quoi cela sert.", "Eén of twee eenvoudige zinnen in het Frans: wat het is en waarvoor het dient.", "Remise d'un exemplaire à un lecteur."),
    'description_nl': ('Description en néerlandais', 'Beschrijving in het Nederlands', "Le même contenu, en néerlandais.", "Dezelfde inhoud, in het Nederlands.", 'Overhandiging van een exemplaar aan een lezer.'),
    'domaine': ('Domaine', 'Domein', "Domaine métier. Envoyé à OpenMetadata seulement si SEND_DOMAINS vaut Y et si la page Lists donne la correspondance.", "Bedrijfsdomein. Wordt alleen naar OpenMetadata verstuurd als SEND_DOMAINS op Y staat en de pagina Lists de overeenkomst bevat.", 'Lending'),
    'owner': ('Responsable', 'Verantwoordelijke', "Écrire team:NOM ou user:login. Plusieurs : séparer par ;. L'équipe ou la personne doit déjà exister dans OpenMetadata.", "Schrijf team:NAAM of user:login. Meerdere: scheid met ;. Het team of de persoon moet al in OpenMetadata bestaan.", 'team:DataOffice'),
    'niveau_modele': ('Niveau de modèle', 'Modelniveau', "Physical : existe vraiment dans la base. Logical : modèle de conception.", "Physical: bestaat echt in de databank. Logical: ontwerpmodel.", 'Physical'),
    'niveau_metier': ('Niveau métier', 'Bedrijfsniveau', "Texte libre pour classer la table. Choisir les mêmes mots partout.", "Vrije tekst om de tabel in te delen. Gebruik overal dezelfde woorden.", 'Core'),
    'tags': ('Tags', 'Tags', "Tags OpenMetadata, sous la forme Classification.Tag. Plusieurs : séparer par ;. Ils doivent déjà exister.", "OpenMetadata-tags, in de vorm Classification.Tag. Meerdere: scheid met ;. Ze moeten al bestaan.", 'PII.Sensitive'),
    'termes_glossaire': ('Termes du glossaire', 'Termen uit de woordenlijst', "Termes OpenMetadata, sous la forme Glossaire.Terme. Plusieurs : séparer par ;. Ils doivent exister et être approuvés.", "OpenMetadata-termen, in de vorm Woordenlijst.Term. Meerdere: scheid met ;. Ze moeten bestaan en goedgekeurd zijn.", 'Library.Loan'),
    'source': ('Source', 'Bron', "Document ou personne d'où vient l'information.", "Document of persoon waar de informatie vandaan komt.", 'Data model v2'),
    'statut': ('Statut', 'Status', "État de la description, en texte libre. Exemples : Draft, In review, Approved.", "Stand van de beschrijving, in vrije tekst. Voorbeelden: Draft, In review, Approved.", 'Approved'),
    # Parametres
    ('Parametres', 'cle'): ('Paramètre', 'Parameter', "Nom du paramètre. Ne pas le modifier.", "Naam van de parameter. Niet wijzigen.", 'SERVICE'),
    ('Parametres', 'valeur'): ('Valeur à remplir', 'In te vullen waarde', "Votre valeur.", "Uw waarde.", 'LIBRARY_DBMS'),
    ('Parametres', 'commentaire_fr'): ('Explication en français', 'Uitleg in het Frans', "Aide à la lecture, non transmise.", "Leeshulp, wordt niet doorgegeven.", ''),
    ('Parametres', 'commentaire_nl'): ('Explication en néerlandais', 'Uitleg in het Nederlands', "Aide à la lecture, non transmise.", "Leeshulp, wordt niet doorgegeven.", ''),
    # Tables
    ('Tables', 'type_table'): ('Type de table', 'Type tabel', "Regular : table normale. View : vue calculée par la base. External : table stockée ailleurs. Vide = Regular.", "Regular: gewone tabel. View: door de databank berekende view. External: elders opgeslagen tabel. Leeg = Regular.", 'Regular'),
    # Colonnes
    ('Colonnes', 'ordre'): ('Ordre', 'Volgorde', "Position dans la table : 1, 2, 3… Vide = ordre des lignes.", "Positie in de tabel: 1, 2, 3… Leeg = volgorde van de rijen.", '1'),
    ('Colonnes', 'colonne'): ('Colonne', 'Kolom', "Nom technique de la colonne. " + CODE_FR, "Technische naam van de kolom. " + CODE_NL, 'LOAN_DATE'),
    ('Colonnes', 'type_donnees'): ('Type de données', 'Gegevenstype', "Choisir dans la liste. Textes : VARCHAR. Nombres entiers : INT ou BIGINT. Nombres décimaux : DECIMAL. Dates : DATE ou TIMESTAMP.", "Kies uit de lijst. Tekst: VARCHAR. Gehele getallen: INT of BIGINT. Decimale getallen: DECIMAL. Datums: DATE of TIMESTAMP.", 'VARCHAR'),
    ('Colonnes', 'longueur'): ('Longueur', 'Lengte', "Nécessaire pour CHAR, VARCHAR, BINARY et VARBINARY. Pour DECIMAL, écrire « 10,2 » : 10 chiffres, dont 2 décimales.", "Nodig voor CHAR, VARCHAR, BINARY en VARBINARY. Schrijf voor DECIMAL “10,2”: 10 cijfers, waarvan 2 decimalen.", '50'),
    ('Colonnes', 'cle_primaire'): ('Clé primaire', 'Primaire sleutel', "Y si la colonne identifie la ligne de façon unique. Clé sur plusieurs colonnes : mettre Y à chacune. Vide = N.", "Y als de kolom de rij uniek identificeert. Sleutel op meerdere kolommen: zet Y bij elke kolom. Leeg = N.", 'Y'),
    ('Colonnes', 'obligatoire'): ('Obligatoire', 'Verplicht', "Y si la valeur ne peut pas être vide. Vide = N.", "Y als de waarde niet leeg mag zijn. Leeg = N.", 'N'),
    ('Colonnes', 'liste_reference'): ('Liste de référence', 'Referentielijst', "Nom de la liste de valeurs permises, s'il y en a une.", "Naam van de lijst met toegelaten waarden, indien die bestaat.", 'ISO 639-1'),
    # Relations
    ('Relations', 'nom'): ('Nom de la relation', 'Naam van de relatie', "Nom technique de la clé étrangère, s'il est connu.", "Technische naam van de vreemde sleutel, indien bekend.", 'FK_LOAN_READER'),
    ('Relations', 'schema_source'): ('Schéma source', 'Bronschema', "Schéma de la table qui contient la référence.", "Schema van de tabel die de verwijzing bevat.", 'LENDING'),
    ('Relations', 'table_source'): ('Table source', 'Brontabel', "Table qui contient la référence.", "Tabel die de verwijzing bevat.", 'LOAN'),
    ('Relations', 'colonnes_source'): ('Colonnes source', 'Bronkolommen', "Colonne qui fait référence. Plusieurs : séparer par |.", "Kolom die verwijst. Meerdere: scheid met |.", 'READER_ID'),
    ('Relations', 'schema_cible'): ('Schéma cible', 'Doelschema', "Schéma de la table visée.", "Schema van de tabel waarnaar wordt verwezen.", 'LENDING'),
    ('Relations', 'table_cible'): ('Table cible', 'Doeltabel', "Table visée. Si elle n'est pas décrite dans ce classeur, la relation est ignorée avec un avertissement.", "Tabel waarnaar wordt verwezen. Staat ze niet in deze werkmap, dan wordt de relatie met een waarschuwing genegeerd.", 'READER'),
    ('Relations', 'colonnes_cible'): ('Colonnes cibles', 'Doelkolommen', "Vide = clé primaire de la table cible. Sinon, autant de colonnes que dans source_columns, dans le même ordre, séparées par |.", "Leeg = primaire sleutel van de doeltabel. Anders evenveel kolommen als in source_columns, in dezelfde volgorde, gescheiden door |.", 'READER_ID'),
    ('Relations', 'type_relation'): ('Type de relation', 'Type relatie', "Foreign key : clé étrangère de la base. Reference list : lien vers une liste de valeurs. Logical link : lien connu, mais absent de la base. Vide = Foreign key.", "Foreign key: vreemde sleutel in de databank. Reference list: verband met een waardelijst. Logical link: bekend verband dat niet in de databank staat. Leeg = Foreign key.", 'Foreign key'),
    # Lignage
    ('Lignage', 'source_type'): ('Type de source', 'Type bron', "table ou pipeline.", "table of pipeline.", 'table'),
    ('Lignage', 'source'): ('Source', 'Bron', "Table : SCHEMA.TABLE. Pipeline : son code.", "Tabel: SCHEMA.TABEL. Pipeline: zijn code.", 'LENDING.LOAN'),
    ('Lignage', 'libelle_source_fr'): ('Nom du pipeline en français', 'Naam van de pipeline in het Frans', "Nom lisible du pipeline source. Inutile pour une table.", "Leesbare naam van de bronpipeline, in het Frans. Niet nodig voor een tabel.", 'Calcul des retards'),
    ('Lignage', 'libelle_source_nl'): ('Nom du pipeline en néerlandais', 'Naam van de pipeline in het Nederlands', "Le même nom, en néerlandais.", "Dezelfde naam, in het Nederlands.", 'Berekening van de achterstand'),
    ('Lignage', 'cible_type'): ('Type de cible', 'Type doel', "table ou pipeline.", "table of pipeline.", 'pipeline'),
    ('Lignage', 'cible'): ('Cible', 'Doel', "Table : SCHEMA.TABLE. Pipeline : son code.", "Tabel: SCHEMA.TABEL. Pipeline: zijn code.", 'OVERDUE_CALCULATION'),
    ('Lignage', 'via'): ('Via', 'Via', "Facultatif. Entre deux tables, code du pipeline qui les relie : une seule ligne suffit alors.", "Optioneel. Tussen twee tabellen: de code van de pipeline die ze verbindt. Dan volstaat één rij.", 'NIGHTLY_LOAD'),
    ('Lignage', 'source_doc'): ('Document source', 'Brondocument', "Document d'où vient l'information.", "Document waar de informatie vandaan komt.", 'ETL manual'),
    # Listes
    ('Listes', 'type_donnees'): ('Types de données', 'Gegevenstypes', '', '', ''),
    ('Listes', 'oui_non'): ('Oui / non', 'Ja / nee', '', '', ''),
    ('Listes', 'type_table'): ('Types de table', 'Types tabel', '', '', ''),
    ('Listes', 'niveau_modele'): ('Niveaux de modèle', 'Modelniveaus', '', '', ''),
    ('Listes', 'type_relation'): ('Types de relation', 'Types relatie', '', '', ''),
    ('Listes', 'type_noeud'): ('Types de nœud', 'Types knooppunt', '', '', ''),
    ('Listes', 'domaine'): ('Domaine (à remplir)', 'Domein (in te vullen)', "Domaine tel qu'il est écrit dans les pages Schemas et Tables.", "Domein zoals geschreven op de pagina's Schemas en Tables.", 'Lending'),
    ('Listes', 'nom_domaine_om'): ('Nom dans OpenMetadata (à remplir)', 'Naam in OpenMetadata (in te vullen)', "Nom exact du même domaine dans OpenMetadata.", "Exacte naam van hetzelfde domein in OpenMetadata.", 'LibraryLending'),
}

PARAMETRES = {
    'SERVICE': ("OBLIGATOIRE. Code du service de base de données dans OpenMetadata. " + CODE_FR, "VERPLICHT. Code van de databankservice in OpenMetadata. " + CODE_NL),
    'SERVICE_DISPLAY_FR': ("Nom lisible du service, en français.", "Leesbare naam van de service, in het Frans."),
    'SERVICE_DISPLAY_NL': ("Nom lisible du service, en néerlandais.", "Leesbare naam van de service, in het Nederlands."),
    'SERVICE_TYPE': ("Laisser CustomDatabase : service créé sans connexion à la base.", "Laat CustomDatabase staan: service zonder verbinding met de databank."),
    'BASE': ("OBLIGATOIRE. Code de la base de données. " + CODE_FR, "VERPLICHT. Code van de databank. " + CODE_NL),
    'BASE_DISPLAY_FR': ("Nom lisible de la base, en français.", "Leesbare naam van de databank, in het Frans."),
    'BASE_DISPLAY_NL': ("Nom lisible de la base, en néerlandais.", "Leesbare naam van de databank, in het Nederlands."),
    'PIPELINE_SERVICE': ("Code du service qui contient les pipelines. Obligatoire si la page Lineage cite un pipeline.", "Code van de service met de pipelines. Verplicht als de pagina Lineage een pipeline vermeldt."),
    'TAG_NIVEAU_MODELE': ("Facultatif. Classification OpenMetadata qui contient déjà les tags Physical et Logical.", "Optioneel. OpenMetadata-classificatie die de tags Physical en Logical al bevat."),
    'ENVOYER_DOMAINES': ("Y seulement si les domaines existent déjà dans OpenMetadata. Remplir alors la page Lists.", "Y alleen als de domeinen al in OpenMetadata bestaan. Vul dan de pagina Lists in."),
    'VERSION_OM': ("Version d'OpenMetadata, pour information.", "Versie van OpenMetadata, ter informatie."),
}

# Mode d'emploi : (style, FR, NL, EN). Les liens portent le code de la langue de la colonne.
MODE_EMPLOI = [
    ('titre', "Dictionnaire de données", "Gegevenswoordenboek", "Data dictionary"),
    ('texte', "Ce classeur sert à décrire une base de données : ses schémas, ses tables et ses colonnes. La toolbox le contrôle, l'affiche et crée les fichiers pour OpenMetadata.",
     "Met deze werkmap beschrijft u een databank: de schema's, tabellen en kolommen. De toolbox controleert ze, toont ze en maakt de bestanden voor OpenMetadata.",
     "Use this workbook to describe a database: its schemas, tables and columns. The toolbox checks it, displays it and creates the files for OpenMetadata."),
    ('lien', "Ouvrir la toolbox", "De toolbox openen", "Open the toolbox", SITE),
    ('lien', "Ouvrir directement l'outil « Dictionnaire de données »", "Het hulpmiddel “Gegevenswoordenboek” rechtstreeks openen", "Open the “Data dictionary” tool directly", OUTIL),
    ('sous-titre', "Mode d'emploi", "Gebruiksaanwijzing", "How to use it"),
    ('texte', "1. Enregistrez une copie de ce classeur sous un autre nom.", "1. Bewaar een kopie van deze werkmap onder een andere naam.", "1. Save a copy of this workbook under another name."),
    ('texte', "2. Page Parameters : remplissez au moins SERVICE et DATABASE.", "2. Pagina Parameters: vul minstens SERVICE en DATABASE in.", "2. Parameters page: fill in at least SERVICE and DATABASE."),
    ('texte', "3. Page Schemas, puis Tables, puis Columns : remplissez-les dans cet ordre, sous la ligne d'en-têtes.", "3. Pagina Schemas, dan Tables, dan Columns: vul ze in deze volgorde in, onder de rij met kolomkoppen.", "3. Schemas page, then Tables, then Columns: fill them in this order, below the header row."),
    ('texte', "4. Pages Relations et Lineage : facultatives. Vous pouvez les compléter plus tard.", "4. Pagina's Relations en Lineage: optioneel. U kunt ze later aanvullen.", "4. Relations and Lineage pages: optional. You can complete them later."),
    ('texte', "5. Enregistrez, ouvrez l'outil avec le lien ci-dessus et déposez-y le classeur.", "5. Bewaar de werkmap, open het hulpmiddel via de link hierboven en sleep de werkmap erin.", "5. Save, open the tool with the link above and drop the workbook on it."),
    ('texte', "6. Lisez l'onglet « Contrôle ». Corrigez les erreurs dans Excel, enregistrez, puis rouvrez le fichier.", "6. Lees het tabblad “Controle”. Verbeter de fouten in Excel, bewaar en open het bestand opnieuw.", "6. Read the “Check” tab. Fix the errors in Excel, save, then open the file again."),
    ('texte', "7. Sans erreur bloquante, l'onglet « Vers OpenMetadata » donne les fichiers d'import.", "7. Zonder blokkerende fout geeft het tabblad “Naar OpenMetadata” de importbestanden.", "7. With no blocking error, the “To OpenMetadata” tab gives the import files."),
    ('sous-titre', "Règles importantes", "Belangrijke regels", "Important rules"),
    ('texte', "En-tête doré avec * : obligatoire. En-tête bleu : facultatif.", "Gouden kolomkop met *: verplicht. Blauwe kolomkop: optioneel.", "Gold header with *: required. Blue header: optional."),
    ('texte', "Ne renommez ni les pages ni les en-têtes techniques en anglais. Une colonne ajoutée est ignorée, avec un avertissement.", "Hernoem de pagina's en de technische Engelse kolomkoppen niet. Een toegevoegde kolom wordt genegeerd, met een waarschuwing.", "Do not rename the pages or the technical English headers. A column you add is ignored, with a warning."),
    ('texte', "Le français et le néerlandais sont à égalité : remplissez les colonnes _fr et _nl. S'il en manque une, l'outil avertit, mais ne bloque pas.", "Frans en Nederlands zijn gelijkwaardig: vul de kolommen _fr en _nl in. Ontbreekt er één, dan waarschuwt het hulpmiddel, maar blokkeert het niet.", "French and Dutch have equal status: fill in the _fr and _nl columns. If one is missing, the tool warns but does not block."),
    ('texte', "Codes (schéma, table, colonne, pipeline) : lettres sans accent, chiffres et _ seulement. Gardez-les stables : un code renommé crée un nouvel objet dans OpenMetadata.", "Codes (schema, tabel, kolom, pipeline): alleen letters zonder accent, cijfers en _. Houd ze stabiel: een hernoemde code maakt een nieuw object in OpenMetadata.", "Codes (schema, table, column, pipeline): letters without accents, digits and _ only. Keep them stable: a renamed code creates a new object in OpenMetadata."),
    ('texte', "Décrivez la structure, jamais les données : pas de nom de personne ni de valeur réelle dans les exemples.", "Beschrijf de structuur, nooit de gegevens: geen namen van personen of echte waarden als voorbeeld.", "Describe the structure, never the data: no names of people or real values as examples."),
    ('sous-titre', "Les pages", "De pagina's", "The pages"),
    ('page', 'GUIDE', "Explication et exemple pour chaque colonne", "Uitleg en voorbeeld voor elke kolom", "Explanation and example for each column (FR / NL)"),
    ('page', 'Parameters', "Service et base de données", "Service en databank", "Service and database"),
    ('page', 'Schemas', "Groupes de tables", "Groepen van tabellen", "Groups of tables"),
    ('page', 'Tables', "Tables et vues", "Tabellen en views", "Tables and views"),
    ('page', 'Columns', "Colonnes, types et clés", "Kolommen, types en sleutels", "Columns, types and keys"),
    ('page', 'Relations', "Liens entre les tables (facultatif)", "Verbanden tussen de tabellen (optioneel)", "Links between tables (optional)"),
    ('page', 'Lineage', "Provenance des données (facultatif)", "Herkomst van de gegevens (optioneel)", "Where the data comes from (optional)"),
    ('page', 'Lists', "Valeurs des menus déroulants", "Waarden van de keuzelijsten", "Values of the drop-down lists"),
    ('sous-titre', "Besoin d'un exemple ?", "Een voorbeeld nodig?", "Need an example?"),
    ('texte', "Dans l'outil, le bouton « Exemple » montre une bibliothèque fictive. Le même classeur rempli est sur GitHub, dans outils/convertisseur-om/modeles.", "In het hulpmiddel toont de knop “Voorbeeld” een fictieve bibliotheek. Dezelfde ingevulde werkmap staat op GitHub, in outils/convertisseur-om/modeles.", "In the tool, the “Example” button shows a fictitious library. The same completed workbook is on GitHub, in outils/convertisseur-om/modeles."),
    ('texte', "Prototype, outil non officiel : vérifiez les résultats avant de vous en servir.", "Prototype, geen officieel hulpmiddel: controleer de resultaten voordat u ze gebruikt.", "Prototype, not an official tool: check the results before you rely on them."),
]
