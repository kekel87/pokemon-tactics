# Plan 305 : l'IA joue les attaques en deux tours

Statut : codé, recette à faire. Branche `ia-deux-tours`, partie d'`apercus-tranches`. Carte TACHE-38.

## Ce que tu verras à l'écran

- L'IA joue Vol, Tunnel, Plongée, Rebond, Piqué, Revenant, Mitra-Poing… quand un adversaire est à portée au moment de se
  préparer.
- Elle ne prépare plus Lance-Soleil ni Coupe-Vent sans personne à portée.
- Menacée d'un K.O., elle choisit plus volontiers une attaque qui la met à l'abri.

## Comment

- Le tour de préparation vise la case du lanceur : l'IA n'y voyait aucune cible. Elle note maintenant la meilleure frappe
  possible depuis sa case, à la moitié de sa valeur, ou à 90 % si l'attaque cache un Pokémon en danger de K.O.

## Vérification

- 300 combats 3 contre 3 en Difficile contre l'ancienne IA, mêmes équipes et camps échangés, chaque Pokémon ayant une
  attaque en deux tours : 168 victoires à 127, 5 sans vainqueur.
- `action-scorer.test.ts` ; `lost-turns.integration.test.ts` (aucun coup joué pour rien, Mitra-Poing excepté : il se perd
  si le Pokémon est frappé pendant sa préparation).
