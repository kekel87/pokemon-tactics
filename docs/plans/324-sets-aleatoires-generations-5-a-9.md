# Plan 324 : des sets pour les générations 5 à 9 dans les équipes « Aléatoire »

Statut : en cours. 5e et 6e générations sur la branche `combat-suite`, 7e à 9e ensuite.
Carte TACHE-23, suite des plans 320 et 321.

Demandé par Michaël le 24/12. Rien que des données, un test recalé, un test neuf et de la doc.

## Ce que tu verras à l'écran

- Le bouton « Aléatoire » donne maintenant des Pokémon des 5e et 6e générations : Zoroark, Trioxhydre,
  Lugulabre, Amphinobi, Exagide, Nymphali, Xerneas…
- Chacun arrive avec un set prêt à jouer : talent, objet, nature et quatre capacités.
- Dans l'éditeur d'équipe, ces sets se proposent aussi pour ces Pokémon.
- Plus tard, la même chose pour les 7e, 8e et 9e générations.

## Étapes

1. 5e génération, par lots, les plus connus d'abord.
2. 6e génération, de même.
3. Mesure : 2000 tirages, puis 600 combats entre IA par génération, et une mesure plus grande pour les cas extrêmes.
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
