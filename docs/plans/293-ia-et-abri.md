# Plan 293 : l'IA ne frappe plus dans un Abri

Statut : codé, recette à faire. Branche `ia-et-abri`, partie de `ecarts-de-regles-5`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Quand un de tes Pokémon est sous Abri, Détection, Pico-Défense, Prévention ou Garde Large, l'IA Moyenne ou Difficile vise
  quelqu'un d'autre, ou le contourne pour le frapper dans le dos, là où Abri ne protège pas.
- Elle évite de frapper un Pokémon sous Riposte, Voile Miroir ou Fulmifer si le retour de coup peut la mettre K.O.,
  ruées lancées de loin comprises.
- Elle garde Abîme et les autres K.O. en un coup pour une cible sans Abri ni Ténacité.
- Elle ne compte plus sur un K.O. contre Ténacité.
- Facile tombe encore dans le panneau, sauf pour Ténacité.

## Comment

- `BattleEngine.isMoveWastedOn` interroge la même fonction que le vrai coup (`checkDefense`, `checkWideGuardCover`), case de
  départ et centre d'explosion compris.
- `reflectedDamage` entre dans `recoilCost` avec Peau Dure et Casque Brut.

## Vérification

- 300 combats par niveau contre un camp mis sous Abri un tour sur deux :

| Niveau | Attaques arrêtées avant | Après | Victoires avant | Après |
|---|---|---|---|---|
| Difficile | 1 348 sur 3 864 | 52 sur 2 993 | 82 | 115 |
| Moyenne | 1 183 sur 3 547 | 57 sur 2 832 | 101 | 123 |

- Duels de 500 combats sans protection : 231 à 231 (Difficile), 235 à 235 (Moyenne), donc aucune perte ailleurs.
- `known-abilities.test.ts` : face, côté et dos, Ruse, Garde Large, Prescience, Riposte, Ténacité, contournement.

## Laissé de côté

- Sous Prévention, l'IA compte tous les coups d'une capacité à coups multiples alors que le premier est perdu.
- Draco-Queue pousse encore dans la lave un Pokémon sous Abri, mais l'IA n'en profite pas : à revoir avec TACHE-40.
- Abri laisse passer Toxik, Rugissement et les effets ajoutés d'une attaque arrêtée : question TACHE-40.
