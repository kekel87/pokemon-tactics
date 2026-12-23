# Plan 305 : l'IA joue les attaques en deux tours

Statut : codé, recette à faire. Branche `ia-deux-tours`, partie d'`apercus-tranches`. Carte TACHE-38.

## Ce que tu verras à l'écran

- L'IA joue Vol, Tunnel, Plongée, Rebond, Piqué, Revenant, Mitra-Poing… quand un adversaire est à portée au moment de se
  préparer.
- Elle ne prépare plus Lance-Soleil ni Coupe-Vent sans personne à portée.
- Menacée d'un K.O., elle choisit plus volontiers une attaque qui la met à l'abri.
- Saisie montre au lancement jusqu'où elle vole (3 cases), demandé par Michaël à la recette du 23/12.

## Comment

- Le tour de préparation vise la case du lanceur : l'IA n'y voyait aucune cible. Elle note maintenant la meilleure frappe
  possible depuis sa case, à la moitié de sa valeur, ou à 90 % si l'attaque cache un Pokémon en danger de K.O. que
  personne ne peut suivre (Séisme sous terre, Surf sous l'eau, Annule Garde).
- Une frappe qui vaut mieux que passer son tour vaut d'être préparée, à tous les niveaux.
- Elle ne prépare rien contre un Pokémon déjà caché : deux Pokémon qui se cachent se rataient sans fin.
- Au second tour, elle ne frappe plus avec un Mitra-Poing interrompu ni un Carapiège que rien n'a armé.
- Sous le soleil ou avec Herbe Pouvoir, elle tient compte d'Abri et des cibles cachées : l'attaque part tout de suite.

## Vérification

- 150 combats 3 contre 3 en Difficile contre l'IA précédente, mêmes équipes et camps échangés, chaque Pokémon ayant une
  attaque en deux tours : 86 victoires à 61, 3 sans vainqueur ; 251 frappes sur 263 touchent.
- Duels d'une seule attaque chacun (Tunnel contre Tunnel, Vol contre Plongée…) : tous finis en moins de 90 actions.
- `action-scorer.test.ts` ; `lost-turns.integration.test.ts` (aucun coup joué pour rien) ; `move-intent.test.ts`.

## Laissé de côté

- L'abri ne compte que si l'adversaire est déjà à portée, pas s'il peut avancer puis frapper.
- L'IA se place pour une attaque en deux tours comme pour une attaque immédiate.
