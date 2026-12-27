# Plan 335 : Aventure, une carte de combat qui ressemble au lieu

**Statut : codé, attend ta recette ; rien n'est validé** · Branche `cartes-solo` · Prolonge le défaut du plan 255 ·
La question TACHE-5 (quelles cartes de combat pour le solo) reste ouverte.

## Ce que tu verras à l'écran

- Sur une route ordinaire, le combat se joue sur un chemin de terre bordé d'herbe, plus au milieu des arbres.
- Au désert, du sable et des ruines ; dans la neige, des plaques de glace ; au volcan, de la lave au milieu.
- Dans une forêt ou une grotte, rien ne change. Une route rocheuse prend la carte de la grotte, qui n'a pas de plafond.
- Sur une plage, un lac ou une baie, tu te bats sur les pontons, comme en mer.
- Personne ne commence sur le magma ou dans la tourbe : les zones de départ les évitent.
- Refaire un combat au même endroit redonne la même carte. Le mode Combat ne change pas.

## Quel décor, quels lieux

| Décor | Carte | Par défaut | Exceptions écrites |
|---|---|---|---|
| Plaine | Arène Simple | ruines (avant : villes, tours, centrales et routes ; voir « Carte de route » et « Trois lieux de plus ») | Hoenn : sommet du Mont Mémoria · Alola : jardins, prairie et plaine, Ranch Ohana, Côte Reculée d'Akala · Galar : prairies des Terres Sauvages, fin de la Route 10 |
| Forêt | Forêt Dense | forêts, parcs | Kanto : Route 2 · Hoenn : Routes 119, 120, 123 · Sinnoh : fin de la Route 212 · Unys : Routes 2, 5, 8, 9 · Kalos : Routes 14, 20 · Galar : Route 7 · Paldea : Forêt Toastée, Zone Nord n° 2 |
| Roche | Grotte Exiguë | grottes | Kanto : Route 9 · Johto : Route 45 · Hoenn : Route 112 · Sinnoh : Routes 207, 211, 227 · Unys : Route 18 · Kalos : Route 9 · Alola : Routes 7, 12 · Paldea : Zones Sud n° 3, Est n° 3, Nord n° 1 |
| Eau | Archipel des Pontons | étapes en mer, lacs, baies, plages nommées | Kanto : Routes 12, 19 · Johto : Route 40 · Sinnoh : Routes 213, 219 · Unys : Route 13 · Alola : Route 14 |
| Désert | Dunes et Ruines | aucun | Hoenn : milieu de la Route 111, Ruines Désert · Sinnoh : Route 228 · Unys : Route 4, Désert Délassant, Château Enfoui · Kalos : Route 13 · Alola : Désert Haina · Galar : Route 6, Fosse des Sables · Paldea : Désert Rôtissable |
| Neige | Toundra | aucun | Johto : Route de Glace · Sinnoh : Routes 216, 217, Lac Savoir · Kalos : Route 17, Caverne Gelée · Alola : Mont Lanakila · Galar : fin de la Route 8, début de la Route 9, Route 10 · Paldea : Mont Nappé et son Arène |
| Volcan | Volcan Actif | aucun | Hoenn : Mont Chimnée, Chemin Ardent · Sinnoh : Mont Abrupt · Alola : Parc Volcanique |
| Marais | Tourbière | aucun | Sinnoh : Grand Marais · Unys : Tourbière Flocombe |

Dresseurs par carte, neuf régions, avant puis après : Arène Simple 1209 → 1852, Forêt Dense 1334 → 191, Grotte Exiguë
189 → 382, Archipel des Pontons 188 → 281, Dunes et Ruines 0 → 73, Toundra 0 → 79, Volcan Actif 0 → 58, Tourbière 0 → 4.

Le Mur n'est jamais utilisé.

## Où c'est écrit

- `packages/data/src/adventure/battle-scenery.ts` : les exceptions de chaque région, par lieu ou par étape précise
  (l'étape gagne). Le terrain vient des pages de lieux de Bulbapedia, relevées le 2026-12-25.
- `packages/app/src/adventure/campaign/battle-map.ts` : le décor par défaut de chaque genre de lieu, et la carte de
  chaque décor. Changer la carte des routes ordinaires tient en une ligne ici.
- `close-spawn-zones.ts` : une zone de départ écarte les cases qui brûlent ou empoisonnent.

## Mesures

Robot, trois starters, graine 1, avant (`finale-robot`) puis après :

| Région | Parties finies | Combats | dont entraînement | Défaites | Tours du plus long combat d'une étape, en moyenne |
|---|---|---|---|---|---|
| Kanto | 3 → 3 | 809 → 861 | 351 → 392 | 21 → 23 | 30 → 30 |
| Johto | 3 → 3 | 560 → 505 | 75 → 29 | 11 → 6 | 35 → 34 |
| Hoenn | 3 → 3 | 1141 → 819 | 427 → 125 | 24 → 9 | 27 → 27 |
| Sinnoh | 3 → 3 | 988 → 1025 | 221 → 258 | 17 → 20 | 38 → 31 |
| Unys | 3 → 3 | 1385 → 1575 | 747 → 938 | 38 → 46 | 34 → 35 |
| Kalos | 3 → 3 | 697 → 763 | 127 → 189 | 15 → 19 | 28 → 32 |
| Alola | 3 → 3 | 996 → 1004 | 408 → 430 | 25 → 27 | 24 → 30 |
| Galar | 3 → 3 | 414 → 426 | 119 → 137 | 18 → 22 | 31 → 31 |
| Paldea | 3 → 3 | 1015 → 1015 | 435 → 446 | 49 → 47 | 27 → 26 |
| **Total** | **27 → 27** | **8005 → 7993** | **2910 → 2944** | **218 → 219** | **30 → 31** |

Une partie isolée varie beaucoup (Bulbizarre : 224 puis 379 combats ; Poussifeu : 451 puis 251) : une seule graine ne
dit rien d'un starter ou d'une région, seul le total se lit. Sur les routes passées de la forêt à la plaine : 49 défaites
avant, 47 après. Les combats les plus longs (468 tours à la Tour Chétiflor, 208 devant l'école de Paldea) sont sur des
cartes qui n'ont pas changé.

Les mêmes 116 combats de dresseurs, niveaux proches, joués sur les huit cartes (une graine chacun) :

| Carte | Gagnés sur 116 | Tours en moyenne | PV restants de l'équipe |
|---|---|---|---|
| Arène Simple | 77 | 30 | 40 % |
| Forêt Dense | 89 | 35 | 45 % |
| Grotte Exiguë | 82 | 42 | 42 % |
| Archipel des Pontons | 84 | 39 | 44 % |
| Dunes et Ruines | 88 | 32 | 46 % |
| Toundra | 87 | 45 | 45 % |
| Volcan Actif | 91 | 40 | 44 % |
| Tourbière | 79 | 49 | 27 % |

Aucun combat bloqué. L'écart entre la plaine et la forêt ne se confirme pas avec une autre graine (90 et 89 gagnés).
La Tourbière coûte nettement plus de PV : elle ne sert que là où le lieu est un vrai marais, presque sans dresseurs.

## Choix par défaut, à reprendre si tu veux

1. **Route ordinaire = Arène Simple** (remplacé par la proposition « Carte de route » plus bas) : c'est la seule carte qui montre un chemin de terre et de l'herbe. En contrepartie
   c'est la plus vue, et elle est plate. Une vraie carte de route serait le premier dessin à faire (TACHE-5).
2. **Marais réservé aux deux vrais marais** : les combats y durent plus longtemps et coûtent plus de PV. Les routes
   détrempées (212, 8 d'Unys, 14 de Kalos) gardent la forêt.
3. **Villes et Arènes inchangées**, même à Frimapic, Ludester ou Cramois'Île : on s'y bat à l'intérieur. Seule l'Arène
   du Mont Nappé est dehors, sur la neige.
4. **Mont Couronné en grotte** : ses étapes traversent la montagne ; la neige est à l'extérieur.
5. **Route 113 de Hoenn (cendres) en plaine** : aucune carte de cendres.

## Carte de route

**Proposition, à regarder.** Les routes ordinaires quittent l'Arène Simple pour une carte dessinée exprès, `route` (14×14) :
900 dresseurs des neuf régions s'y battent, 952 restent sur l'Arène Simple (villes, Arènes, lieux à découvert).

- Un chemin de terre relie les deux camps, qui commencent dessus. Autour : de l'herbe, quatre carrés de hautes herbes, une
  mare peu profonde, des arbres sur le bord du fond et un rocher aux deux coins de devant.
- À gauche, une butte d'un niveau : on y monte par une marche d'un demi-niveau à chaque bout, on en saute vers le chemin,
  et on ne remonte pas par là, comme les rebords des jeux.
- La moitié sud est le miroir de la moitié nord : les deux camps ont le même terrain.
- Elle n'est pas dans le choix de terrain du mode Combat ni dans son tirage aléatoire (`ALL_MAPS` la contient,
  `MAPS_REGISTRY` non). Le bac à sable la propose.
- La fin de la Route 10 de Galar, une route sans neige, la prend aussi. Les prairies gardent l'Arène Simple.

Les mêmes 116 combats de dresseurs, avec deux graines (232 par carte), aucun bloqué :

| Carte | Gagnés sur 232 | Par graine | Tours en moyenne | PV restants de l'équipe |
|---|---|---|---|---|
| Route | 170 | 82 et 88 | 30 | 44 % |
| Arène Simple | 170 | 80 et 90 | 30 | 44 % |
| Forêt Dense | 182 | 93 et 89 | 37 | 44 % |

Robot, trois starters, graine 1, avant (Arène Simple) puis après (Route) :

| Région | Parties finies | Combats | dont entraînement | Défaites |
|---|---|---|---|---|
| Kanto | 3 → 3 | 861 → 929 | 392 → 445 | 23 → 26 |
| Sinnoh | 3 → 3 | 1025 → 1010 | 258 → 244 | 20 → 16 |
| Paldea | 3 → 3 | 1015 → 1017 | 446 → 455 | 47 → 56 |
| **Total** | **9 → 9** | **2901 → 2956** | **1096 → 1144** | **90 → 98** |

Une seule graine ne permet pas de conclure région par région : à Paldea, Poussacha passe de 18 à 30 défaites et les deux
autres starters baissent (Poussacha perd aussi plus de combats sauvages, à surveiller). Les six autres régions n'ont pas été rejouées.

Pour la retirer : annuler le commit du branchement, puis celui de la carte.

## Trois lieux de plus : Arène, bâtiment, place de ville

**Proposition, à regarder.** Trois cartes d'exemple pour juger le style. Des 952 dresseurs qui restaient sur l'Arène
Simple, 853 la quittent ; il en reste 99, dans les prairies, les ruines et les lieux à découvert.

| Carte | Dresseurs | Où |
|---|---|---|
| Arène de champion (`gym`, 13×15) | 386 | élèves et champions d'Arène, Conseil 4, Maîtres, stade de Winscor |
| Intérieur de bâtiment (`building`, 14×14) | 339 | tours, repaires, centrales, navires, manoirs, labo du Prof. Chen |
| Place de ville (`town`, 14×14) | 128 | rivaux et sbires affrontés dans la rue |

- **Arène** : un terrain tracé au sol avec une Poké Ball au centre, deux rangées de gradins où l'on peut monter, une
  estrade à chaque bout pour les dresseurs, une statue de pierre à chaque coin.
- **Bâtiment** : un long tapis, une mezzanine avec un escalier et une marche à chaque bout, des caisses, quatre piliers,
  des murs bas.
- **Place** : une fontaine peu profonde, quatre parterres derrière un muret de brique, une terrasse de brique avec un
  escalier, une estrade de bois.
- La moitié sud est le miroir de la moitié nord. Rien ne dépasse d'un niveau le sol : aucune des quatre vues n'a de mur
  haut devant. Toute case se rejoint à pied, aller et retour.
- Comme `route` : hors du choix de terrain et du tirage du mode Combat, proposées par le bac à sable.

**Comment le jeu distingue les trois dans une même ville.** Sans donnée nouvelle, avec le premier dresseur adverse : le
Conseil 4 et le Maître sont en Arène ; un dresseur qui porte un `site` est dans un bâtiment ; sans `site`, un champion ou
un élève est en Arène, un rival est dans la rue. Les exceptions de `battle-scenery.ts` acceptent maintenant un `site`.

Les mêmes 116 combats de dresseurs, avec deux graines (232 par carte), aucun bloqué :

| Carte | Gagnés sur 232 | Par graine | Tours en moyenne | Combat le plus long | PV restants de l'équipe |
|---|---|---|---|---|---|
| Arène Simple | 180 | 90 et 90 | 29 | 96 | 45 % |
| Arène de champion | 179 | 92 et 87 | 29 | 130 | 44 % |
| Intérieur de bâtiment | 177 | 89 et 88 | 30 | 100 | 44 % |
| Place de ville | 176 | 90 et 86 | 32 | 160 | 44 % |

L'Arène Simple a été rejouée le même jour : ses 170 du tableau précédent datent d'avant les derniers réglages du jeu.
Un premier bâtiment, aux zones de départ plus étroites, rendait les combats plus durs (165 gagnés) : elles ont été élargies.
Le robot des neuf régions n'a pas été relancé.

Pour les voir (`?aventure=1&sauvegarde=…`, puis « Aventure ») :

- Arène : `argenta`, menu du lieu, « Arène ». Avec trois dresseurs à la fois : `parmanie`, « Arène ».
- Bâtiment : `manoir`, « Explorer le Manoir ».
- Place : `alola-maitre`, cliquer l'étape à droite d'Ekaeka : Guzma arrête le joueur.

Choix par défaut, à reprendre :

1. Pas d'arbre sur la place : le modèle fait trois niveaux et cacherait des Pokémon dans une des vues.
2. Une seule carte d'Arène pour tous les types, et un seul intérieur pour une tour comme pour un repaire.
3. Tuiles les plus proches, faute de mieux : gradins en pavé, statues en rochers, caisses et mezzanine du même bois.
4. Parc Éolien et Forge Fuego gardent l'Arène Simple : leurs hautes herbes sont dehors et le jeu ne sépare pas
   l'extérieur de l'intérieur.
5. Intérieur ou extérieur vient des textes de l'histoire déjà dans le jeu quand ils le disent, sinon de mémoire :
   Bulbapedia refuse la lecture automatique. À relire en premier : danseurs de Volucité, Hangar Frigorifique, Smashings.

Pour en retirer une : annuler les deux derniers commits (place), puis les deux d'avant (bâtiment), puis ceux de l'Arène.

## Tests

- `battle-scenery.test.ts` : chaque lieu cité existe sur la carte de sa région ; aucune étape en mer ne quitte l'eau.
- `load-tiled-map.test.ts` : chaque carte de l'Aventure passe la validation, et ses deux moitiés sont en miroir.
- `battle-map.test.ts` : la règle de choix, Arène, bâtiment ou rue d'une même ville ; une carte par décor, et son fichier existe.
- `adventure-format.test.ts` : tous les combats de dresseurs des neuf régions, dresseurs compris, trouvent chacun leur
  case, sans feu, poison ni eau profonde dessous.
