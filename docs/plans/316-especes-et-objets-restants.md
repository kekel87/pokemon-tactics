# Plan 316 : espèces et objets restants

Statut : in-progress, codé, recette à faire. Branche `contenu-especes`, partie de 5b3642a7.

## Ce que tu verras à l'écran

- Wagomine, Cosmog, Cosmovum, Larvadar et Verpom se choisissent dans le constructeur d'équipe, avec sprite et portrait.
- Douze objets de plus, avec leur icône et leur texte : Point de Mire, Sac Fuite, Chariot Distordu, Garde-Talent,
  Feuille Copieuse, Bracelet Macho, et les six objets Pouvoir (Poids, Poignet, Ceinture, Lentille, Bandeau, Chaîne).
- Le talent Mûrissement double l'effet des baies.
- Annuler un déplacement qui avait intimidé un adversaire affiche l'Attaque qu'il récupère.
- L'IA ne lance plus Faux-Chage sur un Pokémon à 1 PV.

## Choix par défaut, à valider

1. **Sac Fuite** : toute baisse compte (adverse, Intimidation, Toile Gluante, ses propres attaques comme Close Combat).
   Changer de Pokémon devient un retour sur sa zone de placement, comme le Bouton Fuite. Sans case libre et sûre,
   l'objet reste en main. Buée Noire, Permucœur et les autres réécritures de crans ne le déclenchent pas.
2. **Feuille Copieuse** : copie les hausses des adversaires à 3 cases ou moins, la portée de Saisie. Ni les hausses
   liées à une aura (elles disparaissent avec elle), ni celles d'une autre Feuille Copieuse.
3. **Garde-Talent** : reste actif dans une Zone Magique, au contraire des vrais jeux.
4. **Chariot Distordu** : se déclenche dès que le porteur est dans une zone de Distorsion, qu'il y entre ou qu'elle
   apparaisse sur lui.
5. **Bracelet Macho et objets Pouvoir** : gain de CT divisé par deux, rien d'autre. Les sept sont donc identiques en
   combat. Maladresse et Zone Magique annulent ce ralentissement, comme pour la Balle Fer.
6. **Déplacement** : s'il a déclenché un Sac Fuite, il ne s'annule plus.
7. **Mûrissement** : double aussi la Baie Mepo (500 CT rendus) ; sans effet sur les baies qui n'ont rien à doubler.

## Recette

1. Porteur du Sac Fuite touché par Rugissement : il baisse d'un cran, revient sur sa zone de placement, l'objet part.
2. Danse Lames à 3 cases d'un porteur de la Feuille Copieuse : il gagne aussi 2 crans d'Attaque. À 4 cases : rien.
3. Séisme sur un type Vol qui tient le Point de Mire : la prévision puis le coup font des dégâts.
4. Distorsion lancée près d'un porteur du Chariot Distordu : sa Vitesse baisse d'un cran, l'objet part.
5. Suc Digestif sur un porteur du Garde-Talent : son talent reste.
6. Une équipe avec Cosmog et Larvadar : sprites corrects, le combat contre l'IA va au bout.

## Vérification

- `plan-316-items.integration.test.ts`, `ripen.integration.test.ts`, `short-movepool.integration.test.ts`.

## Laissé de côté

- L'IA ne cherche pas à déclencher ou à éviter ces objets, comme pour le Bouton Fuite. Elle voit le Point de Mire dans
  ses dégâts et n'attaque pas un talent qu'elle sait gardé.
- Une capacité de statut ignore la table des types : Cage Éclair paralyse déjà un type Sol, avec ou sans Point de Mire.
- `NETWORK_VERSION` à augmenter à l'intégration : roster et règles changent.
