# Plan 267 : sprites par génération, en WebP

**Statut** : à recetter (codé, vérifié au navigateur par Claude, commit WIP local)

**Ouvert le** : 2026-12-10, à la demande de l'orchestrateur, chantier validé par Michaël.
**Bloque la release ?** : oui pour la 5G : à partir d'elle, `sprites.bin` dépasse 100 Mio, la limite par
fichier de GitHub. Worktree `sprites-par-generation` créé depuis `main` 8270ad29 (4G intégrée).
**Hors périmètre** : WebP avec perte (mesuré : trois fois plus gros, couleurs qui bavent), dépendance nouvelle.

## Ce que tu verras à l'écran

Les mêmes sprites, au pixel près. L'écran de démarrage finit bien plus vite : il ne télécharge plus que le
mannequin et les dresseurs. Au lancement d'un combat, le voile de chargement télécharge en plus les seules
générations des Pokémon en jeu (Kanto et Sinnoh pour un Dracaufeu contre un Carchacrok), une fois par
session. Un changement de forme vers une génération pas encore chargée garde l'ancien sprite le temps du
téléchargement, puis bascule ; jamais de sprite manquant. En pratique une forme est toujours rangée avec
son espèce (Giratina Originelle, Arceus Feu, Ceriflor Solaire : Gen 4), ce cas ne sert donc qu'en garde.

## Mesure de départ

Mesure du 2026-12-10 (`/tmp/.../sprites-mesure/09-aggregate.out`, chiffres en Mio) : le JSON des atlas
pèse autant que les PNG, et le jeu n'en lit que `frame` et `meta`.

| | 4G (main) | 5G | 9G |
|---|---|---|---|
| Actuel, un fichier | 83,3 | 104,2 | 155,8 |
| Par génération, WebP sans perte, JSON élagué et gzippé | environ 18 | 23,0 | 34,5 |

## Changement

1. `scripts/pack-sprites.ts` écrit `sprites-base.bin` (mannequin `dummy` et dresseurs, toujours chargé)
   et un `sprites-gen-<n>.bin` par génération (numéro de Pokédex de `sprite-config.json`, les formes
   suivent leur espèce). Chaque fichier : les atlas en WebP sans perte (sharp, q100, effort 4) bout à
   bout, puis un seul bloc gzip qui contient le JSON élagué de tous ses atlas (`frame` et `meta`). Manifeste
   v3 : `files` (plage du bloc JSON par fichier), `atlas[id] = { file, image }`.
2. `packages/view-core/src/sprite-bundle.ts` : `loadSpriteBundle` charge le manifeste et le fichier de base
   (splash) ; `loadSprites(ids)` charge les fichiers manquants, une fois chacun (promesse partagée),
   décompresse le bloc JSON par `DecompressionStream("gzip")` et le parse. `getResolvedAtlas` reste
   synchrone et exige le fichier chargé. Blob en `image/webp`.
3. `sprite-preload.ts` attend `loadSprites` des combattants ; `combat-scene.ts` (`setSpecies`) charge
   puis bascule, en ignorant une demande dépassée par une plus récente ; l'atelier des capacités charge
   tout.
4. `directional-billboard.ts` : `forcedExtension: ".webp"`. `SplashScreen.ts` : progression du seul
   fichier de base. `pack-world-map.ts` lit le nouveau paquet. e2e du splash : route sur `sprites-base.bin`.

## Compatibilité navigateurs

WebP sans perte : Safari 14 et plus (Chrome et Firefox depuis longtemps). `DecompressionStream` : Chrome 80,
Firefox 113, Safari 16.4. En dessous, l'écran de démarrage le dit au lieu de lancer le jeu (demande de
Michaël, 2026-12-10) : `packages/app/src/platform/browser-support.ts` vérifie WebGL, le WebP sans perte et
`DecompressionStream`, et le splash affiche « Votre navigateur est trop ancien… » avec les versions
minimales. Vérifié en retirant `DecompressionStream` : message affiché, aucun sprite téléchargé.

Chaque point d'entrée qui pose des Pokémon charge leurs générations avant : combat (configuration, reprise,
replay, plateau de démo `?combat=1`), bac à sable, atelier des capacités. `getResolvedAtlas` lève si on
l'oublie, au lieu d'afficher un sprite vide. Écarté à la relecture : charger dans `addPokemon` lui-même
(handle rendu tout de suite, billboard posé plus tard), plus profond mais qui change le contrat du port de
rendu ; à rouvrir si un nouvel écran pose des Pokémon.

## Fichiers livrés

Mesuré le 2026-12-10 sur la 4G (516 sprites, 14 dresseurs) :

| Fichier | Octets | Contenu |
|---|---|---|
| `sprites-base.bin` | 826 358 | Mannequin (aussi le Clonage) et 14 dresseurs |
| `sprites-gen-1.bin` | 5 021 377 | 151 atlas, Kanto |
| `sprites-gen-2.bin` | 3 344 201 | 100 atlas, Johto |
| `sprites-gen-3.bin` | 4 680 631 | 138 atlas, Hoenn (formes de Morphéo comprises) |
| `sprites-gen-4.bin` | 5 098 500 | 126 atlas, Sinnoh (formes comprises) |
| `sprites-manifest.json` | 537 771 (formaté Biome, comme avant) | |

Total sprites : 18,1 Mo contre 87,4 Mo pour l'ancien `sprites.bin` (4G avec formes). Build livré
(`packages/app/dist`) : **162 fichiers**, 167 attendus avec les 9 générations, loin de la limite d'itch (1000).

Réseau mesuré (Chromium, onglet Réseau) : démarrage = manifeste + base + portraits + icônes d'objets
(1,8 Mio) ; Dracaufeu contre Carchacrok ajoute Gen 1 (4,79 Mio) et Gen 4 (4,86 Mio) ; Giratina seul contre
le mannequin, Gen 4 seule ; l'Aventure (carte du monde) ne charge aucune génération.

Les pièces PMD de la carte du monde (`pnpm pack-world-map`, qui lit désormais le nouveau paquet) sont
identiques au pixel près ; la carte commitée n'a pas changé.

## Vérifié par Claude au navigateur (2026-12-10)

Chromium sans fenêtre, son coupé, pages fermées : démarrage sans erreur ; Dracaufeu contre Carchacrok
(Gen 1 + Gen 4) ; Giratina + Orbe Platiné en Forme Originelle ; Arceus + Plaque Flamme en type Feu contre
Pikachu ; Aventure jusqu'à la carte du monde. Aucune erreur en console.

## Cahier de recette

1. Démarrage : le splash passe vite ; le menu s'affiche. `pnpm dev`, puis l'URL du worktree.
2. Combat Gen 1 contre Gen 4 : Dracaufeu contre Carchacrok, sprites animés, attaques jouées.
   `pnpm dev:sandbox '{"pokemon":"charizard","moves":["flamethrower"],"dummyPokemon":"garchomp"}'`
3. Formes : Giratina + Orbe Platiné (Forme Originelle), Arceus + Plaque Flamme (Feu), Ceriflor au soleil.
   `pnpm dev:sandbox '{"pokemon":"giratina","heldItem":"griseous-orb","moves":["shadow-force"],"dummyPokemon":"arceus","dummyHeldItem":"flame-plate"}'`
4. Partie normale depuis le menu (équipes mêlant plusieurs générations) : le voile de chargement attend les
   sprites, aucun Pokémon invisible au placement.
5. Atelier des capacités et Aventure : ouverture sans erreur.

## À valider

1. Les octets de chaque génération chargée restent en mémoire pour la session (environ 5 Mo chacune).
   Défaut : garder, c'est ce qui rend la lecture des atlas synchrone ; à revoir si le mobile souffre.
