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
- **Panneau latéral (`320px`) :** en-tête fixe avec action principale (*Imprimer / PDF*), test d'impression, résumé 1 ligne (`#resumeFormat`), puis **3 onglets** (`Style` · `Contenu` · `Impression`) pour éviter tout mur vertical de formulaires.
- **Barre de navigation haute (`.navvue`) :** fond translucide `#f8f6f0` (`blur(8px)`), boutons silencieux sans bordure (actif en `--c1`), pas de page unifié (`.nav-pas`).
- **Isolation impression :** toute l'interface est masquée sous `@media print` ; seules les feuilles A4 / planches A3 ou `#testImpr` s'impriment.
