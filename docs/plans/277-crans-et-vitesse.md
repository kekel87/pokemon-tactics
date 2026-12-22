# Plan 277 : la Vitesse gagnée allonge le déplacement, les crans suivent le talent

Statut : codé, recette à faire. Branche `crans-et-ripostes`, partie de `previsions-justes`, sommet de la pile C2.
Règles de combat changées : `NETWORK_VERSION` à monter à l'intégration.

## Ce que tu verras à l'écran

- Un Pokémon dont la Vitesse monte par un talent (Turbo, Lunatique…) ou un objet (Baie Sailak) se déplace plus loin.
  Avant, seules les capacités comme Hâte allongeaient le déplacement.
- Vulné-Assurance affiche ses deux hausses (Attaque et Attaque Spéciale) ; elles étaient muettes.
- Contestation inverse et Simple double aussi les crans d'une baie, d'un objet, de Stockage et de Frénésie.

## Fait

- Toutes les hausses de talent et d'objet passent par `applyStageWrite` (`raiseOwnStat`, `raiseHolderStat`) : elles
  recalculent le déplacement, sans compter comme une hausse récente que Feu Envieux punirait.
- Prescience, Coup d'Main et Baie Micle avancent aussi quand leur porteur passe son tour à dormir.
- Le journal et l'animation suivent le vrai type (Ball'Météo sous le soleil est Feu).
- `disposableCopy` remplace `structuredClone`, absent des bibliothèques du core.

## Vérification

`ability-scaled-stages.integration.test.ts` (`packages/core/src/battle/`), puis gate complet, qui couvre aussi les
plans 271, 273, 274 et 275.
