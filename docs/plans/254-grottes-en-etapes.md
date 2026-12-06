# Plan 254 : grottes et Forêt de Jade découpées en étapes

**Statut** : done (2026-12-06)

**Ouvert le** : 2026-12-06, suite du lot 2 du mode Aventure (`docs/aventure.md`, `decision-1232`, `decision-1246`)
**Bloque la release ?** : non (écran caché derrière `?aventure=1`)

## Écarts avec le plan

| Prévu | Livré |
|---|---|
| Grotte Sombre 2 salles, Grotte Taupiqueur 2 | 3 et 4, entrées comprises : au moins une salle entre les deux entrées (recette) |
| Étapes de route retirées sous les lieux | Rendues, sauf la 20-4 : les entrées comptent comme première et dernière salle |
| Entrées = `PlaceNode` avec « Explorer » | Entrées = salles (`SiteStepNode` avec `entrance`), menu d'une étape |
| Nom du lieu sous la première entrée | Placé lieu par lieu (`WORLD_MAP_SITE_LABEL`) |
| Red assombri dans le souterrain seulement | Assombri dès l'entrée d'une grotte |
| Vitesse sous terre inchangée (180) | Vitesse de marche (110) : Red courait dans les grottes |
| Style de lieu « île » | Retiré : les Îles Écume sont une grotte |

## Ce que tu verras à l'écran

- Le Mont Sélénite, la Grotte Sombre, la Route Victoire, les Îles Écume et la Grotte Taupiqueur ont une icône de
  grotte à chaque entrée, reliées par des pointillés ; salles entrées comprises : 3, 3, 3, 5 et 4. Le nom du lieu
  s'affiche une fois (sous chaque entrée pour la Grotte Taupiqueur, trop éloignées).
- La Forêt de Jade a une icône à chaque entrée, reliées par un sentier en tirets à rond vert ; 3 zones.
- Red marche sur les pointillés en restant visible, mais assombri dès l'entrée. Le cartouche dit « Mont Sélénite · salle 2 / 3 »
  (« Forêt de Jade · 2 / 3 » en forêt).
- Le menu d'une étape de grotte ou de forêt est celui d'une étape de route : Aller ici, puis « Chercher des
  Pokémon » grisé « Bientôt », entrées comprises : une entrée est la première ou la dernière salle.

## Arrêté (choix de l'humain du 2026-12-06)

- Seuls les lieux qu'on traverse ont des étapes. Les culs-de-sac (Caverne Azurée, Centrale, Tour Pokémon, Manoir,
  Parc Safari) restent un seul point avec « Explorer » grisé « Bientôt ».
- Une étape par étage, comme dans Let's Go : Mont Sélénite 3, Grotte Sombre 2, Route Victoire 3, Îles Écume 5,
  Grotte Taupiqueur 2, Forêt de Jade 3. La Grotte Taupiqueur et la Forêt de Jade n'ont qu'une zone dans le canon :
  leurs 2 et 3 étapes sont un choix de design (avis `game-designer` du 2026-12-06). Plus tard, chaque étape vaudra une salle, donc une carte de combat
  (`decision-1232`).
- Retours de recette du 2026-12-06 : pas de détour, chaque lieu tient en ligne droite (sauf la boucle des Îles
  Écume et le passage sous la baie de la Grotte Taupiqueur). Les entrées comptent pour la première et la dernière
  salle, ce qui rend leur place aux étapes de route ; seule la 20-4 reste retirée (dans l'île, entre les deux
  entrées). Au moins une salle entre les deux entrées : la Grotte Sombre passe à 3 salles, la Grotte Taupiqueur à 4
  (ses deux étapes de part et d'autre de la baie). Le nom d'un lieu traversé ne s'affiche qu'une fois. L'entrée nord de la Grotte Sombre est le croisement avec l'accès à la Centrale (à la place de l'étape
  10-1). La Forêt de Jade se distingue d'une route par une icône à chaque entrée, son sentier et son rond vert.
- Deux entrées par grotte (comme la Grotte Taupiqueur aujourd'hui) et pas de « Traverser ». Les événements posés
  sur une étape (Team Rocket, fossile) attendent le lot 6.

## Étapes

1. **Modèle, core** : une étape (`StepNode`) appartient soit à une route (son numéro), soit à un lieu (sa clé de
   nom, son rang, le nombre d'étapes). Une liaison souterraine reste `WorldMapEdgeKind.Tunnel`. Critère : tests du
   core verts. Bourg Palette → Azuria passe par les 3 étapes du Mont Sélénite, Argenta → Bourg Palette par les 3 de
   la Forêt de Jade, et chaque nœud reste joignable depuis Bourg Palette.
2. **Données** : `scripts/build-world-map.ts` découpe chaque lieu traversant. Pour une grotte, deux entrées
   (`PlaceNode` de même nom, branchées chacune sur sa route ou sur l'eau pour les Îles Écume), puis des étapes en
   souterrain entre elles, avec un tracé coudé placé à la main comme `ELBOWS`. Pour la forêt, des étapes sur la
   Route 2 à l'intérieur de la forêt, et le nœud de la forêt garde son icône. Régénérer `kanto-map.ts`. Critère :
   test de données. Chaque lieu traversant a le nombre d'étapes arrêté, aucun segment n'est oblique (test
   existant), chaque étape est posée sur la terre (celles de la Grotte Taupiqueur de part et d'autre de la baie, sous
   laquelle passe son tracé ; celles des Îles Écume sur les îles). Il faut aussi relire une capture de la carte à l'échelle du jeu
   autour de chaque grotte.
3. **Rendu** : `world-map-renderer.ts` dessine Red assombri sur une liaison souterraine ou dans une salle de grotte, entrées comprises (il
   est invisible aujourd'hui), et les ronds des étapes de grotte sur les pointillés. Si la passe multi-entrée le
   demande, le curseur clavier ou manette saute d'étape en étape dans une grotte. Critère : `typecheck` vert, plus
   une capture de chaque grotte relue à l'échelle du jeu.
4. **Textes et menu** : `world-map-labels.ts` donne le nom du lieu, puis « salle N / M » pour une grotte et
   « N / M » pour la forêt, dans le cartouche et le menu. Le menu d'une étape de lieu reprend celui d'une étape
   de route, et « Explorer » quitte les entrées des lieux traversants. Clés dans `fr.ts`, `en.ts`, `es.ts` et
   `types.ts`. Critère : tests de parité i18n verts, aucun débordement en espagnol à 568 × 320.
5. `/simplify`. Critère : `typecheck` vert, tests du core verts.

## Hors périmètre

- Rencontres et combats depuis une étape (lot 3), événements sur une étape et verrous (lot 6).
- Taupiqueur ou autres Pokémon décoratifs aux nouvelles entrées.
- Tests e2e de la carte : reportés à une version jouable (choix de l'humain).
