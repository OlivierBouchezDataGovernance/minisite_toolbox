# Toolbox données (v1.5.4, 18/12/2026)

**Prototype, outil non officiel** : vérifier les résultats avant de s'en servir.

Trois outils hors ligne pour la gouvernance des données, disponibles sous trois formes :

1. **Application Windows** (comme draw.io) : installer `Toolbox-donnees-Setup-1.3.0.exe`, à télécharger sur https://github.com/OlivierBouchezDataGovernance/minisite_toolbox/releases. Menu Démarrer, icône sur le Bureau, menu Fichier › Ouvrir, ouverture des fichiers `.ttl`, `.owl` et `.csv` par « Ouvrir avec » ou double-clic.
2. **Dossier statique** : **double-cliquer sur `index.html`** (Edge, Chrome ou Firefox). Aucune installation, aucun serveur.
3. **Application web installable (PWA)** : une fois le dossier publié en https, bouton « ⤓ Installer l'app » sur l'accueil. En ligne : https://olivier-bouchez.com/outils/toolbox/

Dans les trois cas, les fichiers ouverts sont lus sur le poste et ne sont envoyés nulle part. Seule exception, à la demande : la connexion API du convertisseur, vers l'instance OpenMetadata indiquée.

## Outils

| Outil | Page | Fichiers lus | Langues |
|---|---|---|---|
| Visionneuse d'ontologie (TTL) | `outils/ontologie/index.html` | RDF en Turtle (`.ttl`, `.nt`, `.trig`) ou en RDF/XML (`.owl`, `.rdf`), avec OWL et SKOS ; domaines en CSV (`;`) | FR, NL, DE, EN |
| Visionneuse de catalogue (CSV) | `outils/catalogue/index.html` | Export CSV de glossaire ou catalogue OpenMetadata (ou tout CSV hiérarchique) | FR, NL, EN, DE |
| Dictionnaire de données → OpenMetadata | `outils/convertisseur-om/index.html` | Description d'une base en Excel (`.xlsx`, `.xls`, `.ods`) ou CSV | FR, NL, EN, DE |

### Visionneuse d'ontologie (TTL)
- Menu ▸ *Ouvrir une ontologie…* (Turtle ou RDF/XML, reconnus par le contenu, quelle que soit l'extension) ; *Menu ▸ Exemple…* ouvre l'ontologie fictive « bibliothèque de prêt » ou l'exemple réel « données ouvertes Statbel » (aussi par l'adresse : `?exemple=statbel`).
- Onglets Domaines / Classes / Listes SKOS / Propriétés, graphe des relations (filtres, export PNG), recherche, fiche détaillée.
- **Écarter les nœuds** (bouton au-dessus du graphe, actif par défaut, choix mémorisé) : dispose le graphe pour que les nœuds et leurs libellés ne se superposent pas, puis cadre la vue. Dans un très grand graphe, les libellés sont petits : zoomer à la molette.
- **Chemin entre deux objets** (bouton *Chemin…*, ou *Chemin depuis ici* / *jusqu'ici* dans une fiche) : le plus court chemin dans les liens du fichier, suivis dans les deux sens, avec le nom et le sens réel de chaque lien. Cliquer sur une étape ouvre sa fiche ; le chemin est mis en évidence dans le graphe. Jusqu'à 5 chemins de même longueur. Les nœuds génériques (`owl:Class`, types XSD…) ne sont pas traversés ; deux objets reliés seulement par un même domaine, une même liste ou un même type sont signalés comme « lien faible ».
- Domaines lus dans le TTL, quel que soit le préfixe : propriété `inDomain` (ou `domaine`, `dataDomain`) d'une classe vers son domaine, ou `rdfs:subClassOf` vers une classe de domaine. Une classe de domaine est la cible d'une telle propriété, une instance ou sous-classe d'une classe `Domain` / `Domaine` / `Domein`, ou une classe qui porte l'identifiant d'un domaine du CSV. Les libellés et définitions du TTL passent avant ceux du CSV.
- Si le TTL ne contient pas de domaines : les charger par *Menu ▸ Charger un fichier de domaines (CSV)* (modèle : `catalogues/exemple-bibliotheque_domaines.csv`).
- Le dernier fichier ouvert est mémorisé dans ce navigateur (*Menu ▸ Oublier* pour l'effacer).
- Publiée sur un site web (https), la page est aussi installable comme application (PWA : `manifest.webmanifest`, `sw.js`, `icones/`). En `file://`, ces fichiers sont simplement ignorés.
- Bibliothèque N3.js (licence MIT, `lib/N3-LICENSE.md`).

### Visionneuse de catalogue (CSV)
- Ouvre au démarrage le catalogue indiqué dans `config.js` (`catalogue.catalogueParDefaut`), par défaut l'exemple fictif `catalogues/exemple-bibliotheque.js`.
- *Fichier ▸ Exemple…* : bibliothèque de prêt (fictif) ou données ouvertes Statbel (aussi par l'adresse : `?exemple=statbel`).
- *Fichier ▸ Ouvrir un fichier CSV…* (ou glisser-déposer) pour un export OpenMetadata : colonnes `parent`, `name*`, `displayName`, `description`, `extension`…
- Multilingue via les propriétés personnalisées dans `extension` : `TermFR`, `DisplayNameNL`, `DescriptionEN`, `StatutTraductionDE`, `LangueMaitre`… Si une langue manque, la langue maîtresse est affichée avec un badge.
- Couverture des traductions par langue, recherche toutes langues, export du catalogue affiché, modèles CSV vides ou avec exemple.
- Pour changer le catalogue par défaut : *Fichier ▸ Définir comme catalogue par défaut* produit un fichier `.js` (un navigateur en `file://` ne peut pas lire un CSV tout seul) ; le copier dans `catalogues/` et indiquer son chemin dans `config.js`.

### Dictionnaire de données → OpenMetadata
- **Ouvrir** : le modèle Excel de l'outil (*Modèle Excel (FR / NL)* : mode d'emploi, guide des colonnes, explications en français et en néerlandais), les mêmes onglets en CSV (`Schemas.csv`, `Tables.csv`, `Columns.csv`…, à sélectionner ensemble), ou une simple liste avec une ligne par colonne (export du catalogue système) : la correspondance est proposée, à vérifier.
- **Aucune langue privilégiée** : chaque texte a une colonne `_fr` et une colonne `_nl` ; les onglets et les colonnes techniques sont en anglais, et leurs noms français ou néerlandais sont aussi acceptés. Les textes du modèle sont dans `sources/textes_modele_dictionnaire.py`.
- **Structure** : base, puis schémas, puis tables, puis colonnes, avec les liens, le lignage et une recherche. Le bouton + / − à côté d’un titre ouvre ou ferme la section ; cliquer sur une colonne ouvre son détail.
- **Contrôle** : erreurs bloquantes et avertissements, avec l'onglet et la ligne ; rapport en CSV. Aucun fichier n'est produit tant qu'il reste une erreur bloquante.
- **Vers OpenMetadata, option A (sans clé)** : un CSV d'import par schéma, à déposer dans la page d'import d'OpenMetadata que l'outil ouvre. Le CSV ne porte ni les clés, ni le caractère obligatoire, ni le lignage : pour tout charger, utiliser le script à coller dans la console du navigateur, à blanc par défaut.
- **Option B (clé API)** : essai à blanc, puis envoi direct, avec bilan. La clé reste dans l'onglet du navigateur (`sessionStorage`) et disparaît à sa fermeture ; elle n'est écrite ni dans le dossier, ni dans un fichier produit. Le serveur OpenMetadata doit autoriser l'origine de la page (CORS). La version en ligne de la toolbox ne peut pas l'utiliser : sa politique de sécurité interdit d'appeler un autre serveur.
- **Lire une base depuis OpenMetadata** (même clé) et l'enregistrer en Excel.
- Formats établis d'après le code source d'OpenMetadata 2.0.0 et 2.1.2 ; testé avec un serveur simulé, pas encore avec une instance réelle.
- Tests : `node tests/convertisseur-om/tests.js`. Modèle et exemple régénérés par `sources/generer-modele-dictionnaire.py` (openpyxl).
- Bibliothèque SheetJS 0.20.3 (licence Apache 2.0, `lib/XLSX-LICENSE.txt`).

## Application Windows

- **Installer** : lancer `Toolbox-donnees-Setup-1.5.3.exe`. L'installation se fait pour l'utilisateur, **sans droits administrateur**, dans `%LOCALAPPDATA%\Programs\Toolbox donnees`. Choix proposés : raccourci sur le Bureau (coché) et ouverture des `.ttl` par double-clic (non coché). Les `.csv` restent ouverts par Excel ; l'application apparaît dans « Ouvrir avec ».
- **Windows SmartScreen** : l'installateur n'est pas signé. Au premier lancement, cliquer « Informations complémentaires » › « Exécuter quand même ».
- **Utiliser** : Fichier › Ouvrir (Ctrl+O) choisit l'outil selon l'extension (`.ttl .owl .rdf .nt .trig .n3` → ontologie ; `.csv .tsv .txt` → catalogue). Un fichier ouvert pendant que l'application tourne arrive dans la même fenêtre.
- **Désinstaller** : Paramètres › Applications › Toolbox données (ou `Desinstaller.exe` dans le dossier d'installation).
- **Reconstruire** (Node.js 20 ou plus) :
  ```
  npm install
  npm start                  # lancer l'application sans l'installer
  npm run dist               # sous Windows : installateur + version portable dans dist\ (electron-builder)
  ```
  L'installateur publié vient de `bureau/installateur.nsi` (NSIS 3, sous Windows ou Linux) : `npx electron-builder --win --x64 --dir`, puis dans `bureau/` `makensis -DVERSION=1.5.3 installateur.nsi`. Après publication : adresse, taille et empreinte SHA-256 dans `config.js` (`installateur`), et nouveau nom de `CACHE` dans `sw.js`.
- **Mises à jour des pages** : au démarrage puis toutes les 6 heures, l'application lit `version.json` sur olivier-bouchez.com. Si la version est plus récente, elle télécharge `pages.json` (toutes les pages en un seul fichier, car Cloudflare ajoute un script aux pages HTML qu'il sert), vérifie les empreintes SHA-256 et range les pages dans `%APPDATA%\Toolbox données\pages\<version>`. La page se recharge seule si elle n'a pas encore servi, sinon un bandeau propose « Recharger » (`assets/maj.js`, aussi utilisé par la version web). `application` dans `version.json` : version minimale de l'application ; au-dessous, il faut un nouvel installateur. Variables de test : `TOOLBOX_MAJ` (autre adresse, https ou localhost) et `TOOLBOX_DONNEES` (autre dossier de données).
- Technique : Electron 45 (`bureau/main.js`, `bureau/preload.js`), sans accès Node.js pour les pages, liens Internet ouverts dans le navigateur par défaut.

## Dossiers

```
index.html              page d'accueil (FR / NL / EN / DE)
config.js               titre, logo, langue, catalogue par défaut, lecture de la hiérarchie
assets/                 style et script communs, liste des outils (outils.js)
a-propos/               pages « À propos » : visionneuse d'ontologie, et catalogue/ pour la visionneuse de catalogue
outils/ontologie/       visionneuse TTL (+ lib/, exemples/, icones/)
outils/catalogue/       visionneuse de catalogue CSV
outils/convertisseur-om/  dictionnaire de données vers OpenMetadata (+ lib/, modeles/)
tests/                  tests du convertisseur
catalogues/             exemples : glossaire (.csv et .js), ontologie (.ttl), domaines (.csv)
images/                 logo (config.js › logo)
manifest.webmanifest, sw.js   version web installable (PWA, https uniquement)
package.json, bureau/   application Windows (Electron, icône, installateur NSIS)
dist/                   installateur Windows produit
sources/                scripts Python qui régénèrent les exemples
```

## Personnaliser
- **Titre, logo, langue de départ** : `config.js` (Bloc-notes, enregistrer en UTF-8, puis F5).
- **Ajouter un outil** : créer `outils/<nom>/index.html` et ajouter une entrée dans `assets/outils.js`.

## Exemples et droits
- Electron et Chromium : licences dans le dossier d'installation (`LICENSE.electron.txt`, `LICENSES.chromium.html`).
- L'exemple « bibliothèque de prêt » est **fictif** et placé dans le domaine public (CC0 1.0).
- L'exemple « Statbel » (`exemple-statbel.*`) décrit 14 jeux de données ouvertes réels : titres, descriptions, variables et 4 listes de valeurs (métadonnées seulement, aucune donnée chiffrée).
  **Source : Statbel (Direction générale Statistique - Statistics Belgium)**, https://statbel.fgov.be/fr/open-data, licence CC BY 4.0 (https://statbel.fgov.be/fr/cc-40).
  Modifications : sélection, descriptions abrégées, mise en forme, regroupement en domaines. Les libellés sont repris tels quels, dans les langues que Statbel publie ; rien n'est traduit.
  Les domaines et les quatre dimensions partagées (territoire, période, activité, groupe de population) sont rédigés par olivier-bouchez.com et marqués comme tels. Statbel n'a ni validé ni approuvé cet exemple.
- Code des trois outils et de l'application Windows : logiciel libre, licence MIT (`LICENSE`), © 2026 Olivier Bouchez. Le nom et le logo Olivier Bouchez ne sont pas couverts. Pages « À propos » : `a-propos/index.html` et `a-propos/catalogue/index.html` (FR, NL, EN, DE).
- Outils développés avec l'IA (Claude) et fournis par olivier-bouchez.com, libres d'utilisation, tels quels, sans support ni maintenance planifiée. Les fichiers ouverts restent sur ce poste. Code sur GitHub. Aucune référence à une base de données de client n'est publiée.

## Publier une nouvelle version
1. Modifier les fichiers ; un fichier ajouté au site va aussi dans la liste `FICHIERS` de `sw.js` (et de `outils/ontologie/sw.js` s'il sert à l'ontologie).
2. Changer `CACHE` dans `sw.js`, `VERSION` dans `outils/ontologie/sw.js` et dans `assets/commun.js`, `version` dans `package.json`.
3. `node sources/generer-version.js` : écrit `version.json` et `pages.json` (à refaire après toute modification ; `--verifier` contrôle qu'ils sont à jour).
4. Manuel : `node sources/manuel/generer-manuel.js` (Chrome et `playwright-core` nécessaires) écrit `docs/manuel-toolbox-fr.pdf`, `-nl`, `-en` et `-de` (sources : `manuel-<langue>.html` et `manuel.css`), captures comprises dans chaque langue. L'accueil renvoie au manuel de la langue choisie.
5. Dans le dépôt du site : `python scripts/import_toolbox.py`, puis `python build.py`, vérifier et publier.

## Limites connues
- OWL : les syntaxes OWL/XML, fonctionnelle et de Manchester ne sont pas lues ; dans Protégé, enregistrer en RDF/XML ou en Turtle. Les fichiers doivent être en UTF-8.
- Le stockage local (dernier fichier, langue, thème) dépend du navigateur ; certains navigateurs le désactivent pour les pages `file://`.
- Très gros fichiers (plusieurs dizaines de milliers de lignes ou triplets) : chargement plus lent, graphe à limiter par les filtres.
