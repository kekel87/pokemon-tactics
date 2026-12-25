# Plan 333 : Aventure, Paldea en solo

**Statut : jouable de Cuchalaga au huitième badge ; dominants, Team Star, Ligue, Zone Zéro et après à écrire** ·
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
- À venir : un « ! » par route ouverte (Arènes, dominants, Team Star), déjà possible dans le socle.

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
exacte des dresseurs (l'ordre des pages en tient lieu) ; le nom français et espagnol de la porte de la Zone Zéro, écrits
« Porte de la Zone Zéro » et « Puerta del Área Cero » ; les équipes des sbires dans les bases de la Team Star ; les
paliers d'obéissance, sans tableau dans les pages relevées (de 20 à 55, cinq niveaux par badge : à vérifier).

## Ce qui est écrit

| Donnée | Nombre | Fichier (`packages/data/src/adventure/`) |
|---|---|---|
| Étapes, villes et lieux | 106, reliés par 107 liaisons | `paldea-map.ts` (généré) |
| Étapes avec des sauvages | 91 | `paldea-encounters.ts` (généré) |
| Dresseurs | 291 | `paldea-trainers.ts` (généré) |
| Trame | 14 étapes de quête, 1 lieu à étapes | `paldea-story.ts` ; textes dans `packages/app/src/adventure/story/paldea-text.ts` |

Socle ajouté, utile aux autres régions :
- routes de trame ouvertes ensemble (`QuestStep.route`, `onRoute`), un « ! » par route ; le test commun rejoue la trame
  dans tous les ordres de routes, et le robot prend `--routes a,b,c` ;
- condition sur plusieurs drapeaux (`flags`) ;
- obéissance selon le nombre de badges (`badgeCount`) ;
- étape au nom de sa zone (`area`) ;
- rencontres lues dans les tableaux de Bulbapedia (`pageDraws`).

Sauvegardes d'essai : `paldea-depart`, `paldea-chasse`, `paldea-mashynn` (Arène du milieu).

## Niveaux face aux champions

Le robot joue tous les combats d'une étape avant de suivre la trame. Six parties (trois starters, graines 1 et 2), toutes
menées au huitième badge.

| Champion | Son plus haut niveau | Équipe du robot en sortant |
|---|---|---|
| Éra | 15 | 13 à 21 |
| Colza | 17 | 18 à 25 |
| Mashynn | 24 | 24 à 35 |
| Kombu | 30 | 42 à 56 |
| Okuba | 36 | 43 à 57 |
| Laïm | 42 | 51 à 65 |
| Tully | 45 | 56 à 72 |
| Grusha | 48 | 57 à 72 |

**À régler** : face à Kombu, l'équipe a de 12 à 26 niveaux d'avance, puis de 7 à 27 jusqu'à Grusha. Le chemin de Levalendura à Porto Marinada, pour le
portefeuille, traverse 27 à 29 combats de dresseurs.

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
3. **Dominants et Team Star** (à faire). Cinq dominants avec Pepper, cinq bases, puis Clavel et Pania.
4. **La Ligue et la Zone Zéro** (à faire). L'oral, le Conseil 4, Alisma, Menzi, le Professeur Olim.
5. **Après** (à faire). Le légendaire, les trésors maudits jouables (Dinglu et Yuyu), les champions à revoir.

## Choix pris par défaut, à relire en recette

- **Version Écarlate**, extensions écartées. Les champions se battent avec l'équipe et les types de leur fiche.
- **La carte** : le cratère et les neiges du Mont Nappé sont ajoutés au relief ; l'Arène de Grusha est un lieu à part.
- **Les niveaux fixes font l'ordre** : rien ne ferme une Arène, sauf celle de Kombu.
- **Épreuves d'Arène** : les dresseurs que le jeu y met se battent avant le champion ; aucun mini-jeu.
- **Koraidon** se raconte et accompagne. La nage ouvrira le Lac Asrol, contre le deuxième dominant.
- **Évolutions** : Pohmarmotte au niveau 32 ; Pierre Feu pour Pimito, Pierre Foudre pour Têtampoule.
- **Colossinge, Girafarig, Insolourdo et Scalproie** n'évoluent pas encore : la règle toucherait aussi les autres régions.

## Décisions à poser

1. **Faut-il ouvrir ces quatre évolutions à toutes les régions ?** Défaut : non, les parties en cours changeraient.
2. **Qui remplace Craparoi, premier dominant, absent du jeu ?** Défaut : Crabagarre, un crabe présent à Paldea.
