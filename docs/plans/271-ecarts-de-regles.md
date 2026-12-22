# Plan 271 : écarts avec les règles officielles relevés en route

**Statut** : dev fini, à valider par Michaël

**Ouvert le** : 2026-12-22. Branche `ecarts-de-regles`, **partie de `capacites-c2`** (non fusionnée) : à intégrer après.
Source : `.claude/deferred-findings.md`, lignes retirées ou réduites. Règles de combat changées : `NETWORK_VERSION` à
monter à l'intégration.

## Ce que tu verras à l'écran

- Garde Magik protège aussi des ripostes : Peau Dure, Boom Final, Casque Brut, Baies Jaboca et Pommo.
- La Baie Sitrus se mange à 50 % de PV pile, plus seulement en dessous.
- Un porteur de Balle Fer peut lancer Vol, Rebond ou Pied Voltige (la Gravité et Anti-Air l'interdisent toujours).
- Normalise laisse leur type à Ball'Météo, Pouls Terrain et Jugement.
- Imitation et Échange échouent sur Multi-Type (Arceus) et Garde Mystik (Munja).

## Moins visible

- Métronome qui tire Éructation sans Baie mangée, ou Dégommage sans objet à lancer : la capacité échoue.
- Tempo Perso empêche la confusion des baies Figuy, Wiki, Mago, Gowav et Papaya.
- Nœud Destin ne rend pas amoureux un porteur de Benêt, et l'Herbe Mentale en guérit (après Attraction).
- Morphing sur un porteur de Light Metal ne divise plus le poids deux fois.

## Vérifié

`rule-fidelity.integration.test.ts`, un cas par ligne ci-dessus, chacun avec son témoin sans la protection.

## À tester

1. Arceus ou Munja en face d'un lanceur d'Échange : la capacité échoue et le dit.
2. Un porteur de Garde Magik attaque au contact un porteur de Casque Brut : aucun PV perdu.
3. Un porteur de Balle Fer lance Vol.
