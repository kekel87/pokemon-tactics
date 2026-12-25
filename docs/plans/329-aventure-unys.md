# Plan 329 : Aventure, Unys en solo

**Statut : tranche 1 jouable, de Renouet au badge Basique ; tranches 2 à 5 à écrire** · Branche `aventure-unys`, partie de `revue-aventure`, facile à jeter · Suite des plans 326 et
328, même méthode et même socle · Décisions relues : `decision-1212`, `1217`, `1222`, `1228`, `1234`,
`journal-iterations-carte-du-monde`, `question-ouverte-carte-souterrains-vol-bicyclette-etapes`.

## Ce que tu verras à l'écran

- « Nouvelle partie » propose Unys : la Professeure Keteleeria donne Vipélierre, Gruikui ou Moustillon, et tu pars de
  Renouet avec Bianca et Tcheren.
- La carte d'Unys a le style des quatre autres, zoomée sur New York : Volucité en grande ville, de vraies montagnes au
  nord-ouest, le Désert Délassant en sable.
- Une partie qui a gagné une Ligue peut partir pour Unys, et revenir.
- L'histoire est celle de Pokémon Noir, tranche par tranche (plus bas).

## Sources

| Source | Version | Sert à |
|---|---|---|
| Bulbapedia (API MediaWiki) | relevé du 2026-12-25 | dresseurs, équipes, primes, dans l'ordre des pages ; noms espagnols |
| PokeAPI (CSV) | relevé du 2026-12-25 | rencontres de Noir (version 17), évolutions, noms français des lieux |
| Poképédia (API MediaWiki) | relevé du 2026-12-25 | noms français des personnages, des badges et des classes de dresseurs (une page par classe) ; noms espagnols des lieux, par les liens entre langues |
| Esquisse P07c (hors git) | 2026-11-10 | côte de la carte |
| Terrarium (AWS Open Data) | zoom 9 | altitude |
| MODIS, classes IGBP (NASA GIBS) | 2022 | où poussent les arbres |

**La décompilation `squiddonaut/pokeblack` est écartée** (commit `67d91a78`) : son code est de l'assembleur, et ses
données sont des fichiers binaires extraits de la ROM (`files/`), que nous ne prenons pas.

`pnpm fetch-unova-sources --out <dossier>` relève les pages, `pnpm build-unova-data --sources <dossier>` écrit les
sauvages et les dresseurs. Bulbapedia refuse les demandes page par page : le script passe par son API, vingt pages par
appel.

**Trous des sources** : la place exacte des dresseurs (l'ordre des pages en tient lieu) ; les dresseurs de la Route
Victoire, absents de sa page.

**Noir ou Blanc** : Noir est la base. Blanc change des sauvages, donne Zekrom au joueur et Reshiram à N, remplace la
Ville Noire par la Forêt Blanche, et Watson par Iris à l'Arène de Janusia.

## La carte

Le prototype P10 s'arrête au Japon. `pnpm build-unova-terrain` peint les deux calques qui manquent avec les règles du
P10 (`world-map-relief.ts`), puis `build-world-map` et `pack-world-map` travaillent comme ailleurs. Aucune image
générée : la côte vient de l'esquisse, l'altitude et les forêts de mesures réelles. New York n'a ni désert ni haute
montagne au nord de Janusia : le Désert Délassant et la montagne de la Route Victoire sont peints à leur place du jeu.

106 étapes, villes et lieux, 106 liaisons (`unova-map.ts`). Les villes et les routes sont posées à la main dans
`world-map-unova.ts`.

## Ce qui est écrit

| Donnée | Nombre | Fichier (`packages/data/src/adventure/`) |
|---|---|---|
| Étapes, villes et lieux de la carte | 106, reliés par 106 liaisons | `unova-map.ts` (généré) |
| Étapes avec des sauvages | 90 | `unova-encounters.ts` (généré) |
| Dresseurs | 345, dont 10 Champions, 6 de la Ligue et les combats de Bianca, Tcheren et N de la tranche 1 | `unova-trainers.ts` (généré) |

## La trame de la tranche 1

`unova-story.ts` et `unova-text.ts` (français, anglais, espagnol). Le socle commun a gagné, pour toutes les régions :

- `otherRivals` : des rivaux en plus du premier, reconnus à leur classe. Bianca dépend du starter, N est le même pour
  tous. Un rival que le combat d'un autre fait venir s'avance aussitôt ; après une visite,
  seulement si elle porte `rivalStepsIn`.
- `leaderAgainst` : le champion que désigne le starter. Les trois d'Ogoesse donnent le même badge (`badgesOf` compte
  chaque badge une fois).
- `deck` sur une liaison : la partie de la route que porte le pont.

Les étapes de route portent le préfixe `unova-` : la numérotation d'Unys repart de 1, comme celle de Kanto.

Sauvegardes d'essai : `unova-depart`, `unova-ogoesse`, `unova-vestiges`, `unova-aloe`.

## Pour la tranche 2

1. Le verrou entre `pinwheel-forest-east` et `pinwheel-forest-2` ferme la suite ; `UnovaFlag.StoryContinues` n'est donné
   par rien. Le remplacer par la vraie condition, et réduire `neverOpened` dans `unova-region.test.ts`.
2. Les lieux à étapes de la suite existent déjà, avec des textes courts à étoffer (`unova.site.plasma`,
   `unova.reward.plasma`) et sans verrou.
3. Ajouter les combats de Bianca, Tcheren et N à `STORY_TRAINERS`, les légendaires, les Boutiques de ville et les
   répliques des champions.
4. Les portraits de tous les champions, du Conseil des 4, de N et de Ghetis sont déjà dans la planche.

## Treize espèces absentes du jeu

Sans fiche jouable ni sprite, elles laissent leur place, dans `build-unova-data.ts` : au stade présent le plus proche de
leur lignée ; à égale distance, à l'évolution dès son niveau, au stade d'avant en dessous. Sans lignée présente, l'espèce
sort des sauvages et de l'équipe du dresseur ; un dresseur à l'équipe vide est écarté. Une lignée à qui il manque le
stade du milieu évolue d'un coup, au niveau du dernier stade. Quand l'espèce arrive dans le jeu, relancer le
constructeur suffit ; `unova-evolutions.ts` est à reprendre à la main.

| Absente | Remplacée par |
|---|---|
| Colombeau | Poichigeon, ou Déflaisan dès le niveau 32 |
| Crabaraque | Crabicoque |
| Gaulet | Trompignon |
| Viskuse | Moyade |
| Escargaume | Limaspeed |
| Flamoutan | Flamajou |
| Flotoutan | Flotajou |
| Zébibron, Zéblitz, Judokrak, Frison, Carapagos, Mégapagos | rien |

Sept dresseurs sortent, faute d'équipe : l'Élève Al (Route 3), le Randonneur Waylon (Route 4), le Musicien Preston
(Route 5), les Richards Cody et Rolan (Arène de Méanville), la Combattante Sharon (Mont Foré), le Motard Morgann (Pont
Tubulaire). Inezia se bat sans son Zéblitz.

## Tranches

1. **De Renouet au badge Basique.** Carte et données de toute la région ; Bianca et Tcheren, Pokédex, N à Arabelle,
   Ogoesse et ses trois champions, Vestiges du Rêve, Veine Souterraine, Maillard et Aloé.
2. **Jusqu'au badge Volt.** Forêt d'Empoigne, Volucité et Artie, Désert Délassant, Méanville et Inezia.
3. **Jusqu'au badge Jet.** Port Yoneuve et Bardane, Hangar Frigorifique, Grotte Électrolithe, Parsemille et Carolina.
4. **Jusqu'au badge Mythe.** Mont Foré, Flocombe et Zhu, Tour Dragospire, Château Enfoui, Janusia et Watson.
5. **La Ligue et la suite.** Route Victoire, Conseil des 4, Palais de N, Reshiram, Ghetis ; puis l'est, Goyah.

Chaque tranche se vérifie au robot, graines 1 et 2, trois starters ; les quatre autres régions rendent le même rapport.

## Choix pris par défaut, à relire en recette

- **Les Poké Balls viennent au labo**, avec le Pokédex ; dans le jeu, la Professeure les donne sur la Route 1.
- **Le singe des Vestiges du Rêve est facultatif** et dépend du starter.
- **La Veine Souterraine ne ferme rien** : aucune source lue ne dit que la route de Maillard attend sa fin.
- **Ville Noire passe à deux tours**, pour que Volucité domine.
- **L'obéissance** monte de dix niveaux par badge, comme dans Noir et Blanc.
- **Noms espagnols** : ceux d'Espagne quand l'Amérique latine en a un autre.
- **La carte suit les trois pistes laissées sans réponse** sur Unys : Volucité en vraie ville, les ponts, plus de relief.
- **L'altitude réelle est exagérée** ×2,4, car les collines de New York sont basses à cette échelle.
- **Pas de saisons** : les lieux et les sauvages sont ceux que toutes les saisons partagent, à parts égales.
- **Les places de la carte** : Vaguelone et Ville Noire glissent un peu pour des routes en angles droits ; l'îlot du
  Labo P2 est ajouté, l'esquisse ne l'avait pas.
- **Écartés** : les dresseurs qui changent chaque jour (Méanville, Vaguelone, Ville Noire), la Maison des Combats, trois
  combats après un échange, le sous-sol des Vestiges du Rêve et celui de la Veine Souterraine, une éleveuse derrière l'eau
  de la Route 3, deux sbires d'après la Ligue.
