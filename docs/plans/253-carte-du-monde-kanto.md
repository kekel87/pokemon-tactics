# Plan 253 : carte du monde de Kanto dans le jeu

**Statut** : done

**Ouvert le** : 2026-12-01, lot 2 du mode Aventure (`docs/aventure.md`), corrections de la P10 comprises
(la P11 n'est pas faite à part, arbitrage de l'humain du 2026-12-01)
**Bloque la release ?** : non (écran caché derrière `?aventure=1`)

| Écart au plan | Raison |
|---|---|
| Paquet `world-map.png` + `world-map.json` (atlas), pas `world-map.bin` | Une image et un manifeste suffisent : 67 Ko, chargés à l'ouverture de la carte |
| Coutures du calque de terre noyées sous une brume en bordure du cadre | Pillow absent du Python 3.15 du fixe : les outils P10 ne tournent pas ; la brume reprend l'idée « vraie terre sous les nuages » |
| Nuages dessinés par script, pas par `image-locale` | Pixel art plus net et cohérent avec les icônes ; planche relue avant recette |
| Liaison « accès par l'eau » fusionnée dans le Surf ; carte en module TypeScript généré, chargé à la demande | `/simplify` : même règle partout, validation par le typecheck au lieu d'un validateur à l'exécution |
| Noms des lieux de Let's Go (Grotte Sombre, Centrale abandonnée, Monte Moon en espagnol) | Le remake le plus récent de Kanto, une seule source pour les trois langues |

## Ce que tu verras à l'écran

- Avec `?aventure=1`, « Nouvelle aventure » ouvre la carte de Kanto, agrandie ×2 et sans bord visible : Red à
  Bourg Palette, villes et lieux dessinés en permanence au-dessus des routes, toutes en angles droits.
- Clic sur une étape, une ville ou un lieu (icône ou nom) : Red y va par le plus court chemin ; le cartouche en haut
  à gauche dit où il est (« Route 2 · vers Argenta ») ; clic droit, appui long ou X : menu de l'endroit, Aller ici
  et le reste grisé « Bientôt » (Centre Pokémon, Boutique, Explorer, chercher des Pokémon, Pêcher).
- Carte vivante : nuages variés qui s'effacent au-dessus de Red, oiseaux et Papilusion en vol, Nosferapti la nuit,
  Taupiqueur aux entrées de la Grotte Taupiqueur, Magicarpe qui saute, l'Océane à Carmin sur Mer, le volcan de
  Cramois'Île qui fume, cycle jour / soir / nuit avec halos et fenêtres allumées.
- Pareil au clavier, à la manette et au tactile, en français, anglais et espagnol ; Retour ramène à l'écran Aventure.

## Arrêté

- Carte plate 2D (`decision-1217`) : canvas 2D dans un écran DOM de l'app, comme la P10 ; pas de scène Babylon.
- Kanto seul : les calques sont recadrés sur Kanto et la mer qui l'entoure. Johto, les Îles Sevii et le reste de
  la zone Japon restent hors du cadre (lot 7).
- Icônes de villes redessinées dans ce lot ; règles de déplacement dans `packages/core/src/adventure/` ; contrôles
  hors souris par destination désignée, jamais de déplacement direct de Red (arbitrages du 2026-12-01).
- Ni train ni bateau dans Kanto : ils mènent à Johto et aux Îles Sevii, hors lot ; pas de choix de transport.
- Surf ouvert dans ce lot, mais chaque liaison porte sa condition (`unlock` : `start`, `surf`…) dans les données ;
  le verrou du Surf (CS Surf et badge) se branche au lot 6, rappelé dans `docs/aventure.md`. Souterrains
  retirés en recette (pas de Pokémon, seulement des objets). Arbitrages du 2026-12-01.
- Pas de sauvegarde (lot 3) : chaque « Nouvelle aventure » repart de Bourg Palette.
- Assets (`decision-1222`) : les calques et sprites sortent des sources hors git de la P10
  (`assets-src/references/aventure/poc-carte/iterations/p10-kanto/`) ; seul le paquet `world-map.bin` est commité,
  comme `sprites.bin`.

## Étapes

1. **Données de Kanto** : script à créer `scripts/build-world-map.ts` qui extrait de `japon.json` (P10) les nœuds et arêtes
   de Kanto, en ids kebab-case stables (`bourg-palette`, `route-1-2`), coordonnées ramenées au cadre, et écrit
   le module généré `packages/data/src/adventure/kanto-map.ts`, chargé à la demande par `loadKantoWorldMap` (nœuds, arêtes avec leur `unlock`, arbres) ; les arêtes qui sortent
   de Kanto (Train Magnétique, Aquaria, Flèche des Mers) ne sont pas portées. Noms des lieux en
   `packages/data/src/i18n/locations.{fr,en,es}.json` : FR depuis la P10, EN depuis pokefirered, ES par
   `data-miner` (PokeAPI). Critère : le graphe garde les nœuds et liaisons de Kanto de la P10 (97 et 101 sans les Souterrains), contrôle
   scripté ; les trois langues couvrent chaque nœud nommé.
2. **Règles de déplacement, pures** : `packages/core/src/adventure/` (graphe, plus court chemin filtré par
   transport, options de trajet avec durée, coût par type d'arête, repris de la P10), exporté par l'API du core.
   Critère : tests du core verts (Bourg Palette → Argenta traverse la Forêt de Jade ; Bourg Palette → Cramois'Île
   passe par le Surf de la Route 21 ; un filtre `unlock` sans `surf` rend Cramois'Île injoignable ; chaque nœud est
   joignable depuis Bourg Palette).
3. **Corrections d'assets, avant empaquetage** : sapin et sapin enneigé complets (couronne jusqu'au tronc,
   vérifiés à ×8), 4 à 6 formes de nuages plus transparentes (skill `image-locale` à partir des nuages P10),
   couture droite région / vraie terre vérifiée sur le cadre Kanto et fondue si elle s'y voit. Icônes de villes
   redessinées : 3 ou 4 tailles selon la ville, minimalistes, fond transparent, sans losange, bâtiments seuls
   (Centre Pokémon rouge, Boutique au toit bleu, bâtiment emblématique quand la ville en a un : Tour Pokémon de
   Lavanville, labo du Prof. Chen, Sylphe SARL…), 2 ou 3 bâtiments pour un bourg, assez petites pour qu'on voie le
   chemin au travers, même finesse de pixel que les ronds de destination. Critère : planche de contrôle à ×4
   (icônes, arbres, nuages) relue par Claude avant de la montrer ; elle ouvre la recette.
4. **Paquet** : script à créer `scripts/pack-world-map.ts` → `packages/app/public/assets/world-map/world-map.bin` + manifeste
   (calques recadrés, atlas des arbres, nuages, oiseaux, Red et Surf, bateaux), chargé à l'ouverture de la carte,
   pas au démarrage. Critère : le paquet se recharge depuis les sources hors git en une commande ; taille notée.
5. **Écran `world-map`** : `ScreenId`, transitions `adventure ↔ world-map`, hors `RESTORABLE_SCREENS` (même raison
   que le plan 251) ; « Nouvelle aventure » activé. Rendu dans `packages/app/src/adventure/world-map/` (caméra,
   zooms ×1 à ×4, calques, Red, étapes, survol, effets), panneau et menu d'actions en DOM. Effets repris de la P10
   avec les corrections : Red dessiné après les icônes de ville ; icônes de ville au survol seulement ; oiseaux
   en coordonnées de carte ; nuage transparent quand Red est dessous ; deux espèces volantes de plus, tirées des
   sprites PMD déjà empaquetés. Critère : `typecheck` vert, 55 i/s ou plus mesurés au zoom ×2.
6. **Saisie** : souris comme la P10 ; tactile : toucher une destination, appui long = menu d'actions, glisser =
   caméra, pincer = zoom ; manette et clavier : un curseur qui saute au voisin du graphe le plus proche en angle de
   la direction poussée (cône de 45° de chaque côté, départage par distance, rien si le cône est vide), caméra
   recentrée et nom du lieu visé avec la durée du trajet affichés à chaque saut, Valider = y aller, bouton d'actions = menu, stick droit = caméra, gâchettes = zoom, Retour = écran
   Aventure. Le tout par `LogicalAction`, légende de contrôles comprise. Critère : passe multi-entrée mesurée ;
   test scripté : chacun des 97 lieux est atteignable au curseur depuis Bourg Palette.
7. **Textes** : panneau, menu d'actions, transports, « Bientôt », légende, en `fr.ts`, `en.ts`, `es.ts`,
   `types.ts`. Critère : tests de parité i18n verts, aucun débordement en espagnol à 568 × 320.
8. `/simplify`. Critère : `typecheck` vert, tests du core verts.

## Hors périmètre

- Rencontres, combats depuis la carte, sauvegarde : lot 3. Routes bloquées et verrou du Surf : lot 6.
- Johto, Îles Sevii, autres régions ; trajets entre régions.
- Tests e2e de l'écran : au menu, par `test-writer`.
