# Plan 274 : écarts avec les règles officielles, second lot

Statut : codé, recette à faire. Branche `ecarts-de-regles-2`, partie de `ia-talents`.
Règles de combat changées : `NETWORK_VERSION` à monter à l'intégration.

## Ce que tu verras à l'écran

- Anti-Soin bloque aussi les soins passifs : Restes, Boue Noire, Grelot Coque, Soin Poison, Absorbe-Eau, Champ Herbu,
  Vampigraine… Le coup absorbé reste sans effet, seul le soin manque.
- Sous Anti-Soin, une Baie de soin n'est pas gaspillée : son porteur la garde.
- Casque Brut, Baie Jaboca et Baie Pommo blessent l'attaquant même quand le coup met leur porteur K.O.
- Brise Moule ignore Light Metal et Heavy Metal pour Nœud Herbe, Balayage, Tacle Lourd et Tacle Feu.
- Contestation et Simple s'appliquent aussi à Intimidation, Malédiction, Cognobidon, Acupression et Piège de Venin :
  un porteur de Contestation intimidé gagne un cran d'Attaque, et le rend quand l'adversaire s'éloigne.

## Choix

- Un soin passif passe par `restoreHp` (`packages/core/src/battle/restore-hp.ts`), seul endroit qui lit Anti-Soin pour
  eux. Une capacité de soin garde son propre handler, qui dit au joueur pourquoi elle échoue.

## Vérification

`passive-healing.integration.test.ts` et `ability-scaled-stages.integration.test.ts` (`packages/core/src/battle/`), puis le gate complet.
