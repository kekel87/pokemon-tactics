# Plan 331 : Aventure, Alola en solo

**Statut : jouable de Lili'i à l'après-Ligue ; recette à faire** · Branche `aventure-alola` · Suite du plan 330, même
méthode et même socle · Décisions relues : `decision-1212` (obéissance), `decision-1224`, `plan-326` (Méga-Évolution).

## Ce que tu verras à l'écran

- « Nouvelle partie » propose Alola : le Prof. Euphorbe te salue, tu sauves Doudou sur le pont, et Pectorius te fait
  choisir Brindibou, Flamiaou ou Otaquin à Lili'i. Tili te défie aussitôt.
- La carte est celle d'Hawaï : quatre îles, le Paradis Æther au milieu, et des bateaux tracés en pointillés sur la mer.
- Pas d'Arènes. Une épreuve est une petite file de combats, puis un Pokémon Dominant avec ses alliés, ses statistiques
  déjà relevées. Une grande épreuve est le combat du doyen de l'île, et remplit ton Passe Épreuves d'un tampon.
- Néphie te confie Lokhlass comme Poké Monture : l'eau s'ouvre.
- La Team Skull tient Kokohio, la Fondation Æther enlève Lilie, et Solgaleo t'emmène dans l'Ultra-Dimension.
- La première Ligue d'Alola : quatre combats, puis le Prof. Euphorbe.
- Après la Ligue : l'adieu à Lilie, les quatre tokos, Anabel et la traque des Ultra-Chimères, Necrozma, Type:0, Cosmog.
- Une partie qui a gagné une Ligue peut partir pour Alola, et revenir.

## Sources

| Source | Version | Sert à |
|---|---|---|
| Bulbapedia (API MediaWiki) | relevé du 2026-12-25 | dresseurs, équipes, primes, auras, obéissance, dons, déroulé ; noms espagnols |
| PokeAPI (CSV) | relevé du 2026-12-25 | rencontres de Soleil, évolutions, noms français des lieux |
| Poképédia (API MediaWiki) | relevé du 2026-12-25 | noms français des personnages et des classes |
| Terrarium, MODIS | comme au plan 329 | altitude, forêts |

`pnpm fetch-alola-sources --out <dossier>` relève les pages, `pnpm build-alola-data --sources <dossier>` écrit les
sauvages et les dresseurs, `pnpm build-alola-terrain`, `build-world-map-sprites`, `build-world-map` et
`pack-world-map` font la carte.

**Trous des sources** : la place exacte des dresseurs (l'ordre des pages en tient lieu) ; le nom français et espagnol
des tampons, écrits « Tampon de Mele-Mele » et « Sello de Melemele ».

## Ce qui est écrit

| Donnée | Nombre | Fichier (`packages/data/src/adventure/`) |
|---|---|---|
| Étapes, villes et lieux | 116, reliés par 117 liaisons | `alola-map.ts` (généré) |
| Étapes avec des sauvages | 89 | `alola-encounters.ts` (généré) |
| Dresseurs et combats d'épreuve | 278 | `alola-trainers.ts` (généré) |
| Trame | 39 étapes de quête, 12 lieux à étapes | `alola-story.ts` ; textes dans `packages/app/src/adventure/story/alola-text.ts` |

Socle ajouté, utile aux régions suivantes :
- combat sans dresseur (`kind: "trial"`) et hausses de stats au départ (`boosts`) ;
- mots propres à une région (`RegionStory.wording`) : « grande épreuve » pour « Arène », « tampon » pour « badge » ;
- palier d'obéissance donné par un drapeau, et niveau de départ propre à la région ;
- attaques, taux de capture et expérience de chaque forme jouable (`reference/adventure-forms.json`).

Sauvegardes d'essai : `alola-depart`, `alola-altheo`, `alola-pectorius`, `alola-kiawe`, `alola-alyxia`, `alola-guzma`,
`alola-danh`, `alola-paradis`, `alola-autel`, `alola-ligue`, `alola-maitre`.

## Niveaux de l'équipe face aux champions

Six parties au robot (trois starters, graines 1 et 2), toutes finies ; du Pokémon le plus bas au plus haut, une fois le
tampon gagné.

| Tampon | Équipe | Plus haut du champion |
|---|---|---|
| Mele-Mele | 12 à 19 | 15 (Pectorius) |
| Akala | 25 à 37 | 27 (Alyxia) |
| Ula-Ula | 31 à 57 | 39 (Danh) |
| Poni | 46 à 67 | 48 (Paulie) |
| Ligue | 66 à 84 | 58 (Prof. Euphorbe) |

Le Prof. Euphorbe est le mur : six défaites, dans cinq parties sur six. Le robot revient plus fort après entraînement.

## Espèces absentes du jeu

| Absente | Remplacée par |
|---|---|
| Argouste | Manglouton ; chez Althéo, le Dominant est Rattatac d'Alola |
| Piclairon | Picassaut ou Bazoucan |
| Lampignon évolué | Spododo |
| Queulorior, Gouroutan, Carapagos | rien |

Une employée de la Fondation, Leilani, sort faute d'équipe.

## Tranches de la trame

1. **Mele-Mele.** Tili, Althéo, Doudou au Jardin, Pectorius.
2. **Akala.** Dexio, Gladio, Néphie, Kiawe, Barbara, Apocyne, Alyxia, puis Zéroïd au Paradis Æther.
3. **Ula-Ula.** Guzma, Molène, Chrys, Margie, Kokohio, Lilie enlevée, Danh, l'assaut du Paradis Æther.
4. **Poni.** Paulie, la Flûte du Soleil, le Grand Canyon, l'autel, l'Ultra-Dimension.
5. **La Ligue et la suite.** Gladio, Tili, le Conseil des 4, Euphorbe, puis l'après-Ligue.

## Choix pris par défaut, à relire en recette

- **Version Soleil**, sans scène d'Ultra-Soleil.
- **L'aura ne relève que le Dominant**, premier de son équipe ; les hausses de chaque Pokémon d'Elsa-Mina dans
  l'Ultra-Dimension tombent.
- **Une épreuve rapporte l'expérience d'un combat sauvage** ; on n'y capture rien.
- **Obéissance** : niveau 20 au départ, puis 35, 50, 65 et 80 par tampon, 100 à la Ligue.
- **Le cristal** remis après une épreuve n'est ni montré ni nommé ; l'épreuve ouvre la route suivante.
- **Froussardine Dominant** n'a pas de forme Banc garantie.
- **Kiawe, Rue du Dôme Royal**, est un combat facultatif après le tampon d'Akala.
- **Les dresseurs du Grand Canyon** passent dans la file de l'épreuve.
- **Le pont des Ruines du Conflit** reste coupé jusqu'à la Ligue ; les tokos se capturent après elle.
- **Solgaleo se capture** à l'autel, au retour de l'Ultra-Dimension.
- **Les Ultra-Chimères et Necrozma** attendent la Ligue et le combat contre Anabel. PokeAPI les range avec les
  sauvages ordinaires : elles en sont retirées.
- **Les fossiles** se choisissent Route 8, sans passer par l'objet.
- **Évolutions** : Type:0 au niveau 50, Cosmog aux niveaux 43 et 53, Lucanon par Pierre Foudre, Rocabot en Lougaroc
  Diurne. Crabagarre, Sablaireau et Feunard d'Alola attendent une Pierre Glace.
- **Tritox n'évolue que femelle**, comme dans le jeu : le sexe est gardé dans la sauvegarde.
- **La carte** : le désert Haina et le volcan Wela sont ajoutés au relief réel.
- **Écartés** : Zygarde, les dresseurs de Malié et de la plage d'Ula-Ula, les utilisateurs d'Évoli, les dresseurs
  d'après-Ligue du Village Flottant, l'Arbre de Combat.

## Décisions à poser

1. **Comment la Méga-Évolution marche-t-elle en Aventure ?** Déjà ouverte au plan 330. Défaut : rien n'en parle en Alola.
2. **Faut-il montrer l'aura d'un Dominant autrement que par ses flèches de stats ?** Défaut : non.
