# Design System — Agenda Semainier (Atelier Papeterie)

## Mode & Intention
- **Mode:** `Operate / Read` — éditeur d'agenda papier/PDF à prévisualisation instantanée. L'interface s'efface au profit des pages du carnet.
- **Identité:** atelier de papeterie française sobre et tactile, sans esthétique générique.

## Palette & Surfaces
- **Plan de travail (scène):** `#eceae4` (papier recyclé mat)
- **Panneau latéral & barre d'outils:** `#f8f6f0` (papier crème chaud), bordure `#dfd9cc`
- **Contrôles & cartes actives:** `#fffdf9`, bordure `#d6d0c2`
- **Encre principale (`--c1` / `--encre`):** `#16283f` / `#101c2e`
- **Accent éditorial (`--c2`):** `#b5604a` (terracotta)
- **Alertes:** `#9a3412` sur `#fff7ed`, bordure `#fdba74`

## Typographie
- **Titres & repères éditoriaux:** `Bodoni Moda` (`--serif`), 600, serré (`-0.015em`)
- **Contrôles, labels & micro-texte:** `Hanken Grotesk` (`--sans`), `font-variant-numeric: lining-nums`

## Architecture de l'interface
- **Deux écrans seulement :** « Votre agenda est prêt » (modèle, période, tiroirs facultatifs) et « Où allez-vous l’imprimer ? ». Un seul bouton principal, toujours visible en bas du panneau.
- **Tiroirs :** un seul ouvert à la fois, avec le choix en cours affiché à droite du titre. Tout nouveau réglage va dans un tiroir, jamais à côté du modèle et de la période.
- **Mots :** ceux d’une personne qui n’a jamais fabriqué d’agenda. Pas de jargon d’impression sans explication.
- **Panneau latéral de 380 à 440 px** sur ordinateur. Sur téléphone, l’aperçu occupe le haut de l’écran et « Agrandir » l’affiche seul.
- **Commandes tactiles :** 44 px de haut au minimum, texte de 14 px au minimum.
- **Aperçu (`.navvue`) :** bascule « Une semaine / La couverture », accès aux autres parties par une liste.
- **Isolation impression :** toute l'interface est masquée sous `@media print` ; seules les feuilles A4 / planches A3 ou `#testImpr` s'impriment.
