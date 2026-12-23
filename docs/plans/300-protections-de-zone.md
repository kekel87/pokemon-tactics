# Plan 300 : une attaque de zone frappe tout le monde en même temps

Statut : codé, recette à faire. Branche `protections-de-zone`, partie de `invariants-suite`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Séisme met K.O. un Pokémon qui protège son équipe et touche son allié : l'allié reste protégé, où qu'il soit placé.
  Avant, cela dépendait de l'ordre des cases. Concerne Garde Amie, Garde Large, Don Floral, Protection, Mur Lumière,
  Ciel Gris, Air Lock et Tension.
- Une attaque de zone n'est plus affaiblie en cours de route : une brûlure de Corps Ardent reçue de la première cible ne
  réduit pas les dégâts sur la seconde.
- Carton Rouge renvoie le lanceur à son départ : la seconde cible garde son Abri, qui bloque comme si le lanceur n'avait
  pas bougé.
- Brise Moule ignore Garde Amie et Don Floral adverses, comme dans les jeux officiels.
- Une ruée arrêtée par un mur ne blesse plus le lanceur quand un allié puis un corps K.O. l'en séparent.

## Comment

- `handleDamage` prépare toutes les frappes avant la première : lanceur, contexte de dégâts, couverture de Garde Large.
- Capacité à coups multiples : une brûlure ou une baisse de statistique du premier coup compte pour les suivants.
- Aucun tirage au hasard de plus ni de moins.

## Vérification

- `falling-guardian.integration.test.ts` : chaque effet, porteur sur l'une puis l'autre case ; un sens sur deux échouait
  avant.
- Les tests qui jouent des combats entiers ont 30 s au lieu de 5 : le gate d'`invariants-suite` avait dépassé le délai
  sur une machine chargée, sans défaut de jeu.

## Laissé de côté

- Rune Protect et Brume, lanceur K.O. par l'attaque : l'allié subit l'effet ajouté, dans les deux ordres de cases.
