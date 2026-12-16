# Data toolbox

Two offline viewers for data governance, in plain HTML and JavaScript (no build, no server, nothing sent over the network):

- **Ontology viewer**: RDF files in Turtle or RDF/XML (`.ttl`, `.owl`, `.rdf`; OWL, RDFS, SKOS) as a tree and a graph,
  with a search for the shortest path between two objects.
- **Catalogue viewer**: OpenMetadata glossary or catalogue CSV exports as a tree, with translation coverage.

Interface in French, Dutch, English and German. Online: https://olivier-bouchez.com/outils/toolbox/

Use it by opening `index.html`, by installing the web app (PWA, https only) or as a Windows app
(Electron): the unsigned installer and its SHA-256 are on the [releases page](https://github.com/OlivierBouchezDataGovernance/minisite_toolbox/releases).
The full documentation is in French: [LISEZMOI.md](LISEZMOI.md).

## Licence

Free and open source under the [MIT licence](LICENSE), © 2026 Olivier Bouchez. It covers the code of both viewers and of the Windows app,
not the items below, nor the Olivier Bouchez name and logo (`images/`).
[About the ontology viewer](https://olivier-bouchez.com/outils/toolbox/a-propos/?lang=en),
[about the catalogue viewer](https://olivier-bouchez.com/outils/toolbox/a-propos/catalogue/?lang=en).

## Third-party and example rights

- Lending library: fictitious, public domain (CC0 1.0).
- Statbel open data: **Source: Statbel (Directorate-General Statistics - Statistics Belgium)**, [open data](https://statbel.fgov.be/en/open-data),
  [licence CC BY 4.0](https://statbel.fgov.be/en/cc-40). Changes: selection of 14 datasets, shortened descriptions, layout, grouping into domains.
  Labels are copied as is; texts marked "olivier-bouchez.com" are not Statbel's. Not validated or endorsed by Statbel.
- N3.js: MIT licence, see `outils/ontologie/lib/N3-LICENSE.md`. The Windows app also contains Electron and Chromium (licences in the installation folder).

Tools provided by olivier-bouchez.com, free to use, as is, without support or scheduled maintenance.
