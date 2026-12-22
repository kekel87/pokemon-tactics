# Plan 275 : prévisions justes, K.O. définitifs

Statut : codé, recette à faire. Branche `previsions-justes`, partie de `ecarts-de-regles-2`.
Règles de combat et décisions d'IA changées : `NETWORK_VERSION` à monter à l'intégration.

## Ce que tu verras à l'écran

- Un lanceur mis K.O. par une riposte (Casque Brut, Peau Dure, Baies Jaboca et Pommo) le reste. Avant, Mitra-Poing ou
  Grelot Coque le relevait à quelques PV, sans qu'il rejoue jamais.
- Un Protéen prend le type de Ball'Météo selon la météo, et la prévision de dégâts compte son bonus de type.
- Morphéo quitte sa forme dès que la météo s'arrête, plus à l'action suivante.
- Une Baie de soin se mange aussi en fin de tour (après un poison, une brûlure, ou à la fin d'Anti-Soin).
- Ball'Météo et Pouls Terrain ont leur vrai type partout : sous le soleil, Ball'Météo touche un Spectre, comme annoncé.
- Un Pokémon endormi, gelé ou amoureux qui passe son tour profite quand même de son objet en fin de tour (Restes, Baie Sitrus).
- Un lanceur mis K.O. par une riposte ne vole plus la baie avec Picore et ne nettoie plus les pièges.
- L'IA qui cherche où se placer compte le Champ de la case visée, plus celui de sa case actuelle.

## Vérification

`forecast-accuracy.integration.test.ts` et `passive-healing.integration.test.ts` (`packages/core/src/battle/`), puis le
gate complet, qui couvre aussi les plans 271, 273 et 274.
