import {
  isSiteStep,
  PlaceStyle,
  type SiteStepNode,
  type StepNode,
  type TownNode,
  TownSize,
  type WorldMap,
  type WorldMapEdge,
  WorldMapEdgeKind,
  type WorldMapGraph,
  type WorldMapNode,
  WorldMapNodeKind,
  type WorldMapPoint,
} from "@pokemon-tactic/core";
import { getPokemonName } from "@pokemon-tactic/data";
import { FONT_FAMILY } from "@pokemon-tactic/view-core";
import { getLanguage } from "../../i18n";
import { ScreenDirection } from "../../input/input-router";
import type { Ride } from "../story/ride";
import { story } from "../story/story-text";
import type { SleepingSnorlax } from "../story/storyline";
import type { WildSighting } from "../story/wild-sightings";
import { CloudBankLayer } from "./cloud-bank-layer";
import {
  DEPTH_WORLD_MAP_BIRDS,
  DEPTH_WORLD_MAP_BUBBLES,
  DEPTH_WORLD_MAP_CLOUD_BANK,
  DEPTH_WORLD_MAP_CLOUDS,
  DEPTH_WORLD_MAP_CRITTERS,
  DEPTH_WORLD_MAP_DAYLIGHT,
  DEPTH_WORLD_MAP_DECOR,
  DEPTH_WORLD_MAP_EDGES,
  DEPTH_WORLD_MAP_FLIGHT,
  DEPTH_WORLD_MAP_FOAM,
  DEPTH_WORLD_MAP_GROUND_SHADOWS,
  DEPTH_WORLD_MAP_LABELS,
  DEPTH_WORLD_MAP_LAND,
  DEPTH_WORLD_MAP_MARKERS,
  DEPTH_WORLD_MAP_NODES,
  DEPTH_WORLD_MAP_RED,
  DEPTH_WORLD_MAP_SITES,
  DEPTH_WORLD_MAP_SPARKLES,
  DEPTH_WORLD_MAP_TOWN_LIGHTS,
  DEPTH_WORLD_MAP_TREES,
  DEPTH_WORLD_MAP_WATER,
  WORLD_MAP_ABYSS_COLOR,
  WORLD_MAP_ACCESS_COLOR,
  WORLD_MAP_BIRD_SHADOW_COLOR,
  WORLD_MAP_BIRD_SHADOW_OFFSET,
  WORLD_MAP_BRIDGE_DECK_COLOR,
  WORLD_MAP_BRIDGE_PILE_COLOR,
  WORLD_MAP_BRIDGE_SHADOW_COLOR,
  WORLD_MAP_CITY_GLOW_EDGE_RGB,
  WORLD_MAP_CITY_GLOW_RGB,
  WORLD_MAP_CITY_WINDOW_ALPHA,
  WORLD_MAP_CITY_WINDOW_FLICKER,
  WORLD_MAP_CLOUD_BANK_SWAY,
  WORLD_MAP_CLOUD_SCALE,
  WORLD_MAP_CLOUD_SHADOW_ALPHA,
  WORLD_MAP_CLOUD_SHADOW_OFFSET,
  WORLD_MAP_COMPACT_HEIGHT,
  WORLD_MAP_CURSOR_COLOR,
  WORLD_MAP_DIGLETT_TIMES,
  WORLD_MAP_FLAG_COLOR,
  WORLD_MAP_FLIGHT_HEIGHT,
  WORLD_MAP_FOAM_COLOR,
  WORLD_MAP_GLINT_COLOR,
  WORLD_MAP_INK_COLOR,
  WORLD_MAP_INK_PROBE_COLOR,
  WORLD_MAP_LABEL_FILL_COLOR,
  WORLD_MAP_LABEL_GAP,
  WORLD_MAP_LABEL_HIGHLIGHT_COLOR,
  WORLD_MAP_LABEL_PADDING,
  WORLD_MAP_LABEL_SHADOW_COLOR,
  WORLD_MAP_LABEL_SIZE,
  WORLD_MAP_LABEL_SMALL_BORDER_COLOR,
  WORLD_MAP_LABEL_SMALL_FILL_COLOR,
  WORLD_MAP_LABEL_TEXT_COLOR,
  WORLD_MAP_LOCKED_ALPHA,
  WORLD_MAP_LOCKED_FILTER,
  WORLD_MAP_LOCKED_TOWN_DOT_COLOR,
  WORLD_MAP_MAGIKARP_JUMP_SECONDS,
  WORLD_MAP_RAIL_STROKES,
  WORLD_MAP_REACH_COLOR,
  WORLD_MAP_RED_SHADOW_COLOR,
  WORLD_MAP_ROAD_COLOR,
  WORLD_MAP_ROAD_EDGE_COLOR,
  WORLD_MAP_SEA_ROUTE_COLOR,
  WORLD_MAP_SEA_ROUTE_SHADOW_COLOR,
  WORLD_MAP_SHIP_SWAY,
  WORLD_MAP_SIGHTING_GAP,
  WORLD_MAP_SIGHTING_MAX_HEIGHT,
  WORLD_MAP_SITE_FOOT_DROP,
  WORLD_MAP_SITE_ICON_SCALE,
  WORLD_MAP_SMOKE_FPS,
  WORLD_MAP_SNORLAX_SHIFT,
  WORLD_MAP_STEP_FILL_COLOR,
  WORLD_MAP_STEP_FOREST_COLOR,
  WORLD_MAP_STEP_FOREST_FILL_COLOR,
  WORLD_MAP_STEP_LAND_COLOR,
  WORLD_MAP_STEP_WATER_COLOR,
  WORLD_MAP_SWIMMER_SECONDS,
  WORLD_MAP_SWIMMER_SUNKEN_ALPHA,
  WORLD_MAP_SWIMMER_SWAY,
  WORLD_MAP_TOWN_DOT_COLOR,
  WORLD_MAP_TRAIL_COLOR,
  WORLD_MAP_TRAIL_EDGE_COLOR,
  WORLD_MAP_TUNNEL_COLOR,
  WORLD_MAP_UNDERGROUND_TINT,
  WORLD_MAP_WALK_FPS,
} from "./constants";
import { clearOfSteps, hidesStep, labelHitBox, leastCovering } from "./label-choice";
import { type LoadedWorldMapAtlas, scaleOf, spriteCanvas } from "./load-world-map-atlas";
import { WORLD_MAP_SCALE } from "./map-zones";
import {
  type BubbleLayer,
  CHALLENGE_BUBBLE_HEIGHT,
  CHALLENGE_BUBBLE_LAYERS,
  CHALLENGE_BUBBLE_WIDTH,
  QUEST_BUBBLE_HEIGHT,
  QUEST_BUBBLE_LAYERS,
  QUEST_BUBBLE_WIDTH,
} from "./quest-bubble";
import { flyingSprite, restingSprite } from "./resting-sprite";
import { SiteLabelPlacement } from "./site-label-placement";
import { siteIconKey, type WorldMapAtlasRect } from "./world-map-atlas";
import type { WorldMapCamera, WorldMapOrigin, WorldMapView } from "./world-map-camera";
import { worldMapDaylight } from "./world-map-daylight";
import { nodeLabel, siteLabel } from "./world-map-labels";
import { type Box, type HitBox, overlaps, sightingOnLeft } from "./world-map-picking";
import type { Critter, SceneryTree, WorldMapScenery } from "./world-map-scenery";
import type { WorldMapTraveller } from "./world-map-traveller";
import type { ZoneLook } from "./zone-map";

/** Ce que l'écran demande de dessiner à chaque image. */
interface WorldMapFrame {
  readonly time: number;
  readonly camera: WorldMapCamera;
  readonly traveller: WorldMapTraveller;
  /** L'espèce qui porte Red en vol. */
  readonly bearer: string | null;
  /** Nœud survolé ou visé au curseur : son nom s'affiche en surbrillance. */
  readonly highlighted: string | null;
  /** Curseur clavier / manette, quand il est actif. */
  readonly cursor: string | null;
  /** Voisins de Red à l'arrêt, joignables d'un clic. */
  readonly reachable: ReadonlySet<string>;
  /** Lieux encore fermés par la trame : assombris. */
  readonly locked: ReadonlySet<string>;
  /** Lieu de la prochaine étape de la trame : un « ! » au-dessus. */
  readonly quests: readonly string[];
  /** Étapes où un dresseur attend qu'on le défie : une petite bulle « … » au-dessus. */
  readonly challengers: readonly string[];
  /** Un dresseur a vu Red : un « ! » au-dessus de sa tête, avant le combat (plan 258). */
  readonly alerted: boolean;
  /** Les Ronflex qui dorment : chacun couché sur son étape, en travers du passage qu'il ferme. */
  readonly sleepers: readonly SleepingSnorlax[];
  /** Les rencontres sauvages visibles, chacune à côté du rond de son étape (plan 310). */
  readonly sightings: readonly WildSighting[];
}

/** Images des bandes `red` (9 images 16 × 32) et `red-bike` (9 images 32 × 32) : marche puis arrêt, par direction (la droite est la gauche retournée). */
const RED_WALK: Readonly<Record<ScreenDirection, readonly number[]>> = {
  [ScreenDirection.Down]: [3, 0, 4, 0],
  [ScreenDirection.Up]: [5, 1, 6, 1],
  [ScreenDirection.Left]: [7, 2, 8, 2],
  [ScreenDirection.Right]: [7, 2, 8, 2],
};
/** Les bandes de Red, toutes rangées dans le même ordre. */
const RED_STRIPS: Readonly<Record<Ride | "foot", string>> = {
  foot: "red",
  bicycle: "red-bike",
  tauros: "red-tauros",
  koraidon: "red-koraidon",
};
/** Du sol au-dessus de sa casquette, en pixels de sprite, avec un peu d'air. */
const RED_HEIGHTS: Readonly<Record<Ride | "foot", number>> = {
  foot: 33,
  bicycle: 33,
  tauros: 39,
  koraidon: 46,
};
const RED_STAND: Readonly<Record<ScreenDirection, number>> = {
  [ScreenDirection.Down]: 0,
  [ScreenDirection.Up]: 1,
  [ScreenDirection.Left]: 2,
  [ScreenDirection.Right]: 2,
};
/** Images de la bande `surf` (6 images 32 × 32), deux par direction. */
const SURF_FRAMES: Readonly<Record<ScreenDirection, readonly [number, number]>> = {
  [ScreenDirection.Down]: [0, 1],
  [ScreenDirection.Up]: [2, 3],
  [ScreenDirection.Left]: [4, 5],
  [ScreenDirection.Right]: [4, 5],
};
/** Bande `critter-diglett` : trois images de terre remuée, puis deux de Taupiqueur sorti. */
const DIGLETT_DIG_FRAMES: readonly number[] = [0, 1, 2];
const DIGLETT_SHOW_FRAMES: readonly number[] = [3, 4];

/** Rayon du halo de nuit d'une ville, selon sa taille (pixels de sprite). */
const CITY_GLOW_RADIUS: Readonly<Record<TownSize, number>> = {
  [TownSize.Village]: 20,
  [TownSize.Town]: 26,
  [TownSize.City]: 30,
  [TownSize.Metropolis]: 36,
};

/** Deux pixels allumés à cette distance (en pixels d'icône) ou moins sont du même bâtiment. */
const BUILDING_LINK_PX = 2;

/** Bandes d'un arbre balancé par le vent : de, à (part de la hauteur), poids du balancement. */
const TREE_BANDS: readonly (readonly [number, number, number])[] = [
  [0, 0.34, 1],
  [0.34, 0.67, 0.5],
  [0.67, 1, 0],
];
/** Les penchants d'un arbre : le vent ne dépasse pas 1,4, soit un pixel de couronne et un de milieu. */
const TREE_LEANS = [-1.2, -0.8, 0, 0.8, 1.2] as const;

/** Chaque arbre dans chacun de ses penchants, précuit : un seul `drawImage` par arbre et par image. */
interface TreeSheet {
  readonly canvas: HTMLCanvasElement;
  /** Le haut de la rangée de chaque arbre ; les penchants se suivent en colonnes de `cell` pixels. */
  readonly rows: ReadonlyMap<WorldMapAtlasRect, number>;
  readonly cell: number;
}

function bakeTreeSheet(image: CanvasImageSource, trees: readonly SceneryTree[]): TreeSheet {
  const sprites = [...new Set(trees.map((tree) => tree.sprite))];
  const rows = new Map<WorldMapAtlasRect, number>();
  let height = 0;
  for (const sprite of sprites) {
    rows.set(sprite, height);
    height += sprite.h;
  }
  const cell = Math.max(0, ...sprites.map((sprite) => sprite.w)) + 2;
  const canvas = document.createElement("canvas");
  canvas.width = cell * TREE_LEANS.length;
  canvas.height = Math.max(1, height);
  const context = canvas.getContext("2d");
  for (const [sprite, row] of rows) {
    for (const [column, lean] of TREE_LEANS.entries()) {
      for (const [from, to, weight] of TREE_BANDS) {
        const top = Math.round(sprite.h * from);
        const band = Math.round(sprite.h * to) - top;
        if (band > 0) {
          context?.drawImage(
            image,
            sprite.x,
            sprite.y + top,
            sprite.w,
            band,
            column * cell + 1 + Math.round(lean * weight),
            row + top,
            sprite.w,
            band,
          );
        }
      }
    }
  }
  return { canvas, rows, cell };
}

/** Le premier arbre au sud de `y`, dans une liste rangée du nord au sud. */
function firstSouthOf(trees: readonly SceneryTree[], y: number): number {
  let low = 0;
  let high = trees.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((trees[middle]?.y ?? 0) < y) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }
  return low;
}

/** La colonne de `TREE_LEANS` pour ce vent. */
function leanColumn(sway: number): number {
  const crown = Math.round(sway);
  return crown === 0 ? 2 : 2 + crown * (Math.round(Math.abs(sway) / 2) === 0 ? 1 : 2);
}

/** Les fenêtres allumées d'un bâtiment : ses pixels du masque, posés à (`x`, `y`) dans l'icône. */
interface LitBuilding {
  readonly canvas: HTMLCanvasElement;
  readonly x: number;
  readonly y: number;
  readonly phase: number;
}

/** Les lumières de nuit d'une ville : halo, et fenêtres de son masque `town-<id>-lights` bâtiment par bâtiment. */
interface TownLights {
  readonly node: TownNode;
  readonly icon: WorldMapAtlasRect;
  readonly radius: number;
  readonly buildings: readonly LitBuilding[];
}

/**
 * Découpe le masque des fenêtres d'une ville en bâtiments : les pixels allumés proches se regroupent, chaque
 * groupe sur son propre canvas pour scintiller à son rythme. Le masque se crée avec `willReadFrequently` : sinon
 * sa lecture attend la carte graphique, sept secondes sans elle à l'arrivée d'un vol.
 */
function litBuildings(mask: HTMLCanvasElement): LitBuilding[] {
  const context = mask.getContext("2d");
  if (!context) {
    return [];
  }
  const { width, height } = mask;
  const pixels = context.getImageData(0, 0, width, height).data;
  const lit = (x: number, y: number): boolean => (pixels[(y * width + x) * 4 + 3] ?? 0) > 0;
  const group = new Int32Array(width * height).fill(-1);
  const buildings: LitBuilding[] = [];
  for (let start = 0; start < width * height; start++) {
    if (group[start] !== -1 || !lit(start % width, Math.floor(start / width))) {
      continue;
    }
    const members: number[] = [start];
    group[start] = buildings.length;
    // L'itérateur d'un tableau voit les éléments ajoutés en cours de route : un parcours en largeur.
    for (const index of members) {
      const column = index % width;
      const row = Math.floor(index / width);
      for (let dy = -BUILDING_LINK_PX; dy <= BUILDING_LINK_PX; dy++) {
        for (let dx = -BUILDING_LINK_PX; dx <= BUILDING_LINK_PX; dx++) {
          const x = column + dx;
          const y = row + dy;
          const next = y * width + x;
          if (x >= 0 && y >= 0 && x < width && y < height && group[next] === -1 && lit(x, y)) {
            group[next] = buildings.length;
            members.push(next);
          }
        }
      }
    }
    const columns = members.map((index) => index % width);
    const rows = members.map((index) => Math.floor(index / width));
    const left = Math.min(...columns);
    const top = Math.min(...rows);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(...columns) - left + 1;
    canvas.height = Math.max(...rows) - top + 1;
    const own = canvas.getContext("2d");
    if (own) {
      const image = own.createImageData(canvas.width, canvas.height);
      for (const index of members) {
        const target =
          ((Math.floor(index / width) - top) * canvas.width + (index % width) - left) * 4;
        for (let channel = 0; channel < 4; channel++) {
          image.data[target + channel] = pixels[index * 4 + channel] ?? 0;
        }
      }
      own.putImageData(image, 0, 0);
    }
    buildings.push({ canvas, x: left, y: top, phase: (left * 7.3 + top * 3.1) % (Math.PI * 2) });
  }
  return buildings;
}

interface SourceRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Les ronds d'étape précuits à une échelle donnée (un par couleur de centre). */
interface StepDots {
  readonly scale: number;
  readonly land: HTMLCanvasElement;
  readonly water: HTMLCanvasElement;
  readonly forest: HTMLCanvasElement;
}

/**
 * Un rond d'étape : disque blanc cerclé d'encre, centre de couleur ; `unit` = pixels de canvas par demi-pixel
 * de sprite.
 */
function bakeStepDot(
  unit: number,
  centerColor: string,
  fillColor = WORLD_MAP_STEP_FILL_COLOR,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const size = Math.ceil(2 * 5.3 * unit) + 2;
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    const middle = size / 2;
    context.beginPath();
    context.arc(middle, middle, 4.5 * unit, 0, Math.PI * 2);
    context.fillStyle = fillColor;
    context.fill();
    context.lineWidth = 1.6 * unit;
    context.strokeStyle = WORLD_MAP_INK_COLOR;
    context.stroke();
    context.beginPath();
    context.arc(middle, middle, 1.8 * unit, 0, Math.PI * 2);
    context.fillStyle = centerColor;
    context.fill();
  }
  return canvas;
}

/** Une ellipse pleine, ou son contour de `line` pixels (`half` : la moitié basse seule). */
interface Oval {
  readonly radiusX: number;
  readonly radiusY: number;
  readonly color: string;
  readonly line?: number;
  readonly half?: boolean;
}

/**
 * Tracée hors écran par le processeur (`willReadFrequently`) : sur un grand canvas, la carte graphique rate parfois
 * une petite ellipse et raye l'écran d'un trait noir.
 */
function bakeOval({ radiusX, radiusY, color, line = 0, half = false }: Oval): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(2 * radiusX + line) + 2;
  canvas.height = Math.ceil(2 * radiusY + line) + 2;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (context) {
    context.beginPath();
    context.ellipse(
      canvas.width / 2,
      canvas.height / 2,
      radiusX,
      radiusY,
      0,
      0,
      half ? Math.PI : Math.PI * 2,
    );
    if (line > 0) {
      context.lineWidth = line;
      context.strokeStyle = color;
      context.stroke();
    } else {
      context.fillStyle = color;
      context.fill();
    }
  }
  return canvas;
}

/** Où se nomme un lieu traversé : autour de ce point de carte, ou centré dessus. */
interface SiteLabel {
  readonly x: number;
  readonly y: number;
  readonly centered: boolean;
}

/** Mesure d'une étiquette : largeur, hauteur, et ligne de base sous son haut, en pixels de canvas. */
interface LabelSize {
  readonly width: number;
  readonly height: number;
  readonly baseline: number;
}

/** Haut et bas des pixels d'un texte, en pixels de canvas par rapport à sa ligne de base (haut négatif). */
interface InkRows {
  readonly top: number;
  readonly bottom: number;
}

/** Hauteur de la bulle « ! » de la quête au-dessus du nœud et son balancement, en pixels du signe. */
const QUEST_MARK_LIFT = 30;
const QUEST_MARK_SWAY = 2;
/** Ce qui sépare la bulle « … » du rond ou de l'icône de son lieu. */
const CHALLENGE_MARK_GAP = 1;

/** Les plus hautes et les plus basses lettres des noms (majuscules accentuées, jambages) : la hauteur commune. */
const LABEL_INK_REFERENCE = "ÉÎÀgjpqy";

/** Boîte d'une étiquette de `width` × `height`, centrée sur `x`, de haut `y`. */
function labelBox(x: number, y: number, width: number, height: number): Box {
  const left = Math.round(x - width / 2);
  const top = Math.round(y);
  return [left, top, left + width, top + height];
}

interface RenderPass {
  readonly depth: number;
  /** Un détail qu'on ne voit que de près. */
  readonly near?: boolean;
  readonly draw: (frame: WorldMapFrame) => void;
}

/** Étape d'une forêt traversée (Forêt de Jade). */
const inForest = (node: WorldMapNode): boolean =>
  isSiteStep(node) && node.style === PlaceStyle.Forest;

/** Produit de deux teintes multipliées (canaux de 0 à 255). */
function multiplyTint(
  first: readonly [number, number, number],
  second: readonly [number, number, number],
): readonly [number, number, number] {
  return [
    Math.round((first[0] * second[0]) / 255),
    Math.round((first[1] * second[1]) / 255),
    Math.round((first[2] * second[2]) / 255),
  ];
}

/** L'icône d'un lieu ou d'une ville : son rectangle dans l'atlas. */
interface Site {
  readonly node: WorldMapNode;
  readonly rect: WorldMapAtlasRect;
}

/** Côté du coin d'abysses qui se répète au-delà du cadre, en pixels de calque. */
const OPEN_SEA_TILE = 96;

function openSeaTile(atlas: LoadedWorldMapAtlas): HTMLCanvasElement {
  const { x, y } = atlas.rect("water");
  const canvas = document.createElement("canvas");
  canvas.width = OPEN_SEA_TILE;
  canvas.height = OPEN_SEA_TILE;
  canvas
    .getContext("2d")
    ?.drawImage(
      atlas.image,
      x,
      y,
      OPEN_SEA_TILE,
      OPEN_SEA_TILE,
      0,
      0,
      OPEN_SEA_TILE,
      OPEN_SEA_TILE,
    );
  return canvas;
}

/**
 * Dessin canvas 2D de la carte du monde, passe par passe dans l'ordre des `DEPTH_WORLD_MAP_*`. Deux échelles :
 * la carte (calques, tracés, arbres, nuages) suit `origin.scale`, pixels de canvas par pixel de carte ; Red, icônes,
 * ronds et Pokémon du décor suivent `spriteScale`, pixels de canvas par pixel de sprite, jamais sous 1.
 */
export class WorldMapRenderer {
  private readonly edgeBoxes = new Map<WorldMapEdge, Box>();
  private readonly passes: readonly RenderPass[];
  private readonly townLights: readonly TownLights[];
  private readonly sites: readonly Site[];
  /** Liaisons d'une forêt traversée, dessinées en sentier plutôt qu'en route. */
  private readonly trails: ReadonlySet<WorldMapEdge>;
  /** Le rectangle d'atlas de l'icône de chaque nœud qui en a une (ville, lieu, étape qui porte son lieu). */
  private readonly siteRects = new Map<string, WorldMapAtlasRect>();
  /** Les entrées qui portent le nom de leur lieu traversé, et le point, en pixels de carte, où il se centre. */
  private readonly siteLabels = new Map<string, SiteLabel>();
  private stepDots: StepDots | null = null;
  private readonly openSea: CanvasPattern | null;
  private readonly cloudBank: CloudBankLayer | null;
  /** Icônes et cartouches de l'image précédente, dans l'ordre du dessin : le dernier est au premier plan. */
  siteHits: readonly HitBox[] = [];
  private drawnBoxes: HitBox[] = [];
  /** Les sauvages visibles : aucun nom ne les couvre, et ils se visent après les ronds (`pickNode`). */
  sightingHits: readonly HitBox[] = [];
  private readonly tintCanvas = document.createElement("canvas");
  /** Copies grisées des icônes et des ronds verrouillés, faites une fois : un filtre par image coûte cher. */
  private readonly grayCache = new Map<CanvasImageSource | string, HTMLCanvasElement>();
  /** Vrai le temps de dessiner un lieu verrouillé (`dimIfLocked`). */
  private drawingLocked = false;
  private readonly ovalCache = new Map<string, HTMLCanvasElement>();
  private readonly treeSheet: TreeSheet;
  private readonly inkCache = new Map<string, InkRows>();
  private origin: WorldMapOrigin = { offsetX: 0, offsetY: 0, scale: 1 };
  private view: WorldMapView = { left: 0, top: 0, right: 0, bottom: 0 };
  private devicePixelRatio = 1;
  /** Pixels de canvas par pixel de sprite. */
  private spriteScale = 1;
  /** `WorldMapCamera.isOverview` de l'image en cours. */
  private isOverview = false;

  constructor(
    private readonly context: CanvasRenderingContext2D,
    private readonly map: WorldMap,
    private readonly graph: WorldMapGraph,
    private readonly atlas: LoadedWorldMapAtlas,
    private readonly scenery: WorldMapScenery,
    private readonly look: ZoneLook,
  ) {
    this.cloudBank = look.clouds === undefined ? null : new CloudBankLayer(look.clouds, map.frame);
    for (const edge of map.edges) {
      const pointsX = edge.points.map((point) => point[0]);
      const pointsY = edge.points.map((point) => point[1]);
      this.edgeBoxes.set(edge, [
        Math.min(...pointsX),
        Math.min(...pointsY),
        Math.max(...pointsX),
        Math.max(...pointsY),
      ]);
    }
    this.treeSheet = bakeTreeSheet(atlas.image, scenery.trees);
    this.openSea = context.createPattern(openSeaTile(atlas), "repeat");
    this.trails = new Set(
      map.edges.filter((edge) => inForest(graph.node(edge.from)) && inForest(graph.node(edge.to))),
    );
    const sites: Site[] = [];
    for (const node of map.nodes) {
      const icon = siteIconKey(node);
      if (icon !== null) {
        const rect = atlas.rect(icon);
        sites.push({ node, rect });
        this.siteRects.set(node.id, rect);
      }
    }
    this.placeSiteLabels();
    // Du nord au sud : l'icône du sud passe devant celle du nord.
    this.sites = sites.sort((first, second) => first.node.y - second.node.y);
    const townLights: TownLights[] = [];
    for (const node of map.nodes) {
      if (node.kind !== WorldMapNodeKind.Town) {
        continue;
      }
      const icon = siteIconKey(node);
      const mask = `${icon}-lights`;
      townLights.push({
        node,
        icon: atlas.rect(icon ?? ""),
        radius: CITY_GLOW_RADIUS[node.size],
        buildings: atlas.has(mask)
          ? litBuildings(spriteCanvas(atlas, mask, { willReadFrequently: true }))
          : [],
      });
    }
    this.townLights = townLights;
    const passes: RenderPass[] = [
      { depth: DEPTH_WORLD_MAP_WATER, draw: () => this.drawOpenSea() },
      { depth: DEPTH_WORLD_MAP_WATER, draw: () => this.drawLayer("water") },
      {
        depth: DEPTH_WORLD_MAP_SPARKLES,
        near: true,
        draw: (frame) => this.drawSparkles(frame.time),
      },
      { depth: DEPTH_WORLD_MAP_LAND, draw: () => this.drawLayer("land") },
      { depth: DEPTH_WORLD_MAP_FOAM, near: true, draw: (frame) => this.drawFoam(frame.time) },
      { depth: DEPTH_WORLD_MAP_DECOR, near: true, draw: (frame) => this.drawDecor(frame.time) },
      { depth: DEPTH_WORLD_MAP_SITES, near: true, draw: (frame) => this.drawSites(frame) },
      { depth: DEPTH_WORLD_MAP_EDGES, draw: () => this.drawEdges() },
      { depth: DEPTH_WORLD_MAP_NODES, draw: (frame) => this.drawNodes(frame) },
      {
        depth: DEPTH_WORLD_MAP_CRITTERS,
        near: true,
        draw: (frame) => this.drawCritters(frame.time),
      },
      { depth: DEPTH_WORLD_MAP_CRITTERS, near: true, draw: (frame) => this.drawSleepers(frame) },
      {
        depth: DEPTH_WORLD_MAP_CRITTERS,
        near: true,
        draw: (frame) => this.drawSwimmers(frame.time),
      },
      { depth: DEPTH_WORLD_MAP_TREES, near: true, draw: (frame) => this.drawTrees(frame.time) },
      { depth: DEPTH_WORLD_MAP_RED, draw: (frame) => this.drawRed(frame) },
      { depth: DEPTH_WORLD_MAP_MARKERS, draw: (frame) => this.drawMarkers(frame) },
      { depth: DEPTH_WORLD_MAP_MARKERS, near: true, draw: (frame) => this.drawSightings(frame) },
      { depth: DEPTH_WORLD_MAP_GROUND_SHADOWS, draw: () => this.drawGroundShadows() },
      { depth: DEPTH_WORLD_MAP_CLOUD_BANK, draw: (frame) => this.drawCloudBank(frame.time) },
      { depth: DEPTH_WORLD_MAP_DAYLIGHT, draw: (frame) => this.drawDaylight(frame.time) },
      {
        depth: DEPTH_WORLD_MAP_TOWN_LIGHTS,
        near: true,
        draw: (frame) => this.drawTownLights(frame.time),
      },
      { depth: DEPTH_WORLD_MAP_CLOUDS, draw: () => this.drawClouds() },
      { depth: DEPTH_WORLD_MAP_BIRDS, near: true, draw: () => this.drawBirds() },
      { depth: DEPTH_WORLD_MAP_FLIGHT, draw: (frame) => this.drawFlight(frame) },
      { depth: DEPTH_WORLD_MAP_LABELS, draw: (frame) => this.drawLabels(frame) },
      { depth: DEPTH_WORLD_MAP_BUBBLES, near: true, draw: (frame) => this.drawChallengers(frame) },
      { depth: DEPTH_WORLD_MAP_BUBBLES, draw: (frame) => this.drawBubbles(frame) },
    ];
    this.passes = passes.sort((first, second) => first.depth - second.depth);
  }

  render(frame: WorldMapFrame): void {
    const camera = frame.camera;
    camera.clamp();
    this.view = camera.view();
    this.origin = camera.origin(this.view);
    this.devicePixelRatio = camera.devicePixelRatio;
    this.spriteScale = Math.max(1, Math.round(this.origin.scale));
    const context = this.context;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.imageSmoothingEnabled = false;
    context.globalAlpha = 1;
    context.globalCompositeOperation = "source-over";
    context.fillStyle = WORLD_MAP_ABYSS_COLOR;
    context.fillRect(0, 0, context.canvas.width, context.canvas.height);
    this.drawnBoxes = [];
    this.isOverview = camera.isOverview;
    if (this.isOverview) {
      this.sightingHits = [];
    }
    for (const pass of this.passes) {
      if (!(this.isOverview && pass.near)) {
        pass.draw(frame);
      }
    }
    this.siteHits = this.drawnBoxes;
  }

  // ---------------------------------------------------------------- outils
  private screen(x: number, y: number): [number, number] {
    return [
      this.origin.offsetX + x * this.origin.scale,
      this.origin.offsetY + y * this.origin.scale,
    ];
  }

  private inView(x: number, y: number, margin: number): boolean {
    const view = this.view;
    return (
      x > view.left - margin &&
      x < view.right + margin &&
      y > view.top - margin &&
      y < view.bottom + margin
    );
  }

  private boxInView(x: number, y: number, width: number, height: number): boolean {
    const view = this.view;
    return x + width >= view.left && x <= view.right && y + height >= view.top && y <= view.bottom;
  }

  /**
   * Dessine l'image `frame` d'une bande de sprites, pied (bas centre) en `screenX`, `screenY`, à l'échelle `scale`. Sous
   * l'échelle 1 (icônes à double résolution vues de loin), l'image est lissée plutôt que privée d'un pixel sur deux.
   */
  private drawSprite(
    rect: WorldMapAtlasRect,
    frame: number,
    screenX: number,
    screenY: number,
    scale: number,
    flip = false,
    groundOffset = 0,
    tint: readonly [number, number, number] | null = null,
  ): void {
    const frameWidth = rect.w / rect.frames;
    const context = this.context;
    const source = this.drawingLocked
      ? this.grayFrame(rect, frame, frameWidth)
      : tint
        ? this.tinted(rect, frame, frameWidth, tint)
        : null;
    context.save();
    context.translate(Math.round(screenX), Math.round(screenY));
    if (flip) {
      context.scale(-1, 1);
    }
    if (scale < 1) {
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
    }
    context.drawImage(
      source ?? this.atlas.image,
      source ? 0 : rect.x + frame * frameWidth,
      source ? 0 : rect.y,
      frameWidth,
      rect.h,
      Math.round((-frameWidth * scale) / 2),
      Math.round((-rect.h + groundOffset) * scale),
      Math.round(frameWidth * scale),
      Math.round(rect.h * scale),
    );
    context.restore();
  }

  /** Une ellipse centrée en `screenX`, `screenY`, aux rayons arrondis au demi-pixel pour resservir d'une image à l'autre. */
  private drawOval(screenX: number, screenY: number, oval: Oval): void {
    const radiusX = Math.round(oval.radiusX * 2) / 2;
    const radiusY = Math.round(oval.radiusY * 2) / 2;
    const key = `${radiusX},${radiusY},${oval.color},${oval.line},${oval.half}`;
    let stamp = this.ovalCache.get(key);
    if (stamp === undefined) {
      stamp = bakeOval({ ...oval, radiusX, radiusY });
      this.ovalCache.set(key, stamp);
    }
    this.context.drawImage(
      stamp,
      Math.round(screenX - stamp.width / 2),
      Math.round(screenY - stamp.height / 2),
    );
  }

  /** L'image `frame` de `rect`, grisée une fois pour toutes. */
  private grayFrame(rect: WorldMapAtlasRect, frame: number, frameWidth: number): HTMLCanvasElement {
    const key = `${rect.x},${rect.y},${frame}`;
    return this.gray(key, frameWidth, rect.h, (context) =>
      context.drawImage(
        this.atlas.image,
        rect.x + frame * frameWidth,
        rect.y,
        frameWidth,
        rect.h,
        0,
        0,
        frameWidth,
        rect.h,
      ),
    );
  }

  private gray(
    key: CanvasImageSource | string,
    width: number,
    height: number,
    paint: (context: CanvasRenderingContext2D) => void,
  ): HTMLCanvasElement {
    const cached = this.grayCache.get(key);
    if (cached !== undefined) {
      return cached;
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (context) {
      context.filter = WORLD_MAP_LOCKED_FILTER;
      paint(context);
    }
    this.grayCache.set(key, canvas);
    return canvas;
  }

  /**
   * L'image `frame` de `rect` multipliée par `tint` sur un canvas de travail, sa transparence gardée : Red passe
   * après la teinte du jour (au-dessus des lumières des villes) et la reçoit ici.
   */
  private tinted(
    rect: WorldMapAtlasRect,
    frame: number,
    frameWidth: number,
    tint: readonly [number, number, number],
  ): HTMLCanvasElement {
    const canvas = this.tintCanvas;
    canvas.width = frameWidth;
    canvas.height = rect.h;
    const context = canvas.getContext("2d");
    if (context) {
      context.drawImage(
        this.atlas.image,
        rect.x + frame * frameWidth,
        rect.y,
        frameWidth,
        rect.h,
        0,
        0,
        frameWidth,
        rect.h,
      );
      context.globalCompositeOperation = "multiply";
      context.fillStyle = `rgb(${tint.join(",")})`;
      context.fillRect(0, 0, frameWidth, rect.h);
      context.globalCompositeOperation = "destination-in";
      context.drawImage(
        this.atlas.image,
        rect.x + frame * frameWidth,
        rect.y,
        frameWidth,
        rect.h,
        0,
        0,
        frameWidth,
        rect.h,
      );
      context.globalCompositeOperation = "source-over";
    }
    return canvas;
  }

  /** Dessine `rect` de `source` en entier, coin haut gauche au point de carte `x`, `y`, à l'échelle `scale`. */
  private drawRect(
    source: CanvasImageSource,
    rect: SourceRect,
    x: number,
    y: number,
    scale: number,
  ): void {
    const [screenX, screenY] = this.screen(x, y);
    this.context.drawImage(
      source,
      rect.x,
      rect.y,
      rect.w,
      rect.h,
      Math.round(screenX),
      Math.round(screenY),
      rect.w * scale,
      rect.h * scale,
    );
  }

  /** Rond d'étape précuit à l'échelle courante, refait quand le zoom ou la densité de pixels change. */
  private stepDot(node: StepNode): HTMLCanvasElement {
    const scale = this.spriteScale;
    if (this.stepDots?.scale !== scale) {
      // Les ronds grisés de l'ancienne échelle ne servent plus.
      this.grayCache.clear();
      this.stepDots = {
        scale,
        land: bakeStepDot(scale / 2, WORLD_MAP_STEP_LAND_COLOR),
        water: bakeStepDot(scale / 2, WORLD_MAP_STEP_WATER_COLOR),
        forest: bakeStepDot(
          scale / 2,
          WORLD_MAP_STEP_FOREST_COLOR,
          WORLD_MAP_STEP_FOREST_FILL_COLOR,
        ),
      };
    }
    if (inForest(node)) {
      return this.stepDots.forest;
    }
    return node.water ? this.stepDots.water : this.stepDots.land;
  }

  private drawLayer(name: string): void {
    const rect = this.atlas.rect(name);
    const layerScale = scaleOf(rect);
    const view = this.view;
    const left = Math.max(0, Math.floor(view.left / layerScale) - 1);
    const top = Math.max(0, Math.floor(view.top / layerScale) - 1);
    const right = Math.min(rect.w, Math.ceil(view.right / layerScale) + 1);
    const bottom = Math.min(rect.h, Math.ceil(view.bottom / layerScale) + 1);
    if (right <= left || bottom <= top) {
      return;
    }
    const [screenX, screenY] = this.screen(left * layerScale, top * layerScale);
    const scale = this.origin.scale * layerScale;
    // Réduit, un calque pixelisé scintillerait : il est lissé.
    this.context.imageSmoothingEnabled = scale < 1;
    this.context.drawImage(
      this.atlas.image,
      rect.x + left,
      rect.y + top,
      right - left,
      bottom - top,
      Math.round(screenX),
      Math.round(screenY),
      (right - left) * scale,
      (bottom - top) * scale,
    );
    this.context.imageSmoothingEnabled = false;
  }

  /** La mer au-delà du cadre : un coin d'abysses du calque, répété. Le calque d'eau se pose par-dessus. */
  private drawOpenSea(): void {
    const { width, height } = this.map.frame;
    const { left, top, right, bottom } = this.view;
    if (this.openSea === null || (left >= 0 && top >= 0 && right <= width && bottom <= height)) {
      return;
    }
    const context = this.context;
    const scale = this.origin.scale * scaleOf(this.atlas.rect("water"));
    this.openSea.setTransform(
      new DOMMatrix([scale, 0, 0, scale, this.origin.offsetX, this.origin.offsetY]),
    );
    context.imageSmoothingEnabled = scale < 1;
    context.fillStyle = this.openSea;
    context.fillRect(0, 0, context.canvas.width, context.canvas.height);
    context.imageSmoothingEnabled = false;
  }

  // ---------------------------------------------------------------- eau
  /** Vaguelettes qui scintillent, et reflets du soleil : une bande lumineuse qui balaie la mer. */
  private drawSparkles(time: number): void {
    const context = this.context;
    const unit = this.spriteScale;
    const pixel = Math.max(1, Math.round(unit / 2));
    for (const list of this.scenery.sparklesIn(this.view)) {
      for (const sparkle of list) {
        const light = Math.sin(time * sparkle.speed * 1.6 + sparkle.phase);
        const band = Math.sin(sparkle.x * 0.012 - sparkle.y * 0.02 + time * 0.35);
        const flash = band > 0.55 ? Math.sin(time * 3.1 + sparkle.glint * 40) : 0;
        // La plupart sont éteints : rien d'autre à calculer.
        if (light < 0.35 && flash <= 0.82) {
          continue;
        }
        const shift = Math.round(Math.sin(time * 0.9 + sparkle.phase) * 1.5);
        const [screenX, screenY] = this.screen(sparkle.x + shift, sparkle.y);
        if (light >= 0.35) {
          context.globalAlpha = Math.min(1, (light - 0.35) * 2.2);
          context.fillStyle = sparkle.color;
          context.fillRect(screenX, screenY, sparkle.length * unit, Math.max(1, unit / 2));
          context.fillRect(
            screenX + unit,
            screenY - Math.max(1, unit / 2),
            Math.max(1, (sparkle.length - 2) * unit),
            Math.max(1, unit / 2),
          );
        }
        if (flash > 0.82) {
          context.globalAlpha = Math.min(1, ((flash - 0.82) / 0.18) * ((band - 0.55) / 0.45) * 1.6);
          context.fillStyle = WORLD_MAP_GLINT_COLOR;
          context.fillRect(screenX + unit, screenY - 2 * pixel, pixel, 5 * pixel);
          context.fillRect(screenX + unit - 2 * pixel, screenY, 5 * pixel, pixel);
        }
      }
    }
    context.globalAlpha = 1;
  }

  /** Écume : un liseré qui monte vers la plage puis se retire en s'effaçant. */
  private drawFoam(time: number): void {
    const context = this.context;
    const pixel = Math.max(1, Math.round(this.spriteScale / 2));
    context.fillStyle = WORLD_MAP_FOAM_COLOR;
    for (const list of this.scenery.foam.visible(this.view, 6)) {
      for (const point of list) {
        const cycle = (time * 0.45 + point.phase / (Math.PI * 2)) % 1;
        const out = 2 + (1 - cycle) * 12;
        const [screenX, screenY] = this.screen(
          point.x + point.seawardX * out,
          point.y + point.seawardY * out,
        );
        context.globalAlpha = Math.sin(cycle * Math.PI) * 0.9;
        context.fillRect(Math.round(screenX), Math.round(screenY), 3 * pixel, 2 * pixel);
      }
    }
    context.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- liaisons et nœuds
  private polyline(points: readonly WorldMapPoint[], dx = 0, dy = 0): void {
    const context = this.context;
    context.beginPath();
    points.forEach(([x, y], index) => {
      const [screenX, screenY] = this.screen(x + dx, y + dy);
      if (index === 0) {
        context.moveTo(screenX, screenY);
      } else {
        context.lineTo(screenX, screenY);
      }
    });
  }

  private drawEdges(): void {
    const context = this.context;
    const unit = this.spriteScale / 2;
    const view = this.view;
    const visible = this.map.edges.filter((edge) => {
      const box = this.edgeBoxes.get(edge);
      return (
        box !== undefined &&
        box[2] >= view.left - 20 &&
        box[0] <= view.right + 20 &&
        box[3] >= view.top - 20 &&
        box[1] <= view.bottom + 20
      );
    });
    context.lineJoin = "round";
    for (const edge of visible) {
      if (edge.kind !== WorldMapEdgeKind.Tunnel) {
        continue;
      }
      this.polyline(edge.points);
      context.lineCap = "round";
      context.setLineDash([unit, 7 * unit]);
      context.strokeStyle = WORLD_MAP_TUNNEL_COLOR;
      context.lineWidth = 3 * unit;
      context.stroke();
    }
    context.setLineDash([]);
    for (const edge of visible) {
      const isFerry = edge.kind === WorldMapEdgeKind.Ferry;
      if (!(isFerry || edge.kind === WorldMapEdgeKind.Surf)) {
        continue;
      }
      this.polyline(edge.points);
      context.lineCap = "butt";
      context.setLineDash([(isFerry ? 9 : 5) * unit, 6 * unit]);
      context.strokeStyle = WORLD_MAP_SEA_ROUTE_SHADOW_COLOR;
      context.lineWidth = (isFerry ? 5 : 3.5) * unit;
      context.stroke();
      context.strokeStyle = WORLD_MAP_SEA_ROUTE_COLOR;
      context.lineWidth = (isFerry ? 3 : 2) * unit;
      context.stroke();
    }
    context.setLineDash([]);
    for (const edge of visible) {
      if (!edge.bridge) {
        continue;
      }
      const deck = edge.deck ?? edge.points;
      context.lineCap = "butt";
      this.polyline(deck, 1.5, 3);
      context.strokeStyle = WORLD_MAP_BRIDGE_SHADOW_COLOR;
      context.lineWidth = 9 * unit;
      context.stroke();
      this.polyline(deck);
      context.setLineDash([2 * unit, 6 * unit]);
      context.strokeStyle = WORLD_MAP_BRIDGE_PILE_COLOR;
      context.lineWidth = 12 * unit;
      context.stroke();
      context.setLineDash([]);
    }
    // Traverses, puis les rails.
    for (const edge of visible) {
      if (edge.kind !== WorldMapEdgeKind.Train) {
        continue;
      }
      this.polyline(edge.points);
      context.lineCap = "butt";
      for (const [color, width, dash] of WORLD_MAP_RAIL_STROKES) {
        context.setLineDash(dash.map((length) => length * unit));
        context.strokeStyle = color;
        context.lineWidth = width * unit;
        context.stroke();
      }
    }
    context.setLineDash([]);
    // Sentier de forêt : tirets bruns bordés de vert, plus fins qu'une route.
    for (const top of [false, true]) {
      for (const edge of visible) {
        if (!this.trails.has(edge)) {
          continue;
        }
        this.polyline(edge.points);
        context.lineCap = top ? "butt" : "round";
        context.setLineDash(top ? [3 * unit, 2 * unit] : []);
        context.strokeStyle = top ? WORLD_MAP_TRAIL_COLOR : WORLD_MAP_TRAIL_EDGE_COLOR;
        context.lineWidth = (top ? 2.5 : 4.5) * unit;
        context.stroke();
      }
    }
    context.setLineDash([]);
    const land = visible.filter(
      (edge) =>
        !this.trails.has(edge) &&
        (edge.kind === WorldMapEdgeKind.Road || edge.kind === WorldMapEdgeKind.Access),
    );
    context.lineCap = "round";
    // Bord brun puis sable, en deux passes pour que les croisements restent propres.
    for (const top of [false, true]) {
      for (const { landings } of visible) {
        for (const landing of landings ?? []) {
          this.polyline(landing);
          context.strokeStyle = top ? WORLD_MAP_ROAD_COLOR : WORLD_MAP_ROAD_EDGE_COLOR;
          context.lineWidth = (top ? 4.5 : 7.5) * unit;
          context.stroke();
        }
      }
      for (const edge of land) {
        const access = edge.kind === WorldMapEdgeKind.Access;
        this.polyline(edge.points);
        context.strokeStyle = top
          ? access
            ? WORLD_MAP_ACCESS_COLOR
            : edge.bridge && edge.deck === undefined
              ? WORLD_MAP_BRIDGE_DECK_COLOR
              : WORLD_MAP_ROAD_COLOR
          : WORLD_MAP_ROAD_EDGE_COLOR;
        context.lineWidth = (access ? (top ? 2.5 : 4.5) : top ? 4.5 : 7.5) * unit;
        context.stroke();
      }
    }
    context.lineCap = "butt";
    for (const { deck } of land) {
      if (deck !== undefined) {
        this.polyline(deck);
        context.strokeStyle = WORLD_MAP_BRIDGE_DECK_COLOR;
        context.lineWidth = 4.5 * unit;
        context.stroke();
      }
    }
  }

  // ---------------------------------------------------------------- villes, lieux, nœuds
  /** Échelle d'une icône de ville ou de lieu, en pixels de canvas par pixel d'icône. */
  private get iconScale(): number {
    return this.spriteScale * WORLD_MAP_SITE_ICON_SCALE;
  }

  /**
   * Décor posé par la carte, à l'échelle des icônes : un bateau qui tangue à quai, le panache d'un volcan
   * (peint dans le relief) sur son cratère. Sous la teinte du jour, il s'assombrit la nuit comme le terrain.
   */
  private drawDecor(time: number): void {
    for (const ship of this.look.ships) {
      this.drawShip(ship.x, ship.y, time);
    }
    for (const volcano of this.look.volcanoes) {
      this.drawSmoke(volcano.x, volcano.y, time);
    }
  }

  private drawShip(x: number, y: number, time: number): void {
    const scale = this.iconScale;
    const ship = this.atlas.rect("decor-ship");
    if (!this.inView(x, y, ship.w * scale)) {
      return;
    }
    const phase = (time / WORLD_MAP_SHIP_SWAY.seconds) * Math.PI * 2;
    const [screenX, screenY] = this.screen(x, y);
    const heave = Math.round(Math.sin(phase + Math.PI / 2) * WORLD_MAP_SHIP_SWAY.heave) * scale;
    const context = this.context;
    context.save();
    context.translate(Math.round(screenX), Math.round(screenY + heave));
    context.rotate(Math.sin(phase) * WORLD_MAP_SHIP_SWAY.angle);
    this.drawSprite(ship, 0, 0, 0, scale);
    context.restore();
  }

  private drawSmoke(x: number, y: number, time: number): void {
    const scale = this.iconScale;
    const smoke = this.atlas.rect("decor-smoke");
    if (!this.inView(x, y, smoke.h * scale * 2)) {
      return;
    }
    const [screenX, screenY] = this.screen(x, y);
    const image = Math.floor(time * WORLD_MAP_SMOKE_FPS) % smoke.frames;
    this.drawSprite(smoke, image, screenX, screenY, scale);
  }

  /** Icônes des villes et des lieux, toujours visibles, le nœud dans le bas de l'icône. */
  private drawSites(frame: WorldMapFrame): void {
    const scale = this.iconScale;
    for (const { node, rect } of this.sites) {
      const half = (rect.w * scale) / this.origin.scale;
      if (!this.inView(node.x, node.y, half + 20)) {
        continue;
      }
      const [screenX, screenY] = this.screen(node.x, node.y);
      this.dimIfLocked(frame, node.id, () =>
        this.drawSprite(rect, 0, screenX, screenY, scale, false, rect.h * WORLD_MAP_SITE_FOOT_DROP),
      );
      this.drawnBoxes.push({ id: node.id, box: this.siteBox(screenX, screenY, rect, scale) });
    }
  }

  /** Boîte à l'écran d'une icône dont le nœud est en `screenX`, `screenY`, telle que `drawSprite` la pose. */
  private siteBox(screenX: number, screenY: number, rect: WorldMapAtlasRect, scale: number): Box {
    const width = (rect.w / rect.frames) * scale;
    const height = rect.h * scale;
    const bottom = screenY + height * WORLD_MAP_SITE_FOOT_DROP;
    return [screenX - width / 2, bottom - height, screenX + width / 2, bottom];
  }

  /** Étapes (ronds blancs) et villes (ronds orange, par-dessus leur icône). */
  private drawNodes(frame: WorldMapFrame): void {
    const context = this.context;
    const unit = this.isOverview ? 1 : this.spriteScale / 2;
    for (const node of this.map.nodes) {
      if (!this.inView(node.x, node.y, 20)) {
        continue;
      }
      const [screenX, screenY] = this.screen(node.x, node.y);
      this.dimIfLocked(frame, node.id, () => {
        if (
          node.kind === WorldMapNodeKind.Step &&
          !this.siteRects.has(node.id) &&
          !this.isOverview
        ) {
          const color = this.stepDot(node);
          const dot = this.drawingLocked
            ? this.gray(color, color.width, color.height, (context) =>
                context.drawImage(color, 0, 0),
              )
            : color;
          context.drawImage(
            dot,
            Math.round(screenX - dot.width / 2),
            Math.round(screenY - dot.height / 2),
          );
        } else if (node.kind === WorldMapNodeKind.Town) {
          const fill = this.drawingLocked
            ? WORLD_MAP_LOCKED_TOWN_DOT_COLOR
            : WORLD_MAP_TOWN_DOT_COLOR;
          this.dot(screenX, screenY, 4 * unit, fill, 1.6 * unit);
        }
      });
    }
  }

  /** Bulle « ! » qui flotte au-dessus d'un lieu (retour de recette du 2026-12-08). */
  private drawQuestMark(id: string, { time, traveller }: WorldMapFrame): void {
    const node = this.graph.node(id);
    if (!this.inView(node.x, node.y, 40)) {
      return;
    }
    const [screenX] = this.screen(node.x, node.y);
    const unit = this.exclamationUnit();
    this.drawExclamation(
      screenX,
      this.questMarkTop(id, traveller) + Math.sin(time * 3) * QUEST_MARK_SWAY * unit,
    );
  }

  /** Le haut de la bulle de quête, au-dessus de Red s'il attend là sur une monture. */
  private questMarkTop(id: string, traveller: WorldMapTraveller): number {
    const node = this.graph.node(id);
    const [, screenY] = this.screen(node.x, node.y);
    const isHere = traveller.segment === null && traveller.node === id;
    const mounted = isHere
      ? (RED_HEIGHTS[traveller.ride ?? "foot"] - RED_HEIGHTS.foot) * this.spriteScale
      : 0;
    return screenY - QUEST_MARK_LIFT * this.exclamationUnit() - mounted;
  }

  /** La place de la bulle « ! » de la quête, balancement compris : aucun nom ne s'y pose. */
  private questMarkBox(id: string, traveller: WorldMapTraveller): Box {
    const node = this.graph.node(id);
    const [screenX] = this.screen(node.x, node.y);
    const unit = this.exclamationUnit();
    const halfWidth = (QUEST_BUBBLE_WIDTH / 2) * unit;
    const top = this.questMarkTop(id, traveller);
    return [
      screenX - halfWidth,
      top - QUEST_MARK_SWAY * unit,
      screenX + halfWidth,
      top + (QUEST_BUBBLE_HEIGHT + QUEST_MARK_SWAY) * unit,
    ];
  }

  /** Jamais moins de 2 px par pixel du signe : lisible même dézoomé. */
  private exclamationUnit(): number {
    return Math.max(2, this.spriteScale);
  }

  /** La bulle « ! » en pixels (`quest-bubble.ts`), centrée sur `screenX`, son haut à `top`. */
  private drawExclamation(screenX: number, top: number): void {
    const unit = this.exclamationUnit();
    const left = Math.round(screenX - (QUEST_BUBBLE_WIDTH / 2) * unit);
    this.drawBubble(QUEST_BUBBLE_LAYERS, left, Math.round(top), unit);
  }

  private challengeMarkBox(id: string): Box {
    const node = this.graph.node(id);
    const [screenX, screenY] = this.screen(node.x, node.y);
    const unit = this.spriteScale;
    const left = Math.round(screenX - (CHALLENGE_BUBBLE_WIDTH / 2) * unit);
    const bottom = Math.round(screenY - this.nodeExtent(node).above - CHALLENGE_MARK_GAP * unit);
    return [
      left,
      bottom - CHALLENGE_BUBBLE_HEIGHT * unit,
      left + CHALLENGE_BUBBLE_WIDTH * unit,
      bottom,
    ];
  }

  private drawChallengers(frame: WorldMapFrame): void {
    for (const id of frame.challengers) {
      const node = this.graph.node(id);
      // Red arrêté là a le menu du lieu sous les yeux : la bulle lui couvrirait le visage.
      if (frame.traveller.node !== id && this.inView(node.x, node.y, 40)) {
        const [left, top] = this.challengeMarkBox(id);
        this.drawBubble(CHALLENGE_BUBBLE_LAYERS, left, top, this.spriteScale);
      }
    }
  }

  private drawBubble(layers: readonly BubbleLayer[], left: number, y: number, unit: number): void {
    const context = this.context;
    for (const layer of layers) {
      context.fillStyle = layer.color;
      for (const [column, row, width, height] of layer.cells) {
        context.fillRect(left + column * unit, y + row * unit, width * unit, height * unit);
      }
    }
  }

  /** Dessine un lieu fermé par la trame gris et pâli (retour de recette du 2026-12-08). */
  private dimIfLocked(frame: WorldMapFrame, id: string, draw: () => void): void {
    if (!frame.locked.has(id)) {
      draw();
      return;
    }
    const context = this.context;
    context.save();
    context.globalAlpha = WORLD_MAP_LOCKED_ALPHA;
    this.drawingLocked = true;
    draw();
    this.drawingLocked = false;
    context.restore();
  }

  private dot(screenX: number, screenY: number, radius: number, fill: string, line: number): void {
    const context = this.context;
    context.beginPath();
    context.arc(screenX, screenY, radius, 0, Math.PI * 2);
    context.fillStyle = fill;
    context.fill();
    context.lineWidth = line;
    context.strokeStyle = WORLD_MAP_INK_COLOR;
    context.stroke();
  }

  // ---------------------------------------------------------------- Pokémon du décor, arbres, Red
  /** Échelle d'un sprite PMD : à moitié de celle de Red, pour rester à sa taille. */
  private pmdScale(scale = 0.5): number {
    return Math.max(1, Math.round(this.spriteScale * scale));
  }

  /** Taupiqueur qui creuse, se montre et replonge ; Magicarpe qui saute hors de l'eau. */
  private drawCritters(time: number): void {
    const context = this.context;
    const scale = this.pmdScale();
    for (const critter of this.scenery.critters) {
      if (critter.age < 0 || !this.inView(critter.x, critter.y, 40)) {
        continue;
      }
      const [screenX, screenY] = this.screen(critter.x, critter.y);
      if (critter.kind === "magikarp") {
        this.drawMagikarp(critter, screenX, screenY, scale);
        continue;
      }
      const times = WORLD_MAP_DIGLETT_TIMES;
      const shown = critter.age >= times.dig && critter.age < times.dig + times.show;
      const frames = shown ? DIGLETT_SHOW_FRAMES : DIGLETT_DIG_FRAMES;
      const rate = shown ? 3 : 8;
      const image = frames[Math.floor(time * rate) % frames.length] ?? 0;
      context.globalAlpha = Math.min(
        1,
        critter.age * 4,
        (this.scenery.lifetime("diglett") - critter.age) * 4,
      );
      this.drawSprite(
        this.atlas.rect("critter-diglett"),
        image,
        screenX,
        screenY,
        scale,
        critter.flip,
      );
      context.globalAlpha = 1;
    }
  }

  /**
   * Ronflex endormi, qui respire lentement : sur son étape, décalé vers le passage qu'il ferme pour
   * laisser voir Red quand il le rejoint.
   */
  private drawSleepers(frame: WorldMapFrame): void {
    const rect = this.atlas.rect("sleeper-snorlax");
    const scale = this.pmdScale();
    const image = Math.floor(frame.time * 1.5) % rect.frames;
    for (const sleeper of frame.sleepers) {
      const node = this.graph.node(sleeper.node);
      const toward = this.graph.node(sleeper.toward);
      const distance = Math.hypot(toward.x - node.x, toward.y - node.y);
      const shift = distance > 0 ? Math.min(WORLD_MAP_SNORLAX_SHIFT, distance / 2) / distance : 0;
      const x = node.x + (toward.x - node.x) * shift;
      const y = node.y + (toward.y - node.y) * shift;
      if (!this.inView(x, y, 40)) {
        continue;
      }
      const [screenX, screenY] = this.screen(x, y);
      this.drawSprite(rect, image, screenX, screenY, scale, false);
    }
  }

  /** Un sauvage visible, à l'échelle de Red, au repos à côté du rond de son étape ; le viser, c'est viser l'étape. */
  private drawSightings(frame: WorldMapFrame): void {
    const context = this.context;
    const hits: HitBox[] = [];
    for (const sighting of frame.sightings) {
      const node = this.graph.node(sighting.node);
      const sprite = this.inView(node.x, node.y, 60) ? restingSprite(sighting.species) : null;
      if (sprite === null) {
        continue;
      }
      const shrink = Math.min(1, WORLD_MAP_SIGHTING_MAX_HEIGHT / sprite.height);
      const scale = Math.max(1, Math.round(this.spriteScale * shrink));
      const [screenX, screenY] = this.screen(node.x, node.y);
      const width = sprite.width * scale;
      const height = sprite.height * scale;
      const gap = WORLD_MAP_SIGHTING_GAP * this.spriteScale;
      const left = Math.round(
        sightingOnLeft(node, this.map.nodes) ? screenX - gap - width : screenX + gap,
      );
      const foot = Math.round(screenY + 2 * scale);
      const top = foot - height;
      this.drawOval(left + width / 2, foot, {
        radiusX: width / 2,
        radiusY: 2.5 * scale,
        color: WORLD_MAP_RED_SHADOW_COLOR,
      });
      context.drawImage(
        sprite.strip,
        sprite.frameAt(frame.time) * sprite.width,
        0,
        sprite.width,
        sprite.height,
        left,
        top,
        width,
        height,
      );
      hits.push({ id: node.id, box: [left, top, left + width, foot] });
    }
    this.sightingHits = hits;
  }

  /** Un nageur du large : le bas du corps en transparence sous l'eau, un sillage au ras des flancs. */
  private drawSwimmers(time: number): void {
    const context = this.context;
    const scale = this.pmdScale();
    for (const { x, y, sprite, draft, phase } of this.scenery.swimmers) {
      if (!this.inView(x, y, WORLD_MAP_SWIMMER_SWAY + 60)) {
        continue;
      }
      const turn = (time / WORLD_MAP_SWIMMER_SECONDS) * Math.PI * 2 + phase;
      const [screenX, screenY] = this.screen(x + Math.sin(turn) * WORLD_MAP_SWIMMER_SWAY, y);
      const isFlipped = Math.cos(turn) < 0;
      const image = Math.floor(time * 3 + phase) % sprite.frames;
      // Le corps monte et descend, la ligne d'eau reste au même endroit.
      const bob = Math.round(Math.sin(time * 1.4 + phase));
      const emerged = Math.round(sprite.h * (1 - draft)) - bob;
      const sunken = { ...sprite, y: sprite.y + emerged, h: sprite.h - emerged };
      context.globalAlpha = WORLD_MAP_SWIMMER_SUNKEN_ALPHA;
      this.drawSprite(sunken, image, screenX, screenY + sunken.h * scale, scale, isFlipped);
      context.globalAlpha = 1;
      this.drawSprite({ ...sprite, h: emerged }, image, screenX, screenY, scale, isFlipped);
      const width = sprite.w / sprite.frames;
      context.globalAlpha = 0.7;
      this.drawOval(screenX, screenY, {
        radiusX: width * 0.5 * scale,
        radiusY: 2.5 * scale,
        color: WORLD_MAP_FOAM_COLOR,
        line: scale,
        half: true,
      });
      context.globalAlpha = 1;
    }
  }

  /** Un saut : les images du bond, et une gerbe d'écume au départ et à l'arrivée. */
  private drawMagikarp(critter: Critter, screenX: number, screenY: number, scale: number): void {
    const context = this.context;
    const rect = this.atlas.rect("critter-magikarp");
    const progress = critter.age / WORLD_MAP_MAGIKARP_JUMP_SECONDS;
    const image = Math.min(rect.frames - 1, Math.floor(progress * rect.frames));
    // Le bond est dans les images ; le pied de la bande reste au ras de l'eau.
    this.drawSprite(rect, image, screenX, screenY, scale, critter.flip, rect.h * 0.25);
    for (const start of [0, 0.75]) {
      const local = (progress - start) / 0.35;
      if (local < 0 || local > 1) {
        continue;
      }
      const half = (rect.w / rect.frames / 2) * scale;
      const offset = (start === 0 ? -0.45 : 0.45) * half * (critter.flip ? -1 : 1);
      context.globalAlpha = 1 - local;
      this.drawOval(screenX + offset, screenY, {
        radiusX: (3 + local * 8) * scale,
        radiusY: (1 + local * 3) * scale,
        color: WORLD_MAP_FOAM_COLOR,
        line: scale,
      });
    }
    context.globalAlpha = 1;
  }

  private drawTrees(time: number): void {
    const { trees } = this.scenery;
    const bottom = this.view.bottom + 80;
    for (let index = firstSouthOf(trees, this.view.top - 80); index < trees.length; index++) {
      const tree = trees[index];
      if (!tree || tree.y > bottom) {
        break;
      }
      if (this.inView(tree.x, tree.y, 80)) {
        this.drawTree(tree, time);
      }
    }
  }

  /** Un arbre balancé par le vent : la couronne bouge plus que le milieu, le pied reste. */
  private drawTree(tree: SceneryTree, time: number): void {
    const rect = tree.sprite;
    const scale = Math.max(1, Math.round(tree.scale * this.origin.scale));
    const [screenX, screenY] = this.screen(tree.x, tree.y);
    const left = Math.round(screenX - (rect.w * scale) / 2);
    const top = Math.round(screenY - rect.h * scale);
    // De loin, un vent d'un pixel ne se verrait pas : immobiles.
    const sway =
      this.origin.scale < 1
        ? 0
        : Math.sin(time * 1.7 + tree.phase) * 0.8 + Math.sin(time * 0.6 + tree.phase * 0.5) * 0.6;
    const { canvas, rows, cell } = this.treeSheet;
    this.context.drawImage(
      canvas,
      leanColumn(sway) * cell,
      rows.get(rect) ?? 0,
      rect.w + 2,
      rect.h,
      left - scale,
      top,
      (rect.w + 2) * scale,
      rect.h * scale,
    );
  }

  /** Red : à pied, sur son Pokémon en Surf, assombri sous terre ; toujours au-dessus du décor. */
  private drawRed(frame: WorldMapFrame): void {
    const traveller = frame.traveller;
    if (traveller.altitude !== null) {
      return;
    }
    // À l'arrêt en mer, Red reste sur son Pokémon.
    const stop = this.graph.node(traveller.node);
    const surfing =
      traveller.segment === null
        ? stop.kind === WorldMapNodeKind.Step && stop.water === true
        : traveller.segment.edge.kind === WorldMapEdgeKind.Surf && !traveller.onLanding;
    const scale = this.spriteScale;
    const [screenX, screenY] = this.screen(traveller.x, traveller.y);
    const flip = traveller.direction === ScreenDirection.Right;
    const { tint } = worldMapDaylight(frame.time);
    const shade = traveller.underground
      ? multiplyTint(tint, WORLD_MAP_UNDERGROUND_TINT)
      : tint.every((channel) => channel === 255)
        ? null
        : tint;
    const kind = traveller.segment?.edge.kind;
    if (kind === WorldMapEdgeKind.Ferry) {
      const bob = Math.round(Math.sin(frame.time * 2.5)) * scale;
      const ship = this.atlas.rect("aquaria");
      const shipScale = this.isOverview ? this.iconScale / 2 : this.iconScale;
      this.drawSprite(ship, 0, screenX, screenY + bob, shipScale, flip, ship.h * 0.38, shade);
      return;
    }
    if (kind === WorldMapEdgeKind.Train) {
      const train = this.atlas.rect("magnet-train");
      const trainScale = this.isOverview ? this.iconScale / 2 : this.iconScale;
      this.drawSprite(train, 0, screenX, screenY, trainScale, flip, 6, shade);
      return;
    }
    if (surfing) {
      const frames = SURF_FRAMES[traveller.direction];
      const image = frames[Math.floor(frame.time * 3) % 2] ?? frames[0];
      const bob = Math.round(Math.sin(frame.time * 4)) * scale;
      this.drawSprite(
        this.atlas.rect("surf"),
        image,
        screenX,
        screenY + bob,
        scale,
        flip,
        6,
        shade,
      );
      return;
    }
    this.drawOval(screenX, screenY, {
      radiusX: 6 * scale,
      radiusY: 2.5 * scale,
      color: WORLD_MAP_RED_SHADOW_COLOR,
    });
    const walk = RED_WALK[traveller.direction];
    const image = traveller.moving
      ? (walk[Math.floor(traveller.walkTime * WORLD_MAP_WALK_FPS) % walk.length] ?? 0)
      : RED_STAND[traveller.direction];
    const strip = this.atlas.rect(RED_STRIPS[traveller.ride ?? "foot"]);
    this.drawSprite(strip, image, screenX, screenY, scale, flip, 1, shade);
  }

  /** La boîte de Red à l'écran, pour que les étiquettes ne le couvrent pas. */
  private redBox(traveller: WorldMapTraveller): Box {
    const [screenX, screenY] = this.screen(traveller.x, traveller.y);
    const scale = this.spriteScale;
    return [
      screenX - 9 * scale,
      screenY - RED_HEIGHTS[traveller.ride ?? "foot"] * scale,
      screenX + 9 * scale,
      screenY + 3 * scale,
    ];
  }

  // ---------------------------------------------------------------- repères
  /** Anneaux des voisins joignables, curseur clavier et drapeau de destination. */
  /** Les bulles « ! » : celle de la prochaine étape et celle de Red repéré par un dresseur. */
  private drawBubbles(frame: WorldMapFrame): void {
    for (const quest of frame.quests) {
      // Red repéré là a déjà son « ! ».
      if (!(frame.alerted && quest === frame.traveller.node)) {
        this.drawQuestMark(quest, frame);
      }
    }
    if (frame.alerted) {
      const [, top] = this.redBox(frame.traveller);
      const [screenX] = this.screen(frame.traveller.x, frame.traveller.y);
      this.drawExclamation(screenX, top - 19 * this.exclamationUnit());
    }
  }

  private drawMarkers(frame: WorldMapFrame): void {
    const context = this.context;
    const unit = this.spriteScale / 2;
    const pulse = 1 + 0.25 * Math.sin(frame.time * 5);
    const ring = (id: string, color: string, base: number): void => {
      const node = this.graph.node(id);
      const [screenX, screenY] = this.screen(node.x, node.y);
      context.beginPath();
      context.arc(screenX, screenY, base * unit * pulse, 0, Math.PI * 2);
      context.lineWidth = 5 * unit;
      context.strokeStyle = WORLD_MAP_INK_COLOR;
      context.stroke();
      context.lineWidth = 3 * unit;
      context.strokeStyle = color;
      context.stroke();
    };
    const radius = (id: string): number =>
      this.graph.node(id).kind === WorldMapNodeKind.Step && !this.siteRects.has(id) ? 9 : 12;
    for (const id of frame.reachable) {
      ring(id, WORLD_MAP_REACH_COLOR, radius(id));
    }
    if (frame.cursor !== null) {
      ring(frame.cursor, WORLD_MAP_CURSOR_COLOR, radius(frame.cursor) + 3);
    }
    const destination = frame.traveller.destination;
    if (destination !== null) {
      const node = this.graph.node(destination);
      const [screenX, screenY] = this.screen(node.x, node.y);
      const bob = Math.round(Math.sin(frame.time * 4) * 2 * unit);
      context.fillStyle = WORLD_MAP_INK_COLOR;
      context.fillRect(screenX - unit, screenY - 22 * unit + bob, 2 * unit, 16 * unit);
      context.fillStyle = WORLD_MAP_FLAG_COLOR;
      context.beginPath();
      context.moveTo(screenX + unit, screenY - 22 * unit + bob);
      context.lineTo(screenX + 11 * unit, screenY - 18 * unit + bob);
      context.lineTo(screenX + unit, screenY - 14 * unit + bob);
      context.fill();
    }
  }

  // ---------------------------------------------------------------- ciel
  private drawGroundShadows(): void {
    const context = this.context;
    const cloudScale = this.origin.scale * WORLD_MAP_CLOUD_SCALE;
    context.globalAlpha = WORLD_MAP_CLOUD_SHADOW_ALPHA;
    for (const cloud of this.scenery.clouds) {
      const shadowX = cloud.x + WORLD_MAP_CLOUD_SHADOW_OFFSET.x;
      const shadowY = cloud.y + WORLD_MAP_CLOUD_SHADOW_OFFSET.y;
      const { w: width, h: height } = cloud.sprite;
      if (
        !this.boxInView(
          shadowX,
          shadowY,
          width * WORLD_MAP_CLOUD_SCALE,
          height * WORLD_MAP_CLOUD_SCALE,
        )
      ) {
        continue;
      }
      this.drawRect(
        cloud.shadow,
        { x: 0, y: 0, w: width, h: height },
        shadowX,
        shadowY,
        cloudScale,
      );
    }
    context.globalAlpha = 1;
    const unit = this.spriteScale / 2;
    const lift = this.spriteScale / this.origin.scale;
    for (const bird of this.scenery.birds) {
      const [screenX, screenY] = this.screen(
        bird.x + WORLD_MAP_BIRD_SHADOW_OFFSET.x * lift,
        bird.y + WORLD_MAP_BIRD_SHADOW_OFFSET.y * lift,
      );
      this.drawOval(screenX, screenY, {
        radiusX: 7 * unit,
        radiusY: 2.5 * unit,
        color: WORLD_MAP_BIRD_SHADOW_COLOR,
      });
    }
  }

  /** La mer de nuages qui cache la terre voisine ; ses cases se touchent au pixel près, sans couture. */
  private drawCloudBank(time: number): void {
    if (this.cloudBank === null) {
      return;
    }
    this.cloudBank.paintAhead();
    const context = this.context;
    const { seconds, x, y } = WORLD_MAP_CLOUD_BANK_SWAY;
    const turn = (time / seconds) * Math.PI * 2;
    const [driftX, driftY] = [Math.sin(turn) * x, Math.sin(turn * 2) * y];
    const view = {
      left: this.view.left - driftX,
      top: this.view.top - driftY,
      right: this.view.right - driftX,
      bottom: this.view.bottom - driftY,
    };
    // Réduite, elle est lissée comme les calques.
    context.imageSmoothingEnabled = this.origin.scale * WORLD_MAP_SCALE < 1;
    for (const cell of this.cloudBank.cellsIn(view)) {
      const [left, top] = this.screen(cell.left + driftX, cell.top + driftY);
      const [right, bottom] = this.screen(cell.right + driftX, cell.bottom + driftY);
      const [startX, startY] = [Math.round(left), Math.round(top)];
      context.drawImage(
        cell.image,
        startX,
        startY,
        Math.round(right) - startX,
        Math.round(bottom) - startY,
      );
    }
    context.imageSmoothingEnabled = false;
  }

  private drawDaylight(time: number): void {
    const { tint } = worldMapDaylight(time);
    const context = this.context;
    if (tint.some((channel) => channel !== 255)) {
      context.globalCompositeOperation = "multiply";
      context.fillStyle = `rgb(${tint.join(",")})`;
      context.fillRect(0, 0, context.canvas.width, context.canvas.height);
      context.globalCompositeOperation = "source-over";
    }
  }

  /**
   * Lumières des villes la nuit : un halo chaud, et les fenêtres du masque de chaque icône, posées par-dessus
   * la teinte ; chaque bâtiment scintille doucement à son rythme.
   */
  private drawTownLights(time: number): void {
    const { night } = worldMapDaylight(time);
    if (night < 0.05) {
      return;
    }
    const context = this.context;
    const scale = this.iconScale;
    for (const { node, icon, radius, buildings } of this.townLights) {
      if (!this.inView(node.x, node.y, 120)) {
        continue;
      }
      const [screenX, nodeY] = this.screen(node.x, node.y);
      const glowRadius = radius * this.spriteScale;
      const screenY = nodeY - glowRadius * 0.45;
      const gradient = context.createRadialGradient(
        screenX,
        screenY,
        0,
        screenX,
        screenY,
        glowRadius,
      );
      gradient.addColorStop(0, `rgba(${WORLD_MAP_CITY_GLOW_RGB}, ${0.42 * night})`);
      gradient.addColorStop(1, `rgba(${WORLD_MAP_CITY_GLOW_EDGE_RGB}, 0)`);
      context.globalCompositeOperation = "lighter";
      context.fillStyle = gradient;
      context.fillRect(screenX - glowRadius, screenY - glowRadius, glowRadius * 2, glowRadius * 2);
      context.globalCompositeOperation = "source-over";
      // Le coin de l'icône, calculé comme `drawSprite` la pose.
      const left = Math.round(screenX) + Math.round((-icon.w * scale) / 2);
      const top =
        Math.round(nodeY) + Math.round((-icon.h + icon.h * WORLD_MAP_SITE_FOOT_DROP) * scale);
      for (const building of buildings) {
        const flicker =
          (0.5 + 0.5 * Math.sin(time * 2.3 + building.phase)) *
          (0.5 + 0.5 * Math.sin(time * 0.83 + building.phase * 1.7));
        context.globalAlpha =
          WORLD_MAP_CITY_WINDOW_ALPHA * night * (1 - WORLD_MAP_CITY_WINDOW_FLICKER * flicker);
        context.drawImage(
          building.canvas,
          left + building.x * scale,
          top + building.y * scale,
          building.canvas.width * scale,
          building.canvas.height * scale,
        );
      }
      context.globalAlpha = 1;
    }
  }

  private drawClouds(): void {
    const context = this.context;
    const scale = this.origin.scale * WORLD_MAP_CLOUD_SCALE;
    for (const cloud of this.scenery.clouds) {
      const width = cloud.sprite.w * WORLD_MAP_CLOUD_SCALE;
      const height = cloud.sprite.h * WORLD_MAP_CLOUD_SCALE;
      if (
        !this.boxInView(cloud.x, cloud.y, width, height) ||
        this.cloudBank?.hides(cloud.x + width / 2, cloud.y + height / 2)
      ) {
        continue;
      }
      context.globalAlpha = cloud.alpha;
      this.drawRect(this.atlas.image, cloud.sprite, cloud.x, cloud.y, scale);
    }
    context.globalAlpha = 1;
  }

  /** Red en vol : son Pokémon monte, plane puis se pose ; son ombre reste au sol. */
  private drawFlight({ traveller, bearer, time }: WorldMapFrame): void {
    const { altitude } = traveller;
    if (altitude === null || bearer === null) {
      return;
    }
    const scale = this.pmdScale();
    const [screenX, groundY] = this.screen(traveller.x, traveller.y);
    this.drawOval(screenX, groundY, {
      radiusX: 9 * scale,
      radiusY: 3.5 * scale,
      color: WORLD_MAP_RED_SHADOW_COLOR,
    });
    const sprite = flyingSprite(bearer);
    if (sprite === null) {
      return;
    }
    const bob = Math.round(Math.sin(time * 5) * altitude) * scale;
    const height = Math.round(altitude * WORLD_MAP_FLIGHT_HEIGHT * scale) + bob;
    const context = this.context;
    context.save();
    context.translate(Math.round(screenX), Math.round(groundY - height));
    if (traveller.direction === ScreenDirection.Left) {
      context.scale(-1, 1);
    }
    context.drawImage(
      sprite.strip,
      sprite.frameAt(time) * sprite.width,
      0,
      sprite.width,
      sprite.height,
      Math.round((-sprite.width * scale) / 2),
      -sprite.height * scale,
      sprite.width * scale,
      sprite.height * scale,
    );
    context.restore();
  }

  private drawBirds(): void {
    for (const bird of this.scenery.birds) {
      if (!this.inView(bird.x, bird.y, 40)) {
        continue;
      }
      const kind = bird.kind;
      const scale = this.pmdScale();
      const [screenX, screenY] = this.screen(bird.x, bird.y);
      const roll = Math.round(Math.sin(bird.flap * 1.3) * kind.wobble) * this.spriteScale;
      const image = Math.floor(bird.flap * kind.flapRate) % kind.sprite.frames;
      const flip = bird.direction < 0;
      this.drawSprite(kind.sprite, image, screenX, screenY + roll, scale, flip, kind.sprite.h / 2);
    }
  }

  // ---------------------------------------------------------------- étiquettes
  /**
   * Taille d'une étiquette : la seule mesure, partagée par le test de collision et le dessin. Laisse
   * `context.font` réglé pour la dessiner aussitôt. Police pixel : graisse normale, la graisse simulée la floute.
   */
  private labelSize(text: string, size: number): LabelSize {
    const context = this.context;
    context.font = `${size}px ${FONT_FAMILY}`;
    // Hauteur commune à tous les noms (accents et jambages compris), texte centré sur ses propres pixels.
    const ink = this.inkRows(text, size);
    const tallest = this.inkRows(LABEL_INK_REFERENCE, size);
    const height = Math.round(tallest.bottom - tallest.top + 2 * WORLD_MAP_LABEL_PADDING.y * size);
    return {
      width: Math.ceil(context.measureText(text).width + 2 * WORLD_MAP_LABEL_PADDING.x * size),
      height,
      baseline: Math.round(height / 2 - (ink.top + ink.bottom) / 2),
    };
  }

  /**
   * Haut et bas des pixels du texte, par rapport à sa ligne de base, lus sur un canvas de travail : les mesures
   * de `measureText` de la police pixel décalent le centrage de un à deux pixels. Retenus par texte et taille.
   */
  private inkRows(text: string, size: number): InkRows {
    const key = `${size}|${text}`;
    const known = this.inkCache.get(key);
    if (known) {
      return known;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(size * (text.length + 2));
    canvas.height = size * 3;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    let rows: InkRows = { top: -size, bottom: 0 };
    if (context) {
      context.font = `${size}px ${FONT_FAMILY}`;
      context.textBaseline = "alphabetic";
      context.fillStyle = WORLD_MAP_INK_PROBE_COLOR;
      context.fillText(text, size, size * 2);
      const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
      let top = -1;
      let bottom = -1;
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          if ((data[(y * width + x) * 4 + 3] ?? 0) > 96) {
            top = top < 0 ? y : top;
            bottom = y + 1;
            break;
          }
        }
      }
      if (top >= 0) {
        rows = { top: top - size * 2, bottom: bottom - size * 2 };
      }
    }
    // Tant que la police pixel n'est pas chargée, la mesure est celle de la police de repli : pas retenue.
    if (document.fonts.check(`${size}px ${FONT_FAMILY}`)) {
      this.inkCache.set(key, rows);
    }
    return rows;
  }

  /** Dessine une étiquette dans `box`, mesurée juste avant par `labelSize`. */
  private cartouche(
    text: string,
    box: Box,
    size: number,
    baseline: number,
    small: boolean,
    highlight: boolean,
  ): Box {
    const context = this.context;
    const [left, top, right, bottom] = box;
    const width = right - left;
    const height = bottom - top;
    const shadow = Math.max(1, Math.round(size / 8));
    context.fillStyle = WORLD_MAP_LABEL_SHADOW_COLOR;
    context.beginPath();
    context.roundRect(left + shadow, top + shadow, width, height, size / 4);
    context.fill();
    context.fillStyle = highlight
      ? WORLD_MAP_LABEL_HIGHLIGHT_COLOR
      : small
        ? WORLD_MAP_LABEL_SMALL_FILL_COLOR
        : WORLD_MAP_LABEL_FILL_COLOR;
    context.strokeStyle =
      small && !highlight ? WORLD_MAP_LABEL_SMALL_BORDER_COLOR : WORLD_MAP_INK_COLOR;
    context.lineWidth = Math.max(1, Math.round(size / 8));
    context.beginPath();
    context.roundRect(left, top, width, height, size / 4);
    context.fill();
    context.stroke();
    context.fillStyle = WORLD_MAP_LABEL_TEXT_COLOR;
    context.textAlign = "center";
    context.textBaseline = "alphabetic";
    context.fillText(text, Math.round(left + width / 2), top + baseline);
    return box;
  }

  /** Les boîtes à l'écran des icônes de villes et de lieux visibles. */
  private siteBoxes(): { readonly node: WorldMapNode; readonly box: Box }[] {
    if (this.isOverview) {
      return [];
    }
    const scale = this.iconScale;
    const boxes: { node: WorldMapNode; box: Box }[] = [];
    for (const { node, rect } of this.sites) {
      if (!this.inView(node.x, node.y, 120)) {
        continue;
      }
      const [screenX, screenY] = this.screen(node.x, node.y);
      boxes.push({ node, box: this.siteBox(screenX, screenY, rect, scale) });
    }
    return boxes;
  }

  /** Haut et bas, en pixels de canvas sous le nœud, de ce qui se dessine autour de lui (icône, rond). */
  private nodeExtent(node: WorldMapNode): { above: number; below: number } {
    const rect = this.isOverview ? undefined : this.siteRects.get(node.id);
    if (!rect) {
      return { above: 6 * this.spriteScale, below: 6 * this.spriteScale };
    }
    const height = rect.h * this.iconScale;
    return {
      above: height * (1 - WORLD_MAP_SITE_FOOT_DROP),
      below: Math.max(4 * this.spriteScale, height * WORLD_MAP_SITE_FOOT_DROP),
    };
  }

  /** Le nom d'un lieu traversé, une fois par lieu, sauf `each` : voir `RegionMapLook.siteLabels`. */
  private placeSiteLabels(): void {
    const entrances = new Map<string, SiteStepNode[]>();
    for (const node of this.map.nodes) {
      if (isSiteStep(node) && node.entrance) {
        entrances.set(node.name, [...(entrances.get(node.name) ?? []), node]);
      }
    }
    for (const [name, nodes] of entrances) {
      const mode = this.look.siteLabels[name];
      const first = nodes.find((node) => node.floor === 1) ?? nodes[0];
      if (!first) {
        continue;
      }
      const x = nodes.reduce((sum, node) => sum + node.x, 0) / nodes.length;
      const y = nodes.reduce((sum, node) => sum + node.y, 0) / nodes.length;
      if (mode === SiteLabelPlacement.Each) {
        for (const node of nodes) {
          this.siteLabels.set(node.id, { x: node.x, y: node.y, centered: false });
        }
      } else if (mode === SiteLabelPlacement.Below || mode === SiteLabelPlacement.Between) {
        this.siteLabels.set(first.id, { x, y, centered: mode === SiteLabelPlacement.Between });
      } else {
        const upper = nodes.reduce((top, node) => (node.y < top.y ? node : top));
        this.siteLabels.set(upper.id, { x: upper.x, y: upper.y, centered: false });
      }
    }
  }

  /**
   * Les places d'une étiquette autour d'un nœud : dessous, dessus, à droite, à gauche. Le nom d'un lieu traversé
   * se place autour de son point à lui, ou centré dessus. Au-dessus de Red quand il se tient là : sa casquette
   * dépasse de l'icône d'un ou deux pixels, et interdisait cette place.
   */
  private labelOptions(node: WorldMapNode, width: number, height: number, red: Box): Box[] {
    const site = this.siteLabels.get(node.id);
    const [screenX, screenY] = this.screen(site?.x ?? node.x, site?.y ?? node.y);
    if (site?.centered) {
      return [labelBox(screenX, screenY - height / 2, width, height)];
    }
    const { above, below } = this.nodeExtent(node);
    const gap = WORLD_MAP_LABEL_GAP * this.spriteScale;
    const side = Math.max(6 * this.spriteScale, above / 2);
    const iconTop = screenY - above;
    const redStandsHere =
      red[0] < screenX && red[2] > screenX && red[1] < iconTop && red[3] > iconTop;
    const top = redStandsHere ? red[1] : iconTop;
    return [
      labelBox(screenX, screenY + below + gap, width, height),
      labelBox(screenX, top - gap - height, width, height),
      labelBox(screenX + width / 2 + side + gap, screenY - height / 2, width, height),
      labelBox(screenX - width / 2 - side - gap, screenY - height / 2, width, height),
    ];
  }

  /**
   * Un nom se vise comme son icône, l'écart qui les sépare compris : la souris qui glisse de l'icône au nom
   * (apparu au survol) ne le fait pas disparaître en chemin.
   */
  private labelHit(node: WorldMapNode, box: Box): void {
    const gap = WORLD_MAP_LABEL_GAP * this.spriteScale;
    this.drawnBoxes.push({ id: node.id, box: labelHitBox(box, gap), isName: true });
  }

  /** Tout dézoomé, les régions se nomment à la place des villes. */
  private drawRegionNames(): void {
    const size = WORLD_MAP_LABEL_SIZE.region * this.devicePixelRatio;
    for (const { region, x, y } of this.look.regionNames) {
      const [screenX, screenY] = this.screen(x, y);
      const text = story(`region.${region}`);
      const { width, height, baseline } = this.labelSize(text, size);
      const box = labelBox(screenX, screenY - height / 2, width, height);
      this.cartouche(text, box, size, baseline, false, false);
    }
  }

  /**
   * Les noms. Leur place et leur taille ne dépendent pas du survol, qui ne change que leur couleur : sinon la
   * boîte visée bougerait sous la souris et le survol basculerait d'une image à l'autre. Le nom d'un nœud qui
   * n'en affiche pas d'ordinaire (étape, lieu lointain) se place au survol après les autres, sans les déplacer.
   */
  private drawLabels(frame: WorldMapFrame): void {
    const isFarthest = frame.camera.zoomIndex === 0;
    if (isFarthest) {
      this.drawRegionNames();
    }
    const red = this.redBox(frame.traveller);
    // Les bulles « ! » se dessinent par-dessus les noms : les croiser cache autant que croiser un nom.
    const names: Box[] = frame.quests.map((quest) => this.questMarkBox(quest, frame.traveller));
    if (!this.isOverview) {
      names.push(...frame.challengers.map((id) => this.challengeMarkBox(id)));
    }
    const scenery: Box[] = [red, ...this.sightingHits.map((hit) => hit.box)];
    // Un nom évite aussi les icônes voisines (la Grotte Taupiqueur sous le nom d'Argenta), pas la sienne.
    const icons = this.siteBoxes();
    const free = (box: Box, node: WorldMapNode): boolean =>
      [...scenery, ...names].every((other) => !overlaps(box, other)) &&
      icons.every((icon) => icon.node === node || !overlaps(box, icon.box));
    // Les étapes sans icône : `free` écarte déjà les autres.
    const steps = this.map.nodes
      .filter(
        (node) =>
          !this.isOverview && node.kind === WorldMapNodeKind.Step && !this.siteRects.has(node.id),
      )
      .map((node) => this.screen(node.x, node.y));
    const gap = WORLD_MAP_LABEL_GAP * this.spriteScale;
    const stopped = frame.traveller.moving ? null : frame.traveller.node;
    const sceneryAround = (node: WorldMapNode): Box[] => [
      ...scenery,
      ...icons.filter((icon) => icon.node !== node).map((icon) => icon.box),
    ];
    const devicePixelRatio = this.devicePixelRatio;
    // De loin, ou sur un téléphone couché, un grand nom couvrirait la carte.
    const isCompact =
      frame.camera.zoom < 1 ||
      this.context.canvas.height < WORLD_MAP_COMPACT_HEIGHT * devicePixelRatio;
    // Un nœud à icône se nomme ; un lieu traversé, là où le place `placeSiteLabels`.
    const labelled = (node: WorldMapNode): boolean =>
      this.siteRects.has(node.id) && (!isSiteStep(node) || this.siteLabels.has(node.id));
    const fontSize = (node: WorldMapNode): number => {
      const size =
        WORLD_MAP_LABEL_SIZE[
          node.kind === WorldMapNodeKind.Step && labelled(node) ? WorldMapNodeKind.Place : node.kind
        ];
      return (isCompact ? WORLD_MAP_LABEL_SIZE.compact : size) * devicePixelRatio;
    };
    const place = (node: WorldMapNode, always: boolean): void => {
      const size = fontSize(node);
      const sighting = frame.sightings.find((entry) => entry.node === node.id);
      // Le nom d'une étape n'apparaît qu'au survol ou au curseur : il dit aussi qui s'y trouve.
      const text = labelled(node)
        ? siteLabel(node)
        : sighting === undefined
          ? nodeLabel(node)
          : `${nodeLabel(node)} · ${getPokemonName(sighting.species, getLanguage())}`;
      const { width, height, baseline } = this.labelSize(text, size);
      const options = this.labelOptions(node, width, height, red);
      const chosen =
        clearOfSteps(
          options.filter((box) => free(box, node)),
          steps,
          gap,
        ) ?? (always ? leastCovering(options, names, sceneryAround(node)) : undefined);
      if (!chosen) {
        return;
      }
      // Là où Red s'arrête, le cartouche du coin dit déjà le nom : l'étiquette laisse voir les étapes voisines.
      if (node.id === stopped && hidesStep(chosen, steps, gap)) {
        return;
      }
      const highlight = node.id === frame.highlighted;
      names.push(
        this.cartouche(
          text,
          chosen,
          size,
          baseline,
          node.kind !== WorldMapNodeKind.Town || frame.locked.has(node.id),
          highlight,
        ),
      );
      if (labelled(node)) {
        this.labelHit(node, chosen);
      }
    };
    const shown = (node: WorldMapNode): boolean =>
      !isFarthest &&
      this.inView(node.x, node.y, 120) &&
      (node.kind === WorldMapNodeKind.Town ||
        (labelled(node) && (frame.camera.zoom >= 2 || frame.reachable.has(node.id))));
    const towns = this.map.nodes.filter(
      (node) => node.kind === WorldMapNodeKind.Town && shown(node),
    );
    const places = this.map.nodes.filter(
      (node) => node.kind !== WorldMapNodeKind.Town && shown(node),
    );
    for (const node of [...towns, ...places]) {
      // De loin, un nom sans place libre s'efface : il en couvrirait d'autres.
      place(node, node.kind === WorldMapNodeKind.Town && !this.isOverview);
    }
    if (frame.highlighted !== null && !(isFarthest && frame.highlighted === stopped)) {
      const node = this.graph.node(frame.highlighted);
      if (!shown(node)) {
        place(node, true);
      }
    }
  }
}
