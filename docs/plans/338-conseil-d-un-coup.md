# Plan 338 : Aventure, le Conseil des 4 affronté d'un coup

**Statut : essai codé, à part, pas validé ; rien ne se réunit sans Michaël** · Branche `conseil-d-un-coup` ·
Idée : DRAFT-15 (« en mode difficile, le Conseil des 4 affronté d'un coup, comme un défi »). Le bot allié et les
2 contre 2 restent hors sujet.

## Ce que tu verras à l'écran

- Une fois la Ligue de Kanto gagnée, le Plateau Indigo propose « Défi : le Conseil des 4 réuni ». Avant, rien.
- Le jeu annonce ce qui t'attend (8 Pokémon) ; tu acceptes ou tu sors.
- Peter, Olga, Aldo et Agatha parlent chacun, puis se battent ensemble contre tes cinq Pokémon et ton dresseur.
- Gagné : Peter te salue, tu touches 22 800 ₽ et l'expérience. Perdu : la moitié de ta bourse, comme ailleurs.
- Le défi se rejoue autant que tu veux. La Ligue normale et ton titre ne bougent pas.

## Choix pris par défaut, tous réversibles

| Choix | Défaut | Raison |
|---|---|---|
| Pokémon par membre | ses deux plus hauts niveaux, huit en tout | trois chacun : 0 combat gagné sur 12 par l'équipe d'après Ligue, 2 sur 12 par la mieux montée |
| Lesquels | Lippoutou et Lokhlass, Onix et Mackogneur, Arbok et Ectoplasma, Ptéra et Dracolosse | tri par niveau dans leur équipe de la Ligue |
| Niveaux | ceux de la Ligue, 54 à 60 | leur revanche de Rouge Feu est 12 niveaux plus haut (`pret/pokefirered`, `trainer_parties.h`) : 0 gagné sur 12 après la Ligue |
| Camps | un seul, les quatre alliés | le moteur n'a pas d'alliance entre camps : quatre camps se battraient entre eux |
| Vagues | une seule | le moteur n'a pas de renforts, et l'idée est « d'un coup » |
| IA | la normale du jeu, comme partout en Aventure | la difficile ne change pas nettement le résultat |
| Carte, musique | Arène Simple et thème du Conseil, déjà ceux du Plateau | la plus grande zone de départ du jeu avec la Toundra |
| Objets adverses | deux Potions pour le camp | comme chacun à la Ligue ; huit allongeraient le combat |
| Argent | la somme de leurs quatre récompenses, à chaque victoire | comme dans Rouge Feu, où le Conseil rebattu paie encore |
| Autre récompense | aucune | aucun objet canonique ne correspond |

## Limites vérifiées

- Un camp a 18 cases de départ sur l'Arène Simple, dresseurs compris. Quatre Pokémon chacun font 20 unités : celles
  en trop ne sont pas posées, sans erreur. Trois chacun (16) est donc le plus grand réglage possible.
- Le joueur aligne cinq Pokémon au plus : règle de l'Aventure, inchangée.
- Aucune règle de combat, aucun champ de sauvegarde ni le réseau ne changent.

## Mesures (robot, IA difficile dans le camp du joueur)

Trois équipes : **après Ligue**, six parties du robot arrêtées au titre (59 à 79) ; **Kanto fini**, trois parties
menées au bout (73 à 79) ; **mieux montée**, trois équipes composées à la main, niveau 75, dix Hyper Potions.

| Chacun | Niveaux | IA adverse | Après Ligue | Kanto fini | Mieux montée | Tours, moyenne |
|---|---|---|---|---|---|---|
| 1 | Ligue | normale | 12/12 | pas mesuré | 12/12 | 20 à 30 |
| 1 | +12 | normale | 5/12 | pas mesuré | 11/12 | 32 à 41 |
| **2** | **Ligue** | **normale** | **9/36** | **16/24** | **31/36** | **45 à 64** |
| 2 | Ligue | difficile | 6/24 | 13/24 | 18/24 | 49 à 81 |
| 2 | +3 | normale | 2/24 | 8/24 | 14/24 | 48 à 58 |
| 2 | +6 | normale | 0/12 | pas mesuré | 7/12 | 35 à 48 |
| 2 | +12 | normale | 0/12 | pas mesuré | 3/12 | 35 à 36 |
| 3 | Ligue | normale | 0/12 | pas mesuré | 2/12 | 50 à 57 |

Réglage retenu : médiane de 44 à 46 tours, dont 15 à 22 au joueur en moyenne, et 106 à 141 actions des deux camps. Les plus longs
combats de la Ligue normale font 50 à 79 tours. Deux combats sur 96 dépassent 120 tours (293 et 426) : même équipe
sans attaque pour finir le dernier Pokémon ; relu sur celui de 426, Tortank n'a que l'Eau contre Lokhlass.

## Ajouter une autre région

Une entrée `challenges` dans la trame de la région (`StoryChallenge`, `region-story.ts`) et ses textes. Le test
« finds a tile for everyone in each challenge » refuse un défi qui ne tient pas sur sa carte.

## Critères

- [x] Proposé après la Ligue seulement ; perdre ne rejoue pas la Ligue ; gagner paie à chaque fois.
- [x] Joué jusqu'au bilan à 1280 × 720 et 667 × 375, gagné et perdu, 60 images par seconde.
- [x] Parties d'avant ouvertes sans champ changé ; robot de Kanto identique avant et après.
- [ ] Recette de Michaël : la difficulté, la mêlée au centre, l'envie d'en faire autant ailleurs.

## Pour l'essayer

`?aventure=1&sauvegarde=conseil-reuni` : au Plateau Indigo, équipe de niveau 75. Elle remplace la partie en cours.
