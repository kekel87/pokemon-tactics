# Plan 279 : le drain soigne avant la riposte

Statut : codé, recette à faire. Branche `ecarts-de-regles-3`, partie de `ia-effets-c2`.
Règles de combat changées : `NETWORK_VERSION` à monter à l'intégration.

## Ce que tu verras à l'écran

- Vampi-Poing, Vampirisme, Vampibaiser contre un porteur de Casque Brut ou de Peau Dure : le soin arrive d'abord, puis
  le recul. Un lanceur très bas peut survivre là où il tombait.
- Parabocharge soigne à chaque cible touchée ; Suintement ne retourne que la part de son porteur.
- Le drain et le recul se calculent sur les PV vraiment perdus : achever une cible à 4 PV en rend 2, plus 13.
- Normalise (Delcatty) renforce aussi les capacités à puissance variable, comme Nœud Herbe.

## Vérification

`drain-from-hit.test.ts`, `drain-order.integration.test.ts`, `parabolic-charge.test.ts` (`packages/core/src/battle/`).

## Ajout : Normalise dans l'infobulle

L'infobulle d'attaque affiche la puissance relevée par Normalise et nomme le talent.
