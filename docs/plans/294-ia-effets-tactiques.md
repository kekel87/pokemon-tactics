# Plan 294 : l'IA joue des capacités qu'elle ignorait

Statut : codé, recette à faire. Branche `ia-effets-tactiques`, partie de `ia-et-abri`. Carte TACHE-1.

## Ce que tu verras à l'écran

- L'IA lance Stockage quand aucune attaque ne porte (trois fois au plus), puis Avale quand elle est blessée et qu'elle a des charges.
- Elle lance Extravaillance, surtout si elle a un statut à soigner.
- Elle renforce un allié voisin avec Coaching ou Brume Capiteuse.
- Elle lance Piège de Venin sur une cible empoisonnée, jamais sur une autre.
- Elle ne jette plus un objet utile avec Dégommage pour quelques PV, sauf si le coup met K.O.

## Comment

- Tout est dans `action-scorer.ts` : ces effets valaient 0, l'IA ne les choisissait donc presque jamais.
- `FLUNG_ITEM_WORTH` (0,3) est le prix d'un objet perdu, sur l'échelle d'un renforcement.

## Vérification

- `tactical-effects.test.ts` et `known-abilities.test.ts` : Contraire, Anti-Soin, crans au plafond, Clone, Moiteur chez un allié,
  Baston en solitaire.
- Duels de 500 combats contre `ia-et-abri` : 233 à 230 (Difficile), 236 à 234 (Moyenne), 238 à 236 (Facile), dans le bruit.

- Durée en Facile sur 300 combats : 159 actions en moyenne et 9 parties non finies, avant comme après.

## Laissé de côté

- Si les deux camps ont Stockage et Avale sur chaque Pokémon, plus de parties s'éternisent : en Facile 28 puis 49 sur 300, en
  Difficile 53 puis 60. Cas artificiel, à revoir si une vraie partie traîne.
- Stockage est refusé dès qu'une attaque est à portée, même si elle ne ferait rien (Charge contre un type Spectre).
- Dégommage ne compte pas la brûlure ou le poison que donne l'objet lancé.

- Reflet Magik et Saisie : des paris sur le coup adverse, comme Abri (TACHE-34).
- À la Queue, Détrempage, Partage Garde, Partage Force, Conversion, Conversion 2, Copie, Copie-Type, Camouflage, Astuce Force,
  Ten-Danse, Échange Psy et Queulonage valent encore 0 (repris au plan 306).
