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

Position et taille de chaque élément relevées avant et après, sur 11 écrans et 5 tailles (568x320, 667x375, 1024x768,
1920x1080, 2560x1440). Restent, hors les deux lignes ci-dessus, des écarts d'un pixel au plus, dus à l'arrondi des
bordures. Non couverts par le relevé : écran de victoire, atelier d'attaques, replays, Aventure (absente de `main`).

## À tester

Écran Contrôles, puis un combat : panneau d'infos en bas à gauche, frise des tours, fin de combat (portraits).
