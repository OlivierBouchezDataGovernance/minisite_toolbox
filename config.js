/*
 * Configuration de la boîte à outils / Configuratie van de toolbox
 * Configuration of the toolbox / Konfiguration des Werkzeugkastens
 *
 * Ce fichier est lu par toutes les pages (même ouvertes par double-clic, sans serveur web).
 * Modifier avec le Bloc-notes, enregistrer en UTF-8, puis recharger la page (F5).
 * Les chemins sont relatifs au dossier qui contient index.html.
 */
window.BOITE_CONFIG = {

  /* Titre du site, par langue. */
  titre: {
    FR: "Toolbox données",
    NL: "Datatoolbox",
    EN: "Data toolbox",
    DE: "Daten-Toolbox"
  },

  /* Logo en haut à gauche : image locale (PNG, SVG, JPG), ex. "images/logo.png". "" = pas de logo. */
  logo: "images/logo-olivier-bouchez.svg",

  /* Site d'accueil éventuel (bouton « ← … » en haut). "" = pas de bouton. */
  portail: "https://olivier-bouchez.com/",
  portailNom: "olivier-bouchez.com",

  /* Installateur Windows proposé sur l'accueil (jamais dans l'application de bureau). url "" = rien n'est proposé. */
  installateur: {
    url: "https://github.com/OlivierBouchezDataGovernance/minisite_toolbox/releases/download/v1.2.0/Toolbox-donnees-Setup-1.2.0.exe",
    version: "1.2.0", mo: 116,
    sha256: "994a9df37890c775607f84fecbaf2cad673c50746b49b5ca5322b24966f16f68"
  },

  /* Langue de l'interface au démarrage : "auto" (langue du navigateur), "FR", "NL", "EN" ou "DE". */
  langueInterface: "auto",

  /* ---------- Outil « Catalogue de données » ---------- */
  catalogue: {
    /* Catalogue ouvert au démarrage : fichier .js produit par le menu
       Fichier › Définir comme catalogue par défaut. "" = démarrer vide. */
    catalogueParDefaut: "catalogues/exemple-bibliotheque.js",

    /* Langue des termes au démarrage : "auto" (= langue d'interface), "FR", "NL", "EN", "DE"
       ou "M" (chaque terme dans sa langue maîtresse). */
    langueContenu: "auto",

    /* Langues proposées pour le contenu et les modèles CSV. */
    langues: ["FR", "NL", "EN", "DE"],

    /* Lecture de la hiérarchie. mode : "auto", "path" (colonne parent = chemin pointé, format OpenMetadata),
       "id" (colonne parent = identifiant d'une autre ligne), "levels" (colonnes de niveaux), "flat" (liste). */
    hierarchie: {
      mode: "auto",
      colonneParent: "",     // "" = détection automatique
      colonneNom: "",        // "" = détection automatique
      separateur: ".",
      niveaux: []            // mode "levels", ex. ["Domaine", "Sous-domaine"]
    },

    /* Propriété qui indique la version linguistique qui fait foi. */
    colonneLangueMaitre: "LangueMaitre",

    /* Propriétés personnalisées OpenMetadata utilisées dans les modèles CSV.
       parLangue : une propriété par langue (suffixe FR, NL, EN, DE) ; communes : sans langue. */
    proprietes: {
      parLangue: ["Term", "DisplayName", "Description", "StatutTraduction"],
      communes: ["LangueMaitre", "BaseLegale"]
    }
  }
};
