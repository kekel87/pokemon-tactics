# Plan 330 : Aventure, Kalos en solo

**Statut : jouable de Bourg Croquis à l'après-Ligue ; recette à faire** · Branche `aventure-kalos` · Suite du plan
329, même méthode et même socle · Décisions relues : `decision-1224`, `plan-326` (Méga-Évolution).

## Ce que tu verras à l'écran

- « Nouvelle partie » propose Kalos : le Prof. Platane se présente, et Tierno te fait choisir Marisson, Feunnec ou
  Grenousse à Bourg Croquis. Sannah te défie aussitôt.
- La carte de Kalos a le style des autres, posée sur la France : Illumis est à la place de Paris, plus grande que tout
  le reste, avec la Tour Prismatique ; les Alpes sont enneigées.
- Le Prof. Platane te donne un starter de Kanto, Cornélia un Lucario, et la Tour Maîtrise raconte la Méga-Évolution
  sans la rendre jouable.
- La Team Flare va de la Grotte Étincelante au repaire sous Cromlac'h, où Lysandre se bat deux fois et Xerneas s'éveille.
- Après la Ligue : la parade et A.Z., le TGV vers Batisques et Serena, Zygarde, Mewtwo, et l'oiseau de ton starter.
- Une partie qui a gagné une Ligue peut partir pour Kalos, et revenir.

## Sources

| Source | Version | Sert à |
|---|---|---|
| Bulbapedia (API MediaWiki) | relevé du 2026-12-25 | dresseurs, équipes, primes, dons, légendaires, déroulé ; noms espagnols |
| PokeAPI (CSV) | relevé du 2026-12-25 | rencontres de X, évolutions, noms français des lieux |
| Poképédia (API MediaWiki) | relevé du 2026-12-25 | noms français des personnages, des badges et des classes |
| Terrarium, MODIS | comme au plan 329 | altitude, forêts |

`pnpm fetch-kalos-sources --out <dossier>` relève les pages, `pnpm build-kalos-data --sources <dossier>` écrit les
sauvages et les dresseurs, `pnpm build-kalos-terrain` puis `build-world-map` et `pack-world-map` font la carte.

**X ou Y** : X est la base. Y change des sauvages, donne Yveltal à la place de Xerneas, et l'autre Méga-Gemme de Mewtwo.

**Trous des sources** : la place exacte des dresseurs (l'ordre des pages en tient lieu).

## Ce qui est écrit

| Donnée | Nombre | Fichier (`packages/data/src/adventure/`) |
|---|---|---|
| Étapes, villes et lieux | 129, reliés par 131 liaisons | `kalos-map.ts` (généré) |
| Étapes avec des sauvages | 104 | `kalos-encounters.ts` (généré) |
| Dresseurs | 326 | `kalos-trainers.ts` (généré) |
| Trame | 38 étapes de quête, 7 lieux à étapes | `kalos-story.ts` ; textes dans `packages/app/src/adventure/story/kalos-text.ts` |

Socle partagé, à réutiliser pour les régions suivantes : `scripts/wiki-sources.ts` (relevé), `sketch-terrain.ts`
(terrain), `wiki-region-data.ts` (sauvages et dresseurs), `packages/app/src/testing/play-for-rewards.ts` (preuve que
chaque don et chaque légendaire s'obtient).

Sauvegardes d'essai : `kalos-depart`, `kalos-violette`, `kalos-platane`, `kalos-lino`, `kalos-cornelia`, `kalos-lem`,
`kalos-labos`, `kalos-repaire`, `kalos-ligue`, `kalos-maitre`.

## Niveaux de l'équipe face aux champions

Six parties au robot (trois starters, graines 1 et 2), toutes finies ; du Pokémon le plus bas au plus haut, une fois le
badge gagné.

| Badge | Équipe | Plus haut du champion |
|---|---|---|
| Coléoptère | 5 à 15 | 12 (Violette) |
| Mur | 25 à 34 | 25 (Lino) |
| Lutte | 35 à 43 | 32 (Cornélia) |
| Végétal | 39 à 48 | 34 (Amaro) |
| Tension | 44 à 53 | 37 (Lem) |
| Nymphe | 47 à 57 | 42 (Valériane) |
| Psychisme | 57 à 69 | 48 (Astera) |
| Iceberg | 70 à 84 | 59 (Urup) |
| Ligue | 79 à 96 | 68 (Dianthéa) |

L'équipe passe devant dès le badge Lutte et l'écart grandit, plus qu'à Unys : le robot bat tous les dresseurs, et Kalos
en a de forts niveaux.

## Espèces absentes du jeu

| Absente | Remplacée par |
|---|---|
| Némélios | Hélionceau (aussi chez Lysandre) |
| Crabaraque | Crabicoque |
| Gaulet | Trompignon |
| Escargaume | Limaspeed |
| Queulorior, Judokrak, Frison | rien |

Cinq dresseurs sortent, faute d'équipe : les Artistes Georgia, Mona et Paolo, Pierre (Route 7), Salvador (Caverne
Gelée) et Vincent (Route Victoire).

## Tranches de la trame

1. **De Bourg Croquis au badge Mur.** Sannah, Violette, Platane et Lysandre à Illumis, Pokéflûte, Ronflex, Grotte
   Étincelante, Lino.
2. **Jusqu'au badge Tension.** Cornélia, Tour Maîtrise, Lucario, Surf, Amaro, Centrale, Lem.
3. **Jusqu'au badge Psychisme.** Valériane, Usine de Poké Balls, Caverne Gelée, Astera.
4. **La Team Flare.** Labos Lysandre, Repaire Team Flare, Xerneas.
5. **La Ligue et la suite.** Mozheim, Route 19, Urup, Route Victoire, Dianthéa, puis l'après-Ligue.

## Choix pris par défaut, à relire en recette

- **Le rival est Serena**, comme quand on joue un garçon ; ses textes ne changent pas.
- **Le starter se choisit à Bourg Croquis**, à Quarellis dans le jeu ; le Pokédex et les Poké Balls suivent aussitôt.
- **La Méga-Évolution est racontée, pas donnée** : Cornélius garde l'anneau. Le combat de tutoriel devient un combat
  ordinaire contre les Lucario de Cornélia.
- **Xerneas se capture après le repaire**, à Cromlac'h ; dans le jeu, entre deux combats de Lysandre.
- **L'oiseau légendaire attend à l'Antre Néréen** dès la Ligue, sans parcourir la région d'abord.
- **Les fossiles** se choisissent au labo de Roche-sur-Gliffe, sans passer par l'objet.
- **Verrous ajoutés** pour garder l'ordre du jeu : Routes 4, 10, 13, 16 et 21 attendent le badge d'avant.
- **Les combats en équipe avec Serena** (Route 7, Grotte Étincelante, Usine de Poké Balls, Repaire Team Flare) se
  jouent seul : elle n'y est pas une adversaire. Sur la Route 7, Trovato puis Tierno te défient l'un après l'autre.
- **Le TGV** est en pointillés, d'Illumis à Batisques.
- **La carte** : le désert de la Route 13 et le mont de la Route Victoire sont ajoutés au relief réel.
- **Portraits** : ceux de Showdown ; Ancolie et Cyane, absentes, portent la tenue de la Team Flare.
- **Sauvages** : herbe, fleurs et terrain accidenté sont mêlés.
- **Écartés** : la leçon de rollers, les restaurants et ruelles d'Illumis, l'étage caché des Labos Lysandre, la Maison
  de Combat, le Safari des Amis, le Château de Combat, deux nageurs trop forts de la Route 8, le combat de la Route 2.

## Décision à poser

**Comment la Méga-Évolution marche-t-elle en Aventure ?** `decision-1224` en fait la seule mécanique extra voulue, mais
rien ne dit comment elle s'obtient en solo, et `plan-326` la ferme dans chaque combat d'Aventure. Défaut retenu : la
scène seule.
