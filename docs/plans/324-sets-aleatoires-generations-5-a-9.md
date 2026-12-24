# Plan 324 : des sets pour les générations 5 à 9 dans les équipes « Aléatoire »

Statut : en cours. 5e et 6e générations codées sur la branche `combat-suite`, recette à faire ; 7e à 9e à faire.
Carte TACHE-23, suite des plans 320 et 321.

Demandé par Michaël le 24/12. Rien que des données, un test recalé, un test neuf et de la doc.

## Ce que tu verras à l'écran

- Le bouton « Aléatoire » donne maintenant des Pokémon des 5e et 6e générations : Zoroark, Trioxhydre,
  Lugulabre, Amphinobi, Exagide, Nymphali, Xerneas…
- Chacun arrive avec un set prêt à jouer : talent, objet, nature et quatre capacités.
- Dans l'éditeur d'équipe, ces sets se proposent aussi pour ces Pokémon.
- Plus tard, la même chose pour les 7e, 8e et 9e générations.

## Étapes

1. Fait : 5e génération, 81 sets, les plus connus d'abord.
2. Fait : 6e génération, 46 sets, de même.
3. Fait. Mesure : 2000 tirages, puis 600 combats entre IA par génération, et une mesure plus grande pour les cas extrêmes.
4. 7e génération, formes d'Alola et Ultra-Chimères comprises, puis mesure.
5. 8e génération, formes de Galar et de Hisui sans set comprises, puis mesure.
6. 9e génération, Pokémon Paradoxe compris, puis mesure.

Fini quand chaque espèce jouable au dernier stade a un set légal, que 2000 tirages ne donnent aucune équipe
incomplète ou invalide, et que `GRAINE_4242` est recalée.

## Choix pris par défaut

- Les mêmes que les plans 320 et 321 : objets variés, pas de Méga-Gemme, pas de capacité de statut ciblée sur un
  adversaire, sources dites dans les données.
- Une espèce dont l'évolution existe mais n'est pas encore jouable n'a pas de set : Flamajou, Flotajou, Poichigeon,
  Crabicoque, Trompignon et Hélionceau. Le jeu les compte au dernier stade en attendant, donc un set les ferait
  sortir au hasard face à des Pokémon bien plus forts.
- Chaque forme jouable a son set : formes de Hisui et de Galar, Kyurem Noir et Blanc, tailles de Banshitrouye… Une
  seule par équipe, puisqu'elles partagent leur numéro de Pokédex.
- Le nom d'un objet cité dans une note doit être celui de l'objet du set : `op-sets-notes.test.ts` le vérifie.
- Léopardus joue à distance : sa première version, au contact, ne faisait presque pas de dégâts.
- Exagide garde Bouclier Royal, qui lui rend sa Forme Parade, même si l'IA s'en sert très peu.

## Mesures

| | Avant | 5e et 6e générations |
|---|---|---|
| Espèces dans le vivier, toutes tirées sur 2000 graines | 276 | 403 |
| Part des places tirées | | 20,5 % pour la 5e, 11,5 % pour la 6e |
| Équipes incomplètes ou invalides | 0 | 0 |
| Objets différents tirés | 106 | 135 |

Combats entre IA en Difficile, six cartes, arrêtés à 3000 actions, aucune erreur :

| Combats | Nombre | Sans fin | Nuls |
|---|---|---|---|
| Trois Pokémon de la 5e par équipe, le reste au tirage | 600 | 0 | 0 |
| Trois Pokémon de la 6e par équipe, le reste au tirage | 600 | 0 | 2 |
| Équipes du bouton « Aléatoire » | 600 | 2 | 1 |

Les deux combats sans fin sont au marais et au volcan, où l'IA passe parfois son tour sans s'arrêter : problème déjà
noté dans `.claude/deferred-findings.md`, sans rapport avec les sets.

Les cas extrêmes, repris sur 300 combats chacun avec le Pokémon imposé dans une équipe (marge d'environ 6 points) :

| Pokémon | Première mesure, une tendance | Sur 300 combats |
|---|---|---|
| Xerneas | 77 % de 78 | 73 % |
| Kyurem Noir | 71 % de 55 | 60 % |
| Sepiatroce | 32 % de 82 | 43 % |
| Noacier | 29 % de 45 | 39 % |
| Shaofouine | 35 % de 40 | 39 % |
| Léopardus | 24 % de 45 | 37 %, puis 44 % avec le nouveau set |

Les autres espèces ont entre 31 et 99 combats chacune dans la première mesure : des tendances, pas des preuves.

## Reste ouvert

- Xerneas gagne trop : Géo-Contrôle sans charge monte trois statistiques de deux crans. Le set est celui de Smogon ;
  l'équilibre est un choix de Michaël.
- Noacier passe une bonne part de ses tours à poser des Piège de Roc avec l'IA : 700 en 300 combats, contre 314
  attaques. Pas un défaut du set.
- Le jeu ne connaît pas les capacités apprises par œuf : Vaututrice et Gueriaigle n'ont pas Atterrissage.
