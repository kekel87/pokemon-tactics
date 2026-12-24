# Plan 316 : espèces et objets restants

Statut : in-progress, codé, recette à faire. Branche `contenu-especes`, partie de 5b3642a7.

## Ce que tu verras à l'écran

- Wagomine, Cosmog, Cosmovum, Larvadar et Verpom se choisissent dans le constructeur d'équipe, avec sprite et portrait.
- Douze objets de plus, avec leur icône et leur texte : Point de Mire, Sac Fuite, Chariot Distordu, Garde-Talent,
  Feuille Copieuse, Bracelet Macho, et les six objets Pouvoir (Poids, Poignet, Ceinture, Lentille, Bandeau, Chaîne).
- Le talent Mûrissement double l'effet des baies.
- Annuler un déplacement qui avait intimidé un adversaire affiche l'Attaque qu'il récupère.
- L'IA ne lance plus Faux-Chage sur un Pokémon à 1 PV.
- Cage Éclair ne fait plus rien à un type Sol (sauf s'il tient le Point de Mire) : le coup, l'aperçu et l'IA suivent.
- L'aperçu n'annonce plus « Aucun effet » pour une capacité de statut qui passe (Rugissement sur un type Spectre).

## Choix par défaut, à valider

1. **Sac Fuite** : toute baisse compte (adverse, Intimidation, Toile Gluante, ses propres attaques comme Close Combat).
   Changer de Pokémon devient un retour sur sa zone de placement, comme le Bouton Fuite. Sans case libre et sûre,
   l'objet reste en main. Buée Noire, Permucœur et les autres réécritures de crans ne le déclenchent pas.
2. **Feuille Copieuse** : copie les hausses des adversaires à 3 cases ou moins, la portée de Saisie. Ni les hausses
   liées à une aura (elles disparaissent avec elle), ni les crans rendus (fin d'Intimidation, Herbe Blanche), ni
   celles d'une autre Feuille Copieuse.
3. **Intimidation déjà active au début du combat** : elle ne déclenche pas le Sac Fuite, le porteur est déjà sur sa
   zone de placement.
4. **Chariot Distordu** : se déclenche dès que le porteur est dans une zone de Distorsion, qu'il y entre ou qu'elle
   apparaisse sur lui.
5. **Bracelet Macho et objets Pouvoir** : gain de CT divisé par deux, rien d'autre. Les sept sont donc identiques en
   combat. Maladresse et Zone Magique annulent ce ralentissement, comme pour la Balle Fer.
6. **Déplacement** : s'il a déclenché un Sac Fuite, il ne s'annule plus. Avec Demi-Tour, un objet qui renvoie le
   lanceur sur sa zone (Sac Fuite, Carton Rouge) remplace le repli.
7. **Mûrissement** : double aussi la Baie Mepo (500 CT rendus) ; sans effet sur les baies qui n'ont rien à doubler.
8. **Sac Fuite en pleine charge** (Vol, Tunnel) : le porteur rentre et garde sa charge, il frappera de là, comme avec
   le Bouton Fuite. Dans les vrais jeux, sortir annule la charge.

## Suivi des vrais jeux

Lu dans le code de Pokémon Showdown (`sim/pokemon.ts`, `data/moves.ts`, `data/items.ts`) :

- Le Garde-Talent ne fait rien dans une Zone Magique, mais marche sous Maladresse.
- Cage Éclair est la seule capacité de statut arrêtée par une immunité de type. Ondes Étranges baisse donc bien l'Attaque
  Spéciale d'un type Sol.

## Recette

1. Porteur du Sac Fuite touché par Rugissement : il baisse d'un cran, revient sur sa zone de placement, l'objet part.
2. Danse Lames à 3 cases d'un porteur de la Feuille Copieuse : il gagne aussi 2 crans d'Attaque. À 4 cases : rien.
3. Séisme sur un type Vol qui tient le Point de Mire : la prévision puis le coup font des dégâts.
4. Distorsion lancée près d'un porteur du Chariot Distordu : sa Vitesse baisse d'un cran, l'objet part.
5. Suc Digestif sur un porteur du Garde-Talent : son talent reste ; dans une Zone Magique, il est supprimé.
6. Une équipe avec Cosmog et Larvadar : sprites corrects, le combat contre l'IA va au bout.

## Vérification

- `plan-316-items.integration.test.ts`, `ripen.integration.test.ts`, `short-movepool.integration.test.ts`.

## Laissé de côté

- L'IA ne cherche pas à déclencher ou à éviter ces objets, comme pour le Bouton Fuite. Elle voit le Point de Mire dans
  ses dégâts et n'attaque pas un talent qu'elle sait gardé.
- `NETWORK_VERSION` : 24 sur la branche `reunion`, roster et règles changent.
