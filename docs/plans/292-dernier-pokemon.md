# Plan 292 : dernier Pokémon, Orbe Vie et baies sur Champ Brumeux

Statut : codé, recette à faire. Branche `ecarts-de-regles-5`, partie de `precision-des-statuts`. Carte TACHE-1.

## Ce que tu verras à l'écran

- L'IA ne sacrifie plus son dernier Pokémon avec Explosion, Tout ou Rien ou Souvenir s'il reste un ennemi
  debout. Un ennemi qui peut esquiver ou qui s'est protégé compte comme debout. Le double K.O., donc le match nul, ne lui sert plus que
  si elle va perdre : elle préfère une attaque qui gagne.
- Elle garde Vole-Force pour se soigner même quand la baisse d'Attaque est bloquée, et ne lance plus Spore Coton sur un type
  Plante.
- Un Pokémon à Sans Limite qui tient Orbe Vie ne perd plus de PV sur les attaques que son talent renforce, comme dans les jeux.
- Les baies Figuy, Wiki, Mago, Gowav et Papaya ne rendent plus confus un Pokémon posé sur Champ Brumeux.

## Comment

- `endByFainting` dit si le sacrifice du dernier Pokémon mène à la défaite ou au nul.
- `paysLifeOrb` sert au jeu et à l'IA, qui ne craint donc plus un coût que Sans Limite efface.
- Les baies apprennent de l'appelant si leur porteur est sur Champ Brumeux : elles n'ont pas l'état du combat.

## Vérification

- Duels contre la version précédente, 500 combats par niveau : Difficile 232 victoires à 229, Moyenne 236 à 233.
- `status-move-judgment.test.ts`, `known-abilities.test.ts`, `life-orb.test.ts` et `rule-fidelity.integration.test.ts` (baie mangée sous un coup, en fin de tour,
  ou volée par Piqûre).

## Laissé de côté

- Moyenne et Facile se sacrifient encore contre une Ceinture Force ou une Fermeté qu'elles n'ont pas vue agir : c'est le jeu de
  l'information cachée.
