# Agenda semainier 2027 à imprimer, gratuit (2026–2040 · A4 et A5)

Composez votre agenda sur mesure de **2026 à 2040**, visualisez chaque page en direct, puis imprimez-le ou enregistrez-le en PDF — **gratuit et sans compte**. Choisissez des pages A4 à relier ou un livret A4 ou A5 déjà mis dans l’ordre du pliage.

👉 **[Ouvrir le générateur d'agenda en ligne](https://agenda-semainier.vercel.app/)**

![Double page de semaine, avec la reliure spirale simulée](captures/semaine.png)

| Le choix de la couverture | L'année en un coup d'œil | Grandes cases |
|---|---|---|
| ![Page de choix des couvertures, classées par style](captures/couverture.png) | ![Année sur une double page](captures/annee.png) | ![Mois en grandes cases](captures/grandes-cases.png) |

## Commencer par un modèle

Sur mobile, les réglages défilent sous la page en cours. **Aperçu** agrandit la page et **Réglages** revient à la création. Les trois étapes restent accessibles dans l’ordre de votre choix.

Dans **Style**, choisissez un des quatre agendas. Vous pouvez aussi télécharger directement les versions standard A4 2027 [Pro](exemples/pro.pdf), [Épuré](exemples/epure.pdf), [Pop](exemples/pop.pdf) et [Famille](exemples/famille.pdf), ou [feuilleter un extrait](exemples/semaine.pdf). Ces fichiers fixes ne reprennent aucune personnalisation.

**Télécharger le PDF** lance la création du fichier sur votre appareil. Sur mobile, touchez **PDF**. Par défaut, le fichier reprend la période affichée. Dans **Impression → Plusieurs cahiers**, vous pouvez choisir 2, 4 ou 12 cahiers pour l’année civile. Un seul PDF regroupe les cahiers, chacun avec ses couvertures. Les plages de pages apparaissent après téléchargement. Les semaines aux frontières figurent dans les deux cahiers. Le téléchargement rapide produit des images JPEG à 300 ppp avec des polices système. Pour conserver le texte sélectionnable, les polices chargées et des traits fins, utilisez **Impression → Imprimer directement** et choisissez une destination PDF.

## Ce que vous pouvez personnaliser

- **Périodes et années (2026 à 2040) :** année complète, année scolaire (septembre à août), semestre, trimestre ou mois, avec vue annuelle et vues mensuelles détaillées avant ou après les semaines
- **Fabrication** — Choisissez dans Impression la simulation d’un peigne ou d’une spirale, le format du livret, les grammages et la capacité de l’agrafeuse. L’épaisseur reste indicative. Le calcul suppose 0,10 mm pour 80 g/m² et une épaisseur proportionnelle au grammage. Vérifiez la pile et la profondeur de l’agrafeuse.
- **Grille** — Dans Contenu, choisissez 10, 15, 20, 30, 45 ou 60 minutes. Le dernier créneau est raccourci si nécessaire. Pour des horaires différents selon les jours, utilisez « Jours travaillés ». Les jours de repos disparaissent de la grille. Les semaines A/B alternent depuis le lundi de la première semaine affichée, ou depuis la semaine du 1er janvier pour une collection.
- **Contraste** — Dans Impression, activez « Traits renforcés » pour assombrir la grille et les horaires.
- **Couvertures et harmonie graphique :** modèles classés par style (épuré, artistique, botanique, géométrique, coloré, aquarelle, pop et rétro, illustré, sobre) ou image personnelle ; couleurs, polices, fonds de pages et motifs coordonnés
- **Repères calendaires et lecture :** jours fériés, vacances scolaires des zones A, B et C, fêtes, saints du jour, dates personnelles (anniversaires, rendez-vous), numéros de semaine, phrases ou dictons hebdomadaires, page de garde, pages *Objectifs*, onglets de mois et coin à découper
- **Sauvegarde :** réglages mémorisés localement dans le navigateur, enregistrables sous un nom ou exportables/importables en fichier JSON (également consultable sur mobile en aperçu page par page)

## Imprimer sans mauvaise surprise

> [!IMPORTANT]
> Utilisez de préférence **Chrome ou Edge** : Safari et Firefox interprètent différemment les marges nulles (`@page { margin: 0 }`), l'impression des couleurs d'arrière-plan et le recto-verso en A3.

- **Réglages d'impression :** échelle à **100 %** (ne pas cocher « Ajuster à la page »), **sans marges**, **graphiques / couleurs d'arrière-plan activés**.
- **En livret A3 :** réglez le papier sur **A3 paysage**, imprimez en **recto-verso avec retournement sur le bord COURT** (indispensable pour que les pages ne sortent pas à l'envers), puis pliez chaque feuille en deux, emboîtez et agrafez au pli.
- **En livret A5** — Papier A4 paysage, recto verso sur le bord court. L’aperçu conserve la même disposition, la grille est réduite au pliage. Sur les deux formats de livret, laissez la fonction « Livret » du pilote désactivée.
- **En A4 à relier** — Papier A4 portrait, recto verso sur le bord long. Gardez les versos blancs des couvertures.
- Utilisez la feuille de test et vérifiez que la règle mesure 10 cm avant le tirage complet.

## Utilisation locale (technique)

Le projet fonctionne sans build ni serveur (fichiers statiques : `index.html`, `styles/`, `data/`, `js/`, `couvertures/`) et charge les polices depuis Google Fonts (sans accès réseau, elles retombent sur les polices système ; si le dossier `couvertures/` est absent, les couvertures illustrées basculent automatiquement sur un modèle vectoriel).

Pour vérifier la logique métier (calcul de Pâques, jours fériés, dates personnelles et imposition livret A3) :

```bash
node --test
```

Pour tester l’interface et les PDF, utilisez Python 3 avec PyMuPDF et Chrome ou Chromium. Si nécessaire, indiquez le chemin de l’exécutable dans la variable d’environnement `CHROME`.

```bash
python3 tests/verifier_pdf.py --interface
python3 tests/verifier_pdf.py
```

La deuxième commande inclut la première. Les tests utilisent des copies temporaires, sans charger les polices distantes ni les vacances en ligne. Ils vérifient notamment les photos, le partage, les formats A4 et A3, l’ordre des pages et la stabilité de trois couvertures. Aucun document n’est envoyé à l’imprimante.

Le test supplémentaire `python3 tests/telechargements.py` utilise Playwright pour Python, Chrome et PyMuPDF. Il vérifie les téléchargements, le mode hors ligne et les largeurs de 320, 390 et 1440 px.

Après modification des styles ou des illustrations, régénérez le fichier de ressources utilisé uniquement par le téléchargement direct en ouverture locale avec `python3 outils/hors_ligne.py`. Pour actualiser les quatre PDF et leurs miniatures, utilisez `python3 outils/modeles.py` (Chrome, Playwright, Pillow et PyMuPDF). Cet outil travaille dans un navigateur vierge avec les dates intégrées et autorise les polices Google.

Pour l'installer en local avec tous ses visuels, téléchargez l'archive complète :
- **[Télécharger le projet complet (ZIP)](https://github.com/Bonemast3r/agenda-semainier/archive/refs/heads/main.zip)**, décompressez l'archive et ouvrez `index.html` dans Chrome ou Edge (ou servez le dossier localement).
- Ou clonez le dépôt : `git clone https://github.com/Bonemast3r/agenda-semainier.git`.

## Sources, licences et retours

- **Code :** licence GNU GPL v3 (voir [LICENSE](LICENSE)).
- **Vacances scolaires :** calendrier scolaire du Ministère de l'Éducation nationale via `data.education.gouv.fr`, sous Licence Ouverte 2.0 (Etalab). Chargées en direct avec copie intégrée de 2026 à l'été 2028.
- **Polices :** Bodoni Moda, Cormorant Garamond, Fraunces, Fredoka, Hanken Grotesk, Jost, Oswald et Shrikhand (Google Fonts), sous licence SIL Open Font License.
- **Phrases de la semaine :** citations d'auteurs classiques du domaine public (*Wikiquote*), dictons et proverbes traditionnels français (*Wiktionnaire* / domaine public), et repères encyclopédiques issus de *Wikipédia* sous licence CC BY-SA 4.0 (contributeurs Wikipédia, Wikiquote et Wiktionnaire).
- **Saints du jour :** saisis à la main et susceptibles de contenir des erreurs — si vous repérez une coquille ou un décalage, n'hésitez pas à la signaler via les [Issues GitHub](https://github.com/Bonemast3r/agenda-semainier/issues).
- **Mesure d'audience :** statistiques anonymes sans cookie ni suivi individuel via Umami et Vercel Web Analytics (aucun texte personnel saisi n'est transmis).

## ☕ Soutenir le projet

Si cet agenda gratuit vous est utile, vous pouvez offrir un café pour soutenir son développement :

[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-bonemaster-FFDD00?style=for-the-badge&logo=buy-me-a-coffee&logoColor=black)](https://buymeacoffee.com/bonemaster)
