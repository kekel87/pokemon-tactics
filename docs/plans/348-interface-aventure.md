# Plan 348 : l'interface de l'Aventure, équipe visible depuis la carte

> **Statut : en cours** · TACHE-25

## Ce que tu verras à l'écran

- Sur la carte, les six places de l'équipe en bas (portrait, niveau, barre de PV) ; un clic ouvre ce Pokémon.
- En haut à droite : l'argent, Sac, Pokédex, Vélo et Menu. « Exporter la partie » est dans le Menu ; la partie
  s'enregistre toute seule.
- Équipe, PC, Sac et Pokédex en plein écran, avec les mêmes onglets en haut et l'argent.
- Un Pokémon se déplace à la souris ou au doigt (glisser), au clavier et à la manette (« Déplacer », viser,
  valider), dans l'équipe comme avec le PC.
- Sac rangé par onglets de catégorie ; Pokédex avec une fiche et les lieux où trouver le Pokémon.

## Choix

- Base : le constructeur d'équipe et les couleurs actuelles (Michaël, 30/12, version 2 des maquettes).
- Déposer sur un Pokémon échange les deux, comme dans les jeux ; déposer sur une place libre range au bout.
- L'équipe garde toujours un Pokémon debout, règle déjà en place pour « Au PC ».
- Fiche du Pokédex : l'habitat ne s'affiche que pour un Pokémon déjà vu, comme dans les jeux.
- Boutiques et choix d'une cible restent des fenêtres ; Attaques et Réglages gardent leur contenu, en plein écran.

## Vérification

- Tests : `pokemon-places.test.ts` (déplacer, échanger, refus) et `adventure-panels.test.ts`.
- À l'écran, mesuré : 568×320, 667×375, 1024×768, 1920×1080, 2560×1440, au clavier et au doigt.
