# Plan 276 : reset `box-sizing` sur tous les écrans

Statut : codé, recette à faire. Branche `reset-css`, partie de `main`. Carte TACHE-22.

## Ce que tu verras à l'écran

- Rien ne doit changer, sauf une ligne de l'écran Contrôles : la case tactile mesurait 10 px de plus que ses
  voisines, elle s'aligne.
- Dans le bac à sable, le champ de la graine perd le même excédent.

## Fait

- `reset.css` pose `border-box` sur tous les éléments, sans liste de racines.
- Les composants qui comptaient sur l'ancien calcul gardent leur taille : la bordure et la marge sont ajoutées à la
  dimension écrite (panneau d'infos, panneau de case, portraits de la frise, tour en cours, barres de PV, journal,
  chevron de carte, cadre d'attente du placement, infobulles, volet d'attaque, avis de connexion, portraits d'équipe).
- Les `box-sizing` locaux devenus inutiles sont retirés.

## Vérification

Position et taille de chaque élément relevées avec les anciens styles puis les nouveaux, sur la même page et au même
instant, à 5 tailles (568x320, 667x375, 1024x768, 1920x1080, 2560x1440) : menus, réglages, crédits, salle, équipes,
combat (menu, attaques, visée, Méga, placement, réglages, victoire), replay, salon et combat en ligne, éditeur de
cartes, et l'Aventure (carte, menus, boutique, bilan de combat). Restent, hors les deux lignes ci-dessus, des écarts
d'un pixel par cadre, dus à l'arrondi des bordures. Non couvert : l'atelier d'attaques.

## À tester

Écran Contrôles, puis un combat : panneau d'infos en bas à gauche, frise des tours, fin de combat (portraits).
