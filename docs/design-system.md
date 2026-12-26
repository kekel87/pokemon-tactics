# Design System — Pokemon Tactics

> Palette de couleurs, conventions visuelles et guide de brand.
> Source de vérité : `packages/renderer/src/constants.ts` pour les valeurs centralisées.

---

## Direction artistique

### Vision

Le jeu fusionne l'univers Pokemon avec le gameplay de Final Fantasy Tactics Advance. L'objectif visuel est un rendu **pixel art lisible sur fond sombre**, inspiré des tactical RPGs GBA/DS, pas du style HD-2D (cet objectif reste futur). L'interface est minimaliste, fonctionnelle, pensée pour laisser la grille de combat au centre de l'attention.

### Ambiance générale

- **Dark mode intégral** : fond bleu nuit profond (`#1a1a2e`), panneaux UI quasi-noirs avec une teinte bleu-violet (`#111122`). Aucune surface claire. Le contraste vient des sprites colorés et des accents.
- **Esthétique "terminal de combat"** : police monospace exclusive, panneaux rectangulaires avec coins arrondis subtils (4-6px), bordures fines blanches semi-transparentes. L'UI rappelle un HUD militaire ou un overlay de données sur le champ de bataille.
- **Sprites pixel art PMDCollab** : sprites Pokemon Mystery Dungeon (Idle/Walk/Attack/Hurt/Faint), rendu via zoom caméra (plus de `POKEMON_SPRITE_SCALE` hardcodé depuis plan 044), filtre NEAREST appliqué manuellement. Portraits carrés dans les panneaux (filtre LINEAR). Les sprites sont le seul élément visuellement "chaud" du jeu — tout le reste est sobre.

### Structure des écrans

**Menu principal** : centré verticalement, titre doré "POKEMON TACTICS" en gros, boutons empilés en bleu acier, version en bas-gauche, toggle langue en bas-droite. Minimaliste.

**Sélection d'équipe** : grille centrale de portraits Pokemon (5x4+), deux colonnes d'équipe dynamiques (les encadrés s'empilent verticalement, couleur issue de `TEAM_COLORS`), sélecteur de nombre d'équipes + bouton "Remplir IA" dans la bottom bar. Les portraits sélectionnés ont un liseré coloré par équipe. Layout compact (lignes) pour 6+ équipes.

**Combat (écran principal)** : la grille isométrique occupe le centre. L'UI se répartit en périphérie :
- **Haut-gauche** : timeline des tours (colonne verticale de portraits, actif en haut avec bordure dorée, séparateur entre rounds)
- **Haut-centre** : info de tour ("Round X — Joueur Y — Pokemon")
- **Bas-gauche** : info panel du Pokemon sélectionné/survolé (portrait, nom, niveau, barre HP, badges de stats)
- **Droite** : menu d'actions (Déplacement/Attaque/Attendre) + sous-menu attaques avec tooltips
- **Haut-droite** : battle log (pliable, historique des actions)

**Sandbox** : même layout que le combat, avec un panel de config en haut-droite et une carte 6x6 réduite.

**Victoire** : overlay semi-transparent noir sur la scène de combat, texte doré "Player X wins!" centré, bouton vert "Restart".

### Mode pixel art

Le rendu Babylon applique le filtre `NEAREST` sur les textures pixel art (tileset terrain 3D, sprites Pokemon billboards) pour préserver des pixels nets sans affecter le rendu du texte.

`pixelArt: true` a été **écarté** : il applique NEAREST à toutes les textures, y compris les textures de texte (BitmapText), ce qui les rend flous — décision #220.

Les **portraits** restent en filtre `LINEAR` par défaut (haute résolution, pas de filtre NEAREST). Les appels `applyPortraitFilters()` ont été supprimés — inutiles sans `pixelArt: true`.

### Grille isométrique

La grille est le coeur visuel du jeu. Projection isométrique classique (losanges 32×16px world-space, rendu par zoom caméra). Tiles texturées via un tileset custom généré à partir des textures Pokemon Mystery Dungeon (même source que les sprites, plan 050), filtre NEAREST appliqué manuellement via `setFilter(NEAREST)` dans `BattleScene`. La grille flotte sur le fond sombre, ce qui crée naturellement une scène de "plateau de jeu".

**Dénivelés (plan 046)** : `gridToScreen(x, y, height)` décale le point de rendu vers le haut selon `TILE_ELEVATION_STEP`. Les tiles surélevées ont une depth ajustée (`DEPTH_GRID_TILES + y - height * 0.1`) pour le tri de profondeur correct. Les sprites Pokemon sont également décalés verticalement par la hauteur de leur tile.

Les overlays de grille utilisent des couleurs semi-transparentes superposées aux tiles :
- **Bleu** = allié, possibilité, buff (déplacement, zone de buff)
- **Rouge** = danger, attaque, dégâts (zone d'attaque, confirmation)
- **Orange** = menace ennemie (portée de déplacement ennemi au hover)
- **Jaune** = focus et curseur. ⚠️ **Plus « sélection active » sur un contrôle focalisable** (décision
  #836, 2026-08-25) : l'anneau de focus est jaune ET tracé à l'intérieur de l'élément, donc sur un
  contrôle rempli de jaune il devenait invisible — « on perd où on est ». Sur tout contrôle qui peut
  prendre le focus (segments, chips de filtre, onglets, cartes de slot, lignes de liste), l'état
  **sélectionné** se peint au **bleu des boutons** (`--color-btn-bg` / `--color-btn-border`), comme
  `map-select.css` le faisait déjà pour la carte choisie. Le jaune reste l'accent partout où le focus
  n'existe pas : curseur de tuile, surbrillances au sol, titres, timeline CT.

### Langage couleur sémantique

Le jeu utilise une sémantique de couleur cohérente dans tous les contextes (grille, texte, badges, log) :

| Signification | Couleur | Exemples |
|---------------|---------|----------|
| Allié / buff / positif | Bleu (`#4488cc`, `#4488ff`) | Highlight déplacement, stat up, équipe 1 |
| Ennemi / dégât / négatif | Rouge (`#cc4444`, `#ff4444`) | Zone d'attaque, stat down, équipe 2 |
| Menace / portée ennemie | Orange (`#dd6622`) | Overlay portée ennemi |
| Focus / actif / accent | Jaune doré (`#ffdd44`, `#ffcc00`) | Curseur, bordure active, titre |
| Soin / succès / validation | Vert (`#44cc44`, `#44dd44`) | HP haute, soin, bouton valider |
| Neutre / info / secondaire | Gris (`#aaaaaa`, `#cccccc`) | Texte secondaire, miss, info |
| Statut / altération | Violet (`#aa44dd`, `#6a3a8a`) | Confusion, badges volatils |
| Efficacité super | Jaune vif (`#ffcc00`) | "Super efficace" |
| Efficacité extrême | Orange (`#ff6600`) | "Extrêmement efficace" |

### Convention de lecture de l'UI

L'information la plus importante est toujours la plus visible :
- Le **Pokemon actif** a une bordure dorée pulsante dans la timeline et la caméra le suit
- Les **dégâts estimés** apparaissent en texte flottant avec un contour noir épais pour la lisibilité
- Les **stat changes** utilisent des badges colorés (bleu buff, rouge debuff) plutôt que du texte
- Les **statuts** sont représentés par des icônes miniatures (style Pokemon ZA) sur les sprites et dans la timeline

### Ce qui n'est PAS encore défini

- Animations d'attaque : pas de particules, pas d'effets visuels par type
- Son / musique : aucun asset audio
- Scaling des sprites par taille Pokemon : tous les sprites ont la même taille
- Décors / éléments de map : aucun élément décoratif
- Logo : le titre est du texte doré, pas de logo graphique
- Police Pokemon Emerald Pro : `@font-face` déclaré, mais le fichier TTF (`public/assets/fonts/pokemon-emerald-pro.ttf`) n'est pas encore intégré — fallback `monospace` actif

---

## Palette principale

### Fond et ambiance

| Couleur | Hex | Usage | Source |
|---------|-----|-------|--------|
| Bleu nuit | `#1a1a2e` / `0x1a1a2e` | Background canvas + CSS body + timeline BG | `BACKGROUND_COLOR`, `index.html` |
| Bleu sombre | `#111122` / `0x111122` | Panneaux UI (tooltip, action menu, battle log, timeline entries) | `TOOLTIP_BG_COLOR`, `ACTION_MENU_BG_COLOR`, `BATTLE_LOG_BG_COLOR` |

### Grille isométrique

| Couleur | Hex | Usage |
|---------|-----|-------|
| Vert forêt | `#4a7c59` / `0x4a7c59` | Remplissage des tiles |
| Vert foncé | `#2d5a3f` / `0x2d5a3f` | Contour des tiles |

### Highlights de grille

| Couleur | Hex | Alpha | Usage |
|---------|-----|-------|-------|
| Bleu allié | `#4488cc` / `0x4488cc` | 0.4 | Portée de déplacement (allié) + buff preview |
| Rouge attaque | `#cc4444` / `0xcc4444` | 0.4 | Zone d'attaque + outline de portée |
| Vert soin | `#44dd44` / `0x44dd44` | 0.5 | Preview AoE soin (`TILE_PREVIEW_HEAL_COLOR`, `HighlightKind.PreviewHeal`) |
| Jaune dash | `#ffdd44` / `0xffdd44` | 0.5 | Traînée de dash (`TILE_PREVIEW_DASH_COLOR`, `HighlightKind.PreviewDash`) — token CSS `--color-preview-dash` réutilise `--color-accent` |
| Orange ennemi | `#dd6622` / `0xdd6622` | 0.35 | Portée de déplacement ennemie (hover) |
| Jaune curseur | `#ffdd44` / `0xffdd44` | pulse 0.7–1.0 | Curseur de sélection tile (stroke 1px, diamant pulsant) |

### Zones de spawn (placement)

| Couleur | Hex | Alpha | Usage |
|---------|-----|-------|-------|
| Bleu clair | `#55aaff` / `0x55aaff` | 0.5 | Zone de spawn active |
| Gris bleuté | `#8888aa` / `0x8888aa` | `TILE_SPAWN_ZONE_INACTIVE_ALPHA` | Zone de spawn inactive |
| Bleu sombre | `#335577` / `0x335577` | `TILE_SPAWN_ZONE_OCCUPIED_ALPHA` | Zone de spawn occupée |

Constantes dans `packages/renderer/src/constants.ts` :

| Constante | Rôle |
|-----------|------|
| `TILE_SPAWN_ZONE_INACTIVE_ALPHA` | Alpha des quads de zone de spawn inactive (aucune pose joueur courant) |
| `TILE_SPAWN_ZONE_OCCUPIED_ALPHA` | Alpha des quads de zone de spawn déjà occupée par un Pokemon placé |

Les anciennes constantes `TILE_SPAWN_ZONE_ACTIVE_COLOR` / `TILE_SPAWN_ZONE_OCCUPIED_COLOR` ont été supprimées (code mort — la couleur est celle de l'équipe injectée à l'appel `setSpawnZones`).

### Éditeur de cartes (plan 344)

| Constante | Valeur | Usage |
|---|---|---|
| `MAP_GHOST_PLACE_COLOR` | `0xffffff` | Contour et voile du cube qui va être posé |
| `MAP_GHOST_REMOVE_COLOR` | `0xff5566` | Cube qui va être supprimé |
| `MAP_GHOST_BLOCKED_COLOR` | `0x8888aa` | Pose impossible ici |
| `MAP_GHOST_ALPHA` / `MAP_GHOST_TINT_ALPHA` | 0.65 / 0.3 | Bloc fantôme / voile de couleur |
| `MAP_GRID_COLOR` / `MAP_GRID_ALPHA` | `0x0a0a14` / 0.35 | Bords des cases, dans l'éditeur seulement |
| `MAP_FAULT_COLOR` / `MAP_FAULT_ALPHA` | `0xff3344` / 0.3 | Case fautive : contour plein, voile léger pour voir le bloc dessous |
| `MAP_AREA_COLOR` / `MAP_AREA_REMOVE_COLOR` / `MAP_AREA_ALPHA` | `0x55ccff` / `0xff5566` / 0.25 | Zone tirée à la souris, avant de lâcher : ce qu'elle pose / ce qu'elle retire |
| `MAP_ZONE_ALPHA` / `MAP_ZONE_IDLE_ALPHA` | 0.7 / 0.3 | Zone de départ, à la couleur de l'équipe : pendant qu'on la peint / le reste du temps |
| `MAP_MARK_RIM_COLOR` | `0xffffff` | Liseré des cases marquées, lisible sur tous les sols |
| `MAP_MARK_LABEL_COLOR` / `MAP_MARK_LABEL_EDGE_COLOR` | `0xffffff` / `0x0a0a14` | Numéro de l'équipe et son bord |
| `MAP_WARNING_COLOR` | `0xffaa33` | Case à vérifier, montrée au clic sur le message |

### Direction picker (placement)

Le picker de direction (composant DOM `ui/dom/combat/direction-picker.ts`) place 4 flèches autour du Pokemon à poser. Chaque flèche est positionnée par **projection iso-correcte de la tuile voisine** dans la direction correspondante :

1. Pour chaque direction cardinale (N/S/E/O), calculer la coordonnée grille de la tuile voisine.
2. Projeter cette coordonnée via `CombatScene.projectTile(x, y)` → coordonnées écran.
3. Placer la flèche DOM à la position projetée (pas de vecteur fixe en pixels).

Cette approche garantit que les flèches restent alignées quelle que soit la rotation de caméra (snaps 90°). Le picker écoute `ResizeObserver` et recalcule les positions à l'ouverture uniquement (limitation acceptée à l'étape 6 — bug resize mineur reporté). Les flèches ont un état hover (preview de la direction) et confirment la pose au clic. Échap ou clic en dehors annule.

### Preview d'attaque

| Couleur | Hex | Alpha | Usage |
|---------|-----|-------|-------|
| Rouge preview | `#cc4444` / `0xcc4444` | 0.5 | Preview AoE attaque (`TILE_PREVIEW_ATTACK_COLOR`, `--color-preview-attack`) |
| Bleu preview | `#4488cc` / `0x4488cc` | 0.5 | Preview AoE buff (`TILE_PREVIEW_BUFF_COLOR`, `--color-preview-buff`) |
| Vert preview | `#44dd44` / `0x44dd44` | 0.5 | Preview AoE soin (`TILE_PREVIEW_HEAL_COLOR`, `--color-preview-heal`) |
| Jaune dash | `#ffdd44` / `0xffdd44` | 0.5 | Traînée de dash (`TILE_PREVIEW_DASH_COLOR`, `--color-preview-dash` = `--color-accent`) |
| Rouge outline | `#cc4444` / `0xcc4444` | 0.6 | Contour périmétrique de portée attaque |

> Les tokens CSS dans `tokens.css` (`--color-preview-attack`, `--color-preview-buff`, `--color-preview-heal`, `--color-preview-dash`) reflètent les constantes renderer (`TILE_PREVIEW_*_COLOR`) pour que la grille du MoveTooltip parle le même langage couleur que les surbrillances au sol. `--color-preview-dash` réutilise `--color-accent` (`#ffdd44`). Les anciennes constantes `TOOLTIP_CELL_COLOR_*` ont été supprimées (code mort).

---

## Équipes

Les couleurs d'équipe sont centralisées dans `TEAM_COLORS` (tableau de 12 valeurs dans `constants.ts`). L'index correspond à `playerIndex` (0 = P1, 1 = P2, etc.). Les composants n'utilisent plus de ternaires `player1 ? BLUE : RED` — ils indexent `TEAM_COLORS`.

| Index | Joueur | Couleur | Hex |
|-------|--------|---------|-----|
| 0 | Joueur 1 | Bleu | `#3B82F6` / `0x3B82F6` |
| 1 | Joueur 2 | Rouge | `#EF4444` / `0xEF4444` |
| 2 | Joueur 3 | Vert | `#22C55E` / `0x22C55E` |
| 3 | Joueur 4 | Jaune | `#EAB308` / `0xEAB308` |
| 4 | Joueur 5 | Violet | `#A855F7` / `0xA855F7` |
| 5 | Joueur 6 | Orange | `#F97316` / `0xF97316` |
| 6 | Joueur 7 | Cyan | `#06B6D4` / `0x06B6D4` |
| 7 | Joueur 8 | Rose | `#EC4899` / `0xEC4899` |
| 8 | Joueur 9 | Lime | `#84CC16` / `0x84CC16` |
| 9 | Joueur 10 | Brun | `#92400E` / `0x92400E` |
| 10 | Joueur 11 | Bleu clair | `#67E8F9` / `0x67E8F9` |
| 11 | Joueur 12 | Gris | `#9CA3AF` / `0x9CA3AF` |

Usage : InfoPanel (fond), TurnTimeline (pastilles), BattleLogPanel (dot d'équipe), zones de spawn (highlight placement), slots TeamSelectScene (bordures).

---

## HP Bars

La couleur de la HP bar est celle de l'équipe du Pokemon (`TEAM_COLORS[playerIndex]`). Le gradient vert/jaune/rouge a été remplacé en plan 042 pour améliorer la lisibilité en combat multi-équipes — décision #216.

Deux constantes de hauteur distinctes depuis le plan 044 :
- **`HP_BAR_HEIGHT = 2`** : barre HP sur les sprites en world-space (sans padding interne, le fill couvre toute la hauteur, contour via stroke)
- **`HP_BAR_PANEL_HEIGHT = 6`** : barre HP dans l'InfoPanel (plus grande pour la lisibilité UI)

| Couleur | Hex | Usage |
|---------|-----|-------|
| Couleur d'équipe | `TEAM_COLORS[playerIndex]` | Barre HP active |
| Gris fond | `#222222` / `0x222222` | Fond de la barre (alpha 0.9) |
| Noir bordure | `#000000` / `0x000000` | Bordure de la barre (stroke extérieur) |

### Estimation de dégâts

La preview de dégâts est affichée en noir semi-transparent depuis le plan 042 — décision #217. L'ancien rouge se confondait avec la couleur de l'équipe 2.

| Couleur | Hex | Alpha | Usage |
|---------|-----|-------|-------|
| Noir preview | `#000000` / `0x000000` | 0.5 | Zone HP preview dégâts (garanti + possible) |
| Gris immunité | `#888888` | — | Texte "Immune" |

---

## Types Pokemon

| Type | Hex | Usage |
|------|-----|-------|
| Feu | `#e85d3a` / `0xe85d3a` | Badge type, bordure sprite, tooltip |
| Eau | `#4a90d9` / `0x4a90d9` | idem |
| Plante | `#5dba5d` / `0x5dba5d` | idem |
| Normal | `#a0a0a0` / `0xa0a0a0` | idem (fallback par défaut) |
| Vol | `#9db7f5` / `0x9db7f5` | idem |
| Poison | `#a040a0` / `0xa040a0` | idem |

> Les autres types (17 au total) n'ont pas encore de couleur définie dans `TYPE_COLORS`.

---

## Texte flottant (BattleText)

### Couleurs

| Couleur | Hex | Usage |
|---------|-----|-------|
| Blanc dégâts | `#ffffff` | Dégâts normaux |
| Vert soin | `#44dd44` | Soin / drain |
| Gris miss | `#888888` | Attaque ratée |
| Gris immunité | `#888888` | Immunité de type |
| Orange extrême | `#ff6600` | Extrêmement efficace (x4) |
| Jaune super | `#ffcc00` | Super efficace (x2) |
| Gris clair | `#aaaaaa` | Peu efficace (x0.5) |
| Gris foncé | `#777777` | Très peu efficace (x0.25) |
| Bleu buff | `#4488ff` | Stat augmentée |
| Rouge debuff | `#ff4444` | Stat diminuée |
| Violet confusion | `#aa44dd` | Confusion |
| Orange chute | `#ff8800` | Dégâts de chute ("Fall -XX") |
| Gris info | `#dddddd` | Messages d'info divers |

### Comportement

Constantes dans `packages/renderer/src/constants.ts` :

| Constante | Valeur | Rôle |
|-----------|--------|------|
| `BATTLE_TEXT_FONT_SIZE` | `10` | Taille en pixels du texte (police `PokemonEmeraldPro`) |
| `BATTLE_TEXT_DURATION_MS` | `3500` | Durée avant disparition (fade complet) |
| `BATTLE_TEXT_DRIFT_Y` | `-20` | Drift vertical en pixels (le texte monte) |
| `BATTLE_TEXT_STAGGER_Y` | `-10` | Offset Y entre deux textes empilés (ex: dégâts + effectiveness) |
| `BATTLE_TEXT_STROKE_COLOR` | `#000000` | Contour noir pour lisibilité sur fond clair |
| `BATTLE_TEXT_STROKE_WIDTH` | `2` | Épaisseur du contour |
| `DEPTH_BATTLE_TEXT` | `1500` | Au-dessus de tout le combat, sous l'UI modale |
| `FLOATING_TEXT_SECONDARY_LIFT` | `0.38` | Offset vertical world-space appliqué au `baseY` du libellé « secondary » (efficacité de type). Évite le chevauchement entre le libellé secondaire et le chiffre de dégâts primaire émis au même beat. Les deux montent ensemble à partir de positions décalées. Constante dans `packages/view-core/src/constants.ts`, consommée par `packages/render-babylon/src/combat-scene.ts`. Introduit bug fix 2026-06-28 (intention design Phaser non câblée lors de la migration Babylon). |

Ces valeurs ont été retunées après feedback playtest (plan 046) — la police pixel art rendait les anciennes valeurs (`FONT_SIZE = 7`, `DURATION_MS = 2200`) trop petites et trop fugaces pour être lues en combat.

4 constantes Phaser-era retirées lors du même bug fix (code mort, jamais câblées dans Babylon) : les valeurs concernées étaient des offsets et échelles texte secondaire hérités du renderer Phaser, sans équivalent actif dans `combat-scene.ts`.

La clé i18n `battle.fall` (FR "Chute", EN "Fall") est utilisée par le handler `FallDamageDealt` dans `GameController.ts`. Jamais de texte hardcodé côté renderer.

---

## Icônes météo (Weather HUD)

Les 5 icônes météo (Soleil, Pluie, Neige, Tempête de Sable, Vent mystérieux) sont des **SVG vectoriels** (`packages/app/public/assets/ui/weather/weather-{sun,rain,snow,sandstorm,strong-winds}.svg`) — glyphe blanc à contour noir sur un losange coloré, dérivées des pictogrammes officiels. Remplacent les anciennes PNG pixel-art (2026-07-21) — la Tempête de Sable en particulier (symbole tourbillon jugé peu lisible en pixel-art ; entrée de backlog résolue, graphe, entités `backlog-résolu`).

| Météo | Couleur du losange | Hex |
|-------|---------------------|-----|
| Soleil | Jaune | `#FAD903` |
| Pluie | Bleu | `#5582A5` |
| Neige | Cyan clair | `#88F2FD` |
| Tempête de Sable | Orange | `#FBA819` |
| Vent mystérieux | Vert | `#4FB286` |

`getWeatherIconUrl` (`packages/app/src/team/asset-paths.ts`) résout vers `.svg`. Taille `.wh-icon` (`packages/ui-dom/src/styles/weather-hud.css`) : **56u** (`calc(56 * var(--wh-px))`) — augmentée depuis 32u, jugée trop petite en jeu. `image-rendering: pixelated` conservé (sans effet visible sur du SVG net, mais laissé pour cohérence avec le reste du HUD pixel art).

### Météo sur le plateau

Les couleurs, densités et vitesses vivent dans `WEATHER_LOOKS` (`packages/render-babylon/src/battle-weather.ts`), à côté des shaders qui les lisent. Conventions :

- La météo est accrochée à la carte, du sol jusqu'au-dessus du sommet : la caméra tourne autour, murs et arbres cachent ce qui tombe derrière.
- Elle reste discrète : on doit lire les Pokémon et les cases sans effort, tempête de sable comprise.
- Elle se coupe dans les Paramètres (« Effets de météo ») et reste immobile si le système demande moins de mouvement.

---

## Battle Log

| Couleur | Hex | Usage |
|---------|-----|-------|
| Gris tour | `#aaaaaa` | Numéro de tour |
| Blanc move | `#ffffff` | Nom de l'attaque |
| Rouge dégâts | `#ff6666` | Points de dégâts |
| Jaune efficacité | `#ffdd00` | Efficacité de type |
| Orange statut | `#ffaa44` | Application de statut |
| Bleu stat up | `#4488ff` | Stat augmentée |
| Rouge stat down | `#ff4444` | Stat diminuée |
| Rouge KO | `#ff2222` | Pokemon mis KO |
| Vert défense | `#44cc66` | Attaque défensive (Protect, etc.) |
| Jaune victoire | `#ffee00` | Fin de combat |

---

## Glyphe de geste attendu (chantier « aide visuelle des gestes attendus », 2026-08-20)

La ligne d'instruction du combat (`.bc-instruction`) accueille désormais un glyphe de geste dans un
nouveau parent `.bc-instruction-row` (`packages/ui-dom/src/input-prompt-glyph.ts` +
`styles/battle-chrome.css`). Feuille source : Kenney **`input-prompts-pixel-1-bit`** (16×16, 1-bit,
CC0) — géométrie complète, tuiles retenues et contraintes d'intégration dans
`docs/references/kenney-input-prompts-tileset.md`.

- **Rendu** : `mask-image` sur la feuille + `background-color: currentcolor` (suit la couleur du
  texte, pas de seconde palette à maintenir), `image-rendering: pixelated`. Agrandissement en
  **facteur entier nu** porté par une custom property (`--bc-glyph-scale`) — jamais
  `calc(32px / 16px)` (piège transversal Chromium/Firefox, décision #775).
- **Choix du dessin** : souris pleine (tuile 111) en pointeur fin, main-curseur (tuile 578) en
  pointeur grossier — choisi par `@media (pointer: coarse)`, pas par un tracker de source d'entrée
  JS (posé plus tard au Lot 2 du plan-cadre 173).
- **Suffixe « ×2 »** : du texte, pas un dessin — le pack n'a **aucun** glyphe de geste tactile
  (décision #771) — affiché en tactile uniquement sur les 2 phases directionnelles (`aimDirection`,
  `selectDirection`).
- **Taille** : `0.9em`, suit la police de la ligne d'instruction plutôt qu'un pixel fixe (décision
  #773).
- **URL de la feuille injectée par l'hôte** (`UiDomConfig.getInputPromptSheetUrl`), jamais en
  `url()` dans le CSS de `ui-dom` — cohérent avec le chemin de déploiement relatif (GitHub
  Pages/itch).

---

## Légende de contrôles près de la boussole (plan 185, 2026-08-24)

Élément DOM permanent (`packages/ui-dom/src/control-legend.ts` + `styles/control-legend.css`),
monté par `battle-chrome.ts`, ancré sur la même mesure que le renderer utilise pour épingler la
boussole (`chrome-insets.ts`, doté d'un `subscribe`) — une mesure, deux consommateurs en lecture.

- **Disposition** : glyphe « ça se clique » (souris ou main) à **droite** de la boussole, centré
  verticalement ; en dessous, une ligne **rotation** puis une ligne **zoom**, chaque entrée lisant
  `[dessin][touche]` (ex. `⟲ A` / `⟳ E`, loupe `+` `R` / loupe `−` `F`).
- **Alpha permanent 0,72**, `pointer-events: none` — ce n'est jamais un contrôle, seulement de la
  lecture.
- **Source d'entrée en CSS pur** : `data-input-source` sur la racine, `@media (pointer: coarse)`
  servant de défaut « rien d'observé encore » — même ordre de précédence que `.bc-input-glyph`
  (§ Glyphe de geste attendu ci-dessus).
  - **Manette** : pas de glyphe de clic ; `LB`/`RB` pour la rotation, `RT`/`LT` pour le zoom (`RT` =
    zoom avant, conforme à `gamepad-source.ts`).
  - **Tactile** : ligne rotation **masquée** (taper la boussole tourne déjà la vue) ; zoom = mêmes
    loupes, accompagnées d'une main écartée (zoom avant) / pincée (zoom arrière).
- **Étiquette de touche selon la disposition clavier** : `packages/app/src/input/key-legend.ts`
  résout `navigator.keyboard.getLayoutMap()` (Chromium, contexte sécurisé requis) avec repli sur la
  langue du jeu (FR → `A`, EN → `Q` pour `KeyQ` — la seule position qui diverge). Piège documenté
  dans `docs/references/kenney-input-prompts-tileset.md` § Capuchons de touches : la feuille dessine
  une légende QWERTY, donc `KeyQ` doit se dessiner avec la tuile `A` pour un joueur AZERTY.
- **Glyphes de gestes tactiles (loupes, mains)** : pack Kenney `cursor-pixel-pack` (CC0), commité en
  variante masque (`packages/app/public/assets/ui/cursors/tilemap-1bit.png`) — l'original dessine
  des traits blancs dans un contour noir opaque, incompatible avec un masque CSS ; géométrie et
  tuiles en service : `docs/references/kenney-input-prompts-tileset.md` § Deuxième feuille. Le tap
  (main qui appuie) est désormais dessiné par cette feuille **partout**, y compris la ligne
  d'instruction (`.bc-input-glyph`), qui change de feuille et de grille ensemble avec la légende.
- **Mesh anneau de rotation supprimé** de `babylon-compass.ts` (deuxième chemin de rendu de glyphe,
  cf. § Glyphe de geste attendu) : la ligne rotation de la légende le remplace. Le proxy de picking
  de la boussole redevient un **carré** (plancher 44 px) là où il s'étirait pour englober le glyphe ;
  il garde sa croissance **vers la droite seulement**, sans quoi le plancher tactile le ferait mordre
  sur le portrait de la timeline.

---

## UI — Menus et boutons

### Boutons standards (menus)

| État | Fond | Bordure | Texte |
|------|------|---------|-------|
| Normal | `#335577` | `#5577aa` | `#ffffff` |
| Hover | `#446688` | — | — |
| Disabled | `#333344` | `#444455` | `#666666` |

### Boutons spéciaux

| Bouton | Fond | Bordure |
|--------|------|---------|
| Valider (team select) | `#335533` | `#558855` |
| Auto (team select) | `#333355` | `#555577` |
| Vider (team select) | `#443333` | `#775555` |
| Lancer combat | `#225522` | `#44aa44` |
| Toggle ON (settings) | `#44aa44` | `#66cc66` |
| Toggle OFF (settings) | `#774444` | `#996666` |

### Action menu (combat)

| Couleur | Hex | Usage |
|---------|-----|-------|
| Fond | `#111122` | Background (alpha 0.9) |
| Hover | `#334466` | Survol (alpha 0.6) |
| Titre | `#ffdd44` | Nom du menu |
| Texte normal | `#ffffff` | Options actives |
| Texte disabled | `#aaaaaa` | Options désactivées (alpha 0.4) |

**Méga-Évolution** (plan 318) : l'entrée vient après « Attaque », jamais en premier, pour qu'un appui répété ne la lance
pas. Impossible, elle reste atteignable et écrit sa raison sous son libellé : rien à survoler au doigt. Elle ouvre un
aperçu (types, talent, statistiques avant → après, alerte si la case tue la Méga) avec « Méga-évoluer » et « Annuler ».
Le signe Méga (`.mega-sign`, `--color-mega-*`) reprend le symbole des jeux : un S à barreaux, d'orange à rose par le vert et
le bleu, tracé en CSS sur un bord sombre. Il marque l'entrée, la fiche et la frise.

### Écran de sélection de carte (plan 067)

| Élément | Hex | Constante |
|---------|-----|-----------|
| Panneau gauche (fond) | `#14142a` | `MAP_SELECT_LEFT_PANEL_BG_COLOR` |
| Item liste (normal) | `#222235` | `MAP_SELECT_LIST_ITEM_COLOR` |
| Item liste (sélectionné) | `#335577` | `MAP_SELECT_LIST_ITEM_SELECTED_COLOR` |
| Item liste (hover) | `#2a2a45` | `MAP_SELECT_LIST_ITEM_HOVER_COLOR` |
| Panneau détails (fond) | `#111122` | `MAP_SELECT_DETAILS_BG_COLOR` (alpha 0.75 via `MAP_SELECT_DETAILS_BG_ALPHA`) |
| Preview iso (fond) | `#0a0a18` | `MAP_SELECT_PREVIEW_BG_COLOR` |

---

## Stat Badges (InfoPanel)

| Couleur | Hex | Usage |
|---------|-----|-------|
| Bleu buff | `#1a4a8a` / `0x1a4a8a` | Badge stat augmentée |
| Rouge debuff | `#8a1a1a` / `0x8a1a1a` | Badge stat diminuée |
| Violet volatile | `#6a3a8a` / `0x6a3a8a` | Badge statut volatil (confusion, piège, etc.) |

---

## Symboles de genre (InfoPanel)

| Couleur | Hex | Usage |
|---------|-----|-------|
| Bleu mâle | `#5fa8ff` (`GENDER_SYMBOL_MALE_COLOR`) | Symbole `♂` à droite du nom |
| Rose femelle | `#ff7fb4` (`GENDER_SYMBOL_FEMALE_COLOR`) | Symbole `♀` à droite du nom |
| Genderless | — | Aucun symbole affiché |

Plan 071. Caractères Unicode `♂` / `♀` rendus dans le panneau info (DOM, `ui-dom`). Couleurs FFTA/PokeRogue-like.

---

## Sprites et KO

| Couleur | Hex | Usage |
|---------|-----|-------|
| Gris KO | `#444444` / `0x444444` | Tint sur sprite KO |
| Gris inactif | `#888888` / `0x888888` | Tint flèche direction inactive |
| Gris placed | `#555555` / `0x555555` | Portrait placement déjà placé |
| Gris unplaced | `#aaaaaa` / `0xaaaaaa` | Portrait placement disponible (fallback) |
| Noir ombre | `#000000` | Ombre ellipse sous sprites (alpha 0.35) |
| Blanc bordure | `#ffffff` | Bordure cercle sprite (alpha 0.6) |

### Méga sans sprite et transformation (plan 318)

Une Méga prend son atlas s'il est dans le paquet, sinon le sprite de son porteur, à sa taille, entouré d'un contour
lumineux qui marque un sprite provisoire. Ajouter l'atlas suffit à le faire disparaître, sans ligne de code. La case, la zone de clic
et l'ombre ne changent pas.

| Constante (`render-babylon`) | Valeur | Usage |
|---|---|---|
| `BABYLON_MEGA_AURA` | 2 pixels du sprite tout autour, alpha 0,65 à 1, 1,8 s | Contour en couleur unie (`SpriteOutlinePlugin` : il part des pixels du sprite, pas du cadre) |
| `BABYLON_MEGA_LIGHT_RISE_MS` / `_FALL_MS` | 700 / 800 ms | Le sprite devient lumière, puis en ressort en Méga |
| `BABYLON_MEGA_BURST_MS` / `_REVEAL_MS` | 1900 / 1250 ms | Éclatement de la coquille, puis fin de la scène : le cri part alors |
| `BABYLON_MEGA_SHELL`, `_STREAKS`, `_SHARDS`, `_SIGN` | voir le code | Coquille à la taille du sprite, traits de lumière, éclats, signe au-dessus de la tête |
| `BABYLON_MEGA_WAVE_*` | 3 anneaux, 8 étincelles | Onde au sol |
| `MEGA_LIGHT_COLOR` | `0xff9ce8` | Lumière et aura (les étincelles gardent leur couleur) |
| `MEGA_WAVE_COLOR` | `0x8fe9ff` | Onde (un anneau sur deux) |

L'ordre est celui de Pokémon Champions et de Légendes Z-A : rubans et traits de lumière, coquille irisée, pierre,
fissures, éclatement, signe, cri. Les images sont dessinées par `scripts/mega-evolution-art.ts`, aucune n'est copiée des
jeux ; le signe reprend `mega-sign.css`, à changer des deux côtés. Dans l'effet et sur la barre de PV, il est dessiné près
de sa taille affichée (20 et 18 pixels) : réduit après coup, ses barreaux se cassent. Tout suit la vitesse de combat ; en Instantanée,
seule la lumière passe. Ses deux sons (`EFFECT_MOVE_SOUNDS` de `build-audio.ts`, 1,9 s puis 1,4 s) couvrent la montée puis
l'éclatement : changer `BABYLON_MEGA_BURST_MS` les décale. Une Méga porte aussi le signe à droite de sa barre de PV, avant l'icône de statut.

Une image posée au sol (`laid` d'une particule) est découpée case par case à la hauteur du terrain : un sprite face à la
caméra passerait à moitié sous le sol. Une image `onTop` se dessine après tout le plateau : la surface d'un liquide,
translucide, recouvre sinon les effets.

### Impact d'un coup (plan 233)

Le coup porte à la **frame d'impact** du sprite (`hitFrame` PMDCollab), plus à la fin de l'animation.
Au même instant : micro-pause (attaquant et cible figés), assombrissement de la cible (le clignotement
de dégât existant, `DAMAGE_FLASH_*` — gris foncé, pas rouge), pose Hurt (tenue pendant la micro-pause),
barre de PV et chiffre. Micro-pause dans `packages/view-core/src/combat-pacing.ts` (`hitStopMs`) :

| Efficacité | Micro-pause |
|---|---|
| ×0 / ×0,25 | 0 |
| ×0,5 | 40 ms |
| ×1 | 90 ms |
| ×2 | 150 ms |
| ×4 | 220 ms |

- Critique : max(efficacité, 150 ms). Zone : une seule micro-pause (la plus forte). Multi-coups : au
  dernier coup seulement. Plafond **250 ms** par action (`MAX_ACTION_PAUSE_MS`).
- **Flash blanc et secousse d'impact essayés puis retirés en recette** (2026-10-07) : 1 image (17 ms)
  et 0,06 case d'amplitude, invisibles à vitesse normale. Le flash blanc (`SpriteFlashPlugin`, mélange
  vers `#ffffff` par uniform) ne sert plus qu'à signaler l'attaquant en *Instantanée* (~200 ms réelles).
- Toutes les durées sont en **temps de combat nominal** ; l'horloge de combat (`combatClock`) applique
  la vitesse : *Rapide* ×2, *Instantanée* ×4 sans animation d'attaque ni micro-pause. La boucle de
  repos (Idle) garde le temps réel.
---

## Écran de victoire — récapitulatif (plan 197)

La dialog de fin de partie porte, sous le verdict, la rangée de portraits du camp vainqueur puis une
ligne « N tours · M min SS ». Les portraits **K.O.** y sont grisés : c'est ce grisement qui fait dire
à la rangée **à quel prix** la victoire est venue — sans lui, elle serait décorative.

| Constante | Valeur | Usage |
|-----------|--------|-------|
| `--bc-victory-portrait-size` | `calc(40px * var(--ui-scale))` | Côté d'un portrait de la rangée. Déclaré avec les autres `--bc-*` sur `:where(.bc-root, .bc-left-col)` — la dialog est appendue à `.bc-root`, elle en hérite. Les crops sont natifs 40×40, donc le facteur reste entier et `image-rendering: pixelated` donne un ×2 propre en 4K. |
| Opacité K.O. | `0.4` | Sur `.bc-victory-portrait[data-ko="true"]` |
| Filtre K.O. | `grayscale(1)` | Idem. **Cumulé** à l'opacité à dessein : plusieurs portraits Gen 1 sont déjà quasi monochromes et resteraient indiscernables d'un survivant sous la seule désaturation. |

Cadre **calqué** sur `.ts-portrait` — même intention, jetons du chrome : bordure
`--color-border-surface`, rayon `--bc-radius-sm`, fond `--color-bg-elevated`,
`image-rendering: pixelated`. (`.ts-portrait` utilise `--radius-sm` et `--color-bg-surface` : c'est
une parenté d'aspect, pas une identité de jetons.)

> `image-rendering: pixelated` ici ne contredit pas le « portraits en filtre `LINEAR` » de la
> § Direction artistique : celui-ci parle du filtrage de **texture côté moteur**, celui-là du rendu
> **DOM**, où tous les portraits existants sont déjà en `pixelated`.

### Section « Replay » de l'écran de fin et barre de lecture (plan 242)

- **Section** `.bc-replay-section` sous les choix de fin : filet `--color-border-surface`, titre, avertissement
  `.bc-replay-warning` (gris `--color-text-muted`, italique, `max-inline-size: 32ch`, interligne `0.9` — la
  police pixel a déjà beaucoup d'air), boutons `.bc-replay-buttons` (écart `--bc-pad-md`). Retours de recette :
  collés aux choix de fin ils se confondaient avec eux.
- **Barre de lecture** `.rp-bar` (`packages/app/src/styles/replay-bar.css`), dans le `screenLayer` : en bas à
  **droite**, largeur plafonnée à `calc(100% - min(56%, 420px) - var(--spacing-xl))` pour ne pas passer sous la
  colonne de gauche (mesuré à 568×320 : trois boutons sur six étaient masqués) ; se replie sur plusieurs
  lignes. Cibles `--target-recommended`.
- **Fenêtre « Revoir un combat »** (`styles/components/replay-import.css`) : champ en `.tb-showdown-textarea`,
  `word-break: break-all` (un code est une chaîne sans espace), action principale à droite.

---

## Move Tooltip (grille pattern)

La grille est pilotée par l'**intention** du move via `data-intent` sur `.mt-grid` (valeurs : `attack` / `buff` / `heal`) : tout l'ensemble affecté reçoit la couleur de son intention (rouge attaque / bleu buff / vert soin), exactement comme le sol. Les helpers partagés `moveIntent` / `selfPreviewRadius` dans `packages/view-core/src/move-intent.ts` fournissent l'intention et le rayon de self-preview.

**Cellules `data-cell`** (valeurs possibles) :

| Valeur `data-cell` | Signification | Rendu |
|--------------------|---------------|-------|
| `empty` | Case hors zone | fond neutre (`color-mix`) |
| `target` | Case cible de la zone | colorée selon `data-intent` |
| `dash` | Case sur le chemin de dash (avant l'arrivée) | jaune `#ffdd44` (`--color-accent`) |
| `caster` | Position du lanceur — non affecté par la zone (ex: centre Séisme, lanceur exclus de la AoE) | fond vide + croix ✖ |
| `caster-target` | Position du lanceur — affecté (self buff/soin/champ, ou move Self avec rayon) | colorée selon `data-intent` + croix ✖ |

**Règles** :
- La croix ✖ est le marqueur de la position du lanceur dans la grille. Elle n'apparaît que sur `caster` et `caster-target`.
- AoE Zone/Croix : la tile du lanceur est exclue (`caster` non coloré) — parité avec le sol où le lanceur est exclu des AoE.
- Dash : le chemin est peint en jaune (`dash`), la case d'arrivée reçoit la couleur d'intention de la cible (`target`).
- Move Self avec rayon (soin/cure/champ) : dessine une zone complète (`caster-target` au centre + cellules `target` autour).

| Cellule | Move attaque/statut | Move buff | Move soin | Usage |
|---------|---------------------|-----------|-----------|-------|
| `target` | `#cc4444` (`--color-preview-attack`) | `#4488cc` (`--color-preview-buff`) | `#44dd44` (`--color-preview-heal`) | Case cible |
| `caster` | fond vide + ✖ | fond vide + ✖ | fond vide + ✖ | Lanceur non affecté |
| `caster-target` | `#cc4444` + ✖ | `#4488cc` + ✖ | `#44dd44` + ✖ | Lanceur affecté (self buff/soin/champ) |
| `dash` | `#ffdd44` (`--color-accent`) | `#ffdd44` | `#ffdd44` | Chemin de charge |
| `empty` | `color-mix` fond | idem | idem | Case vide |

---

## Carte du monde (plan 253)

Canvas 2D, constantes dans `packages/app/src/adventure/world-map/constants.ts` (repris de la P10). Le chrome DOM
(cartouche du lieu, menu d'actions, légende, zoom) reste sur les tokens CSS (`styles/world-map.css`).

- **Deux échelles** : la carte (calques agrandis ×2 au plus proche voisin à l'empaquetage, coordonnées, tracés,
  arbres, nuages ×2) et les sprites (Red, icônes, ronds, noms, Pokémon du décor), qui gardent leur taille en
  pixels : Red paraît deux fois plus petit par rapport à la carte qu'en P10.
- **Zooms** : ×0,5, ×1, ×2, ×3, ×4 (`WORLD_MAP_ZOOMS`), départ ×1 (la même part de Kanto que l'ancien ×2),
  `imageSmoothingEnabled = false`. Le plus petit cran permis dépend de l'écran : la caméra ne montre jamais le bord
  du cadre (1300 × 960 pixels de zone P10, Kanto au centre, mer et terre autour).
- **Ordre de dessin** (`DEPTH_WORLD_MAP_*`) : eau, vaguelettes et reflets, terre, écume, tracés, ronds, Taupiqueur,
  Magicarpe et Ronflex endormi (sur son étape, décalé de `WORLD_MAP_SNORLAX_SHIFT` 16 px vers le passage qu'il ferme), arbres, décor posé (l'Océane, le panache du volcan de Cramois'Île), icônes des villes et des lieux (par-dessus tracés, ronds et arbres), repères, ombres au sol,
  brume des coutures, teinte du jour, lumières des villes, Red (au-dessus de tout le décor, teinté comme la carte),
  nuages, vols, étiquettes, bulles « ! » (quête et Red repéré : au-dessus des noms, jamais teintées par la nuit).
- **Tracés** : uniquement des segments horizontaux ou verticaux ; les coudes sont fixés à la source
  (`ELBOWS` de `scripts/build-world-map.ts`), le test de `kanto-world-map.test.ts` refuse tout segment oblique.
- **Villes et lieux** : icônes `town-<id>` et `place-<style>` toujours visibles, à double résolution
  (`WORLD_MAP_SITE_ICON_SCALE` 0,5 pixel de sprite par pixel d'icône, lissées sous l'échelle 1), le nœud dans le bas
  de l'icône (`WORLD_MAP_SITE_FOOT_DROP` 0,2 de sa hauteur sous le nœud) ; un arbre qui couvrirait une icône est
  retiré, sauf sous l'icône d'une forêt (la Forêt de Jade pousse dessous, serrée le long de la Route 2 et jamais
  sur un tracé). Ville = petit rond orange `#f08830` sous son icône ; étape = rond blanc à cœur rouge (`#e04040`)
  ou bleu sur l'eau (`#4078e0`). Voisins joignables : anneau jaune `#f8d030` pulsé ; curseur : anneau blanc.
- **Noms** : police pixel en graisse normale (la graisse simulée la floute), 24 px CSS pour les villes et les étapes
  survolées (16 px sous le zoom ×1), 16 px pour les lieux (`WORLD_MAP_LABEL_SIZE`) ; place et taille ne
  dépendent pas du survol, qui ne change que la couleur (la boîte visée ne doit pas bouger sous la souris) ; cartouche cerclé d'encre
  avec une ombre `rgba(16, 24, 48, 0.45)`, de hauteur commune, texte centré sur ses propres pixels (même marge
  au-dessus et en dessous, `WORLD_MAP_LABEL_PADDING`, pixels lus sur un tracé hors écran en
  `WORLD_MAP_INK_PROBE_COLOR` `#000000`), à `WORLD_MAP_LABEL_GAP` (3 pixels de sprite) sous l'icône ;
  aucune étiquette ne couvre Red ni l'icône d'un autre lieu. Un lieu traversé se nomme une fois, sous son entrée du
  haut, sauf réglage de la région (`siteLabels` de `region-map-look.ts`) : centré sous les deux entrées (Mont Sélénite), centré entre elles
  (Îles Écume), sous chacune (Grotte Taupiqueur, entrées éloignées).
- **Routes** : bord `#986838`, sable `#e0b870`, accès `#ead098` ; Surf en pointillé clair ; souterrain d'une grotte
  en pointillé brun discret ; Red y est assombri (`WORLD_MAP_UNDERGROUND_TINT`, multipliée par la teinte du jour) dès
  l'entrée de la grotte ; sentier de la Forêt de Jade en tirets bruns `#7a5a30` bordés de vert `#2f5a24`, ses salles
  en rond vert (`#30a040` sur `#e0f4d0`) ; ponts (Routes 17 et 18, montée d'Azuria à la
  Route 24) en tablier clair sur piles.
- **Décor posé** (`decor-*`, positions `ship` et `volcano` de `region-map-look.ts`, Kanto seule) : l'Océane à quai sur
  l'eau à l'ouest de Carmin sur Mer, qui tangue (`WORLD_MAP_SHIP_SWAY` : 3,2 s, 0,025 rad, houle d'un pixel) ; le
  panache de 4 images à 3 i/s posé sur le cratère du volcan de Cramois'Île. À l'échelle des icônes, sous elles,
  teinté par la nuit. Le volcan lui-même n'est pas un sprite : `scripts/world-map-relief.ts` le peint dans le calque
  de terre à l'empaquetage (même rampe d'altitude, ombrage et courbes que le relief P10), comme le lac creusé devant
  la Caverne Azurée (rive, eau et écume de la côte).
- **Ciel** : 30 nuages à 0,9 d'opacité, 0,12 quand ils passent au-dessus de Red (l'ombre au sol reste, 0,2).
- **Pokémon du décor** (images choisies sur planche, `PMD_STRIPS` de `scripts/pack-world-map.ts`) : vols de 1 à 3
  près de la vue toutes les 7 à 14 s, Goélise, Roucoups et Papilusion le jour, Nosferapti la nuit ; Taupiqueur qui
  creuse, se montre 2,6 s et replonge près des deux entrées de la Grotte Taupiqueur (chacune à son tour quand on
  les voit toutes les deux), Magicarpe qui saute près de la côte, chacun toutes les 8 à 20 s ; sprites PMD à la
  moitié de l'échelle de Red.
- **Sauvages visibles** (plan 310) : sprite de combat au repos à droite du rond de l'étape (`WORLD_MAP_SIGHTING_GAP`,
  8 pixels de sprite), à gauche si elle couvre moins de ronds et d'icônes (`WORLD_MAP_SIGHTING_CLEARANCE`), au moins
  2 pixels CSS par pixel dès le zoom ×1 (`WORLD_MAP_SIGHTING_MIN_SCALE`), réduit au-delà de 36 pixels de haut
  (`WORLD_MAP_SIGHTING_MAX_HEIGHT`), même ombre que Red ; aucun nom ne le couvre, et il se vise après les icônes, les
  noms et les ronds.
- **Par région** (`region-map-look.ts`, plan 322) : atlas, noms des lieux traversés, coutures, décor posé ; le reste
  est commun. Johto (cadre de 1320 × 1000 pixels de zone P10) a deux coutures : à l'ouest, et au-dessus de la presqu'île du sud.
- **Brume des coutures** (`mistSeams`) : taches floues `rgb(236, 242, 248)` à 0,4 et quelques nuages
  qui s'y balancent, seulement sur la couture verticale et la côte droite à l'ouest et sur l'aplat sans relief à
  l'est de Kanto ; plus de brume au pourtour.
- **Jour / soir / nuit** : 60 s par phase, le dernier quart fondu dans la suivante ; teintes multipliées
  `(255,255,255)`, `(255,196,150)`, `(92,104,176)` ; la nuit, halo chaud sur chaque ville, rayon selon sa taille
  (20 à 36 pixels de sprite), et fenêtres allumées : le masque `town-<id>-lights` posé sur l'icône à 0,95
  d'opacité en pleine nuit (`WORLD_MAP_CITY_WINDOW_ALPHA`), chaque bâtiment scintillant à son rythme jusqu'à
  -18 % (`WORLD_MAP_CITY_WINDOW_FLICKER`).


## Mode Aventure (plans 258 et 259)

Tokens dans `packages/app/src/styles/tokens.css`, styles dans `styles/adventure.css`.

- **Palette** : `--blue-400` `#48a8f0` et `--gray-1000` `#000000` complètent les rampes.
- **Surfaces** : ombre des panneaux, du dialogue et des cartes `--shadow-adventure-panel`
  (`0 6px 24px`, noir à 45 %) ; fond d'une carte de l'Équipe `--color-adventure-card` (noir à 18 %) ;
  rail des jauges PV et XP `--color-adventure-meter-track` (noir à 35 %) ; badge obtenu
  `--color-adventure-badge-owned` (blanc à 6 %) ; voile de la carte pendant un dialogue
  `--color-dialogue-dim` (noir à 40 %), le même sur l'écran de combat après un combat (calque `adv-after-battle`,
  z-index 20, échelle `--ui-scale`, jamais sous 1).
- **Entrée en combat** : flash des sauvages `--color-encounter-flash` (`--gray-100`), volet noir
  `--color-encounter-wipe` (`--gray-1000`).
- **XP** : barre `--color-xp-fill` (`--blue-400`), remplie en `--duration-xp-fill` (0,9 s) au panneau de fin ; la
  même couleur sert à la barre d'XP des cartes de l'Équipe.
- **PV de l'Équipe** : jauge `adv-hp`, couleur par `data-level` : `--color-hp-high` (`--green-600`),
  `--color-hp-mid` (`--yellow-400`), `--color-hp-low` (`--red-400`), aux mêmes seuils que les barres de combat.
- **Évolution** : voile `--color-evolution-backdrop` `rgb(8 12 32 / 92%)` (z-index 18, au-dessus de la carte et des
  panneaux), halo `--color-evolution-glow` (`--blue-400`). Le sprite est agrandi ×4, sa silhouette blanche bat de
  420 ms à 50 ms (facteur 0,82 par battement), puis un flash révèle la nouvelle forme.
- **Ball lancée** (`render-babylon/src/babylon-constants.ts`, `BABYLON_BALL_*`, en unités du monde, une case = 1) :
  taille 0,28 ; part au moment fort du geste de lancer du dresseur, à 0,55 au-dessus de sa case ; posée à 0,15 ; sommet de l'arc 1,1 au-dessus de
  la plus haute extrémité ; vol 520 ms en 2 tours sur elle-même ; ouverture 300 ms (rebond 0,18, halo blanc
  `#ffffff` de taille 1,1 en 320 ms qui avale le sauvage) ; chaque secousse 320 ms,
  bascule de 0,45 rad sur sa base (le bas reste au sol) ; capture 600 ms (la ball s'assombrit de 45 %, trois étoiles `#ffe14d` montent de 0,5) ;
  échec : la ball éclate dans un halo de taille 1,6. Chaque ball a son icône (`adventure-items.png`).

---

## Typographie

La police est centralisée dans la constante `FONT_FAMILY = "Pokemon Emerald Pro, monospace"` dans `constants.ts`. Tous les textes rendus dans le moteur (Babylon) utilisent cette constante. Le fichier TTF `public/assets/fonts/pokemon-emerald-pro.ttf` n'est pas encore intégré — la police se rabat sur `monospace` en attendant.

| Usage | Font | Taille | Couleur |
|-------|------|--------|---------|
| Texte UI général | `FONT_FAMILY` | 11–16px | `#ffffff` / `#cccccc` |
| Titre menu | `FONT_FAMILY` | 24px | `#ffcc00` (doré) |
| Sous-titre menu | `FONT_FAMILY` | 10–12px | `#aaaaaa` / `#666666` |
| Battle text | `FONT_FAMILY` | 14px | variable (voir section) |
| Battle log | `FONT_FAMILY` | 12px | variable (voir section) |
| Damage estimate | `FONT_FAMILY` | 13px | `#ffffff` (stroke `#000000` 3px) |

---

## Constantes de grille

| Constante | Valeur | Description |
|-----------|--------|-------------|
| `TILE_WIDTH` | 32 | Largeur d'une tile en world-space (px) |
| `TILE_HEIGHT` | 16 | Hauteur d'une tile en world-space (px) |
| `TILE_ELEVATION_STEP` | 8 | Décalage vertical par niveau de hauteur dans `gridToScreen(x, y, height)` (plan 046) |

## Constantes de depth dynamique (animations)

Sur les cartes avec dénivelés, les frames PMDCollab d'attaque (lunge avant de 2 cases, windup arrière d'1 case) et de déplacement (Walk/Hop) peuvent déborder en dehors de la tile d'origine et se faire clipper par les tiles voisines surélevées. Pour éviter ce z-order incorrect, la depth du container sprite est temporairement élevée au maximum des tiles voisines dans un rayon donné le temps de l'animation, puis restaurée.

| Constante | Valeur | Description |
|-----------|--------|-------------|
| `ATTACK_DEPTH_ENVELOPE_RADIUS` | `3` | Rayon (en tiles) scanné par `maxTileDepthInRadius` pendant une animation d'attaque (`PokemonSprite.playAttackAnimation`) |
| `MOVEMENT_DEPTH_ENVELOPE_RADIUS` | `1` | Rayon (en tiles) scanné pendant une animation de déplacement (`PokemonSprite.animateMoveTo`) |

La depth du container est portée à `max(originalDepth, maxTileDepthInRadius(cx, cy, r))` puis restituée à `originalDepth` à la fin de l'animation (callback `onComplete`). Helper privé `maxTileDepthInRadius(cx, cy, r)` dans `PokemonSprite.ts`.

---

## Curseur de survol (plan 060)

> **Note (chantier Post-Babylon d, 2026-06-17)** : la section ci-dessous décrit l'implémentation Phaser legacy (`packages/renderer`, hors-workspace). Dans le renderer Babylon actuel, le curseur est un **mesh voxel 3D** (voir § "Curseur FFTA hover" dans la section Babylon ci-dessous). La mécanique de switch de variantes (touche H, `HOVER_CURSOR_OPTIONS`, 4 PNG, setting Curseur) est supprimée — décisions #514-515.

Le highlight de tile au survol (`showCursor` dans `IsometricGrid`) reste un simple outline diamant jaune pulsant au sol, sous les sprites. En complément, un **HoverCursor** flotte au-dessus de la tile survolée par la souris (style FFTA) : pokéball avec flèche/cône jaune pointant vers le bas. Il suit le pointeur en même temps que le highlight de tile et disparaît quand la souris quitte la grille.

| Constante | Valeur | Rôle |
|-----------|--------|------|
| `DEPTH_HOVER_CURSOR` | `960` | Depth du curseur flottant (au-dessus des sprites) |
| `HOVER_CURSOR_OPTIONS` | array | Variantes de curseur (key + label + scale). Choix stocké dans `getSettings().hoverCursorKey` (store `pt-settings`). Touche **H** pour cycler, ou paramètre **Curseur** dans `SettingsScene`. |
| `HOVER_CURSOR_GAP_Y` | `15` | Écart vertical en px entre la pointe de la flèche et le sommet de la tile |
| `CURSOR_COLOR` | `0xffdd44` | Jaune doré, réutilisé pour l'outline de tile pulsant |
| `DEPTH_CURSOR_GROUND` | `500` | Depth globale du curseur-outline au sol (au-dessus de tous les overlays iso, sous tous les Pokemon) |

Asset : `packages/renderer/public/assets/ui/cursor/hover-cursor.png` (32×32).
Classe : `packages/renderer/src/ui/HoverCursor.ts`. API : `showAt(gridX, gridY)` / `hide()`. Appelé depuis `BattleScene.setupInput` sur `pointermove`, en parallèle de `isometricGrid.showCursor/hideCursor`. Pas de bobbing (le pulse est porté par le highlight de tile).

Les overlays au sol (highlights move/attack, enemy range, preview AoE) sont iso-sortés par tile avec un offset croissant sur la base `(x+y)*5 + h` : ils passent sous le sprite du Pokemon qui se tient sur leur tile, et sont cachés entre eux selon la distance à la caméra (comme les tiles elles-mêmes). Le curseur-outline au sol, lui, utilise une depth globale `DEPTH_CURSOR_GROUND = 500` : sinon le stroke de la tile survolée passe sous les tiles/highlights des voisines (le stroke déborde visuellement sur les tiles adjacentes).

Layering (bottom → top) : tile (+0) → highlight move/attack (+0.1) → enemy range (+0.15) → preview AoE (+0.2) → cursor outline (500 global) → Pokemon (520+) → hover cursor (960) → UI 1000+.

---

## Décorations et obstacles (plan 064)

### Depth sorting des décorations

Les sprites de décorations s'intègrent dans le même espace de depth que les Pokemon (base `DEPTH_POKEMON_BASE = 520`), triés par Y grille. Des offsets sont ajoutés sur la depth iso `(gridX + gridY) * DEPTH_TILE_MAX_ELEVATION` :

| Constante | Valeur | Description |
|-----------|--------|-------------|
| `DEPTH_DECORATIONS_OBSTACLE_OFFSET` | `0.3` | Obstacles (rochers, arbre) — légèrement au-dessus du Pokemon sur la même tile (un Pokemon ne peut pas s'arrêter dessus) |
| `DEPTH_DECORATIONS_TALL_GRASS_OFFSET` | `0.6` | Herbe haute — au-dessus du Pokemon pour masquer le corps, tête visible |
| `DEPTH_CURSOR_RAISED_TILE_OFFSET` | `0.4` | Curseur sur tile surélevée — au-dessus de l'obstacle (`0.3`) mais sous le Pokemon (`0.5`). FFTA-style (curseur au-dessus du Pokemon) reporté à une refonte dédiée (`project_cursor_ffta`). |

**Picking** : sur une tile avec obstacle, la hauteur de picking (`pickingHeightData`) reste au sol (hauteur de la tile de base), tandis que `heightData` utilise `getTileGroundHeight`. Le curseur est affiché au sommet de l'obstacle (`anchorY + heightUnits`). Ce split évite que le picking iso sélectionne la hauteur de l'obstacle au lieu de la tile sol cliquable.

### Preview mode des décorations

| Constante | Valeur | Description |
|-----------|--------|-------------|
| `DECORATIONS_PREVIEW_MODE_ALPHA` | `0.45` | Alpha appliqué aux sprites de décoration pendant l'aperçu de déplacement ET le ciblage d'attaque — le joueur peut lire les tiles accessibles derrière les obstacles |

### Debug footprint (supprimé, 2026-07-20)

L'ancien toggle des losanges de debug sur les empreintes de décoration (`SandboxConfig.debugDecorationsFootprint` + checkbox SandboxPanel + constantes `DECORATIONS_DEBUG_FOOTPRINT_*` de `constants.ts`) est **entièrement supprimé** — 0 consommateur depuis la migration Phaser → Babylon (décision #686). Config, UI **et** constantes purgées.

### Layering décorations (bottom → top)

```
tile (+0) → highlight (+0.1) → enemy range (+0.15) → preview AoE (+0.2) →
cursor outline ground (500 global) →
Pokemon (520+, triés par Y) →
décoration obstacle (+0.3 sur Y grille) →
curseur sur tile surélevée (+0.4 sur Y grille) →
décoration herbe haute (+0.6 sur Y grille) →
hover cursor (960) → UI (1000+)
```

### Occlusion fade dynamique (plan 065)

Quand un Pokemon se trouve derrière une tile surélevée ou une décoration obstacle, le sprite obstacle voit son alpha abaissé pour laisser lire le Pokemon. Géré par le module `OcclusionFader` (`packages/renderer/src/grid/OcclusionFader.ts`).

| Constante | Valeur | Description |
|-----------|--------|-------------|
| `OCCLUSION_FADE_ALPHA` | `0.4` | Alpha appliqué à l'obstacle qui occulte un Pokemon (valeur tuned pour lire le Pokemon sans effacer la silhouette) |
| `OCCLUSION_DEPTH_EPSILON` | `0.5` | Epsilon sur la comparaison de depth pour éviter le flicker sur la diagonale iso — strictement supérieur à `DEPTH_DECORATIONS_OBSTACLE_OFFSET (0.3)` : un obstacle sur la même tile qu'un Pokemon ne déclenche jamais le fade |
| `POKEMON_OCCLUSION_BBOX_SIZE` | `24` | Côté du AABB screen-space centré sur `container.x/y` pour tester l'overlap Pokemon-obstacle (approxime la silhouette visible PMDCollab, frames 32×80 → corps ~24 px de large) |

Pipeline : chaque frame ou event de déplacement, `OcclusionFader.update(pokemons, obstacles)` remet tous les alphas à 1 (reset), teste les overlaps AABB + comparaison depth, applique `OCCLUSION_FADE_ALPHA` aux obstacles occluseurs (apply). Helper `getPokemonScreenBounds` dans `sprite-bounds.ts` fournit l'AABB centré.

### Alt-click picking (plan 065)

| Constante | Valeur | Description |
|-----------|--------|-------------|
| `COLOR_CURSOR_ALT` | `0xffd54f` | Jaune chaud — variante du curseur quand Alt est maintenu. Légèrement plus clair que `CURSOR_COLOR` pour signifier "sélection alternative" sans perdre l'affordance de sélection |

Quand la touche Alt est maintenue, le picking iso préfère la tile **sous** un pilier multi-niveaux (hauteur terrain, pas hauteur obstacle). Le curseur s'affiche dans la variante `"alt"` (jaune `COLOR_CURSOR_ALT`).

---

## Turn Timeline CT (plan 059)

La TurnTimeline en mode Charge Time affiche une séquence prédictive scrollable. Constantes dans `packages/renderer/src/constants.ts` :

| Constante | Valeur | Rôle |
|-----------|--------|------|
| `TIMELINE_BG_COLOR` | — | Fond de la zone timeline |
| `TIMELINE_HIGHLIGHT_BORDER_COLOR` | teal-vert | Bordure du Pokemon actif au `confirm_attack` |
| `TIMELINE_PREDICTION_SLOTS` | `24` | Nombre de slots simulés par `predictCtTimeline` |
| `TIMELINE_VISIBLE_SLOTS` | `11` | Slots visibles simultanément (scroll à la molette) |

Constantes supprimées depuis plan 059 (remplaçaient le design ghost du plan 058) :
- `TIMELINE_GHOST_ALPHA`
- `TIMELINE_PREVIEW_SEPARATOR_COLOR`
- `TIMELINE_PREVIEW_SEPARATOR_COLOR_CSS`

La clé i18n `timeline.afterAction` (FR "Après action" / EN "After action") a également été supprimée.

---

## Profondeur des layers (depth)

Le layering garantit que les highlights passent **derrière** les sprites Pokemon (qui sont plus proches de la caméra en iso), et que le curseur reste toujours au-dessus des sprites.

| Layer | Depth | Usage |
|-------|-------|-------|
| Tiles plates (`elevation=0`) | `(x+y)*5 + h` (≈ 0–125) | Tiles de terrain au sol (iso-sort, `DEPTH_GRID_TILES = 0`) |
| Highlight move/attack (au sol) | `(x+y)*5 + h + 0.1` | Bleu déplacement, rouge attaque, outline de portée — tile au sol |
| Enemy range (au sol) | `(x+y)*5 + h + 0.15` | Overlay portée ennemie orange — tile au sol |
| Preview AoE (au sol) | `(x+y)*5 + h + 0.2` | Preview d'attaque — tile au sol |
| Curseur outline (au sol) | 500 (global) | Outline jaune pulsant au sol (`DEPTH_CURSOR_GROUND`) |
| **Tiles surélevées (`elevation>0`)** | **`520 + (x+y)*5 + h`** | `DEPTH_RAISED_TILE_BASE` (alias de `DEPTH_POKEMON_BASE`). Plan 065 — partage la même échelle depth que les Pokemon pour qu'un Pokemon derrière un pilier soit correctement occulté. |
| Highlight / preview / curseur sur tile surélevée | `520 + (x+y)*5 + h + offset` | Suit la tile (même base) + offsets habituels (`.1`, `.15`, `.2`) ou `+0.8` pour le curseur. |
| Pokemon (base) | `520 + (x+y)*5 + h + 0.5` | Sprites Pokemon (triés par Y, `DEPTH_POKEMON_BASE`) |
| Hover cursor (pokéball) | 960 | Pokéball + flèche au-dessus de la tile survolée |
| UI base | 1000 | Éléments UI de fond |
| Timeline | 1050 | Turn order |
| Info Panel | 1100 | Panel d'info Pokemon |
| Action Menu | 1200 | Menu d'actions |
| Tooltip | 1250 | Tooltip move |
| Battle Log | 1300 | Panel de log |
| Battle Text | 1500 | Texte flottant (dégâts, miss, etc.) |
| Victory overlay | 2000 | Écran de victoire (fond) |
| Victory content | 2001 | Écran de victoire (texte) |

> Historique : avant le bugfix du 2026-04-14, highlights (100–150) et Pokemon (200+) étaient inversés — les highlights passaient devant les sprites. `DEPTH_POKEMON_BASE` était à 200. Depuis plan 060, les overlays au sol (highlights, enemy range, preview) sont iso-sortés par tile et passent sous le Pokemon qui se tient dessus. Le curseur-outline, lui, est repassé en depth globale (`DEPTH_CURSOR_GROUND = 500`) en fin de plan 060 : son stroke déborde visuellement sur les tiles adjacentes, donc il doit dominer tous les voisins iso-sortés.

> Plan 065 (2026-04-20) — les **tiles surélevées** (`elevation > 0`) ont été promues dans l'espace depth `DEPTH_POKEMON_BASE` (constante alias `DEPTH_RAISED_TILE_BASE`). Avant ce changement, les tiles étaient dans `[0, 205]` et les Pokemon dans `[520+]` ; un Pokemon derrière un pilier était **toujours** affiché devant. Les tiles plates restent à `DEPTH_GRID_TILES = 0` pour ne pas polluer l'espace Pokemon avec les centaines de cellules de fond — elles passent toujours sous tout le reste, zéro ambiguïté. Les highlights, previews et curseurs sur une tile surélevée suivent la même base pour rester visuellement attachés à leur tile.

---

## Overlay Babylon — UI ancrée écran (cat. B)

> Phase 5 Jalon 2b. Source : `packages/renderer/src/styles/info-panel.css` + `tokens.css`.

### Contrat de couche (rappel)

Deux catégories d'UI sous `#game-overlay` (lui-même aligné pixel-près sur le canvas Babylon via `ResizeObserver`) :

| Catégorie | Classe | Ancrage | Scaling |
|-----------|--------|---------|---------|
| Monde (cat. A) | `.ui-world` | `transform: translate()` par frame (projection 3D→écran) | n/a (px directs) |
| Écran (cat. B) | `.ui-screen` | Bords du root overlay (CSS `position: absolute`) | container-query units |

> Ancien nom `.ui-chrome` → renommé `.ui-screen` (décision #468). `chromeLayer` → `screenLayer` dans `game-stage.ts`.

### Scaling container-query (cat. B)

Les panneaux écran (InfoPanel, timeline, menus) utilisent des **container-query units** plutôt que `--ui-scale` JS :

```css
#game-stage { container-type: size; container-name: stage; }

/* 1 px design @ 1920px de largeur stage */
--ip-px: calc(100cqw / 1920);
```

Usage : `padding: calc(8 * var(--ip-px))` = 8 px design → scale proportionnel à la largeur réelle du stage.

- `--ui-scale` (publié par `ResizeObserver` sur `#game-stage`) reste disponible comme fallback JS pour les cas où les container queries ne suffisent pas.
- Compat : Safari 2026 + Chrome + Firefox supportent les container queries (`cqw`/`cqi`).

### Garniture et arrondis mis à l'échelle de l'interface de combat (plan 190, décision #849)

Les panneaux posés au-dessus de la vue 3D vivent sur une police mise à l'échelle
(`font-size: calc(28px * var(--ui-scale))` sur `.bc-root`, plan 179 §C) alors que les jetons
globaux `--spacing-*` / `--radius-*` de `tokens.css` sont **fixes**. En 4K (`--ui-scale` = 2) le
texte doublait mais pas la boîte : la pastille d'instruction affichait ~56px de texte dans 4px de
garniture, la dialog de victoire dans 12px.

Famille locale déclarée sur `:where(.bc-root, .bc-left-col)` — sur le `:where()` partagé et non sur
`.bc-root`, parce que `.bc-left-col` est un **frère** de `.bc-root` (les deux appendus à l'hôte par
`battle-chrome.ts`), la même raison qui a fait naître ce bloc pour `--bc-edge` :

| Jeton | Valeur | Équivalent global fixe |
|---|---|---|
| `--bc-pad-xs` | `calc(4px * var(--ui-scale))` | `--spacing-xs` |
| `--bc-pad-sm` | `calc(6px * var(--ui-scale))` | `--spacing-sm` |
| `--bc-pad-md` | `calc(8px * var(--ui-scale))` | `--spacing-md` |
| `--bc-pad-lg` | `calc(12px * var(--ui-scale))` | `--spacing-lg` |
| `--bc-radius-sm` | `calc(4px * var(--ui-scale))` | `--radius-sm` |
| `--bc-radius-md` | `calc(6px * var(--ui-scale))` | `--radius-md` |

Mêmes `N` que `tokens.css`, donc aspect identique à la référence 1920. Complètent les `--bc-gap-xs`
(6px) et `--bc-gap-sm` (9px) du plan 179, qui ont d'autres `N` et restent en place.

**Règle** : dans ce sous-arbre, n'employer ni `--spacing-*` ni `--radius-*`. Les jetons globaux ne
sont **pas** redéfinis localement — le plan 179 l'avait déjà écarté, ils sont hérités par des
panneaux qui portent leur propre échelle en unités de requête de conteneur (`--ip-px`, `--wh-px`,
`--tt-size`), qu'un override casserait.

**Portée réelle** : `battle-chrome.css` est intégralement converti (seul `--target-min` subsiste,
volontairement — plancher tactile, décision #735), et `move-tooltip.css` l'est aussi (elle mettait
déjà sa police à l'échelle à 21px × `--ui-scale`, donc 42px en 4K dans 6px de garniture — le même
défaut). **Restent fixes**, décision humaine du 2026-08-27 de s'arrêter là : `components/button.css`
(`.tb-btn`, arrondi 4px — partagé avec le Team Builder, à corriger par un sélecteur ciblé
`.bc-menu .bc-btn`, jamais en place) et `turn-timeline.css` (écarts 4/4/6px). Consignés dans
le graphe, entités `backlog`.

Le `<h2>` de la dialog de victoire n'était stylé **nulle part** et prenait les valeurs par défaut du
navigateur — `font-size: 1.5em`, `margin-block: 0.83em` — donc des marges en `em` sur une police mise
à l'échelle : 84px de titre et ~70px de marge de chaque côté en 4K. Désormais explicite dans
`battle-chrome.css` (`.bc-victory h2`).

### Écrans pleins et modales sur grand écran : `--ui-px`

`--ui-scale` n'existe que dans `#game-stage`. Les écrans pleins (`.scr-root` : constructeur d'équipe,
sélection d'équipe, « Jouer en ligne ») et les modales (`.tb-dialog`) vivent dehors ; leur unité est
`--ui-px` (`tokens.css`), un pixel de maquette 1920×1080 obtenu par la **même formule** que `uiScaleFor`.

| Écran | `--ui-px` | Texte courant (`--font-size-md`) |
|---|---|---|
| jusqu'à 1920×1080 (une des deux dimensions suffit) | 1px | 22px |
| 2560×1440 | 1,33px | 29,3px |
| 3840×2160 | 2px | 44px |

- **Jamais sous 1px** : les petits écrans gardent leur jeu compact (`@media (height < 500px), (width < 900px)`).
- Au-delà de 1920×1080, un bloc de `tokens.css` redéfinit les jetons de police, d'espacement, de rayon
  et de largeur de modale sur ces deux hôtes, pas sur `:root` : les panneaux du combat en héritent et
  portent déjà leur échelle (décision #849).
- **Règle** : dans ces écrans, une taille écrite en dur s'écrit `calc(N * var(--ui-px))`, et le plafond
  d'un `clamp(…, vmin, …)` aussi, sinon il fige la taille en 4K.
- Un écran qui s'agrandit lui-même remet `--ui-px: 1px` sur sa racine (carte du monde, `--wm-scale`).
- Les cases natives prennent une taille, les curseurs natifs un `zoom` : leur dessin ne suit pas la police.

### Second référentiel de design mobile (plan 179)

Sous un petit stage, `--ui-scale` ne se calcule plus contre 1920×1080 mais contre **1280×720** (même ratio 16:9) : le *point zéro* du calcul bascule, rien ne cesse de scaler — ce n'est PAS le plancher de font-size par élément refusé le 2026-07-23 (la maquette reste homothétique). Contrepartie honnête : ça introduit un **palier discret** (le chrome grossit d'un coup au franchissement du seuil, pas continûment). Décision #733.

**Convention à copier pour tout futur composant scalé** :

- **Seuil, toujours les deux conditions** : `height < 500px` **ou** `width < 900px` — hauteur = téléphone tenu en paysage, largeur = tablette tenue en portrait (portrait reste jouable sur tablette, cf. overlay d'orientation). Même prédicat, en **syntaxe de plage** partout : JS (`game-stage.ts`), `@media`, `@container stage`. Décision #734 — pas de source unique possible (`@custom-media` non Baseline, une variable CSS n'est pas lisible dans une condition de media/container query).
- **Référence** : 1280×720 sous le seuil, 1920×1080 sinon. Constantes `MOBILE_DESIGN_REFERENCE_WIDTH/HEIGHT/MAX_HEIGHT/MAX_WIDTH` (`packages/ui-dom/src/game-stage.ts`).
- **Container queries** (InfoPanel `--ip-px`, HUD météo `--wh-px`, timeline `--tt-size`, panneau de case) répliquent le seuil via `@container stage ((height < 500px) or (width < 900px)) { --xx-px: calc(100cqw / 1280); }` — même mécanisme, la valeur de référence change dans le bloc.
- **`--type-chip-px`** (chip de type partagé, `type-chip.ts`) : toujours redéfini **sur la chip elle-même** (`.type-chip` ou `<sélecteur hôte> .type-chip`), jamais sur un ancêtre — une déclaration posée sur l'élément bat l'héritage d'un ancêtre, une valeur posée plus haut dans l'arbre (ex. `.tb-root`) reste sans effet mesurable. Repli obligatoire `var(--ui-scale, 1)` sur tout host hors `#game-stage` (ex. Team Builder, monté sur `#game-root`) : sans lui, `--ui-scale` est indéfini, le `calc()` amont devient invalide et l'icône retombe sur sa taille native. Décision #737.

Panneaux collapsés/stackés sous le seuil (style PokeRogue). Pas de shrink illisible.

### Tokens équipe et badges (tokens.css)

Ajoutés au Jalon 2b — miroir des constantes canvas dans `constants.ts` :

| Token | Valeur de référence | Usage DOM |
|-------|---------------------|-----------|
| `--team-1` … `--team-12` | Miroir `TEAM_COLORS[0..11]` | Fond/bordure panneau équipe, barre HP |
| `--color-badge-buff-bg` | Miroir `STAT_BADGE_BUFF_BG` (`#1a4a8a`) | Badge stat augmentée |
| `--color-badge-debuff-bg` | Miroir `STAT_BADGE_DEBUFF_BG` (`#8a1a1a`) | Badge stat diminuée |
| `--color-badge-volatile-bg` | Miroir `STAT_BADGE_VOLATILE_BG` (`#6a3a8a`) | Badge statut volatil |
| `--color-tempo-light` | `var(--green-500)` | Pastilles tempo CT léger (move bon marché) |
| `--color-tempo-medium` | `var(--yellow-400)` | Pastilles tempo CT modéré |
| `--color-tempo-heavy` | `var(--red-400)` | Pastilles tempo CT lourd (rejoue plus tard) |
| `--color-border-faint` | Semi-transparent blanc feutré | Bordure douce panneaux |
| `--color-state-danger` | `var(--red-400)` | État d'alerte d'un contrôle — case de l'écran de contrôles **vidée par un échange** (plan 186). Toujours doublé d'un repère non-couleur (astérisque) |

Pastilles « tempo » (`.bc-move-tempo`, `.tb-move-tempo`) : `●`/`○` 1–5 indiquant le poids du coût CT
d'un move (vert léger → ambre → rouge lourd), via `data-tempo`. Remplace l'ancienne colonne PP.

### Police PokemonEmeraldPro — `@font-face` dans tokens.css

Depuis le Jalon 2b, le `@font-face` de PokemonEmeraldPro est déclaré dans `tokens.css`. Cela garantit que tout point d'entrée charge la police sans tomber en fallback `monospace`.

---

## CSS vars — Team Builder DOM

Source canonique : `packages/app/src/styles/tokens.css`. Ces tokens s'appliquent à l'interface DOM du Team Builder. Pour les valeurs du rendu moteur (Babylon), `constants.ts` reste la source.

> La distinction est nette : **`tokens.css` = DOM HTML**, **`constants.ts` = rendu moteur (Babylon)**.

### Couleurs types Pokemon (badges)

Les couleurs de type sont extraites du pixel dominant des icônes `assets/ui/types/*.png` via sharp. Elles sont stockées comme CSS custom properties : `--type-fire`, `--type-water`, `--type-grass`, etc. (18 types). Le badge background = couleur icon → cohérence visuelle garantie.

### Spacing et padding

| Token | Usage |
|-------|-------|
| `--pad-control-*` | Padding des contrôles interactifs (inputs, selects, boutons textuels) |
| `--pad-chip-*` | Padding des chips/badges (badges types, tags items) |
| `--pad-icon-btn` | Padding uniform des boutons icônes (×, close) |
| `--target-min: 24px` | Taille tactile minimale (jouabilité au pouce, pas conformité WCAG — décision #752) — appliquée à tous les boutons icônes ; plancher relevé à 30px sous `pointer: coarse` **depuis `:root`**, un seul réglage pour tout le DOM (plan 206). Auparavant relevé localement sur le seul chrome de combat et la barre de placement (plan 179, décision #735) : la mesure du plan 206 a montré que le plancher n'était tenu nulle part ailleurs, le relèvement local a été retiré |
| `--glyph-cross-nudge: 0.083em` | Recalage optique du glyphe « × » dans un bouton de fermeture carré (`.tb-slot-card-clear`, `.tb-modal-close`) : `align-items: center` centre la boîte de ligne, pas l'encre du glyphe (qui déborde au-dessus du centre dans `PokemonEmeraldPro`). Un padding bas de moitié la corrige ; `translateY` ne marche pas, il décale tout le carré. Dépend de `line-height: 1` (plan 206) |
| `--glyph-cross-size` | Taille du glyphe « × », `calc(var(--target-min) * 1.1)` sous `pointer: coarse` seulement — le facteur porte sur l'encre (qui ne remplit qu'un tiers du cadratin), pas sur la boîte (plan 206) |

### Couleurs stats (barres stats Team Builder)

| Token | Stat |
|-------|------|
| `--stat-hp` | HP |
| `--stat-atk` | Attaque |
| `--stat-def` | Défense |
| `--stat-spa` | Attaque Spéciale |
| `--stat-spd` | Défense Spéciale |
| `--stat-spe` | Vitesse |

### Feedback

| Token | Usage |
|-------|-------|
| `--color-error` | Texte/bordure erreur (import Showdown invalide) |
| `--color-warn` | Texte/bordure avertissement (item non implémenté) |

### Typographie

| Token | Usage |
|-------|-------|
| `--font-size-xs` | Texte très petit (tags, notes) — anciennement `--font-size-min` |
| `--font-mono` | Pile police monospace (code Showdown, textarea import/export) |

### Variantes boutons

Les variantes de boutons utilisent `color-mix()` plutôt que des hex hardcodés : `--btn-primary-bg`, `--btn-ghost-hover`, `--btn-border`. Conforme `.claude/rules/css.md`.

### Architecture CSS (@layer)

```
@layer reset      ← html, body uniquement (margin 0, box-sizing)
@layer base       ← règles de base typographie, focus visible
@layer components ← composants Team Builder (button, modal, type-badge, topbar...)
@layer utilities  ← classes utilitaires (display, gap, flex...)
```

L'ordre des layers garantit que `components` l'emporte sur `base` sans `!important`. Le bug historique (`* { padding:0; margin:0 }` hors layer dans `index.html`) a été corrigé — wrappé dans `@layer reset`, scope réduit à `html, body`.

### Scrollbars fines (convention globale)

Dans `base.css`, règle globale appliquée à tous les éléments scrollables :

```css
* { scrollbar-width: thin; scrollbar-color: var(--color-border-surface) transparent; }
```

Résultat : scrollbars discrètes cohérentes sur tout l'écran (Firefox/Chrome). Évite les barres scrollbar native épaisses qui cassent les layouts compacts (ex: `.ts-team-row-portraits` en fenêtre étroite).

---

## CSS — Sandbox Studio (plan 091)

Source : `packages/renderer/src/styles/sandbox-studio.css` + tokens `tokens.css`.

### Règles de codage

- **Zéro inline style** dans `SandboxPanel.ts` et `LanguageToggle.ts` : toutes les couleurs et propriétés structurelles passent par classes CSS ou tokens. Hex literals hardcodés (`#222`, `#1a1a2e`, etc.) interdits dans les composants TS — décision #347.
- **Tokens plutôt que valeurs brutes** : les couleurs utilisent les custom properties de `tokens.css` (`--color-bg-elevated`, `--color-bg-surface`, `--color-border-surface`, `--color-text-muted`, `--color-text-secondary`, `--color-btn-*`).
- **Aucun `!important`** : les surcharges locales passent par la spécificité CSS, pas par `!important`.
- **Attributs `data-*` pour les variantes** : ex. `data-control-mode="ai|player"` sur `.sb-section` → CSS cible `.sb-section[data-control-mode="ai"] .sb-moves-grid { display: none }`.

### Classes `.sb-*`

| Classe | Usage |
|--------|-------|
| `.sb-section` | Section de panneau (accordion / groupe de contrôles) |
| `.sb-section-title` | En-tête de section |
| `.sb-grid` | Grid layout de contrôles |
| `.sb-col` | Colonne dans `.sb-grid` |
| `.sb-form-row[data-layout]` | Ligne de formulaire (layout `"inline"`, `"stack"`, etc.) |
| `.sb-form-label[data-width]` | Label avec largeur relative (`"sm"`, `"md"`, `"lg"`) |
| `.sb-form-input[data-size]` | Input avec taille (`"sm"`, `"md"`, `"lg"`) |
| `.sb-form-value` | Valeur affichée en lecture seule |
| `.sb-picker-card` | Carte cliquable (Pokemon picker, move picker) |
| `.sb-stepper` | Composant stepper (−/valeur/+) — généré par `Stepper.ts` |
| `.sb-stat-stages` | Grille des modificateurs de stat |
| `.sb-stat-cell` | Cellule stat dans `.sb-stat-stages` |
| `.sb-radio-group` | Groupe de radio buttons |
| `.sb-radio-option` | Option radio individuelle |
| `.sb-moves-grid` | Grille des 4 moves (partagée via `createMovesList`) |
| `.sb-strip-left` / `.sb-strip-right` | Bandes colorées gauche/droite (couleur équipe) |
| `.sb-language-toggle` | Bouton de bascule FR/EN en mode normal |
| `.lang-toggle-floating` | Variante flottante (position fixe hors sandbox) |

---

## Overlay UI Babylon (Phase 5 — contrat de couche)

> Renderer Babylon en cours (worktree `phase5-babylon`, plan 119). L'UI est 100% DOM/CSS au-dessus du canvas (décision D4, pas de `@babylonjs/gui`).

- **Canvas plein viewport, pas de letterbox** (décision #472) : `#game-stage` remplit 100% du viewport ; la caméra orthographique dimetric « comble » selon le ratio (montre plus/moins de scène). Zéro bande noire, tout ratio (ultrawide, mobile portrait). Révise les décisions 2a/2b #464-468 (qui partaient d'un stage letterboxé 16:9).
- **Structure** : `#game-root > #game-stage (container-type:size, container-name:stage) > (canvas + #game-overlay > .ui-world + .ui-screen)`. `.ui-world` = UI ancrée-monde (barres PV, curseur), reprojetée par frame. `.ui-screen` = panneaux ancrés-écran (InfoPanel, menus, Team Builder).
- **Scaling chrome (cat. B) via container-query units** : chaque métrique = `calc(N * --px)` avec `--px = calc(100cqw / 1920)` (1px design @ ref 1920), résolu contre `#game-stage`. 100% CSS, scale proportionnel à la taille du jeu sans JS. **Second référentiel mobile (plan 179, décisions #733–#734)** : sous `height < 500px` ou `width < 900px`, la référence bascule à 1280×720 (chrome ×1,5) — remplace l'ancien seuil `width < 768px` (jamais déclenché en paysage téléphone, exclusivement largeur). Voir § Second référentiel de design mobile ci-dessus pour la convention complète. `--ui-scale` (publié par `ResizeObserver`, même bascule côté JS via `MOBILE_DESIGN_REFERENCE_*`) reste un fallback pour le chrome hors container-query (journal, timeline, tooltip, chips).
- ~~**Adapter Team Builder prod-safe** (décisions #470-471) : overrides cqw cloisonnés dans `@container stage`, raw px wrappés `var(--tb-*, <px-original>)` → l'app prod (hors stage) garde son rendu d'origine.~~ **PURGÉ (2026-08-27, plan 190, décision #850)** : cet adaptateur était **toujours inerte en production** (`.tb-root` monté sur `#game-root`, pas `#game-stage` — reconfirmé 2026-08-06) depuis la suppression de `team-edit-harness.ts` (2026-07-20), et il n'a jamais été ressuscité — l'humain a préféré purger le code mort plutôt que rescaler l'écran en effet de bord (`team-builder-overlay.css` 216 → 78 lignes). Le Team Builder mobile passe par une media query classique scopée `.tb-root` (`@media (height < 500px), (width < 900px)`, plan 179), qui reste en place et n'est pas affectée. Le retour « l'app est trop petite en 4K » est traité par `--ui-px`, voir § Écrans pleins et modales sur grand écran.
- **Pistes différées best-practices** (validées agent, marché 2026) : ~~plancher font-size `max(calc(N·--px), Xpx)` pour 480-767px~~ **écarté sciemment (2026-07-23)** — au refacto CSS chrome rem→`px × --ui-scale`, l'humain a tranché « tout scaler sans plancher » (le plancher de **hit-area tactile**, lui, est retenu — 24-30px, décision #735) ; `--stage-scale` sur `:root` pour les modales `<dialog>` top-layer (qui échappent au container) ; cap ultrawide `min(100cqw/1920, 100cqh/1080)` ; `--ui-scale` barres PV monde pour 4K. ~~(2 éléments — indicateur de tour, pastille d'instruction — et la dialog de victoire scalent leur texte sans leur padding en 4K, point ouvert non tranché)~~ **RÉSOLU le 2026-08-27, décision #849** : voir § Garniture et arrondis mis à l'échelle ci-dessous. L'indicateur de tour n'était en réalité **pas** concerné (ses marges étaient déjà mises à l'échelle depuis le plan 179).

### Nom d'une forme dans la carte de combat

Une forme s'écrit sur deux lignes : l'espèce (23 px au lieu de 33), puis ce qui la distingue (`.ip-form`, 16 px,
couleur secondaire), coupées par `getPokemonNameParts`. Espèce, forme et types tiennent dans la hauteur du portrait
(60 px) : la carte garde la même taille que pour une espèce de base.

Une Méga porte son nom complet sur une seule ligne, à la même taille réduite (23 px), derrière le signe Méga.

### Constantes Babylon — caméra, depth, silhouette (Jalon 3a)

Source canonique : `packages/renderer/src/babylon/babylon-constants.ts`.

#### Caméra dimetric

| Constante | Rôle |
|-----------|------|
| `BABYLON_VIEW_SIZE` | Taille ortho de la caméra (demi-largeur monde visible) |
| `BABYLON_CAMERA_NEAR` | Plan de clipping near |
| `BABYLON_CAMERA_FAR` | Plan de clipping far |
| `BABYLON_DIMETRIC_ELEVATION` | Angle d'élévation de la caméra (vue dimetric) |
| `BABYLON_AZIMUTH_STEP` | Pas de rotation azimutale pour les snaps 90° (←/→) |
| `BABYLON_ROTATION_LERP` | Facteur d'interpolation (lerp) pour la rotation caméra animée |
| `BABYLON_CAMERA_PAN_LERP` | Facteur d'interpolation (lerp) du recentrage caméra (pan smooth sur le Pokemon actif) |
| `BABYLON_CAMERA_PAN_EPSILON` | Distance monde sous laquelle le pan snap sur sa cible (arrête le lerp) |
| `BABYLON_ZOOM_LEVELS` | Zoom **3 crans discrets** `[0.7, 1.1, 1.8]` (Vue d'ensemble / Moyen / Rapproché), facteurs ortho relatifs à `BABYLON_VIEW_SIZE` — plus haut = plus proche. La molette avance/recule d'1 cran par notch, clampé aux bornes du tableau (pas de zoom continu). |
| `BABYLON_ZOOM_DEFAULT_INDEX` | Index de départ dans `BABYLON_ZOOM_LEVELS` (`1` = Moyen) |
| `BABYLON_ZOOM_LERP` | Facteur d'interpolation (lerp) du zoom courant vers le cran cible sélectionné — même pattern que `BABYLON_ROTATION_LERP`/`BABYLON_CAMERA_PAN_LERP` (easing sur les transitions de cran, pas de saut sec) |
| `BABYLON_ZOOM_LERP_EPSILON` | Distance en-dessous de laquelle le zoom snap sur sa cible (arrête le lerp) |

**Zoom à crans (2026-07-22)** : le zoom caméra est passé d'un scale continu à **3 niveaux fixes**, avec easing entre crans (`IsometricCamera.tick`, `packages/render-babylon/src/isometric-camera.ts`), même pattern que l'azimut/pan (index cible + lerp par frame). `zoomByWheel(deltaY)` avance/recule d'1 index par notch de molette et clamp `[0, ZOOM_LEVELS.length - 1]`. Les anciennes constantes de zoom continu (`ZOOM_MIN`/`ZOOM_MAX`/`ZOOM_STEP`) sont **supprimées** — remplacées par `ZOOM_LEVELS`/`ZOOM_DEFAULT_INDEX`. Constantes sources dans `packages/view-core/src/constants.ts` (`ZOOM_LEVELS`, `ZOOM_DEFAULT_INDEX`, `ZOOM_LERP`, `ZOOM_LERP_EPSILON`), re-exportées côté Babylon sous préfixe `BABYLON_` (`babylon-constants.ts`). Portée réduite vs le besoin initial : le cadrage/bornes **adaptatifs à la taille de la carte** (backlog 2026-06-19) est écarté pour l'instant — consigné dans le graphe, entités `backlog`.

#### Sprites

| Constante | Rôle |
|-----------|------|
| `BABYLON_SPRITE_PIXELS_PER_UNIT` | Densité sprite en px/unité Babylon (= densité tile = 24 px/u, parité 1:1). Décision #455. |
| `BABYLON_SPRITE_GROUND_OFFSET_PX` | Offset Y pieds → centre du frame (fallback = 5 si `offsets.json` absent). Décision #462. |
| `BABYLON_HUD_ANCHOR_MARGIN_PX` | Marge verticale en px écran entre la tête du sprite et la barre de PV (= 20). Décision #463. |

#### Occlusion & silhouette (Jalon 3a)

| Constante | Valeur | Rôle |
|-----------|--------|------|
| `BABYLON_SPRITE_DEPTH_BIAS` | `0.0025` | Biais depth appliqué par `SpriteDepthPlugin` pour positionner le `gl_FragDepth` du sprite légèrement devant sa tile d'ancrage, évitant le z-fighting avec le terrain tout en permettant l'occlusion par le relief plus haut. Décision #473. Sous le point de pied, la profondeur suit le plan horizontal du sol (pente tirée de la caméra) au lieu de rester constante : les pattes larges d'un grand sprite ne s'enfoncent plus dans une case de même hauteur, un relief plus haut les cache toujours. |
| `BABYLON_SILHOUETTE_ALPHA` | `1` | Opacité de la silhouette X-ray (couleur d'équipe pleine). La silhouette est un 2e plane avec `depthFunction=GREATER` + pas d'écriture depth, rendu en `renderingGroupId 1`. `setRenderingAutoClearDepthStencil(1, false)` préserve le depth buffer du groupe 0. Décision #474. |

#### États sprite intrinsèques (Jalon 3d)

| Constante | Valeur | Rôle |
|-----------|--------|------|
| `BABYLON_SEMI_INVULNERABLE_LIFT` | `1.5` | Lift en unités monde appliqué au billboard quand un Pokémon est en état semi-invulnérable de vol (Vol/Bounce/Fly). L'ombre reste au sol. Décision #481. |
| `BABYLON_PULSE_PERIOD_MS` | `900` | Période en millisecondes du pulse de respiration emissive du sprite actif (`setActive`). |
| `BABYLON_DAMAGE_FLASH_DIM_EMISSIVE` | `0.25` | Niveau de gris de la valeur emissive pendant un flash de dégâts (`flashDamage`). Le matériau oscille entre emissive nulle et `(0.25, 0.25, 0.25)` pour signaler le coup. |

#### Décorations — meshes voxel (annule Jalon 3e billboards 2D, décision #690)

Les décorations (arbre, herbe haute, rochers 1×1/2×2) sont passées de billboards 2D face caméra à des **meshes voxel `.glb`**, rendus par `packages/render-babylon/src/babylon-decorations.ts` (pipeline mirroré sur `babylon-entry-hazards.ts`, plan 131). Décision #690 (graphe, entités `decision`) et `docs/babylon/` pour le détail technique complet (pipeline d'export, lift auto-mesuré, axe Z-up Goxel).

Constantes **supprimées** (billboards 2D retirés) : `BABYLON_DECORATION_FOOT_DROP` et `BABYLON_DECORATION_DEPTH_BIAS` — n'existent plus dans `babylon-constants.ts`. `BABYLON_GRASS_ALPHA_INDEX` (alphaIndex du plane ALPHABLEND tall-grass) supprimée également. `BABYLON_SHADOW_ALPHA_INDEX` **reste** (ombre au sol du Pokémon, sans lien avec les décorations).

**Vent (shader)** : `packages/render-babylon/src/shaders/decoration-wind-plugin.ts` — nouveau dossier `shaders/`, convention pour les plugins de matériau (`MaterialPluginBase`) du renderer Babylon. `DecorationWindPlugin` déplace les sommets horizontalement, pondéré par la hauteur du sommet dans le mesh (base figée au sol, seul le haut ondule — tronc/racines/pied d'herbe ne bougent jamais). Constantes de tuning dans `babylon-decorations.ts` :

| Constante | Valeur | Rôle |
|-----------|--------|------|
| `WIND_PERIOD_MS` | `2600` | Période du cycle de vent (ms), horloge partagée par tous les plugins de vent actifs |
| `TREE_WIND_AMPLITUDE` | `0.035` | Débattement horizontal (unités monde) du sommet de l'arbre à pleine amplitude |
| `GRASS_WIND_AMPLITUDE` | `0.07` | Débattement horizontal de l'herbe haute — plus "ressort" que l'arbre |

Herbe haute rendue dans `BABYLON_SPRITE_RENDERING_GROUP` (groupe des sprites, `2`) pour ne jamais déclencher la silhouette X-ray (les unités se tiennent *dans* l'herbe, pas derrière). Rochers et arbre restent en `renderingGroupId 0` (avec le terrain) — occlusion normale, comme les entry hazards.

#### Style des objets voxel (lot à juger, `scripts/voxel-props/`)

- Une idée par objet, lisible de loin : tronc court et grosse tête, toit aussi haut que les murs.
- Rond pour ce qui pousse, plans cassés pour la pierre, droit pour le bâti.
- Trois tons par matière : lumière vers le jaune en haut, ombre vers le bleu dessous. Pas de contour.
- Les tons vont par plaques de deux voxels ou plus, jamais en points isolés.
- `stand` range l'objet : `inside` (souple et haut, on entre), `on` (ras du sol, on marche dessus), `under` (on passe dessous), rien pour ce qui bloque. Dans et sur se dessinent dans le groupe des sprites, sinon la silhouette du Pokémon caché traverse les brins ; une plante de moins de 1,2 unité s'aplatit sur la case occupée, une plus haute pousse au bord de la case.
- 24 voxels par case, posé sur `z = 0`. Ce qui pousse déclare `wind` (déplacement du sommet) ; le pied reste fixe.
- Inspiré des jeux, jamais repris d'un jeu : ni modèle ni texture extraits.

#### Curseur FFTA hover (chantier Post-Babylon d — révise Jalon 3c)

Le curseur de survol est désormais un **mesh voxel 3D unique** (`cursor.glb`, modélisé à l'origine sur voxigen.io), chargé via GLTF. Il tourne avec la caméra (vrai objet 3D), est opaque (`hasVertexAlpha=false`), et n'est **pas configurable** (aucun switch de variantes — décision #514). La mécanique de switch (touche H, `HOVER_CURSOR_OPTIONS`, 4 PNG) est retirée. Source éditable (pipeline Goxel, décision #681) : `assets-src/voxel/goxel/cursor.gox` — ancienne source Voxigen archivée en `assets-src/voxel/voxigen/cursor.vxb`.

| Constante | Valeur | Rôle |
|-----------|--------|------|
| `BABYLON_HOVER_CURSOR_GAP` | `0.35` | Décalage vertical en unités monde entre la surface de la tuile et la base du curseur quand aucun Pokémon n'est présent. Quand un Pokémon occupe la tuile, le curseur se lève à `spriteTopOffsetY` (fallback `BABYLON_SPRITE_HEAD_LIFT_FALLBACK`). Décision #479 / #515. |

#### Rendering groups (refonte silhouette terrain-only — plan 120)

| Constante | Valeur | Rôle |
|-----------|--------|------|
| `BABYLON_SILHOUETTE_RENDERING_GROUP` | `1` | Meshes silhouette X-ray — testent la depth vs terrain seul (group 0). |
| `BABYLON_SPRITE_RENDERING_GROUP` | `2` | Sprites Pokémon — s'occluent normalement et ne réalimentent pas le test silhouette (plus de X-ray entre Pokémon). |
| `BABYLON_HOVER_CURSOR_RENDERING_GROUP` | `3` | Curseur FFTA + flèches direction — toujours visibles, hors test silhouette. (Était `2`.) |

Group 0 = terrain / décor / ombres. `setRenderingAutoClearDepthStencil(2, false)` conserve la depth terrain pour les sprites. Décision #489.

#### Tile highlights & picking (Jalon 3b)

| Constante | Valeur | Rôle |
|-----------|--------|------|
| `BABYLON_TILE_HIGHLIGHT_Z_OFFSET` | `-2` | Polygon offset (`material.zOffset`) appliqué aux quads de surbrillance pour les rendre flush sur la face top des tiles extrudées sans lift world-Y (un lift décalait le quad en projection ortho et faisait baver la couleur sur les arêtes des murs). Décision #478. |
| `BABYLON_TILE_OUTLINE_Y_OFFSET` | `0.02` | Micro-lift world-Y appliqué aux `LineSystem` de contour de portée. Les lignes Babylon ne supportant pas le polygon offset, un léger décalage Y évite le z-fighting avec la tile sans artifact géométrique visible. Décision #478. |
| `BABYLON_TILE_HIGHLIGHT_ALPHA` | `0.4` | Alpha des fills de surbrillance (move bleu, attack rouge, retreat cyan, enemy orange). |
| `BABYLON_TILE_CURSOR_WIDTH` | `0.05` | Épaisseur (unités monde) du contour jaune `CURSOR_COLOR` du curseur de survol de tile. Rendu via `GreasedLine` car WebGL n'épaissit pas les lignes 1px (`lineWidth` ignoré). |
| `BABYLON_TILE_RANGE_OUTLINE_WIDTH` | `0.06` | Épaisseur (unités monde) du contour de portée attaque/déplacement. Rendu via `CreateGreasedLine` (remplace `CreateLineSystem`, qui ne donnait qu'un trait 1px). Recette Phase 5 (décision #498 context). |
| `BABYLON_PICK_DRAG_THRESHOLD_PX` | `5` | Seuil en pixels de déplacement de la souris entre `pointerdown` et `pointerup` en-dessous duquel l'événement est interprété comme un **clic** (sélection de tile) et non un **pan** caméra. |
| `BABYLON_TILE_HEIGHT_SCALE` | `0.866` | Aplatissement des faces latérales des tuiles dans `tileBodyHeight` (le diamant du dessus / footprint reste 1×1). Applique le ratio mur:largeur du pipeline 2D (`TILE_ELEVATION_STEP 16 : TILE_WIDTH 32`) à la caméra iso vraie 35.26°. Décision #497. |
| `BABYLON_ATTACK_DEPTH_BIAS` | `0.012` | Biais foot-depth additionnel pendant une animation d'attaque (`setAttacking`). Une tuile coplanaire ne clippe plus le sprite ; les tuiles plus hautes / piliers occludent encore (biais < un pas de hauteur). Décision #499. |

Constantes **supprimées** en recette Phase 5 : `BABYLON_GRASS_ALPHA_INDEX` (herbe migrée groupe terrain → sprite, décision #496) et `BABYLON_MOVE_JUMP_ARC` (arc de saut remplacé par `BABYLON_JUMP_VERTICAL_LEAD`, décision #492).

#### Placement — zones de spawn (Jalon 4a étape 6)

Source canonique : `packages/renderer/src/constants.ts`.

| Constante | Rôle |
|-----------|------|
| `TILE_SPAWN_ZONE_INACTIVE_ALPHA` | Alpha des quads de surbrillance pour une zone de spawn inactive (aucune pose en cours du joueur courant). |
| `TILE_SPAWN_ZONE_OCCUPIED_ALPHA` | Alpha des quads de surbrillance pour une case de zone déjà occupée par un Pokemon placé. |

La couleur des quads est celle de l'équipe (`TEAM_COLORS[playerIndex]`) injectée à l'appel `setSpawnZones(zones, teamColor, inactiveAlpha, occupiedAlpha)` dans `babylon-tile-highlights.ts`. Les constantes `_ACTIVE_COLOR` / `_OCCUPIED_COLOR` ont été supprimées (code mort).

#### Zones de Champ (field terrains) — Jalon 3e

Source canonique : `packages/renderer/src/babylon/babylon-constants.ts`.

| Constante | Valeur | Rôle |
|-----------|--------|------|
| `BABYLON_FIELD_TERRAIN_FILL_ALPHA` | `0.3` | Alpha du fill de zone de Champ. Blend alpha standard retenu (le blend additif 2D était trop agressif sur les textures claires). Décision #483. |
| `BABYLON_FIELD_TERRAIN_ALPHA_INDEX` | `2` | `alphaIndex` des quads ALPHABLEND de fill — au-dessus de l'ombre (`0`), sous les sprites. Convention alphaIndex obligatoire. Décision #483. (NB : l'herbe n'utilise plus d'alphaIndex depuis sa migration en groupe sprite, décision #496.) |
| `BABYLON_FIELD_TERRAIN_OUTLINE_WIDTH` | `0.04` | Largeur du contour `GreasedLine` en world units. Insetté d'une demi-largeur vers l'intérieur de la tile pour anti-clip murs voisins plus hauts. Décision #484. |

#### Liquides — transparence, cuvette, immersion, écume (plan 166)

Source canonique : `packages/render-babylon/src/terrain-extruder.ts`, `babylon-constants.ts`, `shaders/water-foam-material.ts`, `directional-billboard.ts`, `combat-scene.ts` ; ratios `LIQUID_SURFACE_RATIO`/`LIQUID_DEPTH_RATIO` dans `packages/view-core/src/constants.ts` (ré-exportés `BABYLON_LIQUID_SURFACE_RATIO`/`BABYLON_LIQUID_DEPTH_RATIO`).

Le sol entier est un mesh par matériau, qui ne garde que les faces visibles (`terrain_<top|side|liquid>_<texture>`, plan dans `packages/view-core/src/terrain-faces.ts`). Chaque case liquide y met soit un fond et une nappe, soit une colonne pleine, selon le groupe :

- **Eau (`water`) et marais (`swamp`)** : un fond opaque (0 → 3/6 du corps, pickable, texture sable) et une nappe translucide `terrain_liquid_*` (3/6 → 5/6, non pickable). La surface commune à **5/6** laisse **1/6** d'air sous le sol solide voisin = l'effet cuvette.
- **Eau profonde (`deep_water`) et lave (`lava`)** : **colonne pleine unique 0 → 5/6**, pas de fond séparé — l'eau profonde se lit "sans fond visible", la lave comme un corps de roche en fusion continu (2026-07-23 : la lave a rejoint cette branche, quittant le groupe fond+nappe initial du plan 166 — supprime le seam demi-bloc visible à 3/6 entre un fond roche et une nappe distincte).

Les faces latérales intérieures entre deux tuiles liquides adjacentes ne sont pas dessinées : un bassin continu, sans « murs sous l'eau ». Entre eau profonde et eau peu profonde, la paroi reste dans un mesh jamais dessiné (`terrain_aim_*`) : sans elle, un rayon passé sous la surface traverserait l'eau profonde sans rien viser.

| Constante | Valeur | Rôle |
|-----------|--------|------|
| `LIQUID_SURFACE_RATIO` | `5/6` | Sommet de la nappe/colonne liquide — commun à tous les liquides. |
| `LIQUID_DEPTH_RATIO` | `3/6` | Sommet du fond (eau/marais/lave) **et** ancrage des pieds d'un Pokemon au sol sur liquide. |
| `BABYLON_LIQUID_ALPHA_BY_GROUP` | eau `0.84`, eau profonde `0.75`, marais `0.99`, lave `0.9999` | Opacité de la nappe/colonne par groupe — marais trouble, eau profonde la plus claire, lave quasi-opaque mais reste dans la passe transparente (jamais de X-ray de la silhouette d'un mon immergé). |
| `BABYLON_LIQUID_WATER_ALPHA` | `0.84` | Fallback si un groupe liquide n'a pas d'entrée dédiée. |
| `BABYLON_LIQUID_SURFACE_ALPHA_INDEX` | `1` | `alphaIndex` de la nappe/colonne — après l'ombre (`0`), avant l'écume/les Champs (`2`). |
| `BABYLON_WATER_FOAM_ALPHA_INDEX` | `2` | `alphaIndex` de l'écume de flottaison — dessinée après la nappe pour lire par-dessus l'eau. |
| `BABYLON_LIQUID_HIGHLIGHT_ALPHA_INDEX` | `2` | `alphaIndex` d'une surbrillance de portée / zone de déploiement posée sur une case liquide — le quad passe dans le groupe sprite (celui de la nappe) pour être dessiné après elle, sinon le marais (alpha 0,99) le recouvre. Les previews y gardent `3`. Plan 219. |

**Rendering group** : la nappe/colonne translucide est dessinée dans `BABYLON_SPRITE_RENDERING_GROUP` (groupe 2, comme les billboards Pokemon), pas dans le groupe terrain (0) — diverge du draft initial. Conséquence : elle est dessinée **après** les billboards → un Pokemon immergé est vu **à travers** l'eau, tout en restant occulté par le terrain plus haut devant (depth partagée, `disableDepthWrite` sur son matériau). Elle ne déclenche jamais la silhouette X-ray (pas d'écriture depth) — seuls les vrais murs terrain (groupe 0) la déclenchent. Décision #693.

**Immersion des sprites** (`directional-billboard.ts`/`combat-scene.ts`) : un Pokemon **au sol** sur une tuile liquide a ses pieds ancrés à `LIQUID_DEPTH_RATIO` (3/6) au lieu du sommet plein ; Volant/Lévitation restent au sommet (`LIQUID_SURFACE_RATIO`, 5/6), au-dessus de la nappe.

**Écume de flottaison** (`shaders/water-foam-material.ts`, nouveau, ajouté en human-testing — hors périmètre du draft v1) : `ShaderMaterial` pixel-art procédural — une bande d'écume + gouttes éparses à la ligne de flottaison d'un Pokemon immergé. Grille de pixels calée sur la taille monde du quad × pixels-par-unité du jeu (pixels à l'échelle jeu, jamais étirés). Tri par `gl_FragDepth` = foot-depth du sprite immergé (devant lui, derrière un vrai bloc terrain). Teinte par liquide (`BABYLON_LIQUID_FOAM_COLOR_BY_GROUP` : eau `0xeaf7ff`, eau profonde `0xdcefff`, marais `0xd7e2b4`, lave `0xffd98a` ; fallback `BABYLON_LIQUID_FOAM_COLOR_DEFAULT`). Retirée dès qu'un Pokemon quitte le liquide (au premier pas de sortie, pas en fin d'animation).

**Anim de déplacement — mode vertical `flat`/`step`/`jump`** (`view-core/movement-animation.ts`) : un changement de hauteur ≤ `MAX_STEP_HEIGHT_DIFF` (0.5, demi-bloc) non-rampe est désormais un **step** (pose Walk, sans saut) plutôt qu'un `Hop` — évite la fausse glissade diagonale sur un demi-bloc ou à l'immersion/sortie d'un liquide (le dip est forcé en step). Au-delà de 0.5 (falaise), le mode reste `jump` (Hop inchangé). `selectMovementAnimation` ne distingue plus que jump/non-jump ; `movementVerticalMode` pilote l'easing vertical fin (`stepVerticalProgress`, `combat-scene.ts`) côté renderer.

**Hauteur des tuiles liquides** (`tileset.tsj`) : les liquides `full` restent `height=1.0` (rendu 6-tranches à pleine hauteur). Le « demi-bloc » ne concerne que le gameplay — un mon s'enfonce à 3/6 (= `0.5`) via la submersion, lu comme un `step` au déplacement (voir `docs/tileset-mapping.md`, décision #697).

**Animation procédurale des liquides** (2026-07-23, `shaders/liquid-shimmer-plugin.ts`) : `LiquidShimmerPlugin` (`MaterialPluginBase`, mirroré du vent des décorations, `decoration-wind-plugin.ts`) anime la surface **translucide** de chaque liquide par-dessus sa texture statique — le fond (sable/roche en fusion) ne bouge jamais. Ce n'est **ni du palette-cycling ni des frames** : les sheets PMD source n'en contiennent pas (leur animation en jeu est une rotation de palette moteur, absente des rips ; voir `docs/tileset-mapping.md` § Provenance). Approche procédurale choisie délibérément. Piloté par `scene.onBeforeRenderObservable` (temps en secondes, `plugin.time`), 3 effets combinables et tunables par liquide via `BABYLON_LIQUID_SHIMMER_BY_GROUP: Record<string, LiquidShimmerParams>` (`babylon-constants.ts`) :

- **Lueur/assombrissement par zones** (`blob`, signé) : patches localisés d'un champ 2D animé qui éclaircissent (`> 0`, lave = bulles chaudes qui pulsent en place) ou assombrissent (`< 0`, marais = zones sombres). Deux modes via `blobPatternCycle` : `0` = churn en place (bulles qui popent, lave) ; `1` = cycle de **3 patterns fixes** cross-fadés par cosinus lents, zones qui apparaissent/disparaissent sans dériver (marais). `blobScale`/`blobSpeed`/`blobDrift` réglent fréquence spatiale, vitesse de churn, vitesse de glisse le long du flux.
- **Vague de scintillement directionnelle** (`sparkle`) : une bande brillante voyageuse + glints scintillants épars — eau claire Ouest→Est, eau profonde en diagonale (plus calme). `sparkleScale`/`sparkleSpeed` réglent fréquence et vitesse de la vague.
- **Ondulation verticale** (`ripple`) : léger bob vertical de la surface (amplitude en world units, ≈24 px/unité → `0.03` ≈ ¾ px), `rippleSpeed`/`phaseFreq` réglant l'oscillation et le déphasage spatial entre voisins.

`flowX`/`flowZ` fixent l'axe de flux monde-XZ pour `sparkle` et l'advection de `blob` — Est = `+Z`, Ouest = `−Z`, Sud = `+X`, Nord = `−X` (cf. `direction-arrow-layout.ts`) : eau claire `(0, 1)` = Ouest→Est, eau profonde `(1, 1)` = diagonale Nord-Ouest→Sud-Est. **Pixel-perfect** : tout échantillonnage monde-XZ est snappé à la grille de texels de la texture (`BABYLON_LIQUID_SURFACE_PIXELS_PER_UNIT = 24`, 24×24 px/tuile) avant d'être injecté dans les fonctions de bruit — les effets rendent en cellules pixel-art nettes, jamais en dégradé lissé sous-pixel.

Décisions #691–#697, #707.

### Constantes Babylon — chrome combat (Jalon 4b/4c)

| Constante | Valeur | Rôle |
|-----------|--------|------|
| `BABYLON_TILE_PREVIEW_ALPHA_INDEX` | `3` | `alphaIndex` (sur le mesh) des quads de preview de ciblage — au-dessus des highlights de portée / herbe (`1`) / Champs (`2`), donc rendus en dernier (focus joueur). Plan 121 4b-5. |
| `BABYLON_FLOATING_TEXT_LIFT` | `1.0` | Lift world-Y (tiles) appliqué à la tuile avant projection écran, pour que le texte flottant de combat monte au-dessus de la tête du sprite. Passé de 1.5 → 1.0 lors du port moteur (phase retours). Plan 122 4c-1 + retours. |
| `BABYLON_JUMP_VERTICAL_LEAD` | `0.45` | Décalage de phase de l'axe vertical d'un arc de saut : le sprite atteint l'apex avant le milieu du pas (≤ 0.5), de sorte que la montée s'effectue entièrement au-dessus de la tile de départ et la descente au-dessus de la tile d'arrivée. Évite la pénétration géométrique du flanc d'une falaise, visible via la silhouette X-ray. Remplace `BABYLON_MOVE_JUMP_ARC`. Phase recette. Décision #492. |
| `BABYLON_ATTACK_ANIMATION_MAX_MS` | `1000` | Cap de sécurité (ms) : resolve la Promise d'attaque même si l'anim est absente ou la scène détruite mid-attaque (anti-hang de la queue). Plan 122 4c-3. |
| `BABYLON_KNOCKBACK_SHAKE_AMPLITUDE` | `0.12` | Amplitude max (tiles, axe world-X) de la secousse « knockback bloqué ». Plan 123 4d-2. |
| `BABYLON_KNOCKBACK_SHAKE_DURATION_MS` | `250` | Durée totale (ms) de la secousse « knockback bloqué ». Plan 123 4d-2. |
| `BABYLON_KNOCKBACK_SHAKE_CYCLES` | `3` | Nombre d'oscillations gauche-droite dans la secousse (sin amorti `× (1 − progress)`). Plan 123 4d-2. |
| `BABYLON_PREVIEW_FLASH_DIM_EMISSIVE` | `0.35` | Gris émissif le plus sombre du pulse de flash confirm-cible (le pulse fait varier l'émissif). Plan 123 4d-3. |
| `BABYLON_PREVIEW_FLASH_PERIOD_MS` | `600` | Période complète (ms) du pulse sinus émissif du flash de prévisualisation (aller-retour yoyo : 2 × durée du flash). Plan 123 4d-3. |
| `BABYLON_CONFUSION_WOBBLE_ANGLE` | `5°` (rad) | Angle de roll max du wobble de confusion. Appliqué sur `rotation.z` du plan sprite (enfant non-billboard d'un pivot billboard). Plan 123 4d-6. |
| `BABYLON_CONFUSION_WOBBLE_PERIOD_MS` | `1200` | Période complète (ms) du sinus de wobble confusion. Plan 123 4d-6. |

### HUD monde moteur — port DOM→moteur (phase retours, commit 9d1f731)

> Décision #487 appliquée : la catégorie A (UI ancrée-monde) est rendue en **moteur Babylon** (quads/DynamicTexture), non plus en DOM-projeté. `babylon-sprite-overlays.ts` (DOM `.ui-world` + `projectAnchors`) remplacé par trois modules moteur + un helper partagé.

#### Modules introduits

| Module | Rôle |
|--------|------|
| `babylon-sprite-hud.ts` | Barre PV + icône statut + preview dégâts par sprite. Billboards parentés au root sprite (`BILLBOARDMODE_ALL`). |
| `babylon-text-plane.ts` | Helper DynamicTexture partagé (texte pixel NEAREST, réutilisé par HUD et texte flottant). |
| `babylon-champ-pill.ts` | Badge compteur de Champ billboardé, remplace le DOM projeté `.field-terrain-pill`. |

Modules **supprimés** : `babylon-sprite-overlays.ts`. CSS **supprimés** : `sprite-overlay.css`, `floating-text.css`.

Texte flottant et pastille Champ également portés en moteur (même approche quad billboard).

#### Constantes HUD monde (source : `babylon-constants.ts`)

| Constante | Valeur | Rôle |
|-----------|--------|------|
| `BABYLON_HUD_RENDERING_GROUP` | `3` | Rendering group des éléments HUD monde — toujours au-dessus du terrain et des sprites (avec le curseur/flèches). |
| `BABYLON_HP_BAR_WIDTH` | `0.78` | Largeur de la barre PV en unités monde. |
| `BABYLON_HP_BAR_HEIGHT` | `0.12` | Hauteur de la barre PV en unités monde. |
| `BABYLON_HUD_STATUS_ICON_SIZE` | `0.26` | Côté du quad icône statut (aspect-correct, en unités monde). |
| `BABYLON_HUD_STATUS_GAP` | `0.06` | Espacement entre la barre PV et l'icône statut. |
| `BABYLON_HUD_DAMAGE_TEXT_HEIGHT` | `0.52` | Hauteur du texte de preview dégâts (unités monde). |
| `BABYLON_HUD_DAMAGE_TEXT_GAP` | `0.0` | Décalage vertical entre la barre et le texte dégâts (0 = aligné sous la barre). |
| `BABYLON_FLOATING_TEXT_HEIGHT` | `0.62` | Hauteur du plan texte flottant (unités monde). |
| `BABYLON_FLOATING_TEXT_RISE` | `0.7` | Distance verticale de montée (unités monde) pendant le fade du texte flottant. |
| `BABYLON_FLOATING_TEXT_SECONDARY_SCALE` | `0.8` | Scale du texte secondaire (efficacité de type sous les dégâts). |
| `BABYLON_FLOATING_TEXT_LIFT` | `1.0` | Lift appliqué au-dessus de la tête du sprite pour le texte flottant (passé de 1.5 → 1.0 en phase retours). |
| `BABYLON_CHAMP_PILL_HEIGHT` | `0.5` | Hauteur du badge compteur de Champ (unités monde). |
| `BABYLON_CHAMP_PILL_LIFT` | `0.6` | Lift vertical de la pastille Champ au-dessus de la tile centrale. |
| `BABYLON_HUD_TEXT_FONT_PX` | `32` | Taille de fonte (px) dans la DynamicTexture HUD. |
| `BABYLON_HUD_TEXT_PADDING_PX` | `8` | Padding interne (px) dans la DynamicTexture HUD. |

**Constantes locales module (barre PV, `babylon-sprite-hud.ts`)** — non exportées, valeurs de référence :

| Constante locale | Valeur | Rôle |
|------------------|--------|------|
| `BAR_TEXTURE_HEIGHT` | `40` | Hauteur en px de la DynamicTexture barre PV (résolution interne). |
| `BAR_BORDER_PX` | `6` | Épaisseur de la bordure (px) dans la texture. |
| `BAR_RADIUS_PX` | — | Rayon de coin arrondi (`roundRect`) de la barre (valeur calculée à partir de `BAR_BORDER_PX`). |

Rendu : `roundRect` canvas NEAREST (pixel art), scaling Babylon → dimensions monde. Le filtre NEAREST garantit un rendu pixel-art cohérent avec les sprites PMDCollab.

#### Constantes texte de combat (source : `packages/renderer/src/constants.ts`)

| Constante | Valeur | Rôle |
|-----------|--------|------|
| `BATTLE_TEXT_DURATION_MS` | `1000` | Durée totale (ms) avant disparition du texte flottant. Réduit de 3500 → 1000 en phase retours (textes trop lents à disparaître). |
| `BATTLE_TEXT_QUEUE_DELAY_FACTOR` | `0.5` | Facteur multiplicateur appliqué à `BATTLE_TEXT_DURATION_MS` pour calculer le délai entre deux textes en file d'attente multi-hit. |
| `BATTLE_TEXT_QUEUE_DELAY_MS` | dérivé | `= BATTLE_TEXT_QUEUE_DELAY_FACTOR × BATTLE_TEXT_DURATION_MS`. N'est plus une constante fixe indépendante. |

#### Multi-hit HP stepping

Le stepping PV multi-hit (décrément progressif des PV à chaque texte flottant d'une séquence multi-hit) est synchronisé sur le tick du texte flottant dans `battle-orchestrator`. Chaque décrément correspond à un `DamageDealt` dans la queue de la séquence.

#### Centrage caméra

La caméra est centrée sur le milieu géométrique de la map (calculé depuis `MapDefinition.width`/`height`) plutôt que sur la tile (0,0). Garantit que les cartes asymétriques (large ou haute) restent lisibles d'emblée.

#### Police pixel globale

La police `PokemonEmeraldPro` est déclarée sur `body` (CSS global), de sorte que les contrôles natifs (boutons `<button>`, `<select>`, etc.) héritent automatiquement de la police pixel art sans surcharge inline.

**`.field-terrain-pill`** — portée en moteur (phase retours) via `babylon-champ-pill.ts` (billboard DynamicTexture, toujours visible). L'ancienne version DOM projetée (`.field-terrain-pill` dans `game-overlay.css`, `--field-terrain-pill-bg/border`, `opacity:0.5`, limitation depth-buffer — décision #485) est **supprimée**.

#### Picker de direction placement — flèche voxel glTF (plan 120)

Source canonique : `packages/renderer/src/babylon/babylon-constants.ts`.

Le picker est rendu en moteur Babylon via un **modèle voxel** `arrow.gltf` (Goxel), un clone par direction voisine, posé à plat à hauteur de tête. Chargé via `@babylonjs/loaders` + `loadAssetContainerAsync`. Échelle 1 voxel = 1 px sprite (`1/BABYLON_SPRITE_PIXELS_PER_UNIT`). Rendering group 3 (toujours visible, hors silhouette). **Détection de direction par position souris** relative au Pokémon (zone généreuse reprojetée, suit la rotation caméra), pas par picking de mesh. Suit caméra/zoom/resize gratuitement (meshes de scène). Décisions #487, #490.

| Constante | Valeur | Rôle |
|-----------|--------|------|
| `BABYLON_DIRECTION_ARROW_Y_OFFSET` | `0.03` | Micro-lift world-Y de la flèche au-dessus de la surface (z-fight guard). |
| `BABYLON_DIRECTION_ARROW_TILE_FRACTION` | `0.6` | Fraction de la distance vers la tuile voisine où la flèche est posée (<1 = rapprochée du Pokémon). |
| `BABYLON_DIRECTION_ARROW_ACTIVE_EMISSIVE` | `{r,g,b}` | Couleur émissive (glow) de la flèche sélectionnée ; les autres restent sans émissive (le matériau voxel n'a pas d'alpha à atténuer). |
| `BABYLON_SPRITE_HEAD_LIFT_FALLBACK` | `1` | Hauteur tête (unités monde) utilisée pour les flèches **et** le curseur avant que l'atlas du sprite ne résolve son vrai `spriteTopOffsetY`. |

Asset : `packages/app/public/assets/ui/arrow.gltf`. Constantes **supprimées** (plan 120, flèche 2D texture retirée) : `BABYLON_DIRECTION_ARROW_SIZE`, `BABYLON_DIRECTION_ARROW_Z_OFFSET`, `BABYLON_DIRECTION_ARROW_INACTIVE_ALPHA`.

#### Animations sprites PMD — durée par frame (plan 120)

| Constante | Valeur | Rôle |
|-----------|--------|------|
| `BABYLON_PMD_TICK_DURATION_MS` | `33` | Durée d'un tick PMD en ms (cadence d'animation des sprites). |
| `BABYLON_PMD_DEFAULT_FRAME_TICKS` | `4` | Durée par défaut (ticks) d'une frame sans durée dans l'atlas. |
| `BABYLON_DEFAULT_FRAME_DURATION_MS` | `140` | Fallback ms si l'atlas ne porte aucune durée PMD. |

Chaque frame est jouée pour sa durée PMD réelle (`atlas.meta.animations[nom].durations[i] × 33ms`, clamp ≥1 tick). Avant : fixe 140ms → idle perçu trop rapide (feedback playtest). Décision #488.

#### Phase recette — hauteur curseur sur décorations

Source canonique : `packages/render-babylon/src/babylon-decorations.ts` + `combat-scene.ts`.

**Mis à jour pour les meshes voxel (décision #690)** : `decorationHeightAt(x, y)` retourne la hauteur d'obstacle en unités **TILE-HEIGHT (block units)**, dérivée automatiquement de la bounding box du mesh chargé (`(bounds.maximum.y − bounds.minimum.y) / BABYLON_TILE_HEIGHT_SCALE`) — plus de `BABYLON_DECORATION_FOOT_DROP` (constante supprimée avec les billboards). Seuls rochers et arbre contribuent (l'herbe haute n'ajoute pas de hauteur, les unités s'y tiennent dedans). `surfaceHeightAt(x, y)` = terrain + déco, utilisé par `tileWorldTop`, highlights et mouvement. Le curseur de survol et les highlights se positionnent sur le dessus de la décoration. Décision #493, révisée #690.

#### Phase recette — auras : anneaux au sol + pastilles de barre de vie

Source canonique : `packages/render-babylon/src/babylon-aura-rings.ts` + `babylon-sprite-hud.ts`, contour partagé `babylon-border-outline.ts`, view-model `packages/view-core/src/aura-ring-view.ts`.

> Constantes nommées ci-dessous **sans** le préfixe `BABYLON_` : elles vivent dans `packages/view-core/src/constants.ts` et le renderer les réimporte sous alias `BABYLON_*` (convention du projet).

**Refonte plan 182 (2026-08-19)** : les anciennes **icônes émoji au sol, affichées au survol du lanceur** sont remplacées par des **anneaux permanents** dessinant le contour de la zone. `babylon-aura-ground-icons.ts` et `view-core/aura-ground-layout.ts` (layout en croix 1→6) sont supprimés, ainsi que le port `setAuraGroundIcons` — la décision #494 est **annulée** pour le sol. Les pastilles de la barre de vie, elles, sont inchangées.

**Deux canaux complémentaires** : l'anneau dit **où** est la zone, la pastille de barre de vie dit **quelle** aura c'est. Les 4 murs d'équipe partagent le même rayon et le même lanceur, donc leurs contours sont rigoureusement identiques — seules la teinte et la hauteur d'empilement les distinguent au sol.

| Constante | Rôle |
|-----------|------|
| `HUD_AURA_ICON_SIZE` | Côté (unités monde) d'une icône d'aura dans la barre de vie (`setLeftIndicators`). |
| `HUD_AURA_ICON_GAP` | Espacement entre icônes d'aura consécutives dans la barre de vie. |
| `AURA_RING_STACK_PITCH` | Pas d'empilement vertical entre deux anneaux d'un même lanceur : **2 voxels** (`2 / 24` unité) — 1 voxel de trait + 1 voxel de vide. Un pas de 1 voxel ferait lire deux anneaux voisins comme un seul trait épais. |
| `AURA_RING_COLOR_BY_KIND` | Teinte par aura. Pendant chromatique d'`AURA_INDICATOR_SYMBOL`, posé juste à côté dans `view-core/constants.ts` : la règle est « la teinte prolonge l'émoji de la barre de vie », elle doit rester vérifiable d'un coup d'œil. |
| `FIELD_TERRAIN_OUTLINE_WIDTH` | Largeur du trait, réutilisée telle quelle : `0.04` unité ≈ **1 voxel** (1/24 = 0.0417). |
| `TILE_OUTLINE_Y_OFFSET` | Lift de base, auquel s'ajoute `(stackIndex + 1) × AURA_RING_STACK_PITCH` — le `+1` fait qu'un anneau **seul** flotte déjà d'un cran, sinon il se lit comme peint sur la tuile à la manière du périmètre des Champs. |
| `AURA_RING_PULSE_PERIOD_MS` | Période de la respiration du trait (2600 ms). |
| `AURA_RING_PULSE_MIN_ALPHA` | Plancher d'alpha de la respiration (0.55 ; le sommet est à 1). Volontairement haut : l'anneau est la **seule** marque de la zone, il doit rester franchement lisible au creux du cycle — la pulsation attire l'œil, elle ne fait pas clignoter le contour. |

**Géométrie procédurale, pas un asset voxel.** Contrairement aux hazards et aux décorations (`.gox` → `.glb`), la forme du contour dépend du rayon, du découpage au bord de carte et de la position vivante du lanceur — aucun asset n'est auteurable. L'anneau réutilise donc intégralement la machinerie de périmètre des Champs : `fieldTerrainBorderEdges` pour le contour en escalier d'un jeu de tuiles quelconque, un segment `CreateGreasedLine` par arête de bordure, chacun posé sur le haut de **sa** tuile — donc l'anneau épouse le relief. Trait inséré d'une demi-largeur pour ne pas mordre dans le mur d'un voisin plus haut.

Le lift sert **à la fois** l'empilement et l'anti-z-fighting sur la surface coplanaire : un seul mécanisme, pas deux à réconcilier. Rendering group `0`, donc les Pokemon occluent naturellement un anneau derrière eux via le depth-buffer partagé (`combat-scene.ts` désactive l'auto-clear du depth pour les groupes 1 et 2). Pas d'`alphaIndex` ni de `disableDepthWrite` — comme le contour des Champs.

**Teintes** — dérivées de la couleur de l'émoji quand elle est distinctive, avec deux écarts assumés, et poussées à l'écart des 8 couleurs de zone au sol déjà prises (4 Terrains, Distorsion, Gravité, Zone Étrange, Zone Magique) :

| Aura | Émoji | Teinte | Origine |
|---|---|---|---|
| Protection | 🛡️ | `0x8ec5e8` bleu acier | dérivée, éclaircie loin du bleu de Gravité |
| Mur Lumière | ✨ | `0xffe9a8` or pâle | dérivée, pâlie loin du jaune de Terrain Électrifié |
| Brume | 🌫️ | `0xd8f2f7` cyan glacé | dérivée, saturée (le gris pur disparaîtrait sur neige/sable) |
| Rune Protect | 🕊️ | `0xb5c46a` olive | dérivée du **rameau**, pas du corps blanc |
| Requiem | 🎵 | `0x6b2d8f` violet sombre | **écart** : la note est bleu nuit — invisible sur terrain sombre, et trop proche du bleu acier |
| Déluge Plasmique | 🌩️ | `0xd9ff2e` jaune acide | l'éclair, plus vert que Terrain Électrifié |
| Brouhaha | 🔊 | `0xff8c42` orange chaud | **écart, aucune base émoji** : le haut-parleur est gris, teinte déjà prise 3 fois |

Limite de la règle : les couleurs d'émoji dépendent de la police (Noto Color Emoji sous Linux, autre chose sur iOS/Android). C'est un guide de conception, pas un invariant testable.

**Effet visuel — la pulsation du trait, rien d'autre.** Tous les anneaux partagent **la même phase** (les décaler produisait du scintillement, pas une pulsation, dès que plusieurs s'empilent sur un lanceur). Deux pistes ont été essayées puis **écartées à l'œil** (arbitrage humain 2026-08-19) : un **halo** (2ᵉ trait large et translucide sous le net) — à alpha bas il était à peine visible tout en jurant déjà avec le trait opaque, et le monter le transformait en second trait plein au lieu d'une diffusion ; un **`GlowLayer`** réel — ç'aurait été le premier post-process de la scène, et comme tout le rendu flat unlit repose sur des matériaux émissifs, il aurait fallu le masquer mesh par mesh.

**Brouhaha gagne son premier rendu** : elle projetait déjà une aura anti-sommeil r3 dans le core (`uproar-aura.ts`) sans aucune trace à l'écran — désormais un anneau **et** une pastille 🔊.

#### Phase recette — Champs dédup + pastille centrée

Source canonique : `packages/renderer/src/babylon/babylon-champ-pill.ts` + `babylon-field-terrains.ts`.

`refreshFieldTerrainVisuals` : chaque tuile est peinte par le Champ le plus récent uniquement (dédup overlap) ; les bordures de périmètre sont recalculées après filtrage → les zones ne se superposent pas visuellement.

`babylon-champ-pill.ts` (pastille compteur de tours) :
- Centrage du chiffre via métriques texte canvas (`measureText`) — corrige le décalage sur les nombres à 2 chiffres.
- Rendue en **groupe sprite** (plan dans la scène) pour l'occlusion par les Pokemon.
- `BABYLON_CHAMP_PILL_LIFT` réduit de `0.6` → `0.25` (pastille centrée sur la tuile, non flottante au-dessus des têtes). Décision #495.

#### Debug terrain

| Constante | Rôle |
|-----------|------|
| `BABYLON_TILE_GRID_COLOR` | Couleur wireframe de la grille debug (touche `g`) |
| `BABYLON_TILE_GRID_Z_OFFSET` | Z-offset pour éviter le z-fighting avec le terrain |

#### Boussole d'orientation caméra — ancrage pixel-fixe (fix 2026-07-20)

Source canonique : `packages/render-babylon/src/babylon-compass.ts`.

La boussole (`compass.glb`, mesh voxel) est repositionnée/redimensionnée chaque frame (`pinToCorner`) pour occuper une **position + taille écran constantes en pixels**, dérivées des spans de la projection ortho (`orthoLeft/Right/Top/Bottom`) et des dimensions de rendu courantes — invariant au resize, au zoom et à la résolution. Calibrée sur une référence 1920×1080, sans capture d'état au boot. Corrige la dérive de l'ancien ancrage en unités monde (backlog 2026-07-02).

| Constante | Valeur | Rôle |
|-----------|--------|------|
| `COMPASS_SIZE_SCALE` | `1` | Taille écran (≈ taille voxel brute à la résolution de référence). Plus haut = boussole plus grande. |
| `COMPASS_LEFT_FRACTION` | `0.05` | Inset gauche, fraction de `COMPASS_REFERENCE_RENDER_WIDTH` (px constant depuis le bord gauche). Plus haut = vers la droite. |
| `COMPASS_TOP_FRACTION` | `0.034` | Inset haut, fraction de `COMPASS_REFERENCE_RENDER_HEIGHT` (px constant depuis le bord haut). Plus haut = vers le bas. |
| `COMPASS_REFERENCE_RENDER_WIDTH` / `COMPASS_REFERENCE_RENDER_HEIGHT` | `1920` / `1080` | Résolution de référence sur laquelle position et taille sont calibrées. |
| `COMPASS_CAMERA_DEPTH` | `20` | Profondeur (unités monde) devant la caméra où la boussole est parquée (entre minZ/maxZ). |
| `COMPASS_NORTH_OFFSET` | `π/2` | Rotation monde fixe alignant l'aiguille Nord du modèle sur le Nord monde réel. |

Décision #688.

**Glyphe de rotation dans la scène — SUPPRIMÉ au plan 185** (2026-08-24, décision #801). Un plan
texturé affichait la feuille Kenney 1-bit à droite de la boussole, sur le groupe HUD (tuile colonne
27 / ligne 19, alpha-blend 0,72, demi-pas de 8 px — décisions #772 et #774). C'était le **second des
deux chemins de rendu de glyphe** du jeu ; la ligne rotation de la légende DOM le remplace
(§ Légende de contrôles près de la boussole). Conservé ici comme historique : les constantes
`COMPASS_ROTATE_GLYPH_*` n'existent plus, et la règle du demi-pas n'a plus de sujet.

Le proxy de picking de la boussole n'a donc plus de glyphe à englober : il redevient **carré**
(plancher 44 px), tout en gardant sa croissance **vers la droite seulement** — centré sur l'aiguille,
son bord gauche mordait ~4 px sur le portrait de la timeline.

#### Effets visuels des attaques (plan 234)

Les effets génériques (planche PMDO blanche, teintée au rendu) tirent leurs couleurs de `packages/render-babylon/src/constants.ts` :

- **`MOVE_EFFECT_TYPE_COLORS`** : une teinte par type (18). **Doublon assumé** des `--type-*` de `packages/app/src/styles/tokens.css` (le renderer n'importe pas le CSS) : les deux palettes se modifient **ensemble**.
- **Statistiques** : `MOVE_EFFECT_STAT_UP_COLOR` (rouge, hausse) et `MOVE_EFFECT_STAT_DOWN_COLOR` (bleu, baisse), quelle que soit la stat ou le type du move (lecture de la série, pas une couleur par stat).
- **PV** : `MOVE_EFFECT_HEAL_COLOR` (anneau et étincelles de soin), `MOVE_EFFECT_DRAIN_COLOR` (bulles d'absorption). Un soin n'a jamais une teinte « dégât ».
- **Éclaircissement** : `MOVE_EFFECT_TINT_WHITE_MIX` (0,25) mêle du blanc à la teinte pour que les types sombres restent visibles ; `MOVE_EFFECT_SPARK_WHITE_MIX` (0,6) pour les étincelles d'impact, qui gardent presque leur couleur propre.

Réglages de mouvement, dans `babylon-constants.ts`, en **temps de combat** (suivent la Vitesse, § `combatClock`) :

| Famille | Constantes `BABYLON_*` | Valeur de référence |
|---|---|---|
| Rythme PMDO | `MOVE_EFFECT_TILE_MS`, `MOVE_EFFECT_PROJECTILE_TILES_PER_SECOND` | 100 ms par case (10 cases/s) pour rayons, tirs et anneaux |
| Rayon | `MOVE_EFFECT_BEAM_LINGER_MS`, `_BEAM_FRAME_MS`, `_BEAM_SCALE` | maintien 100 ms puis coupure nette ; épaisseur 0,3 |
| Jet / éventail | `MOVE_EFFECT_STREAM_*`, `MOVE_EFFECT_FAN_*` | 8 particules / 83 ms ; 4 salves × 2 dans ±45° |
| Statut, soin, absorption, stats | `MOVE_EFFECT_STATUS_*`, `_HEAL_*`, `_DRAIN_*`, `_STAT_*` | pictures qui montent, 3 anneaux de soin, 5 bulles |
| Rassemblement, chant | `MOVE_EFFECT_GATHER_*`, `_SONG_*` | 8 orbes ; 6 notes |
| Marques de contact | `MOVE_EFFECT_MARK_*`, `_STRONG_MARK_SCALE` | portée 0,35 ; ×1,3 sur un super efficace |
| Divers | `MOVE_EFFECT_LIFT`, `_CAMERA_PULL`, `_IN_FRONT_PULL`, `_GROUND_*`, `_CAPACITY` | 256 particules vivantes, un seul `SpriteManager` |
| Avancée du lanceur | `BABYLON_ATTACK_LUNGE_DISTANCE` | 2/3 de case (16 px), rythme PMDO |
| Images rémanentes (Ruée) | `BABYLON_AFTERIMAGE_EVERY_MS` / `_LIFE_MS` / `_ALPHA` | 33 ms / 133 ms / 50 % |

Côté `packages/view-core/src/constants.ts` : `HURT_TREMBLE_PX` (1) et `HURT_TREMBLE_STEP_MS` (33) — le sprite touché tremble d'un pixel de jeu de part et d'autre pendant le clignotement de dégât (d'après `CharAnimHurt` de PMDO).

**Effets propres à une attaque (plans 319 et 323, pas encore validés)** : la table `DEDICATED_MOVE_EFFECTS` (`babylon-dedicated-move-effects.ts`) est lue avant l'effet de famille ; la vider suffit à les enlever tous. Un effet se compose avec les briques de `babylon-effect-bricks.ts` (jet, gerbe, ronde, rassemblement, chute) et garde ses réglages chez lui, dans `babylon-dedicated-effects-*.ts`. Les particules gardent leurs couleurs PMDO sauf teinte nommée (`*_TINT`). `untilSound` cale l'image sur un son du manifeste, compté depuis le début de l'attaque : changer l'instant d'un son demande de changer la valeur correspondante.

Profondeur : `renderingGroupId = 0` comme tout le reste ; un effet posé sur la case d'un Pokemon est tiré vers la caméra (`_CAMERA_PULL`) pour passer devant son sprite.

---

## Principes de design

1. **Palette sombre** : fond bleu nuit (`#1a1a2e`), panneaux bleu très sombre (`#111122`). Le jeu est dark-mode par défaut.
2. **Accent doré** : le jaune `#ffdd44` est l'accent principal (curseur, titre menu, bordure active, timeline active).
3. **Sémantique rouge/bleu** : rouge = danger/ennemi/attaque, bleu = allié/buff/déplacement. Cohérent dans toute l'UI.
4. **Orange = menace ennemie** : overlay spécifique pour distinguer la portée ennemie des zones d'attaque.
5. **Police `FONT_FAMILY`** : constante centrale, cible Pokemon Emerald Pro avec fallback `monospace`. Cohérent avec l'esthétique pixel/rétro.
6. **Alphas semi-transparents** : les overlays de grille utilisent des alphas 0.3–0.5 pour rester lisibles sans cacher la carte.
7. **Pixel art sélectif** : filtre `NEAREST` appliqué sur le tileset et les sprites Pokemon (pixels nets). Texte et portraits restent en filtre `LINEAR`.
