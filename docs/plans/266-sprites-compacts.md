# Plan 266 : JSON d'atlas compacté dans sprites.bin

**Statut** : recetté (validé le 2026-12-09, intégration dans main par l'orchestrateur)

**Ouvert le** : 2026-12-09, à la demande de l'orchestrateur, sans décision de Michaël : ni le format ni le
rendu ne changent.
**Bloque la release ?** : non. Worktree `sprites-compacts` créé depuis `main` pour partir avec la release 2G.
**Hors périmètre** : WebP ou tout autre changement de format (décision de Michaël).

## Ce que tu verras à l'écran

Rien de changé : mêmes sprites, mêmes animations. Le téléchargement du splash est plus léger.

## Changement

`scripts/pack-sprites.ts` réécrit chaque `atlas.json` de Pokémon sans indentation
(`JSON.stringify(JSON.parse(...))`) au lieu de copier les octets bruts. Les atlas de dresseurs l'étaient déjà.

Le chargeur (`packages/view-core/src/sprite-bundle.ts`, `getAtlasJson`) découpe la plage donnée par le
manifeste puis fait un `JSON.parse` ; `scripts/pack-world-map.ts` lit de la même façon. Rien ne dépend de la
taille des octets : les plages sont relues dans le manifeste, régénéré par le même script.

## Mesures

| | `sprites.bin` |
|---|---|
| Avant (main, 252 espèces + 14 dresseurs) | 63 354 679 octets (60,4 Mo) |
| Après | 42 724 891 octets (40,7 Mo), −32,6 % |

Vérifié par script : les 266 atlas ont le même PNG octet pour octet et le même JSON une fois parsé ; le reste
du manifeste est identique. Navigateur sans fenêtre, son coupé, sandbox Florizarre contre Dracaufeu : combat
affiché avec ses sprites, 4 captures successives de la zone des sprites toutes différentes (animation),
aucune erreur console.

## À recetter

Cahier de ce soir : 3 scénarios, commandes vérifiées par script. Port du worktree : 5196.

- R1. Gen 1 : `pnpm dev:sandbox '{"pokemon":"venusaur","moves":["scratch"],"dummyPokemon":"charizard"}'` : les deux
  sprites s'affichent et s'animent comme avant (attente, marche, attaque).
- R2. Gen 2 : `pnpm dev:sandbox '{"pokemon":"typhlosion","moves":["flamethrower"],"dummyPokemon":"feraligatr"}'` :
  même chose, et l'attaque joue son animation.
- R3. `pnpm dev`, outils de développement du navigateur, onglet Réseau : `sprites.bin` pèse 40,7 Mo
  (60,4 Mo sur main) et le splash passe au menu sans erreur console.

## À valider par Michaël

Questions fermées, chacune avec son défaut : répondre « ok » les prend toutes.

1. Intégrer `sprites-compacts` dans main avant la release 2G ? Défaut : oui, ni le format ni le rendu ne
   changent et le téléchargement baisse de 19,7 Mo.
2. Après cette intégration, chaque branche de génération rebasée régénère `sprites.bin` par
   `pnpm pack-sprites` (conflit binaire attendu, jamais résolu à la main) ? Défaut : oui, le paquet se
   reconstruit à l'identique depuis `assets-src`.
3. Ouvrir un plan à part pour passer les atlas PNG en WebP ? Défaut : non ce soir ; c'est un changement de
   format, à choisir au prochain `/next`.

## Recette du 2026-12-09

R1, R2 et R3 validés par Michaël. Questions : 1 oui (intégration avant la release), 2 oui (`pnpm pack-sprites`
au rebase des générations), 3 non ce soir (WebP au prochain `/next`).

## Fait

- Script modifié, paquet régénéré, `/ci-gate fast` vert.
