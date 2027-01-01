# Plan 332 : Aventure, Galar en solo

**Statut : jouable de Paddoxton à l'après-Ligue ; recette à faire** · Branche `aventure-galar` · Suite du plan 331, même
méthode et même socle · Décision relue : `decision-1212` (obéissance).

## Ce que tu verras à l'écran

- « Nouvelle partie » propose Galar : la Prof. Magnolia te salue, puis Tarak, le Maître, te fait choisir Ouistempo,
  Flambino ou Larméléon dans le jardin de Paddoxton. Nabil te défie aussitôt.
- La carte est celle de la Grande-Bretagne, retournée : le départ est au sud, Winscor et la Ligue tout au nord.
- Le Défi des Arènes : huit champions, huit badges, et trois rivaux qui te coupent la route (Nabil, Travis, Rosemary).
- Les Terres Sauvages s'ouvrent en deux temps ; la Bicyclette passe le pont de la Route 5, puis roule sur l'eau.
- La Ligue n'a pas de Conseil des 4 : demi-finales, Shehroz Tower, tournoi des champions, centrale de Kickenham,
  Éthernatos, puis Tarak.
- Après la Ligue : Nabil, les deux frères, Zacian, une Master Ball, Salamèche et Type:0.
- Une partie qui a gagné une Ligue peut partir pour Galar, et revenir.

## Sources

| Source | Version | Sert à |
|---|---|---|
| Bulbapedia (API MediaWiki) | relevé du 2026-12-25 | dresseurs, équipes, primes, rencontres d'Épée, dons, déroulé |
| Poképédia, WikiDex | relevé du 2026-12-25 | noms français et espagnols |
| PokeAPI | relevé du 2026-12-25 | icônes des badges |
| Pokémon Showdown | relevé du 2026-12-25 | portraits (Brumirage, kyledove) |
| Terrarium, MODIS | comme au plan 329 | altitude, forêts |

`pnpm fetch-galar-sources --out <dossier>` relève les pages, `pnpm build-galar-data --sources <dossier>` écrit les
sauvages et les dresseurs, `pnpm build-galar-terrain`, `build-world-map` et `pack-world-map` font la carte.

**Trous des sources** : la place exacte des dresseurs (l'ordre des pages en tient lieu) ; le starter que garde Tarak.
La « Shehroz Tower » porte ce nom en français (Poképédia), « Torre Rose » en espagnol (WikiDex).

## Ce qui est écrit

| Donnée | Nombre | Fichier (`packages/data/src/adventure/`) |
|---|---|---|
| Étapes, villes et lieux | 73, reliés par 74 liaisons | `galar-map.ts` (généré) |
| Étapes avec des sauvages | 61 | `galar-encounters.ts` (généré) |
| Dresseurs | 161 | `galar-trainers.ts` (généré) |
| Trame | 39 étapes de quête, 9 lieux à étapes, 4 dons, 2 légendaires | `galar-story.ts` ; textes dans `packages/app/src/adventure/story/galar-text.ts` |

Socle ajouté : pays retourné (`southUp`), l'Irlande à l'endroit (`west`, chacune calée sur sa vraie côte), formes de Galar et remplaçants dans le relevé, élision française dans les
textes de l'Aventure (« S'approcher d'Éthernatos »).

Sauvegardes d'essai : `galar-depart`, `galar-percy`, `galar-kabu`, `galar-sally` (Arène du milieu), `galar-ligue`
(début de la Ligue), `galar-tarak`, `galar-maitre`.

## Niveaux de l'équipe face aux champions

Six parties au robot (trois starters, graines 1 et 2), toutes finies ; du Pokémon le plus bas au plus haut, l'étape
gagnée.

| Étape | Équipe | Plus haut de l'adversaire |
|---|---|---|
| Percy | 18 à 25 | 20 |
| Donna | 24 à 29 | 24 |
| Kabu | 28 à 36 | 27 |
| Faïza | 34 à 41 | 36 |
| Sally | 39 à 46 | 38 |
| Chaz | 44 à 51 | 42 |
| Peterson | 49 à 56 | 46 |
| Roy | 51 à 58 | 48 |
| Shehroz Tower (Liv) | 56 à 66 | 52 |
| Tournoi (Roy) | 59 à 69 | 55 |
| Centrale (Shehroz) | 61 à 69 | 57 |
| Tarak | 63 à 83 | 65 |

Tarak bat le robot 13 fois sur les six parties, dont 6 dans la seule partie Ouistempo, graine 1.

## Espèces absentes du jeu

| Absente | Remplacée par |
|---|---|
| Lampignon | Spododo |
| Crabaraque | Crabicoque |
| Monthracite | Wagomine |
| M. Glaquette | M. Mime de Galar |
| Escargaume | Limaspeed |
| Viskuse | Moyade |
| Limonde de Galar | Limonde |
| Judokrak, Hexadron | rien |

La Randonneuse Ruth, Route 6, sort faute d'équipe.

## Tranches de la trame

1. **Le départ.** Nabil, la Forêt de Sleepwood, Sonya, la recommandation de Tarak, la cérémonie de Motorby.
2. **Les trois premiers badges.** Travis dans la mine, Percy, la Bicyclette, Donna, Shehroz, Rosemary, Kabu.
3. **Le milieu.** La salle du trésor, Faïza, la fresque brisée, Sally et son élève, Chaz.
4. **Le nord.** Le Bain des Héros, la mer, Smashings, Peterson, Roy.
5. **La Ligue et la suite.** Demi-finales, tour, tournoi, centrale, Éthernatos, Tarak, puis les deux frères.

## Choix pris par défaut, à relire en recette

- **Version Épée**, extensions écartées.
- **La carte** : les monts de la Route 10 sont ajoutés au relief ; les trajets en train sont en pointillés.
- **Obéissance** : comme dans Épée, 20 sans badge, puis 25 à 55, cinq niveaux par badge ; tous au huitième.
- **Nabil prend le starter faible face au tien**, Tarak garde le fort.
- **Terres Sauvages** : onze étapes, aux niveaux de la première visite, qui ne montent pas avec les badges.
- **Bicyclette et traversée de l'eau** sont des étapes de la trame, sans objet dans le sac.
- **Éthernatos (60)** se rencontre une fois, avant Tarak ; **Zacian (70)** après les frères ; **Zamazenta** suit Nabil.
- **Jean-Targe ne se bat pas** : sa fiche manque dans la source d'Épée. Jean-Fleuret se bat deux fois.
- **Dons** : Toxizap au niveau 5 à la Pension, un fossile Route 6, Salamèche et Type:0 après la Ligue.
- **Évolutions à condition particulière** ramenées à un niveau : Palarticho 35, Tutétékri 34, Krakos 35, Beldeneige 30.
  Pierre Plante pour Verpom, Pierre Lune pour Théffroi et Crèmy.
- **Darumarond et Ramoloss de Galar** n'évoluent pas : leur objet n'existe pas.
- **Musique** : la seule piste de Galar du paquet sert à tous les dresseurs.
- **Écartés** : l'énigme de Kickenham, le combat de ville de Corrifey, le jeu de piste d'Éric à Winscor, Caden (Route 7).

## Décisions à poser

1. **Les sauvages des Terres Sauvages doivent-ils monter avec les badges ?** Défaut : non, le socle n'a que des tables fixes.
2. **Faut-il laisser Tarak aussi dur ?** Défaut : oui, le robot finit toujours par le battre.
