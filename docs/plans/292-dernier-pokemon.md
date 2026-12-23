# Plan 292 : dernier Pokémon, Orbe Vie et baies sur Champ Brumeux

Statut : codé, recette à faire. Branche `ecarts-de-regles-5`, partie de `precision-des-statuts`. Carte TACHE-1.

## Ce que tu verras à l'écran

- À tous les niveaux, l'IA ne sacrifie plus son dernier Pokémon avec Explosion, Tout ou Rien ou Souvenir s'il reste un ennemi
  debout. Elle accepte encore le double K.O. contre ton dernier Pokémon, donc le match nul.
- Un Pokémon à Sans Limite qui tient Orbe Vie ne perd plus de PV sur les attaques que son talent renforce, comme dans les jeux.
- Les baies Figuy, Wiki, Mago, Gowav et Papaya ne rendent plus confus un Pokémon posé sur Champ Brumeux.

## Comment

- `losesByFainting` compte les Pokémon encore debout des deux côtés.
- `paysLifeOrb` sert au jeu et à l'IA, qui ne craint donc plus un coût que Sans Limite efface.
- Les baies apprennent de l'appelant si leur porteur est sur Champ Brumeux : elles n'ont pas l'état du combat.

## Vérification

- Duels contre la version précédente, 500 combats par niveau : Difficile 231 victoires à 229, Moyenne 235 à 233.
- `status-move-judgment.test.ts`, `known-abilities.test.ts`, `life-orb.test.ts` et `rule-fidelity.integration.test.ts` (baie mangée sous un coup, en fin de tour,
  ou volée par Piqûre).
