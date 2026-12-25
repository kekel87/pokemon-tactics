# Plan 333 : Aventure, Paldea en solo

**Statut : écrit en entier, de Cuchalaga à l'après ; attend ta recette** ·
Branche `aventure-paldea` · Suite du plan 332, même méthode et même socle · Décision relue : `decision-1212`
(obéissance).

## Ce que tu verras à l'écran

- « Nouvelle partie » propose Paldea : Clavel, le directeur, t'apporte Poussacha, Chochodile ou Coiffeton, et Menzi te
  défie sur la plage de Cuchalaga.
- Un grand Pokémon rouge t'attend dans la Caverne de la Crique ; Pepper te confie sa Ball après un combat.
- La carte est celle de la péninsule Ibérique, avec le grand cratère au milieu. Les étapes portent le nom de leur zone
  (« Zone Sud n° 1 »), Paldea n'ayant pas de routes numérotées.
- Devant l'Académie de Mesaledo, deux sbires de la Team Star, puis la Chasse aux Trésors : tout s'ouvre.
- Huit Arènes dans l'ordre que tu veux ; le « ! » conseille celui des niveaux.
- Sur les routes, personne ne t'arrête : un dresseur ne se bat que si tu le défies, comme dans le jeu.
- Trois « ! » ensemble : les Arènes, les dominants avec Pepper, la Team Star. Tu les prends dans l'ordre que tu veux.
- Un dominant fuit, mange son épice et revient plus fort ; Pepper cuisine ensuite, et Dogrino va mieux à chaque fois.
- La Ligue commence par l'oral de Cayenn. Les trois routes finies, les amis t'attendent au Portail Zéro.
- Après : Koraidon se bat à tes côtés, un tournoi à l'Académie, un cours d'histoire qui mène à Dinglu et Yuyu.

## Sources

| Source | Version | Sert à |
|---|---|---|
| Bulbapedia (API MediaWiki) | relevé du 2026-12-25 | dresseurs, équipes, primes, rencontres d'Écarlate, déroulé ; noms français et espagnols (liens entre langues) |
| Poképédia (API MediaWiki) | relevé du 2026-12-25 | personnages et lieux |
| PokeAPI | relevé du 2026-12-25 | évolutions, icônes des badges |
| Pokémon Showdown | relevé du 2026-12-25 | portraits |
| Terrarium, MODIS | comme au plan 329 | altitude, forêts |

`pnpm fetch-paldea-sources --out <dossier>` relève les pages, `pnpm build-paldea-data --sources <dossier>` écrit les
sauvages et les dresseurs, `pnpm build-paldea-terrain`, `build-world-map` et `pack-world-map` font la carte.

**Trous des sources** : PokeAPI n'a aucune rencontre de Paldea, elles viennent des tableaux de Bulbapedia ; la place
exacte des dresseurs (l'ordre des pages en tient lieu)  ; les équipes
des seconds sbires de chaque base ; le nom espagnol du déguisement de Clavel (son déguisement n'est pas repris). Les
paliers d'obéissance (25 au premier badge, puis cinq niveaux par badge) et les noms « Portail Zéro », « Puerta Cero » et
« Gimnasio de Sierra Napada » sont vérifiés sur WikiDex et Poképédia.

## Ce qui est écrit

| Donnée | Nombre | Fichier (`packages/data/src/adventure/`) |
|---|---|---|
| Étapes, villes et lieux | 106, reliés par 107 liaisons | `paldea-map.ts` (généré) |
| Étapes avec des sauvages | 91 | `paldea-encounters.ts` (généré) |
| Dresseurs et combats de la trame | 344 | `paldea-trainers.ts` (généré) |
| Trame | 40 étapes de quête, 18 lieux à étapes | `paldea-story.ts` ; textes dans `packages/app/src/adventure/story/paldea-text.ts` |

Socle ajouté, utile aux autres régions :
- routes de trame ouvertes ensemble (`QuestStep.route`, `onRoute`), un « ! » par route ; le test commun rejoue la trame
  dans tous les ordres de routes, et le robot prend `--routes a,b,c` ;
- condition sur plusieurs drapeaux (`flags`) ;
- obéissance selon le nombre de badges (`badgeCount`) ;
- étape au nom de sa zone (`area`) ;
- dresseurs des routes à la demande (`trainersOnRequest`) ;
- textes des dominants propres à une région (`wording`) ;
- rencontres lues dans les tableaux de Bulbapedia (`pageDraws`).

Sauvegardes d'essai : `paldea-depart`, `paldea-chasse`, `paldea-mashynn` (Arène du milieu), `paldea-dominant`, `paldea-star`,
`paldea-ligue`, `paldea-zone-zero`, `paldea-fin`.

## Les trois routes, dans l'ordre conseillé

Équipe du robot : du plus bas au plus haut niveau en sortant de l'étape, sur six parties (trois starters, graines 1 et 2),
toutes finies. Une septième partie prend la Team Star, puis les dominants, puis les Arènes : finie aussi.

| Étape | Niveau adverse | Équipe du robot |
|---|---|---|
| Éra | 15 | 12 à 19 |
| Dominant Roche-Falaise (Crabagarre), Zone Sud n° 3 | 16 | 14 à 20 |
| Colza | 17 | 15 à 21 |
| Dominant Vaste-Ciel (Lestombaile), Zone Ouest n° 1 | 20 | 17 à 25 |
| Brome, Zone Ouest n° 1 | 21 | 19 à 27 |
| Mashynn | 24 | 26 à 39 |
| Meloco, Zone Est n° 1 | 27 | 29 à 40 |
| Dominant Acier-Tranché (Ferdeter), Zone Est n° 3 | 29 | 32 à 42 |
| Kombu | 30 | 38 à 43 |
| Erio, Bosquet Tagué | 33 | 39 à 45 |
| Okuba | 36 | 41 à 50 |
| Laïm | 42 | 43 à 53 |
| Dominant Tremble-Terre (Fort-Ivoire), Désert Rôtissable | 45 | 45 à 58 |
| Tully | 45 | 46 à 60 |
| Grusha | 48 | 47 à 61 |
| Ortiga, Zone Nord n° 3 | 51 | 49 à 63 |
| Nèflie, Zone Nord n° 2 | 56 | 52 à 68 |
| Dominant Fourbe-Dragon (Oyacata puis Nigirigon), Lac Asrol | 56, 57 | 55 à 69 |
| Cayenn, Popi, Okuba, Hassa, Alisma | 58 à 62 | 62 à 95 |
| Pepper, au phare | 62 | 65 à 99 |
| Clavel puis Pania, à Mesaledo | 61, 63 | 69 à 100 |

**À régler** : la Ligue est un mur pour le robot (2 à 7 défaites par partie, surtout Popi) ; il s'entraîne alors bien
au-dessus de la suite. Fort-Ivoire l'a arrêté cinq fois dans une partie. Au tournoi, une équipe montée jusqu'au
niveau 100 a perdu trois fois contre le Prof. Jacq (65, 66) : à regarder.

**Seconds sbires**, tirés de la zone : Ténéfix 18 et Scalpion 19 ; Plumeline 24 et Hélionceau 25 ; Trompignon 30 et
Terraiste 31 ; Dedenne 48 et Floette 49 ; Brutalibré et Scarhino 54. Le premier vient du jeu : Cornèbre 19 ; Malosse 25 ;
Gloupti 30 et Tag-Tag 31 ; Fourbelin 48 et Chapotus 49 ; Cradopaud 54 et Colossinge 55. Leur prime, 52 fois le niveau.

## Espèces absentes du jeu

| Absente | Remplacée par |
|---|---|
| Virevorreur | Virovent |
| Terracruel | Terracool |
| Bérasca | Léboulérou |
| Gribouraigne | Tag-Tag |
| Cléopsytra | Flotillon |
| Némélios, Argouste, Monthracite, Gaulet | Hélionceau, Manglouton, Wagomine, Trompignon |
| Grondogue, Dogrino, Tapatoès, Flamenroule, Craparoi, Fongus-Furie, Hexadron, Gouroutan | rien |

## Tranches de la trame

1. **La rentrée** (fait). Clavel, Menzi, Koraidon, Pepper, les sbires, la Chasse aux Trésors.
2. **Les Arènes** (fait). Éra, Colza, Mashynn, Kombu et son portefeuille, Okuba, Laïm, Tully, Grusha.
3. **Dominants et Team Star** (fait). Cinq dominants avec Pepper, cinq bases, puis Clavel et Pania.
4. **La Ligue et la Zone Zéro** (fait). L'oral, le Conseil 4, Alisma, Menzi, les Pokémon du passé, la Prof. Olim.
5. **Après** (fait). Koraidon, la Master Ball, le tournoi, Dinglu et Yuyu, le départ vers une autre région.

## Choix pris par défaut, à relire en recette

- **Version Écarlate**, extensions écartées. Les champions se battent avec l'équipe et les types de leur fiche.
- **La carte** : le cratère et les neiges du Mont Nappé sont ajoutés au relief ; l'Arène de Grusha est un lieu à part.
- **Les niveaux fixes font l'ordre** : rien ne ferme une Arène, sauf celle de Kombu.
- **Épreuves d'Arène** : les dresseurs que le jeu y met se battent avant le champion ; aucun mini-jeu.
- **Koraidon** se raconte et accompagne. La nage ouvre le Lac Asrol, après le deuxième dominant. Il ne se bat pour toi
  qu'une fois l'histoire finie : il se prend dans la Zone Zéro, au niveau 68 du jeu.
- **Dominants** : deux combats. Au second, deux crans de plus dans chaque défense remplacent les PV doublés du jeu.
- **Dogrino** n'est pas dans le jeu : son histoire se raconte, et il regarde le dernier combat de Pepper.
- **Bases de la Team Star** : deux sbires ensemble, puis le boss sans son véhicule. Aucun chronomètre.
- **Oral de la Ligue** : un dialogue, sans question piège. Perdre à la Ligue ramène au premier combat, comme ailleurs.
- **Zone Zéro** : ouverte une fois Alisma et Menzi, Pepper, Clavel et Pania battus. Deux combats contre des Pokémon du
  passé (58, puis 60), puis Olim. Le second Koraidon se raconte. Les sauvages n'y vivent qu'ensuite.
- **Tournoi** : Pepper, Jacq et Alisma, une seule fois. Élige, sans portrait, est écartée.
- **Trésors du Fléau** : Dinglu et Yuyu au niveau 60, une rencontre chacun. Les pieux du jeu ne sont pas repris.
- **Évolutions** : Pohmarmotte au niveau 32 ; Pierre Feu pour Pimito, Pierre Foudre pour Têtampoule.
- **Axoloto de Paldea** évolue au niveau 20, comme dans le jeu. **Charbambin** devient Carmadura au niveau 30 et
  **Piétacé** Balbalèze au niveau 40, faute d'armure et de Pierre Glace dans le sac. Malvalame ne s'obtient pas.
- **Charbambin** garde 1 % dans les zones où le jeu le met : arrondie, sa part disparaissait.
- **Colossinge, Girafarig, Insolourdo et Scalproie** n'évoluent pas encore : la règle toucherait aussi les autres régions.

## Décisions à poser

1. **Faut-il ouvrir ces quatre évolutions à toutes les régions ?** Défaut : non, les parties en cours changeraient.
2. **Qui remplace Craparoi, premier dominant, absent du jeu ?** Défaut : Crabagarre, un crabe présent à Paldea.
3. **La Ligue est-elle trop dure ?** Défaut : non, les niveaux du jeu restent.
4. **Koraidon rejoint-il l'équipe si tard ?** Défaut : oui, après la Zone Zéro, comme dans le jeu.
