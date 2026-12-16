# Toolbox données (v1.0.0, 16/12/2026)

Deux visionneuses hors ligne pour la gouvernance des données, disponibles sous trois formes :

1. **Application Windows** (comme draw.io) : installer `dist\Toolbox-donnees-Setup-1.0.0.exe`. Menu Démarrer, icône sur le Bureau, menu Fichier › Ouvrir, ouverture des fichiers `.ttl` et `.csv` par « Ouvrir avec » ou double-clic.
2. **Dossier statique** : **double-cliquer sur `index.html`** (Edge, Chrome ou Firefox). Aucune installation, aucun serveur.
3. **Application web installable (PWA)** : une fois le dossier publié en https, bouton « ⤓ Installer l'app » sur l'accueil. Voir `BRIEFING-SITE-WEB.md`.

Dans les trois cas, les fichiers ouverts sont lus sur le poste et ne sont envoyés nulle part.

## Outils

| Outil | Page | Fichiers lus | Langues |
|---|---|---|---|
| Visionneuse d'ontologie (TTL) | `outils/ontologie/index.html` | RDF/Turtle (`.ttl`, `.nt`, `.trig`) avec OWL et SKOS ; domaines en CSV (`;`) | FR, NL, DE, EN |
| Visionneuse de catalogue (CSV) | `outils/catalogue/index.html` | Export CSV de glossaire ou catalogue OpenMetadata (ou tout CSV hiérarchique) | FR, NL, EN, DE |

### Visionneuse d'ontologie (TTL)
- Menu ▸ *Ouvrir un fichier TTL…* ; *Menu ▸ Charger l'exemple* ouvre l'ontologie fictive « bibliothèque de prêt ».
- Onglets Domaines / Classes / Listes SKOS / Propriétés, graphe des relations (filtres, export PNG), recherche, fiche détaillée.
- Les domaines ne font pas partie d'un TTL standard : les charger par *Menu ▸ Charger un fichier de domaines (CSV)* (modèle : `catalogues/exemple-bibliotheque_domaines.csv`).
- Le dernier fichier ouvert est mémorisé dans ce navigateur (*Menu ▸ Oublier* pour l'effacer).
- Publiée sur un site web (https), la page est aussi installable comme application (PWA : `manifest.webmanifest`, `sw.js`, `icones/`). En `file://`, ces fichiers sont simplement ignorés.
- Bibliothèque N3.js (licence MIT, `lib/N3-LICENSE.md`).

### Visionneuse de catalogue (CSV)
- Ouvre au démarrage le catalogue indiqué dans `config.js` (`catalogue.catalogueParDefaut`), par défaut l'exemple fictif `catalogues/exemple-bibliotheque.js`.
- *Fichier ▸ Ouvrir un fichier CSV…* (ou glisser-déposer) pour un export OpenMetadata : colonnes `parent`, `name*`, `displayName`, `description`, `extension`…
- Multilingue via les propriétés personnalisées dans `extension` : `TermFR`, `DisplayNameNL`, `DescriptionEN`, `StatutTraductionDE`, `LangueMaitre`… Si une langue manque, la langue maîtresse est affichée avec un badge.
- Couverture des traductions par langue, recherche toutes langues, export du catalogue affiché, modèles CSV vides ou avec exemple.
- Pour changer le catalogue par défaut : *Fichier ▸ Définir comme catalogue par défaut* produit un fichier `.js` (un navigateur en `file://` ne peut pas lire un CSV tout seul) ; le copier dans `catalogues/` et indiquer son chemin dans `config.js`.

## Application Windows

- **Installer** : lancer `Toolbox-donnees-Setup-1.0.0.exe`. L'installation se fait pour l'utilisateur, **sans droits administrateur**, dans `%LOCALAPPDATA%\Programs\Toolbox donnees`. Choix proposés : raccourci sur le Bureau (coché) et ouverture des `.ttl` par double-clic (non coché). Les `.csv` restent ouverts par Excel ; l'application apparaît dans « Ouvrir avec ».
- **Windows SmartScreen** : l'installateur n'est pas signé. Au premier lancement, cliquer « Informations complémentaires » › « Exécuter quand même ».
- **Utiliser** : Fichier › Ouvrir (Ctrl+O) choisit l'outil selon l'extension (`.ttl .nt .trig .n3` → ontologie ; `.csv .tsv .txt` → catalogue). Un fichier ouvert pendant que l'application tourne arrive dans la même fenêtre.
- **Désinstaller** : Paramètres › Applications › Toolbox données (ou `Desinstaller.exe` dans le dossier d'installation).
- **Reconstruire** (Node.js 20 ou plus) :
  ```
  npm install
  npm start                  # lancer l'application sans l'installer
  npm run dist               # sous Windows : installateur + version portable dans dist\ (electron-builder)
  ```
  Sous Linux, sans Wine : `npx electron-builder --win --dir` puis `makensis -DVERSION=1.0.0 bureau/installateur.nsi` (installateur NSIS du dossier `bureau/`).
- Technique : Electron 45 (`bureau/main.js`, `bureau/preload.js`), sans accès Node.js pour les pages, liens Internet ouverts dans le navigateur par défaut.

## Dossiers

```
index.html              page d'accueil (FR / NL / EN / DE)
config.js               titre, logo, langue, catalogue par défaut, lecture de la hiérarchie
assets/                 style et script communs, liste des outils (outils.js)
outils/ontologie/       visionneuse TTL (+ lib/, exemples/, icones/)
outils/catalogue/       visionneuse de catalogue CSV
catalogues/             exemples fictifs : glossaire (.csv et .js), ontologie (.ttl), domaines (.csv)
images/                 emplacement d'un logo éventuel (config.js › logo)
manifest.webmanifest, sw.js   version web installable (PWA, https uniquement)
package.json, bureau/   application Windows (Electron, icône, installateur NSIS)
dist/                   installateur Windows produit
sources/                script Python qui régénère l'exemple de glossaire
```

## Personnaliser
- **Titre, logo, langue de départ** : `config.js` (Bloc-notes, enregistrer en UTF-8, puis F5).
- **Ajouter un outil** : créer `outils/<nom>/index.html` et ajouter une entrée dans `assets/outils.js`.

## Exemples et droits
- Electron et Chromium : licences dans le dossier d'installation (`LICENSE.electron.txt`, `LICENSES.chromium.html`).
- Les exemples (bibliothèque de prêt) sont **fictifs** et placés dans le domaine public (CC0 1.0). Ils ne contiennent aucune donnée réelle.
- Outils fournis par olivier-bouchez.com, libres d'utilisation, tels quels, sans support ni maintenance planifiée.

## Limites connues
- Le stockage local (dernier fichier, langue, thème) dépend du navigateur ; certains navigateurs le désactivent pour les pages `file://`.
- Très gros fichiers (plusieurs dizaines de milliers de lignes ou triplets) : chargement plus lent, graphe à limiter par les filtres.
