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
import math
import subprocess
from pathlib import Path

from openpyxl import Workbook
from openpyxl.comments import Comment
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.worksheet.hyperlink import Hyperlink
from openpyxl.worksheet.properties import PageSetupProperties

from textes_modele_dictionnaire import COLONNES, MODE_EMPLOI, ONGLETS, PARAMETRES

RACINE = Path(__file__).resolve().parent.parent
OUTIL = RACINE / 'outils' / 'convertisseur-om'
MOTEUR = json.loads(subprocess.run(
    ['node', '-e', 'const m=require("./lib/convertisseur-om.js");console.log(JSON.stringify({c:m.CONTRAT,t:m.TYPES,tt:m.TYPES_TABLE,r:Object.values(m.TYPES_RELATION),n:m.NOMS,k:m.CLES_AUTRES}))'],
    cwd=OUTIL, capture_output=True, text=True, encoding='utf-8', check=True).stdout)
CONTRAT = MOTEUR['c']
DATE = datetime.datetime(2026, 12, 17)

NOMS = MOTEUR['n']  # noms anglais : [[onglet], [colonnes]]
ANGLAIS = {o: NOMS[o][0][0] for o in CONTRAT}
LISEZMOI, GUIDE = 'LISEZ MOI - LEES MIJ - READ ME', 'GUIDE'
LIGNE_TETE = 5  # 1 et 2 : explications FR et NL ; 3 et 4 : libellés FR et NL ; 5 : en-têtes lus par l'outil

LISTES = {
    'type_donnees': MOTEUR['t'], 'oui_non': ['Y', 'N'], 'type_table': MOTEUR['tt'], 'niveau_modele': ['Physical', 'Logical'],
    'type_relation': MOTEUR['r'], 'type_noeud': ['pipeline', 'table'],
}
VALIDATIONS = {  # onglet -> colonne -> liste
    'Schemas': {'niveau_modele': 'niveau_modele'},
    'Tables': {'type_table': 'type_table', 'niveau_modele': 'niveau_modele'},
    'Colonnes': {'type_donnees': 'type_donnees', 'cle_primaire': 'oui_non', 'obligatoire': 'oui_non'},
    'Relations': {'type_relation': 'type_relation'},
    'Lignage': {'source_type': 'type_noeud', 'cible_type': 'type_noeud'},
}
LARGEURS = {'description': 44, 'nom_domaine': 34, 'nom': 26, 'valeur': 34, 'commentaire': 62, 'colonne': 24, 'table': 22, 'type': 20, 'cle': 24, 'source': 22, 'cible': 26, 'libelle': 32, 'termes': 24, 'domaine': 22}
BLEU, OR, FOND_FR, FOND_NL, GRIS = '0D1B33', 'B8933F', 'E8EEF8', 'FBF3DF', 'F3F5F8'
HAUT = Alignment(wrap_text=True, vertical='top')
FIN = Border(bottom=Side(style='thin', color='D5DBE5'))


def fond(couleur):
    return PatternFill('solid', fgColor=couleur)


def lignes_de(texte, largeur):  # nombre de lignes qu'occupe un texte dans une colonne (estimation)
    return max(1, sum(math.ceil(max(1, len(x)) / (largeur * 1.02)) for x in texte.split('\n')))


def feuille_lisezmoi(ws):
    ws.sheet_view.showGridLines = False
    ws.sheet_properties.tabColor = OR
    ws.column_dimensions['A'].width = 2
    for c in 'BCD':
        ws.column_dimensions[c].width = 62
    for j, langue in enumerate(('FR', 'NL', 'EN'), 2):
        c = ws.cell(1, j, langue)
        c.font, c.fill = Font(bold=True, color='FFFFFF'), fond(BLEU)
    for i, (style, *textes) in enumerate(MODE_EMPLOI, 2):
        page = textes.pop(0) if style == 'page' else None
        for j, langue in enumerate(('fr', 'nl', 'en'), 2):
            c = ws.cell(i, j, (page + ' : ' if page and langue == 'fr' else page + ': ' if page else '') + textes[j - 2])
            c.alignment = HAUT
            if style == 'titre':
                c.font = Font(bold=True, size=18, color=BLEU)
            elif style == 'sous-titre':
                c.font, c.border = Font(bold=True, size=13, color=BLEU), Border(bottom=Side(style='medium', color=OR))
                c.alignment = Alignment(vertical='bottom')
            elif style == 'lien':
                c.hyperlink = textes[3] + '?lang=' + langue
                c.font = Font(underline='single', color='0B5CAD', bold=True)
            elif style == 'page':
                c.hyperlink = Hyperlink(ref=c.coordinate, location=f"'{page}'!A1")
                c.font = Font(underline='single', color='0B5CAD')
        ws.row_dimensions[i].height = {'titre': 30, 'sous-titre': 30}.get(style) or 15.5 * max(lignes_de(ws.cell(i, j).value, 62) for j in (2, 3, 4)) + 4
    ws.freeze_panes = 'A2'


def textes_colonne(onglet, col):
    return COLONNES.get((onglet, col)) or COLONNES[col]


def feuille_guide(ws):
    ws.sheet_properties.tabColor = OR
    entetes = [('Page / Pagina', 13), ('Column', 18), ('Obligatoire / Verplicht', 12), ('FR', 24), ('Explication', 58), ('NL', 24), ('Uitleg', 58), ('Exemple / Voorbeeld', 30)]
    for j, (e, largeur) in enumerate(entetes, 1):
        c = ws.cell(1, j, e)
        c.font, c.fill, c.alignment = Font(bold=True, color='FFFFFF'), fond(BLEU), Alignment(wrap_text=True, vertical='center')
        ws.column_dimensions[get_column_letter(j)].width = largeur
    ws.row_dimensions[1].height = 32
    i = 2
    for onglet, cols in CONTRAT.items():
        for k, col in enumerate(cols):
            fr, nl, efr, enl, ex = textes_colonne(onglet, col.rstrip('*'))
            if not efr:
                continue
            for j, v in enumerate([ANGLAIS[onglet], NOMS[onglet][1][k], '●' if col.endswith('*') else '', fr, efr, nl, enl, ex], 1):
                c = ws.cell(i, j, v)
                c.alignment, c.border = HAUT if j != 3 else Alignment(horizontal='center', vertical='top'), FIN
                if j == 1:
                    c.hyperlink = Hyperlink(ref=c.coordinate, location=f"'{v}'!A1")
                    c.font = Font(underline='single', color='0B5CAD')
                elif j in (2, 4, 6):
                    c.font = Font(bold=True)
                if j in (4, 5):
                    c.fill = fond(FOND_FR)
                elif j in (6, 7):
                    c.fill = fond(FOND_NL)
                elif j == 8:
                    c.number_format = '@'
            ws.row_dimensions[i].height = 15.5 * max(lignes_de(efr, 58), lignes_de(enl, 58), lignes_de(ex, 30), lignes_de(fr, 24), lignes_de(nl, 24)) + 3
            i += 1
    ws.freeze_panes = 'C2'
    ws.auto_filter.ref = f'A1:H{i - 1}'


def classeur(donnees, listes_domaines=()):
    wb = Workbook()
    wb.properties.creator = 'olivier-bouchez.com'
    wb.properties.title = 'Dictionnaire de données / Gegevenswoordenboek / Data dictionary'
    wb.properties.created = wb.properties.modified = DATE
    ws = wb.active
    ws.title = LISEZMOI
    feuille_lisezmoi(ws)
    feuille_guide(wb.create_sheet(GUIDE))
    for onglet, entetes in CONTRAT.items():
        ws = wb.create_sheet(ANGLAIS[onglet])
        ws.sheet_properties.tabColor = {'Listes': '9AA5B5', 'Relations': '5B7DB1', 'Lignage': '5B7DB1'}.get(onglet, BLEU)
        largeurs = []
        for j, e in enumerate(entetes, 1):
            nom = e.rstrip('*')
            fr, nl, efr, enl, _ = textes_colonne(onglet, nom)
            for i, v, couleur in ((3, fr, FOND_FR), (4, nl, FOND_NL)):
                c = ws.cell(i, j, v)
                c.fill, c.alignment, c.font = fond(couleur), Alignment(wrap_text=True, vertical='center'), Font(size=10, color=BLEU)
            c = ws.cell(LIGNE_TETE, j, NOMS[onglet][1][j - 1] + ('*' if e.endswith('*') else ''))
            c.font, c.alignment = Font(bold=True, color='FFFFFF'), Alignment(vertical='center')
            c.fill = fond(OR if e.endswith('*') else BLEU)
            if efr:
                c.comment = Comment(f'FR : {efr}\n\nNL: {enl}', 'olivier-bouchez.com', width=380, height=190)
            largeurs.append(next((v for k, v in LARGEURS.items() if nom.startswith(k)), 16))
            ws.column_dimensions[get_column_letter(j)].width = largeurs[-1]
        # explications sur la largeur visible d'un écran (environ 150 caractères)
        fin, total = 0, 0
        while fin < len(largeurs) and total + largeurs[fin] <= 165:
            total += largeurs[fin]
            fin += 1
        for i, (texte, couleur, code) in enumerate(((ONGLETS[onglet][0], FOND_FR, 'FR'), (ONGLETS[onglet][1], FOND_NL, 'NL')), 1):
            c = ws.cell(i, 1, f'{code}  |  {texte}')
            for j in range(1, len(entetes) + 1):
                ws.cell(i, j).fill = fond(couleur)
            c.alignment, c.font = Alignment(wrap_text=True, vertical='center'), Font(color=BLEU)
            ws.merge_cells(start_row=i, start_column=1, end_row=i, end_column=fin)
            ws.row_dimensions[i].height = 15.5 * lignes_de(c.value, total) + 8
        for i in (3, 4):
            ws.row_dimensions[i].height = 14 * max(lignes_de(ws.cell(i, j + 1).value, l * 1.05) for j, l in enumerate(largeurs)) + 4
        ws.row_dimensions[LIGNE_TETE].height = 20
        ws.freeze_panes = f'A{LIGNE_TETE + 1}'
        debut = LIGNE_TETE + 1
        if onglet == 'Listes':
            for j, e in enumerate(entetes, 1):
                for i, v in enumerate(LISTES.get(e, []), debut):
                    c = ws.cell(i, j, v)
                    c.fill = fond(GRIS)
            for i, (d, o) in enumerate(listes_domaines, debut):
                ws.cell(i, entetes.index('domaine') + 1, d)
                ws.cell(i, entetes.index('nom_domaine_om') + 1, o)
            continue
        for i, ligne in enumerate(donnees.get(onglet, []), debut):
            for j, v in enumerate(ligne, 1):
                if v not in (None, ''):
                    ws.cell(i, j, v)
            if onglet == 'Parametres':
                for j in (1, 3, 4):
                    ws.cell(i, j).fill = fond({1: GRIS, 3: FOND_FR, 4: FOND_NL}[j])
                    ws.cell(i, j).alignment = HAUT
                ws.cell(i, 1).font = Font(bold=True)
                ws.cell(i, 2).alignment = HAUT
                for j in range(1, 5):
                    ws.cell(i, j).border = FIN
                ws.row_dimensions[i].height = 15.5 * max(lignes_de(ligne[2], 62), lignes_de(ligne[3], 62)) + 3
        if onglet == 'Colonnes':  # « 10,2 » doit rester un texte
            for i in range(debut, debut + 2000):
                ws.cell(i, entetes.index('longueur') + 1).number_format = '@'
        for col, nom in VALIDATIONS.get(onglet, {}).items():
            j = next(k for k, e in enumerate(entetes, 1) if e.rstrip('*') == col)
            lettre = get_column_letter(CONTRAT['Listes'].index(nom) + 1)
            dv = DataValidation(type='list', formula1=f"{ANGLAIS['Listes']}!${lettre}${debut}:${lettre}${len(LISTES[nom]) + debut - 1}", allow_blank=True)
            dv.errorTitle, dv.error = 'Lists', "Choisir une valeur de la liste.\nKies een waarde uit de lijst."
            ws.add_data_validation(dv)
            dv.add(f'{get_column_letter(j)}{debut}:{get_column_letter(j)}50000')
    for ws in wb:  # impression : paysage, une page de large
        ws.page_setup.orientation, ws.page_setup.paperSize, ws.page_setup.fitToHeight = 'landscape', 9, 0
        ws.sheet_properties.pageSetUpPr = PageSetupProperties(fitToPage=True)
    return wb


def parametres(**valeurs):
    return [[MOTEUR['k'].get(k, [k])[0], valeurs.get(k, ''), *c] for k, c in PARAMETRES.items()]


# ---------- Exemple fictif : 2 schémas, 6 tables, 30 colonnes, 4 clés étrangères, 2 flux ----------
def col(schema, table, colonnes):
    lignes = []
    for i, (nom, fr, nl, typ, lon, cle, obl, dfr, dnl, *reste) in enumerate(colonnes, 1):
        lignes.append([schema, table, i, nom, fr, nl, typ, lon, cle, obl, dfr, dnl, reste[0] if reste else '', '', '', 'Fictitious example', 'Approved'])
    return lignes


EXEMPLE = {
    'Parametres': parametres(SERVICE='LIBRARY_DBMS', SERVICE_DISPLAY_FR='Bibliothèque – SGBD', SERVICE_DISPLAY_NL='Bibliotheek – DBMS', SERVICE_TYPE='CustomDatabase', BASE='LIBRARY',
                             BASE_DISPLAY_FR='Bibliothèque de prêt', BASE_DISPLAY_NL='Uitleenbibliotheek', PIPELINE_SERVICE='LIBRARY_FLOWS', ENVOYER_DOMAINES='N', VERSION_OM='2.0.0'),
    'Schemas': [
        ['CATALOG', 'Catalogue', 'Catalogus', 'Ouvrages, auteurs et exemplaires de la bibliothèque.', 'Werken, auteurs en exemplaren van de bibliotheek.', 'Collections', '', 'Physical', 'Fictitious example', 'Approved'],
        ['LENDING', 'Circulation', 'Uitleen', 'Lecteurs, prêts et réservations.', 'Lezers, uitleningen en reserveringen.', 'Lending', '', 'Physical', 'Fictitious example', 'Approved'],
    ],
    'Tables': [
        ['CATALOG', 'AUTHOR', 'Auteur', 'Auteur', "Personne qui a écrit au moins un ouvrage du catalogue.", 'Persoon die minstens één werk uit de catalogus heeft geschreven.', 'Regular', 'Physical', 'Reference', 'Collections', '', '', '', 'Fictitious example', 'Approved'],
        ['CATALOG', 'WORK', 'Ouvrage', 'Werk', "Œuvre publiée, quel que soit le nombre d'exemplaires.", 'Gepubliceerd werk, ongeacht het aantal exemplaren.', 'Regular', 'Physical', 'Core', 'Collections', '', '', '', 'Fictitious example', 'Approved'],
        ['CATALOG', 'COPY', 'Exemplaire', 'Exemplaar', "Copie physique d'un ouvrage, identifiée par un code-barres.", 'Fysiek exemplaar van een werk, met een eigen streepjescode.', 'Regular', 'Physical', 'Core', 'Collections', '', '', '', 'Fictitious example', 'Approved'],
        ['LENDING', 'READER', 'Lecteur', 'Lezer', 'Personne inscrite à la bibliothèque.', 'Persoon die bij de bibliotheek is ingeschreven.', 'Regular', 'Physical', 'Core', 'Lending', '', '', '', 'Fictitious example', 'Approved'],
        ['LENDING', 'LOAN', 'Prêt', 'Uitlening', "Remise d'un exemplaire à un lecteur pour une durée limitée.", 'Overhandiging van een exemplaar aan een lezer voor beperkte tijd.', 'Regular', 'Physical', 'Core', 'Lending', '', '', '', 'Fictitious example', 'Approved'],
        ['LENDING', 'V_OVERDUE_LOANS', 'Prêts en retard', 'Te late uitleningen', 'Vue des prêts non rendus après la date prévue.', 'View van uitleningen die na de voorziene datum niet zijn teruggebracht.', 'View', 'Physical', 'Report', 'Lending', '', '', '', 'Fictitious example', 'Draft'],
    ],
    'Colonnes': (
        col('CATALOG', 'AUTHOR', [
            ('AUTHOR_ID', "Identifiant de l'auteur", 'Auteursnummer', 'BIGINT', '', 'Y', 'Y', "Numéro interne de l'auteur.", 'Intern nummer van de auteur.'),
            ('LAST_NAME', 'Nom', 'Naam', 'VARCHAR', '120', 'N', 'Y', "Nom de famille de l'auteur.", 'Familienaam van de auteur.'),
            ('FIRST_NAME', 'Prénom', 'Voornaam', 'VARCHAR', '80', 'N', 'N', "Prénom de l'auteur.", 'Voornaam van de auteur.'),
            ('BIRTH_YEAR', 'Année de naissance', 'Geboortejaar', 'SMALLINT', '', 'N', 'N', 'Année de naissance, si elle est connue.', 'Geboortejaar, indien bekend.')]) +
        col('CATALOG', 'WORK', [
            ('WORK_ID', "Identifiant de l'ouvrage", 'Werknummer', 'BIGINT', '', 'Y', 'Y', "Numéro interne de l'ouvrage.", 'Intern nummer van het werk.'),
            ('ISBN', 'ISBN', 'ISBN', 'CHAR', '13', 'N', 'N', 'Numéro international normalisé du livre.', 'Internationaal standaardboeknummer.'),
            ('TITLE', 'Titre', 'Titel', 'VARCHAR', '250', 'N', 'Y', 'Titre principal.', 'Hoofdtitel.'),
            ('AUTHOR_ID', 'Auteur', 'Auteur', 'BIGINT', '', 'N', 'Y', 'Auteur principal.', 'Hoofdauteur.'),
            ('LANGUAGE', 'Langue', 'Taal', 'CHAR', '2', 'N', 'Y', "Langue de l'ouvrage.", 'Taal van het werk.', 'ISO 639-1'),
            ('PUBLICATION_DATE', 'Date de parution', 'Verschijningsdatum', 'DATE', '', 'N', 'N', 'Date de première parution.', 'Datum van eerste verschijning.')]) +
        col('CATALOG', 'COPY', [
            ('BARCODE', 'Code-barres', 'Streepjescode', 'VARCHAR', '20', 'Y', 'Y', "Identifie l'exemplaire.", 'Identificeert het exemplaar.'),
            ('WORK_ID', 'Ouvrage', 'Werk', 'BIGINT', '', 'N', 'Y', "Ouvrage dont l'exemplaire est une copie.", 'Werk waarvan dit een exemplaar is.'),
            ('CONDITION', 'État', 'Staat', 'VARCHAR', '20', 'N', 'Y', "État matériel de l'exemplaire.", 'Materiële staat van het exemplaar.', 'COPY_CONDITION'),
            ('SHELF', 'Rayon', 'Afdeling', 'VARCHAR', '30', 'N', 'N', 'Emplacement dans la bibliothèque.', 'Plaats in de bibliotheek.'),
            ('PURCHASE_PRICE', "Prix d'achat", 'Aankoopprijs', 'DECIMAL', '8,2', 'N', 'N', 'Prix payé, en euros.', 'Betaalde prijs, in euro.')]) +
        col('LENDING', 'READER', [
            ('READER_ID', 'Numéro de lecteur', 'Lezersnummer', 'BIGINT', '', 'Y', 'Y', 'Numéro de la carte de lecteur.', 'Nummer van de lezerskaart.'),
            ('LAST_NAME', 'Nom', 'Naam', 'VARCHAR', '120', 'N', 'Y', 'Nom de famille.', 'Familienaam.'),
            ('FIRST_NAME', 'Prénom', 'Voornaam', 'VARCHAR', '80', 'N', 'Y', 'Prénom.', 'Voornaam.'),
            ('EMAIL', 'Courriel', 'E-mailadres', 'VARCHAR', '254', 'N', 'N', 'Adresse utilisée pour les rappels.', 'Adres voor herinneringen.'),
            ('REGISTRATION_DATE', "Date d'inscription", 'Inschrijvingsdatum', 'DATE', '', 'N', 'Y', 'Date de la première inscription.', 'Datum van de eerste inschrijving.')]) +
        col('LENDING', 'LOAN', [
            ('LOAN_ID', 'Numéro du prêt', 'Uitleennummer', 'BIGINT', '', 'Y', 'Y', 'Numéro interne du prêt.', 'Intern nummer van de uitlening.'),
            ('BARCODE', 'Exemplaire', 'Exemplaar', 'VARCHAR', '20', 'N', 'Y', 'Exemplaire prêté.', 'Uitgeleend exemplaar.'),
            ('READER_ID', 'Lecteur', 'Lezer', 'BIGINT', '', 'N', 'Y', 'Lecteur qui emprunte.', 'Lezer die leent.'),
            ('LOAN_DATE', 'Date du prêt', 'Uitleendatum', 'TIMESTAMP', '', 'N', 'Y', 'Moment de la remise.', 'Moment van de overhandiging.'),
            ('DUE_DATE', 'Retour prévu', 'Voorziene terugkeer', 'DATE', '', 'N', 'Y', 'Date limite de retour.', 'Uiterste datum van teruggave.'),
            ('RETURN_DATE', 'Retour effectif', 'Werkelijke terugkeer', 'TIMESTAMP', '', 'N', 'N', "Vide tant que l'exemplaire n'est pas rendu.", 'Leeg zolang het exemplaar niet terug is.')]) +
        col('LENDING', 'V_OVERDUE_LOANS', [
            ('LOAN_ID', 'Numéro du prêt', 'Uitleennummer', 'BIGINT', '', 'N', 'Y', 'Prêt concerné.', 'Betrokken uitlening.'),
            ('READER_ID', 'Lecteur', 'Lezer', 'BIGINT', '', 'N', 'Y', 'Lecteur à rappeler.', 'Te herinneren lezer.'),
            ('TITLE', 'Titre', 'Titel', 'VARCHAR', '250', 'N', 'N', "Titre de l'ouvrage emprunté.", 'Titel van het geleende werk.'),
            ('DAYS_LATE', 'Jours de retard', 'Dagen te laat', 'INT', '', 'N', 'Y', 'Nombre de jours depuis la date prévue.', 'Aantal dagen sinds de voorziene datum.')])
    ),
    'Relations': [
        ['FK_WORK_AUTHOR', 'CATALOG', 'WORK', 'AUTHOR_ID', 'CATALOG', 'AUTHOR', '', 'Foreign key', 'Un ouvrage a un auteur principal.', 'Een werk heeft één hoofdauteur.', 'Fictitious example'],
        ['FK_COPY_WORK', 'CATALOG', 'COPY', 'WORK_ID', 'CATALOG', 'WORK', '', 'Foreign key', "Un exemplaire est la copie d'un ouvrage.", 'Een exemplaar is een kopie van een werk.', 'Fictitious example'],
        ['FK_LOAN_COPY', 'LENDING', 'LOAN', 'BARCODE', 'CATALOG', 'COPY', 'BARCODE', 'Foreign key', 'Un prêt porte sur un exemplaire.', 'Een uitlening gaat over één exemplaar.', 'Fictitious example'],
        ['FK_LOAN_READER', 'LENDING', 'LOAN', 'READER_ID', 'LENDING', 'READER', '', 'Foreign key', 'Un prêt est accordé à un lecteur.', 'Een uitlening gebeurt aan één lezer.', 'Fictitious example'],
        ['LL_OVERDUE_LOAN', 'LENDING', 'V_OVERDUE_LOANS', 'LOAN_ID', 'LENDING', 'LOAN', '', 'Logical link', 'La vue reprend le numéro du prêt ; aucune clé dans la base.', 'De view neemt het uitleennummer over; geen sleutel in de databank.', 'Fictitious example'],
    ],
    'Lignage': [
        ['pipeline', 'PUBLISHER_IMPORT', 'Import des notices des éditeurs', 'Import van uitgeversgegevens', 'table', 'CATALOG.WORK', '', 'Chargement quotidien des nouvelles parutions.', 'Dagelijkse invoer van nieuwe publicaties.', 'Fictitious example'],
        ['table', 'LENDING.LOAN', '', '', 'pipeline', 'OVERDUE_CALCULATION', '', 'Lecture des prêts en cours.', 'Lezen van de lopende uitleningen.', 'Fictitious example'],
        ['pipeline', 'OVERDUE_CALCULATION', 'Calcul des retards', 'Berekening van de achterstand', 'table', 'LENDING.V_OVERDUE_LOANS', '', 'Calcul chaque nuit.', 'Elke nacht berekend.', 'Fictitious example'],
    ],
}

if __name__ == '__main__':
    dossier = OUTIL / 'modeles'
    dossier.mkdir(parents=True, exist_ok=True)
    fichiers = {
        'modele-dictionnaire-vierge.xlsx': classeur({'Parametres': parametres(SERVICE='MY_SERVICE', SERVICE_TYPE='CustomDatabase', BASE='MY_DATABASE', ENVOYER_DOMAINES='N')}),
        'exemple-bibliotheque.xlsx': classeur(EXEMPLE, [('Collections', 'Collections'), ('Lending', 'Lending')]),
    }
    js = ["/* Généré par sources/generer-modele-dictionnaire.py : ne pas modifier à la main. */", "window.CONVERTISSEUR_MODELES = {"]
    for nom, wb in fichiers.items():
        wb.save(dossier / nom)
        js.append('  %s: "%s",' % (json.dumps(nom), base64.b64encode((dossier / nom).read_bytes()).decode()))
        print(nom, (dossier / nom).stat().st_size, 'octets')
    js.append('};')
    (dossier / 'modeles-data.js').write_text('\n'.join(js) + '\n', encoding='utf-8', newline='\n')
