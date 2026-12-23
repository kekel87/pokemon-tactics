# Plan 306 : l'IA joue les dernières capacités qu'elle ignorait

Statut : codé, recette à faire. Branche `defauts-reportes`, partie d'`ia-deux-tours`. Suite des plans 294 et 305.

## Ce que tu verras à l'écran

- L'IA lance Détrempage, Conversion, Conversion 2, Copie-Type, Camouflage, Partage Garde, Partage Force, Astuce Force ou
  Copie quand elle y gagne : frapper plus fort, ou encaisser moins.
- Elle passe son poison ou sa brûlure avec Échange Psy, à un adversaire que ça gêne.
- Elle retarde un adversaire avec À la Queue quand un allié proche peut alors jouer avant lui.
- Elle remplace un bon talent adverse avec Ten-Danse, ou donne Maladresse à un porteur d'objet.
- Elle laisse un Clone avec Queulonage à un allié déjà renforcé, si elle-même n'a rien à frapper.
- Elle ne relance plus Ten-Danse ou Conversion 2 en boucle pour rien.
- Elle ne contourne plus le marais avec Grosses Bottes, Baie Pêcha, Baie Prine, Soin Poison, Rage Poison, Garde Magik, Cran,
  Pied Véloce ou Écaille Spéciale.
- Ces capacités restent rares : une bonne attaque passe devant.

## Comment

- Types, stats brutes et Copie : l'effet est essayé sur des copies (`outcomeOf`, `withMonsAs` dans `BattleEngine.ts`), puis
  l'IA compare un échange de coups avec les adversaires à 6 cases ou moins, avant et après (`ai/exchange.ts`).
- Sous 5 % de PV gagnés, jamais jouée. Le gain est plafonné à 50 %, et réduit à 40 % de sa valeur si une attaque est à portée.
- Jamais jouée si un K.O. est possible tout de suite, ni si l'adversaire peut mettre l'IA K.O. juste après.
- Refaire ou défaire l'effet ne rapporte rien dans le même calcul : pas de boucle Astuce Force.
- L'objet et le talent adverses pas encore révélés sont retirés du calcul, sauf en Difficile. Sans talent connu, Ten-Danse
  n'est pas jouée. Même règle pour les adversaires voisins (Garde Amie, Ciel Gris).
- Les attaques sans effet ne comptent pas : absorbées par un talent connu, ou Dévorêve sur une cible éveillée. Un Abri ou un
  Vol en cours est ignoré, il sera fini au tour suivant.
- Jamais jouée si le nouveau type rend mortelle la case du lanceur (eau profonde, lave, obstacle).
- Conversion 2 est jugée sur la moyenne de tous les types qu'elle peut tirer.
- Échange Psy vaut aussi 40 % de sa note si une attaque est à portée.
- Marais : l'objet ne compte pas sous une Zone Magique posée sur la case visée, ni les baies face à une Tension connue.
- Facile n'estime pas les dégâts : les neuf capacités de type, de stats et Copie y valent 0, moins que finir son tour. En
  pratique elle ne les joue pas (0 fois sur 2000 choix pour quatre d'entre elles).

## Vérification

- `tactical-effects.test.ts` : chaque capacité jouée quand elle sert, refusée sinon ; `lost-turns.integration.test.ts` et tout
  `packages/core/src/ai` verts.
- 260 combats 3 contre 3 par niveau contre l'IA précédente, mêmes équipes et camps échangés, chaque Pokémon ayant une de ces
  capacités : 123 victoires à 124 en Difficile, 122 à 120 en Moyenne. Neutre.
- Capacités de la liste jouées : 17 contre 68 en Difficile, 24 contre 87 en Moyenne. Échecs : 0 contre 52, 0 contre 16.
- 300 tours sans vainqueur : 9 combats en Difficile, 16 en Moyenne. L'un se finissait. Les autres (4 et 8 tirages, dans les
  deux camps) se figent aussi quand l'ancienne IA joue contre elle-même.
- Nouvelle IA contre elle-même, sur 9 tirages suspects : un combat Difficile de plus se fige (tirage 85), Tranche et Détritus
  étant résistés des deux côtés.

## Laissé de côté

- Combats figés : une attaque résistée peut valoir moins que passer son tour (Détricanon contre Grotadmorv : -0,6). Défaut
  d'avant ce plan, qui touche toutes les attaques ; noté dans les problèmes laissés pour plus tard.
- Détrempage et Partage Force ne comptent que les coups du lanceur, pas ceux de ses alliés.
- Ten-Danse, Partage Garde et Partage Force ne sont jamais lancées sur un allié.
- Vaccin n'épargne pas le marais : le moteur empoisonne quand même son porteur, à trancher.
- Mesure faite sans objets tenus.
