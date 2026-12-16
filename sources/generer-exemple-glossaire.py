"""Exemple neutre de glossaire OpenMetadata multilingue : bibliothèque de prêt fictive (CC0)."""
import csv, io, json, sys

G = "Bibliotheque"
# (code, parent_code, master, FR, NL, EN, DE, synonymes, termes liés, statuts NL/EN/DE)
# chaque langue = (terme, description) ou None
T = [
 ("CAT", None, "FR", ("Catalogue", "Description des documents et de leurs exemplaires."),
  ("Catalogus", "Beschrijving van de documenten en hun exemplaren."),
  ("Catalogue", "Description of documents and their copies."),
  ("Katalog", "Beschreibung der Dokumente und ihrer Exemplare."), "", "", ("Validé","Validé","Proposé")),
 ("DOCUMENT", "CAT", "FR", ("Document", "Toute ressource décrite dans le catalogue, quel que soit son support."),
  ("Document", "Elke bron die in de catalogus beschreven is, ongeacht de drager."),
  ("Document", "Any resource described in the catalogue, whatever its medium."),
  ("Dokument", "Jede im Katalog beschriebene Ressource, unabhängig vom Träger."), "ressource;notice", "", ("Validé","Validé","Proposé")),
 ("LIVRE", "CAT.DOCUMENT", "FR", ("Livre", "Document imprimé ou numérique publié sous forme de volume."),
  ("Boek", "Gedrukt of digitaal document dat als volume is uitgegeven."),
  ("Book", "Printed or digital document published as a volume."),
  ("Buch", "Gedrucktes oder digitales Dokument, das als Band erschienen ist."), "ouvrage;monographie", "", ("Validé","Validé","Proposé")),
 ("REVUE", "CAT.DOCUMENT", "FR", ("Revue", "Publication en série paraissant à intervalles réguliers."),
  ("Tijdschrift", "Seriële publicatie die met regelmatige tussenpozen verschijnt."),
  ("Journal", "Serial publication issued at regular intervals."),
  ("Zeitschrift", "Fortlaufende Veröffentlichung, die in regelmäßigen Abständen erscheint."), "périodique;magazine", "", ("Validé","Proposé","Proposé")),
 ("MULTIMEDIA", "CAT.DOCUMENT", "FR", ("Document multimédia", "Document audio, vidéo ou jeu sur support physique ou numérique."),
  ("Multimediadocument", "Audio-, video- of spelmateriaal op fysieke of digitale drager."),
  ("Multimedia item", "Audio, video or game on a physical or digital medium."),
  None, "", "", ("Proposé","Proposé","À traduire")),
 ("EXEMPLAIRE", "CAT", "FR", ("Exemplaire", "Unité physique d'un document, identifiée par un code-barres et prêtable."),
  ("Exemplaar", "Fysieke eenheid van een document, geïdentificeerd met een streepjescode en uitleenbaar."),
  ("Copy", "Physical unit of a document, identified by a barcode and available for loan."),
  ("Exemplar", "Physische Einheit eines Dokuments, mit Strichcode gekennzeichnet und ausleihbar."), "item", "Bibliotheque.CIR.PRET", ("Validé","Validé","Vérifié")),
 ("COTE", "CAT.EXEMPLAIRE", "FR", ("Cote", "Code qui indique l'emplacement de l'exemplaire en rayon."),
  ("Plaatsingscode", "Code die de plaats van het exemplaar in het rek aangeeft."),
  ("Shelf mark", "Code giving the copy's location on the shelves."),
  ("Signatur", "Code, der den Standort des Exemplars im Regal angibt."), "", "", ("Vérifié","Proposé","Proposé")),
 ("ETAT", "CAT.EXEMPLAIRE", "FR", ("État de l'exemplaire", "Valeur d'une liste : disponible, en prêt, réservé, en réparation, perdu."),
  ("Status van het exemplaar", "Waarde uit een lijst: beschikbaar, uitgeleend, gereserveerd, in herstelling, verloren."),
  ("Copy status", "Value from a list: available, on loan, reserved, under repair, lost."),
  None, "statut", "Bibliotheque.REF.LISTES", ("Proposé","Proposé","À traduire")),
 ("ISBN", "CAT.DOCUMENT.LIVRE", "FR", ("ISBN", "Numéro international normalisé du livre (13 chiffres)."),
  ("ISBN", "Internationaal standaardboeknummer (13 cijfers)."),
  ("ISBN", "International Standard Book Number (13 digits)."),
  ("ISBN", "Internationale Standardbuchnummer (13 Ziffern)."), "", "", ("Validé","Validé","Validé")),
 ("USA", None, "NL", ("Usagers", "Personnes inscrites qui empruntent ou réservent des documents."),
  ("Gebruikers", "Ingeschreven personen die documenten lenen of reserveren."),
  ("Users", "Registered people who borrow or reserve documents."),
  ("Nutzer", "Angemeldete Personen, die Dokumente ausleihen oder vormerken."), "", "", ("Validé","Validé","Proposé")),
 ("MEMBRE", "USA", "NL", ("Membre", "Usager titulaire d'une carte de bibliothèque valide."),
  ("Lid", "Gebruiker met een geldige bibliotheekkaart."),
  ("Member", "User holding a valid library card."),
  ("Mitglied", "Nutzer mit gültigem Bibliotheksausweis."), "lecteur;abonné", "", ("Vérifié","Validé","Proposé")),
 ("CARTE", "USA.MEMBRE", "NL", ("Carte de bibliothèque", "Carte nominative qui identifie le membre et sa date d'échéance."),
  ("Bibliotheekkaart", "Persoonlijke kaart die het lid en de vervaldatum identificeert."),
  ("Library card", "Personal card identifying the member and its expiry date."),
  ("Bibliotheksausweis", "Persönlicher Ausweis, der das Mitglied und das Ablaufdatum ausweist."), "", "", ("Vérifié","Proposé","Proposé")),
 ("CATEGORIE", "USA.MEMBRE", "NL", ("Catégorie de membre", "Adulte, jeune, collectivité : détermine les droits de prêt."),
  ("Ledencategorie", "Volwassene, jongere, collectiviteit: bepaalt de leenrechten."),
  ("Member category", "Adult, youth, institution: sets the borrowing rights."),
  None, "", "Bibliotheque.CIR.REGLE", ("Proposé","Proposé","À traduire")),
 ("CIR", None, "FR", ("Circulation", "Mouvements des exemplaires : prêts, retours, réservations."),
  ("Circulatie", "Bewegingen van de exemplaren: uitleningen, terugbrengingen, reserveringen."),
  ("Circulation", "Movements of copies: loans, returns, reservations."),
  ("Ausleihe", "Bewegungen der Exemplare: Ausleihen, Rückgaben, Vormerkungen."), "", "", ("Validé","Validé","Proposé")),
 ("PRET", "CIR", "FR", ("Prêt", "Remise d'un exemplaire à un membre pour une durée limitée."),
  ("Uitlening", "Overhandiging van een exemplaar aan een lid voor een beperkte duur."),
  ("Loan", "Handing a copy to a member for a limited period."),
  ("Ausleihe (Vorgang)", "Übergabe eines Exemplars an ein Mitglied für begrenzte Zeit."), "emprunt", "Bibliotheque.CAT.EXEMPLAIRE;Bibliotheque.USA.MEMBRE", ("Validé","Validé","Proposé")),
 ("RETOUR", "CIR.PRET", "FR", ("Date de retour prévue", "Date à laquelle l'exemplaire doit être rendu."),
  ("Geplande terugbrengdatum", "Datum waarop het exemplaar moet worden teruggebracht."),
  ("Due date", "Date by which the copy must be returned."),
  ("Rückgabedatum", "Datum, bis zu dem das Exemplar zurückzugeben ist."), "échéance", "", ("Validé","Validé","Proposé")),
 ("RETARD", "CIR.PRET", "FR", ("Retard", "Dépassement de la date de retour prévue ; peut entraîner une pénalité."),
  ("Laattijdigheid", "Overschrijding van de geplande terugbrengdatum; kan tot een boete leiden."),
  ("Overdue", "Return date exceeded; may lead to a fine."),
  None, "", "Bibliotheque.CIR.REGLE", ("Proposé","Proposé","À traduire")),
 ("RESERVATION", "CIR", "FR", ("Réservation", "Demande d'un membre pour obtenir un document dès qu'un exemplaire est libre."),
  ("Reservering", "Aanvraag van een lid om een document te krijgen zodra een exemplaar vrij is."),
  ("Reservation", "Member's request to obtain a document as soon as a copy is free."),
  ("Vormerkung", "Anfrage eines Mitglieds, ein Dokument zu erhalten, sobald ein Exemplar frei ist."), "", "", ("Validé","Proposé","Proposé")),
 ("REGLE", "CIR", "FR", ("Règle de prêt", "Durée, nombre maximal de documents et pénalités selon la catégorie de membre."),
  ("Leenregel", "Duur, maximaal aantal documenten en boetes volgens de ledencategorie."),
  ("Loan rule", "Duration, maximum number of items and fines by member category."),
  ("Ausleihregel", "Dauer, Höchstzahl an Medien und Gebühren je nach Mitgliederkategorie."), "", "", ("Proposé","Proposé","Proposé")),
 ("REF", None, "FR", ("Référentiel", "Données de référence partagées : personnes, organisations, listes de valeurs."),
  ("Referentiegegevens", "Gedeelde referentiegegevens: personen, organisaties, waardelijsten."),
  ("Reference data", "Shared reference data: people, organisations, value lists."),
  ("Referenzdaten", "Gemeinsame Referenzdaten: Personen, Organisationen, Wertelisten."), "données de base", "", ("Validé","Validé","Proposé")),
 ("AUTEUR", "REF", "FR", ("Auteur", "Personne ou organisation responsable du contenu d'un document."),
  ("Auteur", "Persoon of organisatie die verantwoordelijk is voor de inhoud van een document."),
  ("Author", "Person or organisation responsible for a document's content."),
  ("Autor", "Person oder Organisation, die für den Inhalt eines Dokuments verantwortlich ist."), "créateur", "Bibliotheque.CAT.DOCUMENT", ("Validé","Validé","Vérifié")),
 ("EDITEUR", "REF", "FR", ("Éditeur", "Organisation qui publie le document."),
  ("Uitgever", "Organisatie die het document uitgeeft."),
  ("Publisher", "Organisation that publishes the document."),
  ("Verlag", "Organisation, die das Dokument veröffentlicht."), "maison d'édition", "", ("Validé","Validé","Validé")),
 ("LISTES", "REF", "FR", ("Listes de valeurs", "Listes fermées : langues, genres, états d'exemplaire, catégories de membre."),
  ("Waardelijsten", "Gesloten lijsten: talen, genres, statussen van exemplaren, ledencategorieën."),
  ("Value lists", "Closed lists: languages, genres, copy statuses, member categories."),
  None, "nomenclatures;tables de référence", "", ("Proposé","Proposé","À traduire")),
 ("GENRE", "REF.LISTES", "FR", ("Genre", "Classement du contenu : roman, documentaire, bande dessinée, jeunesse…"),
  ("Genre", "Indeling van de inhoud: roman, non-fictie, strip, jeugd…"),
  ("Genre", "Content classification: novel, non-fiction, comic, children…"),
  ("Gattung", "Einordnung des Inhalts: Roman, Sachbuch, Comic, Kinderbuch…"), "", "", ("Proposé","Proposé","Proposé")),
 ("LANGUE", "REF.LISTES", "FR", ("Langue du document", "Code ISO 639 de la langue du contenu."),
  ("Taal van het document", "ISO 639-code van de taal van de inhoud."),
  ("Document language", "ISO 639 code of the content language."),
  ("Sprache des Dokuments", "ISO-639-Code der Sprache des Inhalts."), "", "", ("Validé","Validé","Validé")),
]
LANGS = ["FR", "NL", "EN", "DE"]
HDR = ["parent","name*","displayName","description","synonyms","relatedTerms","references","tags","reviewers","owner","glossaryStatus","extension"]

def clean(s): return s.replace(" : ", " — ").replace(": ", " — ").replace("; ", ", ").replace(";", ",")

def row(t):
    code, par, master, fr, nl, en, de, syn, rel, st = t
    tr = {L: (tuple(clean(x) for x in v) if v else None) for L, v in zip(LANGS, (fr, nl, en, de))}
    ext = []
    for L in LANGS:
        v = tr[L]
        if v:
            ext += [f"Term{L}:{v[0]}", f"DisplayName{L}:{v[0]}", f"Description{L}:{v[1]}"]
    ext.append(f"LangueMaitre:{master}")
    others = [L for L in LANGS if L != master]
    for L, s in zip(others, st):
        ext.append(f"StatutTraduction{L}:{s}")
    m = tr[master]
    status = "Approved" if all(s in ("Validé", "Vérifié") for s in st[:2]) else "Draft"
    return [f"{G}.{par}" if par else "", code, m[0], m[1], syn, rel, "", "", "", "", status, ";".join(ext)]

def csv_text():
    out = io.StringIO()
    w = csv.writer(out, lineterminator="\n")
    w.writerow(HDR)
    for t in T: w.writerow(row(t))
    return out.getvalue()

if __name__ == "__main__":
    dest_js, dest_csv = sys.argv[1], sys.argv[2]
    txt = csv_text()
    # ":" dans les descriptions casserait le format clé:valeur ; vérification
    for t in T:
        for v in t[3:7]:
            v = v and tuple(clean(x) for x in v)
            if v and (";" in v[0]+v[1] or ":" in v[0]+v[1]): raise SystemExit(f"caractère interdit dans {t[0]}: {v}")
    open(dest_csv, "w", encoding="utf-8-sig", newline="").write(txt)
    obj = {"nom": "Exemple : glossaire d'une bibliothèque de prêt (fictif, CC0)", "date": "2026-12-16", "csv": txt}
    open(dest_js, "w", encoding="utf-8").write(
        "/* Exemple de catalogue par défaut : glossaire fictif d'une bibliothèque de prêt, FR/NL/EN/DE. Domaine public (CC0 1.0). */\n"
        "window.VISIONNEUSE_CATALOGUE = " + json.dumps(obj, ensure_ascii=False) + ";\n")
    print(len(T), "termes")
