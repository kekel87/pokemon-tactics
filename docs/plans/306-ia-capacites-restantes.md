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
- Deux Pokémon qui se résistent se frappent au lieu de passer leur tour face à face.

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
- Protéen prend le type de la capacité avant qu'elle agisse : l'essai sur copies le compte, et une capacité qui échouerait
  à cause de lui (Camouflage, Conversion) n'est pas jouée.
- Vaccin (marais), Ignifu-Voile (magma) et Feuille Garde au soleil protègent du statut du sol, en s'y arrêtant comme en
  traversant le magma, et ne sont annoncés qu'une fois par arrêt. Les dégâts du magma restent. L'IA pose la même question au moteur, sans liste.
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

## Combats figés

- Cause : une attaque résistée valait moins que finir son tour (Détricanon contre Grotadmorv : -0,6 contre 0,4).
- Désormais, une attaque résistée vaut un peu plus que finir son tour si elle prend plus de PV qu'elle n'en coûte : la note
  sans le malus de type doit rester positive. Les notes de 0,5 et plus ne bougent pas ; les autres sont resserrées entre
  0,41 et 0,5 (`ai/above-passing.ts`).
- Pas relevée quand le coup dessert l'IA : Riposte, Voile Miroir, Fulmifer, Casque Brut, Peau Dure et Suintement connus
  s'ils coûtent plus qu'ils ne rapportent ; allié touché ; cible dégelée sans K.O. ; cible renforcée ou lanceur affaibli
  (Cœur Noble, Phobique, Corps Ardent connus, Frénésie, Surchauffe, Dégommage) ; Mitra-Poing interruptible.
- Les PV perdus sur Suintement comptent dans toutes les notes, sauf avec Garde Magik. Dégeler une cible n'améliore plus une
  note négative.
- En Facile, les PV perdus et le K.O. du lanceur ne sont pas lus : l'exception n'y joue pas.
- Colère, Mania, Ultralaser et Giga Impact restent relevés : 120 victoires à 120 par niveau, relevés ou non, avec des
  équipes qui en ont toutes un.
- Une attaque en deux tours est notée de la même façon, un cran sous sa frappe.
- Les 24 combats figés, rejoués avec la nouvelle IA des deux côtés : 4 restent figés. Contre l'IA d'avant ce plan : 6.
- Ces 4 sont le même tirage (57), Pharamp contre Pharamp : Rayon Lune rend plus que leurs attaques n'enlèvent. Autre cause,
  non corrigée.
- Équipes normales (objets, talents et attaques des builds jouables), 4 contre 4, camps échangés, 240 combats par niveau
  contre la version sans cette règle : 113 victoires à 112 en Difficile, 113 à 115 en Moyenne. En Facile,
  720 combats : 347 à 359. Neutre partout.
- Avec ces équipes, le nombre de combats sans vainqueur en 400 tours ne baisse pas : 14 sur 240 avant et après en Difficile,
  8 puis 10 en Moyenne. Ce sont des duels de soins : Repos, Atterrissage ou Restes rendent plus que les attaques résistées
  n'enlèvent.
- Ordre des choix, sur 120 combats par niveau (Moyenne sans son tirage au sort) : 516 fois une attaque remplace la fin du
  tour, 9 fois un déplacement. Aucun soin, aucun statut et aucune autre attaque n'est délaissé.

## Laissé de côté

- Détrempage et Partage Force ne comptent que les coups du lanceur, pas ceux de ses alliés.
- Ten-Danse, Partage Garde et Partage Force ne sont jamais lancées sur un allié.
- La mesure des 13 capacités est faite sans objets tenus.
