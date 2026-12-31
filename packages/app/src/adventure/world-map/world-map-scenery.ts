import { createPrng, isSiteStep, PlaceStyle, type WorldMap } from "@pokemon-tactic/core";
import {
  WORLD_MAP_BIRD_INTERVAL,
  WORLD_MAP_BIRD_SPEED,
  WORLD_MAP_CLOUD_ALPHA,
  WORLD_MAP_CLOUD_COUNT,
  WORLD_MAP_CLOUD_FADE_DECAY,
  WORLD_MAP_CLOUD_OVER_RED_ALPHA,
  WORLD_MAP_CLOUD_SCALE,
  WORLD_MAP_CLOUD_SPEED,
  WORLD_MAP_CRITTER_INTERVAL,
  WORLD_MAP_DIGLETT_TIMES,
  WORLD_MAP_MAGIKARP_JUMP_SECONDS,
  WORLD_MAP_MIST_ALPHA,
  WORLD_MAP_MIST_PUFF_SPACING,
  WORLD_MAP_MIST_RGB,
  WORLD_MAP_RIPPLE_COLOR,
  WORLD_MAP_RIPPLE_SHORE_COLOR,
  WORLD_MAP_SILHOUETTE_COLOR,
  WORLD_MAP_SITE_FOOT_DROP,
  WORLD_MAP_SITE_ICON_SCALE,
} from "./constants";
import { type LoadedWorldMapAtlas, scaleOf, spriteCanvas } from "./load-world-map-atlas";
import type { MistSeam, RegionMapLook } from "./region-map-look";
import { siteIconKey, type WorldMapAtlasRect } from "./world-map-atlas";
import type { WorldMapView } from "./world-map-camera";

/** Côté d'une case de rangement spatial, en pixels de carte : on ne parcourt que les cases visibles. */
const BUCKET_SIZE = 128;

class Buckets<T> {
  private readonly cells = new Map<string, T[]>();

  add(x: number, y: number, item: T): void {
    const key = `${Math.floor(x / BUCKET_SIZE)},${Math.floor(y / BUCKET_SIZE)}`;
    const list = this.cells.get(key);
    if (list) {
      list.push(item);
    } else {
      this.cells.set(key, [item]);
    }
  }

  *visible(view: WorldMapView, margin: number): Generator<readonly T[]> {
    const firstColumn = Math.floor((view.left - margin) / BUCKET_SIZE);
    const lastColumn = Math.floor((view.right + margin) / BUCKET_SIZE);
    const firstRow = Math.floor((view.top - margin) / BUCKET_SIZE);
    const lastRow = Math.floor((view.bottom + margin) / BUCKET_SIZE);
    for (let row = firstRow; row <= lastRow; row++) {
      for (let column = firstColumn; column <= lastColumn; column++) {
        const list = this.cells.get(`${column},${row}`);
        if (list) {
          yield list;
        }
      }
    }
  }
}

export interface SceneryTree {
  readonly x: number;
  readonly y: number;
  readonly sprite: WorldMapAtlasRect;
  readonly scale: number;
  /** Déphasage du vent : une onde qui traverse la carte d'ouest en est, plus un peu de hasard. */
  readonly phase: number;
}

export interface Sparkle {
  readonly x: number;
  readonly y: number;
  readonly phase: number;
  readonly speed: number;
  readonly length: number;
  readonly color: string;
  readonly glint: number;
}

interface FoamPoint {
  readonly x: number;
  readonly y: number;
  /** Direction du large. */
  readonly seawardX: number;
  readonly seawardY: number;
  readonly phase: number;
}

export interface Cloud {
  x: number;
  readonly y: number;
  readonly speed: number;
  readonly sprite: WorldMapAtlasRect;
  readonly shadow: HTMLCanvasElement;
  alpha: number;
}

export interface Bird {
  x: number;
  y: number;
  readonly direction: 1 | -1;
  readonly speed: number;
  flap: number;
  readonly kind: FlyerKind;
}

/** Un Pokémon du décor posé au sol ou dans l'eau, le temps d'une apparition. */
export interface Critter {
  readonly kind: "diglett" | "magikarp";
  readonly x: number;
  readonly y: number;
  /** Secondes écoulées depuis son apparition. */
  age: number;
  readonly flip: boolean;
}

/** Une tache de brume posée sur une couture : un disque flou de rayon `radius`. */
interface MistBlob {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

/** Un nuage immobile de la brume d'une couture, qui se balance un peu sur place. */
interface MistPuff {
  readonly x: number;
  readonly y: number;
  readonly sprite: WorldMapAtlasRect;
  readonly phase: number;
  readonly alpha: number;
}

/** Une espèce qui vole : son sprite, les images du battement d'ailes, son échelle, quand elle sort. */
interface FlyerKind {
  readonly sprite: WorldMapAtlasRect;
  readonly frames: readonly number[];
  /** Le sprite regarde l'est : on le retourne pour voler vers l'ouest (et l'inverse sinon). */
  readonly facesEast: boolean;
  /** Échelle du sprite par rapport à un pixel de sprite de Red. */
  readonly scale: number;
  /** Battements par seconde, et amplitude du roulis en pixels de sprite. */
  readonly flapRate: number;
  readonly wobble: number;
  readonly time: "day" | "night";
}

/**
 * Les espèces volantes : Goélise (vol = images 4 et 5, tournée vers l'ouest), puis des Pokémon PMD dont les
 * images de vol ont été choisies à l'empaquetage. Nosferapti ne sort que la nuit.
 */
const FLYERS: readonly (Omit<FlyerKind, "sprite"> & { readonly name: string })[] = [
  {
    name: "seagull",
    frames: [4, 5],
    facesEast: false,
    scale: 1,
    flapRate: 6,
    wobble: 2,
    time: "day",
  },
  // Les sprites PMD sont dessinés plus grands que ceux de la carte : à moitié, ils restent à la taille de Red.
  {
    name: "bird-pidgeotto",
    frames: [0, 1],
    facesEast: true,
    scale: 0.5,
    flapRate: 5,
    wobble: 2,
    time: "day",
  },
  {
    name: "bird-butterfree",
    frames: [0, 1, 2, 1],
    facesEast: true,
    scale: 0.5,
    flapRate: 8,
    wobble: 5,
    time: "day",
  },
  {
    name: "bird-zubat",
    frames: [0, 1, 2, 3],
    facesEast: true,
    scale: 0.5,
    flapRate: 10,
    wobble: 3,
    time: "night",
  },
];

/** Au-delà de la nuit tombée à cette part, seuls les Pokémon de nuit sortent. */
const NIGHT_FLYERS_FROM = 0.5;

/** Silhouette sombre d'un sprite : son ombre portée au sol. */
function silhouette(atlas: LoadedWorldMapAtlas, name: string): HTMLCanvasElement {
  const canvas = spriteCanvas(atlas, name);
  const context = canvas.getContext("2d");
  if (context) {
    context.globalCompositeOperation = "source-in";
    context.fillStyle = WORLD_MAP_SILHOUETTE_COLOR;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  return canvas;
}

/** Un disque de brume flou, cuit une fois puis étiré à la taille de chaque tache. */
function bakeMistBlob(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  if (context) {
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, `rgba(${WORLD_MAP_MIST_RGB}, ${WORLD_MAP_MIST_ALPHA})`);
    gradient.addColorStop(0.55, `rgba(${WORLD_MAP_MIST_RGB}, ${WORLD_MAP_MIST_ALPHA * 0.6})`);
    gradient.addColorStop(1, `rgba(${WORLD_MAP_MIST_RGB}, 0)`);
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  }
  return canvas;
}

/** Distance d'un point au segment `start`–`end`. */
function segmentDistance(
  x: number,
  y: number,
  [startX, startY]: readonly [number, number],
  [endX, endY]: readonly [number, number],
): number {
  const dx = endX - startX;
  const dy = endY - startY;
  const length = dx * dx + dy * dy;
  const share =
    length === 0 ? 0 : Math.max(0, Math.min(1, ((x - startX) * dx + (y - startY) * dy) / length));
  return Math.hypot(x - (startX + dx * share), y - (startY + dy * share));
}

/**
 * Les boîtes des icônes de villes et de lieux en pixels de carte, au zoom ×1 (un pixel de sprite par pixel de
 * carte), un peu élargies. Sauf les forêts : leurs arbres poussent jusque sous l'icône, dessinée par-dessus.
 */
function siteIconBoxes(
  map: WorldMap,
  atlas: LoadedWorldMapAtlas,
): (readonly [number, number, number, number])[] {
  const boxes: (readonly [number, number, number, number])[] = [];
  for (const node of map.nodes) {
    const icon = siteIconKey(node);
    if (icon === null || icon === `place-${PlaceStyle.Forest}`) {
      continue;
    }
    const rect = atlas.rect(icon);
    const width = rect.w * WORLD_MAP_SITE_ICON_SCALE;
    const height = rect.h * WORLD_MAP_SITE_ICON_SCALE;
    const bottom = node.y + height * WORLD_MAP_SITE_FOOT_DROP;
    boxes.push([node.x - width / 2 - 4, bottom - height - 4, node.x + width / 2 + 4, bottom + 4]);
  }
  return boxes;
}

/** Le point est-il dans la vue, à 20 pixels de carte de ses bords ? */
const inside = (view: WorldMapView, x: number, y: number): boolean =>
  x > view.left + 20 && x < view.right - 20 && y > view.top + 20 && y < view.bottom - 20;

const between = (range: { readonly min: number; readonly max: number }): number =>
  range.min + Math.random() * (range.max - range.min);

/**
 * Le décor vivant de la carte : arbres, vaguelettes, écume, nuages, brume des coutures, vols de Pokémon,
 * Taupiqueur et Magicarpe. Arbres, eau et brume sont tirés une fois au chargement ; le reste vit en
 * coordonnées de carte, et apparaît près de la vue pour qu'on le voie.
 */
export class WorldMapScenery {
  /** Triés une fois par leur pied (y croissant) : l'ordre de dessin. */
  readonly trees: readonly SceneryTree[];
  readonly sparkles = new Buckets<Sparkle>();
  readonly foam = new Buckets<FoamPoint>();
  readonly clouds: Cloud[] = [];
  readonly birds: Bird[] = [];
  readonly critters: Critter[] = [];
  readonly mistBlob: HTMLCanvasElement;
  readonly mistBlobs: MistBlob[] = [];
  readonly mistPuffs: MistPuff[] = [];
  private readonly flyers: readonly FlyerKind[];
  /** Où un Taupiqueur peut sortir : sur la terre, près des entrées de la Grotte Taupiqueur, hors des tracés. */
  private readonly burrows: (readonly [x: number, y: number, entrance: number])[] = [];
  /** Entrée de la dernière sortie : la suivante part de l'autre quand les deux sont possibles. */
  private lastEntrance = -1;
  /** Où Magicarpe peut sauter : en mer, près de la côte. */
  private readonly shoreWater: (readonly [number, number])[] = [];
  private nextBirds = 3;
  private nextDiglett = 4;
  private nextMagikarp = 6;
  private readonly width: number;
  private readonly height: number;

  constructor(map: WorldMap, atlas: LoadedWorldMapAtlas, look: RegionMapLook) {
    this.width = map.frame.width;
    this.height = map.frame.height;
    const icons = siteIconBoxes(map, atlas);
    const trees: SceneryTree[] = [];
    for (const [x, y, species, scale] of map.trees) {
      const name = `tree-${map.treeSpecies[species] ?? ""}`;
      if (!atlas.has(name)) {
        continue;
      }
      // Un arbre qui cacherait l'icône d'une ville ou d'un lieu est retiré (pas celle d'une forêt).
      const rect = atlas.rect(name);
      const tree = [
        x - (rect.w * scale) / 2,
        y - rect.h * scale,
        x + (rect.w * scale) / 2,
        y,
      ] as const;
      if (
        icons.some(
          (box) => tree[0] < box[2] && tree[2] > box[0] && tree[1] < box[3] && tree[3] > box[1],
        )
      ) {
        continue;
      }
      const phase = x * 0.0225 + y * 0.006 + ((x * 3.57 + y * 1.86) % 1) * 1.4;
      trees.push({ x, y, sprite: atlas.rect(name), scale, phase });
    }
    this.trees = trees.sort((first, second) => first.y - second.y);
    this.flyers = FLYERS.filter((flyer) => atlas.has(flyer.name)).map(({ name, ...flyer }) => ({
      ...flyer,
      sprite: atlas.rect(name),
    }));
    const water = this.buildWater(atlas);
    this.buildBurrows(map, water);
    this.buildClouds(atlas);
    this.mistBlob = bakeMistBlob();
    this.buildMist(atlas, look.mistSeams);
  }

  /** Taches et nuages de brume le long de chaque couture du calque de terre. */
  private buildMist(atlas: LoadedWorldMapAtlas, seams: readonly MistSeam[]): void {
    const names = atlas.names("cloud-");
    const random = createPrng(11);
    for (const seam of seams) {
      for (let i = 1; i < seam.points.length; i++) {
        const [startX, startY] = seam.points[i - 1] ?? [0, 0];
        const [endX, endY] = seam.points[i] ?? [0, 0];
        const length = Math.hypot(endX - startX, endY - startY);
        const count = Math.max(1, Math.round(length / WORLD_MAP_MIST_PUFF_SPACING));
        for (let puffIndex = 0; puffIndex <= count; puffIndex++) {
          const share = puffIndex / count;
          const x = startX + (endX - startX) * share + (random() - 0.5) * seam.radius * 0.4;
          const y = startY + (endY - startY) * share + (random() - 0.5) * seam.radius * 0.4;
          this.mistBlobs.push({ x, y, radius: seam.radius * (0.9 + random() * 0.4) });
          // Un nuage pour deux taches : assez pour que la brume vive, pas un mur de nuages.
          const name = names[Math.floor(random() * names.length)];
          if (name === undefined || puffIndex % 2 === 1) {
            continue;
          }
          const sprite = atlas.rect(name);
          this.mistPuffs.push({
            x: x - (sprite.w * WORLD_MAP_CLOUD_SCALE) / 2,
            y: y - (sprite.h * WORLD_MAP_CLOUD_SCALE) / 2,
            sprite,
            phase: random() * Math.PI * 2,
            alpha: 0.3 + random() * 0.2,
          });
        }
      }
    }
  }

  /**
   * Vaguelettes (eau libre), écume (bord de côte) et eau proche de la côte, tirées depuis l'opacité du calque
   * d'eau. Rend le test « est-ce de l'eau ? ».
   */
  private buildWater(atlas: LoadedWorldMapAtlas): (x: number, y: number) => boolean {
    const settings: CanvasRenderingContext2DSettings = { willReadFrequently: true };
    const layer = spriteCanvas(atlas, "water", settings);
    const context = layer.getContext("2d", settings);
    if (!context) {
      return () => false;
    }
    const layerScale = scaleOf(atlas.rect("water"));
    const layerWidth = layer.width * layerScale;
    const layerHeight = layer.height * layerScale;
    const pixels = context.getImageData(0, 0, layer.width, layer.height).data;
    // Un octet par pixel : le test reste en mémoire avec la carte, pas les couleurs.
    const alpha = new Uint8Array(layer.width * layer.height);
    for (let index = 0; index < alpha.length; index++) {
      alpha[index] = pixels[index * 4 + 3] ?? 0;
    }
    const water = (x: number, y: number): boolean =>
      x >= 0 &&
      y >= 0 &&
      x < layerWidth &&
      y < layerHeight &&
      (alpha[Math.floor(y / layerScale) * layer.width + Math.floor(x / layerScale)] ?? 0) > 200;
    const random = createPrng(7);
    for (let cellY = 8; cellY < layerHeight; cellY += 22) {
      for (let cellX = 8; cellX < layerWidth; cellX += 34) {
        const x = cellX + Math.floor(random() * 24);
        const y = cellY + Math.floor(random() * 16);
        if (
          !water(x, y) ||
          !water(x + 20, y) ||
          !water(x - 20, y) ||
          !water(x, y + 16) ||
          !water(x, y - 16)
        ) {
          continue;
        }
        const shore =
          !water(x + 36, y) || !water(x - 36, y) || !water(x, y + 28) || !water(x, y - 28);
        if (
          !shore &&
          (!water(x + 70, y) || !water(x - 70, y) || !water(x, y + 60) || !water(x, y - 60))
        ) {
          this.shoreWater.push([x, y]);
        }
        this.sparkles.add(x, y, {
          x,
          y,
          phase: random() * Math.PI * 2,
          speed: 0.7 + random() * 0.8,
          length: shore ? 2 : 3 + Math.floor(random() * 2),
          color: shore ? WORLD_MAP_RIPPLE_SHORE_COLOR : WORLD_MAP_RIPPLE_COLOR,
          glint: random(),
        });
      }
    }
    for (let y = 4; y < layerHeight - 4; y += 6) {
      for (let x = 4; x < layerWidth - 4; x += 6) {
        if (!water(x, y)) {
          continue;
        }
        const seawardX = (water(x + 4, y) ? 0 : -1) + (water(x - 4, y) ? 0 : 1);
        const seawardY = (water(x, y + 4) ? 0 : -1) + (water(x, y - 4) ? 0 : 1);
        if (seawardX === 0 && seawardY === 0) {
          continue;
        }
        const turn = Math.PI * 2;
        const phase = (((x * 0.0175 + y * 0.0135) % turn) + turn) % turn;
        this.foam.add(x, y, { x, y, seawardX, seawardY, phase });
      }
    }
    return water;
  }

  /** Des terriers autour de chaque entrée de la Grotte Taupiqueur, sur la terre et loin des tracés. */
  private buildBurrows(map: WorldMap, water: (x: number, y: number) => boolean): void {
    const entrances = map.nodes.filter(
      (node) => isSiteStep(node) && node.entrance && node.name === "digletts-cave",
    );
    const free = (x: number, y: number): boolean =>
      !water(Math.round(x), Math.round(y)) &&
      map.nodes.every((node) => Math.hypot(node.x - x, node.y - y) > 18) &&
      map.edges.every((edge) =>
        edge.points.every((point, index) => {
          const next = edge.points[index + 1];
          return next === undefined || segmentDistance(x, y, point, next) > 12;
        }),
      );
    for (const [index, entrance] of entrances.entries()) {
      for (const radius of [26, 40]) {
        for (let step = 0; step < 12; step++) {
          const angle = (step / 12) * Math.PI * 2;
          // Pas au sud : le nom du lieu s'y affiche et cacherait le Taupiqueur.
          if (Math.sin(angle) > 0.2) {
            continue;
          }
          const x = entrance.x + Math.cos(angle) * radius;
          const y = entrance.y + Math.sin(angle) * radius * 0.7;
          if (free(x, y)) {
            this.burrows.push([x, y, index]);
          }
        }
      }
    }
  }

  private buildClouds(atlas: LoadedWorldMapAtlas): void {
    const names = atlas.names("cloud-");
    if (names.length === 0) {
      return;
    }
    const shadows = new Map(names.map((name) => [name, silhouette(atlas, name)]));
    const random = createPrng(3);
    for (let i = 0; i < WORLD_MAP_CLOUD_COUNT; i++) {
      const name = names[i % names.length] ?? "";
      this.clouds.push({
        x: random() * this.width,
        y: -80 + random() * (this.height + 40),
        speed:
          WORLD_MAP_CLOUD_SPEED.min +
          random() * (WORLD_MAP_CLOUD_SPEED.max - WORLD_MAP_CLOUD_SPEED.min),
        sprite: atlas.rect(name),
        shadow: shadows.get(name) ?? silhouette(atlas, name),
        alpha: WORLD_MAP_CLOUD_ALPHA,
      });
    }
  }

  /**
   * Avance nuages, vols et Pokémon du décor. `red` sert à effacer le nuage qui passe au-dessus de lui,
   * `view` à faire apparaître les vols et Magicarpe là où on regarde, `night` à choisir qui sort.
   */
  update(
    deltaSeconds: number,
    red: { x: number; y: number },
    view: WorldMapView,
    night: number,
  ): void {
    const fade = 1 - WORLD_MAP_CLOUD_FADE_DECAY ** deltaSeconds;
    for (const cloud of this.clouds) {
      cloud.x += cloud.speed * deltaSeconds;
      if (cloud.x > this.width + 40) {
        cloud.x = -cloud.sprite.w * WORLD_MAP_CLOUD_SCALE - 40;
      }
      const target = this.covers(cloud, red.x, red.y - 12)
        ? WORLD_MAP_CLOUD_OVER_RED_ALPHA
        : WORLD_MAP_CLOUD_ALPHA;
      cloud.alpha += (target - cloud.alpha) * fade;
    }
    this.updateBirds(deltaSeconds, view, night);
    this.updateCritters(deltaSeconds, view);
  }

  /** Le nuage couvre-t-il ce point ? Sa boîte, resserrée : les bords d'un nuage sont transparents. */
  private covers(cloud: Cloud, x: number, y: number): boolean {
    const width = cloud.sprite.w * WORLD_MAP_CLOUD_SCALE;
    const height = cloud.sprite.h * WORLD_MAP_CLOUD_SCALE;
    return (
      x > cloud.x + width * 0.1 &&
      x < cloud.x + width * 0.9 &&
      y > cloud.y + height * 0.1 &&
      y < cloud.y + height * 0.9
    );
  }

  private updateBirds(deltaSeconds: number, view: WorldMapView, night: number): void {
    this.nextBirds -= deltaSeconds;
    if (this.nextBirds <= 0) {
      this.nextBirds = between(WORLD_MAP_BIRD_INTERVAL);
      this.spawnFlock(view, night);
    }
    // Compactage sur place : les vols sortis de la vue disparaissent sans recopier le tableau.
    const margin = (view.right - view.left) * 0.6 + 200;
    let kept = 0;
    for (const bird of this.birds) {
      bird.x += bird.direction * bird.speed * deltaSeconds;
      bird.flap += deltaSeconds;
      if (bird.x > view.left - margin && bird.x < view.right + margin) {
        this.birds[kept++] = bird;
      }
    }
    this.birds.length = kept;
  }

  /** Un vol de 1 à 3 Pokémon d'une même espèce entre par un bord de la vue et la traverse. */
  private spawnFlock(view: WorldMapView, night: number): void {
    const time = night > NIGHT_FLYERS_FROM ? "night" : "day";
    const available = this.flyers.filter((flyer) => flyer.time === time);
    const kind = available[Math.floor(Math.random() * available.length)];
    if (!kind) {
      return;
    }
    const direction: 1 | -1 = Math.random() < 0.6 ? 1 : -1;
    const height = view.bottom - view.top;
    const y = view.top + height * (0.1 + Math.random() * 0.7);
    const count = 1 + Math.floor(Math.random() * 3);
    const speed = between(WORLD_MAP_BIRD_SPEED) * (kind.time === "night" ? 1.2 : 1);
    for (let i = 0; i < count; i++) {
      this.birds.push({
        x: direction > 0 ? view.left - 40 - i * 36 : view.right + 40 + i * 36,
        y: y + (i % 2 === 1 ? 20 : -10) * i,
        direction,
        speed,
        flap: Math.random() * 6,
        kind,
      });
    }
  }

  private updateCritters(deltaSeconds: number, view: WorldMapView): void {
    let kept = 0;
    for (const critter of this.critters) {
      critter.age += deltaSeconds;
      if (critter.age < this.lifetime(critter.kind)) {
        this.critters[kept++] = critter;
      }
    }
    this.critters.length = kept;
    this.nextDiglett -= deltaSeconds;
    if (this.nextDiglett <= 0) {
      this.nextDiglett = between(WORLD_MAP_CRITTER_INTERVAL);
      this.spawnDigletts(view);
    }
    this.nextMagikarp -= deltaSeconds;
    if (this.nextMagikarp <= 0) {
      this.nextMagikarp = between(WORLD_MAP_CRITTER_INTERVAL);
      this.spawnMagikarp(view);
    }
  }

  /** Durée d'une apparition, en secondes. */
  lifetime(kind: Critter["kind"]): number {
    const times = WORLD_MAP_DIGLETT_TIMES;
    return kind === "diglett"
      ? times.dig + times.show + times.hide
      : WORLD_MAP_MAGIKARP_JUMP_SECONDS;
  }

  /**
   * Un ou deux Taupiqueur sortent près d'une entrée de la Grotte Taupiqueur, celle qu'on voit si possible, et
   * chacune à son tour quand on les voit toutes les deux (ou aucune).
   */
  private spawnDigletts(view: WorldMapView): void {
    const visible = this.burrows.filter(([x, y]) => inside(view, x, y));
    const seen = visible.length > 0 ? visible : this.burrows;
    const other = seen.filter(([, , entrance]) => entrance !== this.lastEntrance);
    const pool = other.length > 0 ? other : seen;
    const first = pool[Math.floor(Math.random() * pool.length)];
    if (!first) {
      return;
    }
    this.lastEntrance = first[2];
    const near = this.burrows.filter(
      ([x, y]) => (x !== first[0] || y !== first[1]) && Math.hypot(x - first[0], y - first[1]) < 40,
    );
    const second = Math.random() < 0.4 ? near[Math.floor(Math.random() * near.length)] : undefined;
    this.critters.push({ kind: "diglett", x: first[0], y: first[1], age: 0, flip: false });
    if (second) {
      // Le second sort un peu après : un âge négatif retarde son apparition.
      const delay = 0.3 + Math.random() * 0.6;
      this.critters.push({ kind: "diglett", x: second[0], y: second[1], age: -delay, flip: true });
    }
  }

  /** Un Magicarpe saute en mer, près de la côte, dans la vue si possible. */
  private spawnMagikarp(view: WorldMapView): void {
    const visible = this.shoreWater.filter(([x, y]) => inside(view, x, y));
    const spot = visible[Math.floor(Math.random() * visible.length)];
    if (spot) {
      this.critters.push({
        kind: "magikarp",
        x: spot[0],
        y: spot[1],
        age: 0,
        flip: Math.random() < 0.5,
      });
    }
  }
}
