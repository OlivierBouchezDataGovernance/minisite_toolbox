#!/usr/bin/env python3
"""Génère les classeurs du convertisseur OpenMetadata : le modèle vierge et l'exemple fictif (bibliothèque).

Sorties :
  outils/convertisseur-om/modeles/modele-dictionnaire-vierge.xlsx
  outils/convertisseur-om/modeles/exemple-bibliotheque.xlsx
  outils/convertisseur-om/modeles/modeles-data.js   (les deux classeurs en base64 : une page ouverte en file:// ne peut pas lire un fichier voisin)

Usage : pip install openpyxl ; python sources/generer-modele-dictionnaire.py
Le contrat des onglets est lu dans lib/convertisseur-om.js (Node requis), pour qu'il n'existe qu'à un seul endroit.
"""
import base64
import datetime
import json
import subprocess
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

RACINE = Path(__file__).resolve().parent.parent
OUTIL = RACINE / 'outils' / 'convertisseur-om'
MOTEUR = json.loads(subprocess.run(
    ['node', '-e', 'const m=require("./lib/convertisseur-om.js");console.log(JSON.stringify({c:m.CONTRAT,t:m.TYPES,tt:m.TYPES_TABLE,r:Object.values(m.TYPES_RELATION)}))'],
    cwd=OUTIL, capture_output=True, text=True, encoding='utf-8', check=True).stdout)
CONTRAT = MOTEUR['c']
DATE = datetime.datetime(2026, 12, 17)

LISTES = {
    'type_donnees': MOTEUR['t'], 'oui_non': ['O', 'N'], 'type_table': MOTEUR['tt'], 'niveau_modele': ['Physique', 'Logique'],
    'type_relation': MOTEUR['r'], 'type_noeud': ['pipeline', 'table'],
}
VALIDATIONS = {  # onglet -> colonne -> liste
    'Schemas': {'niveau_modele': 'niveau_modele'},
    'Tables': {'type_table': 'type_table', 'niveau_modele': 'niveau_modele'},
    'Colonnes': {'type_donnees': 'type_donnees', 'cle_primaire': 'oui_non', 'obligatoire': 'oui_non'},
    'Relations': {'type_relation': 'type_relation'},
    'Lignage': {'source_type': 'type_noeud', 'cible_type': 'type_noeud'},
}
LARGEURS = {'description': 44, 'nom': 24, 'valeur': 34, 'commentaire': 60, 'colonne': 24, 'table': 22, 'type': 18, 'cle': 22, 'source': 20, 'cible': 24, 'libelle': 28}

LISEZMOI = [
    ('Dictionnaire de données → OpenMetadata', 'titre'),
    ('FR', 'sous-titre'),
    ('Ce classeur décrit des schémas, des tables et des colonnes. Le convertisseur de la Toolbox données le contrôle et en fait des fichiers pour OpenMetadata.', ''),
    ("Remplir dans l'ordre : Parametres, Schemas, Tables, Colonnes. Les onglets Relations et Lignage sont facultatifs.", ''),
    ("Les colonnes marquées * sont obligatoires. Ne pas renommer les onglets ni les en-têtes.", ''),
    ("Codes (schéma, table, colonne, flux) : lettres sans accent, chiffres et _ seulement. Ils sont stables : un code renommé crée un nouvel objet dans OpenMetadata.", ''),
    ("longueur : obligatoire pour CHAR, VARCHAR, BINARY et VARBINARY. Pour un nombre décimal, écrire « 10,2 » (précision, décimales) en format texte.", ''),
    ("owner : team:NOM ou user:login. tags et termes_glossaire : noms complets OpenMetadata, séparés par ;. Ils doivent déjà exister dans OpenMetadata.", ''),
    ("Relations : plusieurs colonnes se séparent par |. colonnes_cible vide = clé primaire de la table cible.", ''),
    ("Lignage : une table s'écrit SCHEMA.TABLE ; un flux (pipeline) s'écrit par son code.", ''),
    ('NL', 'sous-titre'),
    ('Deze werkmap beschrijft schema’s, tabellen en kolommen. De omzetter van de Datatoolbox controleert ze en maakt er bestanden voor OpenMetadata van.', ''),
    ('Vul in volgorde in: Parametres, Schemas, Tables, Colonnes. De tabbladen Relations en Lignage zijn optioneel.', ''),
    ('Kolommen met * zijn verplicht. Hernoem de tabbladen en de kolomkoppen niet.', ''),
    ('Codes (schema, tabel, kolom, stroom): alleen letters zonder accent, cijfers en _. Ze zijn stabiel: een hernoemde code maakt een nieuw object in OpenMetadata.', ''),
    ('longueur (lengte): verplicht voor CHAR, VARCHAR, BINARY en VARBINARY. Schrijf voor een decimaal getal “10,2” (precisie, decimalen) als tekst.', ''),
    ('owner: team:NAAM of user:login. tags en termes_glossaire: volledige OpenMetadata-namen, gescheiden door ;. Ze moeten al in OpenMetadata bestaan.', ''),
    ('Relations: meerdere kolommen scheidt u met |. colonnes_cible leeg = primaire sleutel van de doeltabel.', ''),
    ('Lignage (lineage): een tabel schrijft u als SCHEMA.TABEL; een stroom (pipeline) met zijn code.', ''),
]

COMMENTAIRES = {
    'SERVICE': 'Obligatoire. Nom du service de base de données dans OpenMetadata',
    'SERVICE_DISPLAY': 'Nom affiché du service, « FR / NL »',
    'SERVICE_TYPE': 'CustomDatabase : service sans connecteur',
    'BASE': 'Obligatoire. Nom de la base',
    'BASE_DISPLAY': 'Nom affiché de la base',
    'PIPELINE_SERVICE': "Service qui porte les flux. Obligatoire si l'onglet Lignage cite des pipelines",
    'TAG_NIVEAU_MODELE': 'Facultatif. Classification OpenMetadata existante avec les tags Logique et Physique',
    'ENVOYER_DOMAINES': "OUI seulement si les domaines existent déjà dans OpenMetadata (correspondance : onglet Listes)",
    'VERSION_OM': 'Pour information',
}


def classeur(donnees, listes_domaines=()):
    wb = Workbook()
    wb.properties.creator = 'olivier-bouchez.com'
    wb.properties.created = wb.properties.modified = DATE
    ws = wb.active
    ws.title = 'Lisez-moi'
    ws.column_dimensions['A'].width = 120
    for i, (texte, style) in enumerate(LISEZMOI, 1):
        c = ws.cell(i, 1, texte)
        c.alignment = Alignment(wrap_text=True, vertical='top')
        if style:
            c.font = Font(bold=True, size=16 if style == 'titre' else 12, color='0D1B33')
    listes = dict(LISTES)
    for onglet, entetes in CONTRAT.items():
        ws = wb.create_sheet(onglet)
        for j, e in enumerate(entetes, 1):
            c = ws.cell(1, j, e)
            c.font = Font(bold=True, color='FFFFFF')
            c.fill = PatternFill('solid', fgColor='B8933F' if e.endswith('*') else '0D1B33')
            nom = e.rstrip('*')
            ws.column_dimensions[get_column_letter(j)].width = next((v for k, v in LARGEURS.items() if nom.startswith(k)), 16)
        ws.freeze_panes = 'A2'
        if onglet == 'Listes':
            for j, e in enumerate(entetes, 1):
                for i, v in enumerate(listes.get(e, []), 2):
                    ws.cell(i, j, v)
            for i, (d, o) in enumerate(listes_domaines, 2):
                ws.cell(i, entetes.index('domaine') + 1, d)
                ws.cell(i, entetes.index('nom_domaine_om') + 1, o)
            continue
        for i, ligne in enumerate(donnees.get(onglet, []), 2):
            for j, v in enumerate(ligne, 1):
                if v not in (None, ''):
                    ws.cell(i, j, v)
        if onglet == 'Colonnes':  # « 10,2 » doit rester un texte
            for i in range(2, 2002):
                ws.cell(i, entetes.index('longueur') + 1).number_format = '@'
        for col, nom in VALIDATIONS.get(onglet, {}).items():
            j = next(k for k, e in enumerate(entetes, 1) if e.rstrip('*') == col)
            lettre = get_column_letter(CONTRAT['Listes'].index(nom) + 1)
            dv = DataValidation(type='list', formula1=f"Listes!${lettre}$2:${lettre}${len(LISTES[nom]) + 1}", allow_blank=True)
            dv.errorTitle, dv.error = 'Valeur hors liste', "Choisir une valeur de l'onglet Listes."
            ws.add_data_validation(dv)
            dv.add(f'{get_column_letter(j)}2:{get_column_letter(j)}50000')
    return wb


def parametres(**valeurs):
    return [[k, valeurs.get(k, ''), c] for k, c in COMMENTAIRES.items()]


# ---------- Exemple fictif : 2 schémas, 6 tables, 30 colonnes, 4 clés étrangères, 2 flux ----------
def col(schema, table, colonnes):
    lignes = []
    for i, (nom, fr, nl, typ, lon, cle, obl, dfr, dnl, *reste) in enumerate(colonnes, 1):
        lignes.append([schema, table, i, nom, fr, nl, typ, lon, cle, obl, dfr, dnl, reste[0] if reste else '', '', '', 'Exemple fictif', 'Validé'])
    return lignes


EXEMPLE = {
    'Parametres': parametres(SERVICE='BIBLIO_SGBD', SERVICE_DISPLAY='Bibliothèque – SGBD / Bibliotheek – DBMS', SERVICE_TYPE='CustomDatabase', BASE='BIBLIO',
                             BASE_DISPLAY='Bibliothèque de prêt / Uitleenbibliotheek', PIPELINE_SERVICE='BIBLIO_FLUX', ENVOYER_DOMAINES='NON', VERSION_OM='2.0.0'),
    'Schemas': [
        ['CATALOGUE', 'Catalogue', 'Catalogus', 'Ouvrages, auteurs et exemplaires de la bibliothèque.', 'Werken, auteurs en exemplaren van de bibliotheek.', 'Collections', '', 'Physique', 'Exemple fictif', 'Validé'],
        ['CIRCULATION', 'Circulation', 'Uitleen', 'Lecteurs, prêts et réservations.', 'Lezers, uitleningen en reserveringen.', 'Prêt', '', 'Physique', 'Exemple fictif', 'Validé'],
    ],
    'Tables': [
        ['CATALOGUE', 'AUTEUR', 'Auteur', 'Auteur', "Personne qui a écrit au moins un ouvrage du catalogue.", 'Persoon die minstens één werk uit de catalogus heeft geschreven.', 'Regular', 'Physique', 'Référentiel', 'Collections', '', '', '', 'Exemple fictif', 'Validé'],
        ['CATALOGUE', 'OUVRAGE', 'Ouvrage', 'Werk', "Œuvre publiée, quel que soit le nombre d'exemplaires.", 'Gepubliceerd werk, ongeacht het aantal exemplaren.', 'Regular', 'Physique', 'Cœur', 'Collections', '', '', '', 'Exemple fictif', 'Validé'],
        ['CATALOGUE', 'EXEMPLAIRE', 'Exemplaire', 'Exemplaar', "Copie physique d'un ouvrage, identifiée par un code-barres.", 'Fysiek exemplaar van een werk, met een eigen streepjescode.', 'Regular', 'Physique', 'Cœur', 'Collections', '', '', '', 'Exemple fictif', 'Validé'],
        ['CIRCULATION', 'LECTEUR', 'Lecteur', 'Lezer', 'Personne inscrite à la bibliothèque.', 'Persoon die bij de bibliotheek is ingeschreven.', 'Regular', 'Physique', 'Cœur', 'Prêt', '', '', '', 'Exemple fictif', 'Validé'],
        ['CIRCULATION', 'PRET', 'Prêt', 'Uitlening', "Remise d'un exemplaire à un lecteur pour une durée limitée.", 'Overhandiging van een exemplaar aan een lezer voor beperkte tijd.', 'Regular', 'Physique', 'Cœur', 'Prêt', '', '', '', 'Exemple fictif', 'Validé'],
        ['CIRCULATION', 'V_PRETS_EN_RETARD', 'Prêts en retard', 'Te late uitleningen', 'Vue des prêts non rendus après la date prévue.', 'View van uitleningen die na de voorziene datum niet zijn teruggebracht.', 'View', 'Physique', 'Rapport', 'Prêt', '', '', '', 'Exemple fictif', 'Brouillon'],
    ],
    'Colonnes': (
        col('CATALOGUE', 'AUTEUR', [
            ('AUTEUR_ID', "Identifiant de l'auteur", 'Auteursnummer', 'BIGINT', '', 'O', 'O', "Numéro interne de l'auteur.", 'Intern nummer van de auteur.'),
            ('NOM', 'Nom', 'Naam', 'VARCHAR', '120', 'N', 'O', "Nom de famille de l'auteur.", 'Familienaam van de auteur.'),
            ('PRENOM', 'Prénom', 'Voornaam', 'VARCHAR', '80', 'N', 'N', "Prénom de l'auteur.", 'Voornaam van de auteur.'),
            ('ANNEE_NAISSANCE', 'Année de naissance', 'Geboortejaar', 'SMALLINT', '', 'N', 'N', 'Année de naissance, si elle est connue.', 'Geboortejaar, indien bekend.')]) +
        col('CATALOGUE', 'OUVRAGE', [
            ('OUVRAGE_ID', "Identifiant de l'ouvrage", 'Werknummer', 'BIGINT', '', 'O', 'O', "Numéro interne de l'ouvrage.", 'Intern nummer van het werk.'),
            ('ISBN', 'ISBN', 'ISBN', 'CHAR', '13', 'N', 'N', 'Numéro international normalisé du livre.', 'Internationaal standaardboeknummer.'),
            ('TITRE', 'Titre', 'Titel', 'VARCHAR', '250', 'N', 'O', 'Titre principal.', 'Hoofdtitel.'),
            ('AUTEUR_ID', 'Auteur', 'Auteur', 'BIGINT', '', 'N', 'O', 'Auteur principal.', 'Hoofdauteur.'),
            ('LANGUE', 'Langue', 'Taal', 'CHAR', '2', 'N', 'O', "Langue de l'ouvrage.", 'Taal van het werk.', 'ISO 639-1'),
            ('DATE_PARUTION', 'Date de parution', 'Verschijningsdatum', 'DATE', '', 'N', 'N', 'Date de première parution.', 'Datum van eerste verschijning.')]) +
        col('CATALOGUE', 'EXEMPLAIRE', [
            ('CODE_BARRES', 'Code-barres', 'Streepjescode', 'VARCHAR', '20', 'O', 'O', "Identifie l'exemplaire.", 'Identificeert het exemplaar.'),
            ('OUVRAGE_ID', 'Ouvrage', 'Werk', 'BIGINT', '', 'N', 'O', "Ouvrage dont l'exemplaire est une copie.", 'Werk waarvan dit een exemplaar is.'),
            ('ETAT', 'État', 'Staat', 'VARCHAR', '20', 'N', 'O', "État matériel de l'exemplaire.", 'Materiële staat van het exemplaar.', 'Neuf, bon, usé, retiré'),
            ('RAYON', 'Rayon', 'Afdeling', 'VARCHAR', '30', 'N', 'N', 'Emplacement dans la bibliothèque.', 'Plaats in de bibliotheek.'),
            ('PRIX_ACHAT', "Prix d'achat", 'Aankoopprijs', 'DECIMAL', '8,2', 'N', 'N', 'Prix payé, en euros.', 'Betaalde prijs, in euro.')]) +
        col('CIRCULATION', 'LECTEUR', [
            ('LECTEUR_ID', 'Numéro de lecteur', 'Lezersnummer', 'BIGINT', '', 'O', 'O', 'Numéro de la carte de lecteur.', 'Nummer van de lezerskaart.'),
            ('NOM', 'Nom', 'Naam', 'VARCHAR', '120', 'N', 'O', 'Nom de famille.', 'Familienaam.'),
            ('PRENOM', 'Prénom', 'Voornaam', 'VARCHAR', '80', 'N', 'O', 'Prénom.', 'Voornaam.'),
            ('COURRIEL', 'Courriel', 'E-mailadres', 'VARCHAR', '254', 'N', 'N', 'Adresse utilisée pour les rappels.', 'Adres voor herinneringen.'),
            ('DATE_INSCRIPTION', "Date d'inscription", 'Inschrijvingsdatum', 'DATE', '', 'N', 'O', 'Date de la première inscription.', 'Datum van de eerste inschrijving.')]) +
        col('CIRCULATION', 'PRET', [
            ('PRET_ID', 'Numéro du prêt', 'Uitleennummer', 'BIGINT', '', 'O', 'O', 'Numéro interne du prêt.', 'Intern nummer van de uitlening.'),
            ('CODE_BARRES', 'Exemplaire', 'Exemplaar', 'VARCHAR', '20', 'N', 'O', 'Exemplaire prêté.', 'Uitgeleend exemplaar.'),
            ('LECTEUR_ID', 'Lecteur', 'Lezer', 'BIGINT', '', 'N', 'O', 'Lecteur qui emprunte.', 'Lezer die leent.'),
            ('DATE_PRET', 'Date du prêt', 'Uitleendatum', 'TIMESTAMP', '', 'N', 'O', 'Moment de la remise.', 'Moment van de overhandiging.'),
            ('DATE_PREVUE', 'Retour prévu', 'Voorziene terugkeer', 'DATE', '', 'N', 'O', 'Date limite de retour.', 'Uiterste datum van teruggave.'),
            ('DATE_RETOUR', 'Retour effectif', 'Werkelijke terugkeer', 'TIMESTAMP', '', 'N', 'N', "Vide tant que l'exemplaire n'est pas rendu.", 'Leeg zolang het exemplaar niet terug is.')]) +
        col('CIRCULATION', 'V_PRETS_EN_RETARD', [
            ('PRET_ID', 'Numéro du prêt', 'Uitleennummer', 'BIGINT', '', 'N', 'O', 'Prêt concerné.', 'Betrokken uitlening.'),
            ('LECTEUR_ID', 'Lecteur', 'Lezer', 'BIGINT', '', 'N', 'O', 'Lecteur à rappeler.', 'Te herinneren lezer.'),
            ('TITRE', 'Titre', 'Titel', 'VARCHAR', '250', 'N', 'N', "Titre de l'ouvrage emprunté.", 'Titel van het geleende werk.'),
            ('JOURS_RETARD', 'Jours de retard', 'Dagen te laat', 'INT', '', 'N', 'O', 'Nombre de jours depuis la date prévue.', 'Aantal dagen sinds de voorziene datum.')])
    ),
    'Relations': [
        ['FK_OUVRAGE_AUTEUR', 'CATALOGUE', 'OUVRAGE', 'AUTEUR_ID', 'CATALOGUE', 'AUTEUR', '', 'Clé étrangère', 'Un ouvrage a un auteur principal.', 'Exemple fictif'],
        ['FK_EXEMPLAIRE_OUVRAGE', 'CATALOGUE', 'EXEMPLAIRE', 'OUVRAGE_ID', 'CATALOGUE', 'OUVRAGE', '', 'Clé étrangère', "Un exemplaire est la copie d'un ouvrage.", 'Exemple fictif'],
        ['FK_PRET_EXEMPLAIRE', 'CIRCULATION', 'PRET', 'CODE_BARRES', 'CATALOGUE', 'EXEMPLAIRE', 'CODE_BARRES', 'Clé étrangère', 'Un prêt porte sur un exemplaire.', 'Exemple fictif'],
        ['FK_PRET_LECTEUR', 'CIRCULATION', 'PRET', 'LECTEUR_ID', 'CIRCULATION', 'LECTEUR', '', 'Clé étrangère', 'Un prêt est accordé à un lecteur.', 'Exemple fictif'],
        ['LL_RETARD_PRET', 'CIRCULATION', 'V_PRETS_EN_RETARD', 'PRET_ID', 'CIRCULATION', 'PRET', '', 'Lien polymorphe (logique)', 'La vue reprend le numéro du prêt ; aucune clé dans la base.', 'Exemple fictif'],
    ],
    'Lignage': [
        ['pipeline', 'IMPORT_EDITEUR', 'Import des notices des éditeurs / Import van uitgeversgegevens', 'table', 'CATALOGUE.OUVRAGE', '', 'Chargement quotidien des nouvelles parutions.', 'Exemple fictif'],
        ['table', 'CIRCULATION.PRET', '', 'pipeline', 'CALCUL_RETARDS', '', 'Lecture des prêts en cours.', 'Exemple fictif'],
        ['pipeline', 'CALCUL_RETARDS', 'Calcul des retards / Berekening van de achterstand', 'table', 'CIRCULATION.V_PRETS_EN_RETARD', '', 'Calcul chaque nuit.', 'Exemple fictif'],
    ],
}

if __name__ == '__main__':
    dossier = OUTIL / 'modeles'
    dossier.mkdir(parents=True, exist_ok=True)
    fichiers = {
        'modele-dictionnaire-vierge.xlsx': classeur({'Parametres': parametres(SERVICE='MON_SERVICE', SERVICE_TYPE='CustomDatabase', BASE='MA_BASE', ENVOYER_DOMAINES='NON')}),
        'exemple-bibliotheque.xlsx': classeur(EXEMPLE, [('Collections', 'Collections'), ('Prêt', 'Pret')]),
    }
    js = ["/* Généré par sources/generer-modele-dictionnaire.py : ne pas modifier à la main. */", "window.CONVERTISSEUR_MODELES = {"]
    for nom, wb in fichiers.items():
        wb.save(dossier / nom)
        js.append('  %s: "%s",' % (json.dumps(nom), base64.b64encode((dossier / nom).read_bytes()).decode()))
        print(nom, (dossier / nom).stat().st_size, 'octets')
    js.append('};')
    (dossier / 'modeles-data.js').write_text('\n'.join(js) + '\n', encoding='utf-8', newline='\n')
