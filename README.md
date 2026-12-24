# Agenda semainier 2027 à imprimer, gratuit (2026–2040 · A4 et livret A3)

Composez votre agenda sur mesure de **2026 à 2040**, visualisez chaque page en direct, puis imprimez-le ou enregistrez-le en PDF — **gratuit et sans compte**. Imposition automatique en **livret A3 plié** ou en **pages A4 pour reliure spirale**, avec grille horaire **par demi-heures (`:30`)**.

👉 **[Ouvrir le générateur d'agenda en ligne](https://agenda-semainier.vercel.app/)**

![Double page de semaine, avec la reliure spirale simulée](captures/semaine.png)

| Le choix de la couverture | L'année en un coup d'œil | Grandes cases |
|---|---|---|
| ![Page de choix des couvertures, classées par style](captures/couverture.png) | ![Année sur une double page](captures/annee.png) | ![Mois en grandes cases](captures/grandes-cases.png) |

## Ce que vous pouvez personnaliser

- **Périodes et années (2026 à 2040) :** année complète, année scolaire (septembre à août), semestre ou trimestre, avec vue annuelle et vues mensuelles détaillées avant ou après les semaines
- **Formats d'impression :** pages **A4** (reliure spirale avec marge de reliure réglable) ou **livret A3** (imposition automatique des feuilles prêtes à plier et agrafer), avec impression séparée possible des couvertures sur papier cartonné
- **Grille professionnelle par demi-heures (`:30`) :** amplitude horaire réglable, repères `:30` et traits pointillés, pause midi grisée, priorités et liste *À faire*, ou **4 profils prêts à l'emploi** (*Pro / Bureau*, *Épuré*, *Pop / Créatif*, *Famille*)
- **Couvertures et harmonie graphique :** modèles classés par style (épuré, artistique, botanique, géométrique, coloré, aquarelle, pop et rétro, illustré, sobre) ou image personnelle ; couleurs, polices, fonds de pages et motifs coordonnés
- **Repères calendaires et lecture :** jours fériés, vacances scolaires des zones A, B et C, fêtes, saints du jour, dates personnelles (anniversaires, rendez-vous), numéros de semaine, phrases ou dictons hebdomadaires, page de garde, pages *Objectifs*, onglets de mois et coin à découper
- **Sauvegarde :** réglages mémorisés localement dans le navigateur, enregistrables sous un nom ou exportables/importables en fichier JSON (également consultable sur mobile en aperçu page par page)

## Imprimer sans mauvaise surprise

> [!IMPORTANT]
> Utilisez de préférence **Chrome ou Edge** : Safari et Firefox interprètent différemment les marges nulles (`@page { margin: 0 }`), l'impression des couleurs d'arrière-plan et le recto-verso en A3.

- **Réglages d'impression :** échelle à **100 %** (ne pas cocher « Ajuster à la page »), **sans marges**, **graphiques / couleurs d'arrière-plan activés**.
- **En livret A3 :** réglez le papier sur **A3 paysage**, imprimez en **recto-verso avec retournement sur le bord COURT** (indispensable pour que les pages ne sortent pas à l'envers), puis pliez chaque feuille en deux, emboîtez et agrafez au pli.
- Faites toujours un essai sur 2 à 4 pages avant de lancer tout le carnet.

## Utilisation locale (technique)

Le projet fonctionne sans build ni serveur (fichiers statiques : `index.html`, `styles/`, `data/`, `js/`, `couvertures/`) et charge les polices depuis Google Fonts (sans accès réseau, elles retombent sur les polices système ; si le dossier `couvertures/` est absent, les couvertures illustrées basculent automatiquement sur un modèle vectoriel).

Pour vérifier la logique métier (calcul de Pâques, jours fériés, dates personnelles et imposition livret A3) :

```bash
node --test tests/calendrier.test.js
```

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
