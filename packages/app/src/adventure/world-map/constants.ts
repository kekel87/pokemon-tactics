/**
 * Réglages visuels de la carte du monde (plan 253), repris du prototype P10. Documentés dans
 * `docs/design-system.md`, section « Carte du monde ».
 */

/** Dossier des atlas ; chaque région nomme le sien (`region-map-look.ts`). */
export const WORLD_MAP_ATLAS_DIR = "assets/world-map";

/**
 * Zooms en pixels CSS par pixel de carte. Les calques sont agrandis ×2 à l'empaquetage : à ×0,5 un pixel de
 * calque reste un pixel d'écran net. Le plus petit zoom permis dépend de l'écran (la caméra ne montre jamais
 * le bord du cadre). ×1 montre la même part de Kanto que l'ancien ×2. Sous ×0,5, la carte
 * se simplifie.
 */
export const WORLD_MAP_ZOOMS: readonly number[] = [0.25, 0.5, 1, 2, 3, 4];
/** Le premier cran de près, où la carte montre tout ; c'est aussi celui de la première touche de zoom. */
export const WORLD_MAP_NEAR_ZOOM_INDEX = 1;
/** Part de la largeur ou de la hauteur de l'écran que la carte vue de loin doit remplir. */
export const WORLD_MAP_OVERVIEW_MIN_SHARE = 0.6;
export const WORLD_MAP_DEFAULT_ZOOM_INDEX = 2;
/**
 * La mer habitée au-delà du cadre (nuages, nageurs), en pixels de carte : ce qu'un écran 4K montre de plus que la
 * plus petite carte, vue de loin.
 */
export const WORLD_MAP_SEA_MARGIN = 2000;

/** Ordre de dessin du canvas : chaque passe porte sa profondeur, la plus basse d'abord. */
export const DEPTH_WORLD_MAP_WATER = 0;
export const DEPTH_WORLD_MAP_SPARKLES = 1;
export const DEPTH_WORLD_MAP_LAND = 2;
export const DEPTH_WORLD_MAP_FOAM = 3;
export const DEPTH_WORLD_MAP_EDGES = 4;
export const DEPTH_WORLD_MAP_NODES = 5;
/** Taupiqueur et Magicarpe, au ras du sol et de l'eau. */
export const DEPTH_WORLD_MAP_CRITTERS = 6;
/** Arbres, triés par leur pied : sous les icônes (la Forêt de Jade pousse sous la sienne). */
export const DEPTH_WORLD_MAP_TREES = 7;
/** Décor posé par la carte (l'Océane, le panache du volcan) : sur le terrain et les tracés, sous les icônes. */
export const DEPTH_WORLD_MAP_DECOR = 8;
/** Icônes des villes et des lieux, toujours visibles, par-dessus les tracés, les ronds et les arbres. */
export const DEPTH_WORLD_MAP_SITES = 9;
/** Repères au sol, puis les sauvages visibles sur leur étape, par-dessus les arbres et les icônes. */
export const DEPTH_WORLD_MAP_MARKERS = 10;
export const DEPTH_WORLD_MAP_GROUND_SHADOWS = 11;
/** La mer de nuages au bord d'une zone : sur le décor et les ombres, teintée par la nuit. */
export const DEPTH_WORLD_MAP_CLOUD_BANK = 12;
export const DEPTH_WORLD_MAP_DAYLIGHT = 13;
/** Halo et fenêtres allumées des villes, la nuit, par-dessus la teinte. */
export const DEPTH_WORLD_MAP_TOWN_LIGHTS = 14;
/** Red, au-dessus de tout le décor et des lumières, teinté comme la carte. */
export const DEPTH_WORLD_MAP_RED = 15;
export const DEPTH_WORLD_MAP_CLOUDS = 16;
export const DEPTH_WORLD_MAP_BIRDS = 17;
export const DEPTH_WORLD_MAP_LABELS = 18;
/** Red porté par son Pokémon, au-dessus de tout, noms compris. */
export const DEPTH_WORLD_MAP_FLIGHT = 19;
/** Bulles « ! » (quête, Red repéré), par-dessus les noms et hors de la teinte du jour. */
export const DEPTH_WORLD_MAP_BUBBLES = 20;
/** Hauteur d'un vol au-dessus de son ombre, en pixels de sprite. */
export const WORLD_MAP_FLIGHT_HEIGHT = 26;

export const WORLD_MAP_ABYSS_COLOR = "#2050a8";
/** Le Train Magnétique : traverses, ballast et rails, en couleur, largeur et tirets (demi-pixels de sprite). */
export const WORLD_MAP_RAIL_STROKES: readonly (readonly [string, number, readonly number[]])[] = [
  ["#6a4830", 11, [2, 4]],
  ["#404050", 6, []],
  ["#b8b0a8", 3, []],
];
export const WORLD_MAP_ROAD_EDGE_COLOR = "#986838";
export const WORLD_MAP_ROAD_COLOR = "#e0b870";
export const WORLD_MAP_ACCESS_COLOR = "#ead098";
export const WORLD_MAP_BRIDGE_DECK_COLOR = "#d8c0a0";
export const WORLD_MAP_BRIDGE_PILE_COLOR = "#5a4030";
export const WORLD_MAP_BRIDGE_SHADOW_COLOR = "rgba(16, 32, 72, 0.35)";
export const WORLD_MAP_TUNNEL_COLOR = "rgba(72, 48, 32, 0.55)";
export const WORLD_MAP_SEA_ROUTE_SHADOW_COLOR = "rgba(24, 56, 128, 0.45)";
export const WORLD_MAP_SEA_ROUTE_COLOR = "#d8f0ff";

export const WORLD_MAP_INK_COLOR = "#383848";
/** Couleur du texte tracé hors écran pour mesurer ses pixels (`inkRows`) : seul son canal alpha compte. */
export const WORLD_MAP_INK_PROBE_COLOR = "#000000";
export const WORLD_MAP_STEP_FILL_COLOR = "#ffffff";
export const WORLD_MAP_STEP_LAND_COLOR = "#e04040";
export const WORLD_MAP_STEP_WATER_COLOR = "#4078e0";
/** Étapes et sentier d'une forêt traversée (Forêt de Jade) : rond vert, sentier en tirets sous les arbres. */
export const WORLD_MAP_STEP_FOREST_FILL_COLOR = "#e0f4d0";
export const WORLD_MAP_STEP_FOREST_COLOR = "#30a040";
export const WORLD_MAP_TRAIL_COLOR = "#7a5a30";
export const WORLD_MAP_TRAIL_EDGE_COLOR = "#2f5a24";
/** Rond d'une ville, posé sur son icône : la couleur des destinations de la P10. */
export const WORLD_MAP_TOWN_DOT_COLOR = "#f08830";
/** Lieu encore fermé par la trame de l'Aventure : grisé et pâli. */
export const WORLD_MAP_LOCKED_FILTER = "grayscale(1) brightness(0.75)";
export const WORLD_MAP_LOCKED_ALPHA = 0.55;
/** Le rond orange d'une ville, passé par `WORLD_MAP_LOCKED_FILTER` (gris de sa luminance, × 0,75). */
export const WORLD_MAP_LOCKED_TOWN_DOT_COLOR = "#727272";
/** Le « ! » de la prochaine étape de la trame : bulle claire, signe d'encre. */
export const WORLD_MAP_QUEST_BUBBLE_COLOR = "#ffe14d";
export const WORLD_MAP_REACH_COLOR = "#f8d030";
export const WORLD_MAP_CURSOR_COLOR = "#ffffff";
export const WORLD_MAP_FLAG_COLOR = "#e04040";
export const WORLD_MAP_RED_SHADOW_COLOR = "rgba(16, 24, 48, 0.35)";
/** Teinte de Red sous terre (souterrain, étape de grotte), multipliée par celle du jour : assombri, pas caché. */
export const WORLD_MAP_UNDERGROUND_TINT = [110, 100, 120] as const;

export const WORLD_MAP_LABEL_TEXT_COLOR = "#282838";
export const WORLD_MAP_LABEL_FILL_COLOR = "#f8f8f0";
export const WORLD_MAP_LABEL_SMALL_FILL_COLOR = "rgba(248, 244, 228, 0.9)";
export const WORLD_MAP_LABEL_SMALL_BORDER_COLOR = "#786c58";
export const WORLD_MAP_LABEL_HIGHLIGHT_COLOR = "#f8e070";
/** Ombre portée sous le cartouche d'un nom, pour qu'il se détache de la carte. */
export const WORLD_MAP_LABEL_SHADOW_COLOR = "rgba(16, 24, 48, 0.45)";
/**
 * Taille des noms par nature de nœud, en pixels CSS : la police pixel est nette aux multiples de 8 (lieux à 16,
 * villes et étapes survolées à 24). Sous le zoom ×1, tout revient à 16 : à 24 les noms se chevaucheraient.
 */
export const WORLD_MAP_LABEL_SIZE = {
  town: 24,
  place: 16,
  step: 24,
  compact: 16,
  region: 32,
} as const;
/** Sous cette hauteur de carte, en pixels CSS, tous les noms prennent la taille `compact` (même seuil que le CSS). */
export const WORLD_MAP_COMPACT_HEIGHT = 500;
/** Marge du texte dans son cartouche, en parts de la taille de police : la même au-dessus et en dessous. */
export const WORLD_MAP_LABEL_PADDING = { x: 0.45, y: 0.3 } as const;
/** Écart entre le bas d'une icône et le haut de son cartouche, en pixels de sprite. */
export const WORLD_MAP_LABEL_GAP = 3;

export const WORLD_MAP_RIPPLE_COLOR = "#a8d8f8";
export const WORLD_MAP_RIPPLE_SHORE_COLOR = "#e8f8ff";
export const WORLD_MAP_GLINT_COLOR = "#ffffff";
export const WORLD_MAP_FOAM_COLOR = "#f4fcff";
export const WORLD_MAP_SILHOUETTE_COLOR = "#102040";
export const WORLD_MAP_BIRD_SHADOW_COLOR = "rgba(16, 24, 48, 0.22)";

/** Teintes multipliées du jour, du soir et de la nuit. */
export const WORLD_MAP_DAY_TINTS: readonly (readonly [number, number, number])[] = [
  [255, 255, 255],
  [255, 196, 150],
  [92, 104, 176],
];
export const WORLD_MAP_CITY_GLOW_RGB = "255, 196, 96";
export const WORLD_MAP_CITY_GLOW_EDGE_RGB = "255, 160, 64";
/** Fenêtres allumées (`town-<id>-lights`) : opacité en pleine nuit, et creux du scintillement de chaque bâtiment. */
export const WORLD_MAP_CITY_WINDOW_ALPHA = 0.95;
export const WORLD_MAP_CITY_WINDOW_FLICKER = 0.18;

/** Durée d'une phase du cycle jour / soir / nuit, en secondes. */
export const WORLD_MAP_DAY_PHASE_SECONDS = 60;
/** Part finale d'une phase passée à se fondre dans la suivante. */
export const WORLD_MAP_DAY_BLEND_SHARE = 0.25;
/** Amortissement de la caméra qui suit sa cible : part de l'écart restant après une seconde. */
export const WORLD_MAP_CAMERA_DECAY = 0.002;
/** Amortissement de l'opacité d'un nuage qui passe au-dessus de Red. */
export const WORLD_MAP_CLOUD_FADE_DECAY = 0.02;
export const WORLD_MAP_CLOUD_ALPHA = 0.9;
/** Opacité d'un nuage au-dessus de Red : presque transparent, son ombre reste. */
export const WORLD_MAP_CLOUD_OVER_RED_ALPHA = 0.12;
export const WORLD_MAP_CLOUD_SHADOW_ALPHA = 0.2;
/** Les nuages suivent l'échelle de la carte, pas celle des sprites : dessinés ×2. */
export const WORLD_MAP_CLOUD_SCALE = 2;
/** Pixels de carte, au carré, par nuage. */
export const WORLD_MAP_CLOUD_AREA = 700_000;
/** Décalage de l'ombre d'un nuage au sol, en pixels de carte (soleil au nord-ouest). */
export const WORLD_MAP_CLOUD_SHADOW_OFFSET = { x: 68, y: 104 } as const;
/** Vitesse de dérive des nuages, en pixels de carte par seconde. */
export const WORLD_MAP_CLOUD_SPEED = { min: 4, max: 10 } as const;
/** Va-et-vient de la mer de nuages : période en secondes, écart en pixels de carte. */
export const WORLD_MAP_CLOUD_BANK_SWAY = { seconds: 46, x: 12, y: 5 } as const;
/** Attente entre deux vols, en secondes. */
export const WORLD_MAP_BIRD_INTERVAL = { min: 7, max: 14 } as const;
/** Vitesse d'un vol, en pixels de carte par seconde. */
export const WORLD_MAP_BIRD_SPEED = { min: 40, max: 55 } as const;
/** Attente entre deux sorties d'un Taupiqueur, et entre deux sauts de Magicarpe, en secondes. */
export const WORLD_MAP_CRITTER_INTERVAL = { min: 8, max: 20 } as const;
/** Durées d'une sortie de Taupiqueur : creuser, se montrer, replonger (secondes). */
export const WORLD_MAP_DIGLETT_TIMES = { dig: 0.7, show: 2.6, hide: 0.7 } as const;
/** Durée d'un saut de Magicarpe, en secondes. */
export const WORLD_MAP_MAGIKARP_JUMP_SECONDS = 1.1;
/** Décalage d'un Ronflex endormi depuis son étape, vers le passage qu'il ferme, en pixels de carte. */
export const WORLD_MAP_SNORLAX_SHIFT = 16;
/** Un sauvage visible commence à droite du centre de son étape, en pixels de sprite : Red tient à côté. */
export const WORLD_MAP_SIGHTING_GAP = 8;
/**
 * La place d'un sauvage visible à côté, au-dessus et au-dessous du centre de son étape, en pixels de carte : il se
 * tient du côté où elle couvre le moins de ronds et d'icônes.
 */
export const WORLD_MAP_SIGHTING_CLEARANCE = { side: 80, above: 70, below: 30 } as const;
/** Côté minimal de la zone cliquable d'un sauvage visible, en pixels CSS : un doigt le vise même en petit. */
export const WORLD_MAP_SIGHTING_HIT_SIZE = 32;
/** Au-delà de cette hauteur, en pixels de sprite, un sauvage visible est réduit (Onix). */
export const WORLD_MAP_SIGHTING_MAX_HEIGHT = 36;
/** Altitude apparente d'un oiseau : son ombre tombe là, en pixels de carte. */
export const WORLD_MAP_BIRD_SHADOW_OFFSET = { x: 14, y: 34 } as const;
/**
 * Icônes des villes et des lieux, un pixel d'icône pour un pixel de sprite de Red : une ville paraît plus grande que
 * lui (retour de recette du 2026-12-01). Leur pied descend sous le nœud de cette part de leur hauteur : le nœud
 * tombe dans le bas de l'icône.
 */
export const WORLD_MAP_SITE_ICON_SCALE = 1;
export const WORLD_MAP_SITE_FOOT_DROP = 0.2;
/** Tangage de l'Océane : période en secondes, inclinaison maximale en radians, houle en pixels de sprite. */
export const WORLD_MAP_SHIP_SWAY = { seconds: 3.2, angle: 0.025, heave: 1 } as const;
/** Cadence du panache d'un volcan, images par seconde. */
export const WORLD_MAP_SMOKE_FPS = 3;
/** Cadence de pas de Red, images par seconde. */
export const WORLD_MAP_WALK_FPS = 8;

/** Appui long du tactile qui ouvre le menu d'actions. */
export const WORLD_MAP_LONG_PRESS_MS = 500;
/**
 * Cœur d'un rond, en pixels CSS : il passe avant l'icône voisine qui déborde dessus (la Tour Chétiflor sous
 * Mauville), sinon ce lieu ne se toucherait que par son bord.
 */
export const WORLD_MAP_PICK_HEART_PX = 6;
/**
 * Rayon de saisie d'un nœud, en pixels CSS, testé après les icônes et les noms dessinés, avant les
 * sauvages visibles : une étape se vise large sans jamais passer devant eux.
 */
export const WORLD_MAP_PICK_RADIUS_PX = { town: 16, place: 14, step: 16 } as const;

/** Les Pokémon qui nagent au large : écart entre deux, distance libre autour, longueur et durée d'un aller-retour. */
export const WORLD_MAP_SWIMMER_SPACING = 820;
export const WORLD_MAP_SWIMMER_CLEARANCE = 130;
export const WORLD_MAP_SWIMMER_SWAY = 90;
export const WORLD_MAP_SWIMMER_SECONDS = 48;
/** Ce qu'on voit encore du corps sous l'eau. */
export const WORLD_MAP_SWIMMER_SUNKEN_ALPHA = 0.28;
