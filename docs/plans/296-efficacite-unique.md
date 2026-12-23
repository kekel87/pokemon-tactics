# Plan 296 : un seul calcul d'efficacité de type

Statut : codé, recette à faire. Branche `efficacite-unique`, partie de `previsions-exactes`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Lyophilisation touche un Pokémon Eau à Garde Mystik, comme dans les jeux : elle est super efficace sur lui.
- L'IA sait que Close Combat touche un Spectre identifié par Clairvoyance, même à Garde Mystik, quand le coup est super efficace.
- Rien d'autre ne change.

## Comment

- `moveEffectiveness` réunit la table des types, l'exception de la capacité, Querelleur, Clairvoyance et l'ancrage au sol. Le filtre
  d'immunité, les dégâts, les K.O. en un coup, Tout ou Rien et l'IA l'appellent ; chacun refaisait le calcul à sa façon.
- `calculateDamageWithCrit` et `estimateDamage` gardent leur appel direct : ils ne reçoivent pas l'état du combat.
- Prescience et Piège de Roc lisent la table seule, exprès.

## Vérification

- `move-effectiveness.integration.test.ts` : deux des trois cas échouent sur l'ancien code, le troisième garde la règle normale.
- 1 600 combats au hasard rejoués sur les deux versions, événements comparés : un seul diffère, à partir d'une Lyophilisation sur un
  Palkia à Garde Mystik.
