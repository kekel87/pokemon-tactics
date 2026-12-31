# P17 : le terrain du Japon d'un seul tenant

Scripts seuls, sans image. Le dossier de travail est le même chemin sous `assets-src/references/aventure/` (hors git).

1. `outils/zones_p17.py` (copie du P10 qui exporte en plus ses champs ; arguments en tête du fichier) : les champs de hauteur de chaque région et de la vraie terre (`essai/champs.npz`).
2. `essai/reseau.json` : lieux, chemins et arbres des quatre cartes du jeu, en pixels de zone. À refaire si une carte change.
3. `python3 outils/peindre.py essai layers` : la terre et la mer. Finit par « lieux qui changent de sol : [] ».
4. `python3 outils/planter.py essai <…/world-map/japan-forests.ts>` : les forêts entre les régions.
5. `pnpm pack-world-map johto` : l'atlas du jeu.

`outils/train_magnetique.py` assemble le train de Pokémon Cristal depuis les images de pret/pokecrystal.
