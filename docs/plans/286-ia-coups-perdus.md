# Plan 286 : l'IA ne gaspille plus son tour

Statut : codé, recette à faire. Branche `ia-coups-perdus`, partie de `previsions-verifiees`. Carte TACHE-1.

## Ce que tu verras à l'écran

- L'IA n'attaque plus une cible que le relief ou un mur met hors d'atteinte. C'était la cause la plus fréquente : elle
  visait la bonne case, mais le coup ne touchait personne.
- En Moyenne et en Difficile, elle ne joue plus une capacité qui échoue à coup sûr : attaque sur un type immunisé ou sur
  une cible en l'air, sous terre ou sous l'eau, Dévorêve sur une cible éveillée, Flamme Ultime sans le type Feu, Relâche
  sans Stockage, Hurlement ou Cyclone sur une cible déjà chez elle.
- À tous les niveaux : plus d'Effort sur une cible qui a moins de PV qu'elle, ni de deuxième Prescience ou Vœu Destructeur
  sur la même case.
- Une capacité tirée par Métronome, Mimique ou Photocopie vise la case qui touche le plus d'adversaires.

## Comment

- `tilesHitBy` donne les cases réellement touchées ; la légalité, l'exécution et l'IA passent par le même calcul. L'IA
  avait le sien, qui ignorait hauteurs et obstacles.
- `isBoundToFail` (ce qui manque au lanceur) et `isMoveWastedOn` (ce qui rend la cible intouchable) partagent leurs
  règles avec l'exécution.

## Vérification

- `lost-turns.integration.test.ts` : dans 60 combats au hasard entre IA difficiles, aucune capacité jouée pour rien ;
  19 des 60 échouent avec l'ancienne IA. 1 500 combats joués une fois sans coup perdu détecté.
- Sur 400 combats : 550 capacités sans effet sur 10 688 avant, 53 sur 10 036 après. Celles qui restent sont surtout des
  capacités tirées au sort (Métronome, Mimique, Photocopie).
- `pnpm ai:bench 40` : force et vitesse comparables. Le banc joue sur terrain plat, le gain ne s'y voit pas.

## À tester

Un combat contre l'IA sur une carte à fort relief : elle se déplace pour atteindre sa cible au lieu de frapper dans le
vide.
