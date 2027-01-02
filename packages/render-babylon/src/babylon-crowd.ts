import { Material } from "@babylonjs/core/Materials/material";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { Scene } from "@babylonjs/core/scene";
import {
  type AtlasFrame,
  CROWD_SPRITE_IDS,
  computeDisplayDirection,
  DIMETRIC_ELEVATION,
  getAtlasBlobUrl,
  getAtlasJson,
  getOffsets,
  hasSprite,
  indexAtlasDurations,
  indexFramesByDirection,
  loadSprites,
  PMD_TICK_DURATION_MS,
} from "@pokemon-tactic/view-core";
import {
  BABYLON_SPRITE_PIXELS_PER_UNIT,
  BABYLON_SPRITE_RENDERING_GROUP,
} from "./babylon-constants.js";

/** Where somebody sits in a model: the floor under the seat, and the way they look. */
export interface CrowdSeat {
  readonly position: Vector3;
  readonly facing: Vector3;
}

/** What a spectator does while nothing happens: seated, up now and then. */
const RESTING = "Sit";
const SEATED_CHEER = "Sitcheer";
const STANDING_CHEERS = ["Celebrate", "Hop"] as const;
const PLAYED: readonly string[] = [RESTING, SEATED_CHEER, ...STANDING_CHEERS];

const QUIET_MS = { shortest: 20_000, longest: 120_000 };
/** Someone seated breathes slowly: the sheet runs at this many times its own pace. */
const RESTING_SLOWDOWN = 2;
const QUIET_STANDING_SHARE = 0.12;
/** A K.O. brings most of the stands to their feet, not all at once. */
const ROAR_SHARE = 0.75;
const ROAR_STANDING_SHARE = 0.35;
const ROAR_SPREAD_MS = 650;

/** Drawn a little before the seat, or the bench would cover the legs that hang in front of it. */
const TOWARDS_CAMERA = 5 / BABYLON_SPRITE_PIXELS_PER_UNIT;
/** More for who faces the camera: their feet are drawn under the seat, over the floor before it. */
const FEET_TOWARDS_CAMERA = 9 / BABYLON_SPRITE_PIXELS_PER_UNIT;

/** One trainer sheet, and the quads of everybody who wears it. */
interface CrowdSheet {
  readonly mesh: Mesh;
  readonly frames: ReadonlyMap<string, AtlasFrame[]>;
  readonly durations: ReadonlyMap<string, number[]>;
  readonly width: number;
  readonly height: number;
  readonly footLift: number;
  members: Spectator[];
}

interface Spectator {
  readonly host: AbstractMesh;
  readonly seat: CrowdSeat;
  /** What goes under this height is not drawn, for the stands that sink into the ground. */
  readonly floor: number;
  readonly sheet: CrowdSheet;
  /** On the map, as long as the stand stays where it is. */
  readonly place: Vector3;
  facing: number;
  isShown: boolean;
  animation: string;
  frame: number;
  frameLeftMs: number;
  quietLeftMs: number;
  cheersStanding: boolean;
}

export interface Crowd {
  /** Seats people in a model standing on the map. They leave with it. */
  fill(host: AbstractMesh, seats: readonly CrowdSeat[], floor?: number): void;
  /** Something worth getting up for. */
  roar(): void;
  /** Once per frame, after the scenery has moved. */
  update(deltaMs: number, azimuth: number): void;
  whenSeated(): Promise<void>;
  dispose(): void;
}

/**
 * The spectators of a map: the trainers of the game, one draw for all those who share a sheet.
 * `attendance`: the share of the seats that are taken.
 */
export function createCrowd(scene: Scene, attendance = 1): Crowd {
  let sheets: Promise<CrowdSheet[]> | null = null;
  let seated: Promise<void> = Promise.resolve();
  let spectators: Spectator[] = [];
  let ready: CrowdSheet[] = [];
  let deck: CrowdSheet[] = [];
  let lastFace: CrowdSheet | undefined;
  let isDisposed = false;
  let isReseated = false;
  let lastAzimuth = Number.NaN;
  let hostStates = new WeakMap<AbstractMesh, string>();

  async function loadSheets(): Promise<CrowdSheet[]> {
    const ids = CROWD_SPRITE_IDS.filter(hasSprite);
    try {
      await loadSprites(ids);
      for (const id of ids) {
        // One at a time: decoded and cut out together, the whole game's trainers freeze the battle
        // that has begun for a third of a second.
        const picture = await loadPicture(getAtlasBlobUrl(id));
        if (isDisposed) {
          return [];
        }
        ready.push(createSheet(scene, id, picture));
      }
    } catch (error) {
      // biome-ignore lint/suspicious/noConsole: empty stands never keep a battle from starting; surfaced for diagnosis
      console.error("Failed to load the spectators", error);
    }
    return ready;
  }

  /** Dealt like cards: everybody comes once before a face comes back. */
  function nextFace(available: readonly CrowdSheet[]): CrowdSheet | undefined {
    if (deck.length === 0) {
      deck = available
        .map((sheet) => ({ sheet, rank: Math.random() }))
        .sort((left, right) => left.rank - right.rank)
        .map(({ sheet }) => sheet);
      // The first of a new deal never sits next to themselves.
      if (deck.length > 1 && deck.at(-1) === lastFace) {
        deck.reverse();
      }
    }
    lastFace = deck.pop();
    return lastFace;
  }

  function perform(spectator: Spectator, animation: string): void {
    spectator.animation = animation;
    spectator.frame = 0;
    spectator.frameLeftMs = frameDuration(spectator);
  }

  async function seat(
    host: AbstractMesh,
    seats: readonly CrowdSeat[],
    floor: number,
  ): Promise<void> {
    sheets ??= loadSheets();
    const available = await sheets;
    if (isDisposed || host.isDisposed() || available.length === 0) {
      return;
    }
    for (const free of seats) {
      const sheet = nextFace(available);
      if (sheet === undefined) {
        continue;
      }
      const spectator: Spectator = {
        host,
        seat: free,
        floor,
        sheet,
        place: new Vector3(),
        facing: 0,
        isShown: false,
        animation: RESTING,
        frame: 0,
        frameLeftMs: 0,
        quietLeftMs: quietTime(),
        cheersStanding: Math.random() < QUIET_STANDING_SHARE,
      };
      spectator.frame = Math.floor(Math.random() * framesOf(spectator, "South").length);
      spectator.frameLeftMs = Math.random() * frameDuration(spectator);
      sheet.members.push(spectator);
      spectators.push(spectator);
    }
    isReseated = true;
  }

  /** Whether the drawing changes: a new picture, or somebody who gets up. */
  function advance(spectator: Spectator, deltaMs: number): boolean {
    const isResting = spectator.animation === RESTING;
    if (isResting) {
      spectator.quietLeftMs -= deltaMs;
      if (spectator.quietLeftMs <= 0) {
        perform(
          spectator,
          spectator.cheersStanding
            ? (STANDING_CHEERS[Math.floor(Math.random() * STANDING_CHEERS.length)] ?? SEATED_CHEER)
            : SEATED_CHEER,
        );
        spectator.quietLeftMs = quietTime();
        spectator.cheersStanding = Math.random() < QUIET_STANDING_SHARE;
        return true;
      }
    }
    spectator.frameLeftMs -= deltaMs;
    if (spectator.frameLeftMs > 0) {
      return false;
    }
    spectator.frame += 1;
    if (spectator.frame >= framesOf(spectator, "South").length) {
      perform(spectator, RESTING);
    } else {
      spectator.frameLeftMs = frameDuration(spectator);
    }
    return true;
  }

  /** Seats again whoever sits in a stand that has folded or sunk since the last frame. */
  function followHosts(): boolean {
    const moved = new Map<AbstractMesh, boolean>();
    for (const spectator of spectators) {
      const { host } = spectator;
      let hasMoved = moved.get(host);
      if (hasMoved === undefined) {
        const state = `${host.isEnabled()} ${host.position.y} ${host.scaling.y}`;
        hasMoved = hostStates.get(host) !== state;
        hostStates.set(host, state);
        moved.set(host, hasMoved);
        if (hasMoved) {
          host.computeWorldMatrix(true);
        }
      }
      if (hasMoved) {
        settle(spectator);
      }
    }
    return [...moved.values()].includes(true);
  }

  return {
    fill(host, seats, floor = Number.NEGATIVE_INFINITY) {
      const taken = attendance < 1 ? seats.filter(() => Math.random() < attendance) : seats;
      if (taken.length > 0) {
        seated = Promise.all([seated, seat(host, taken, floor)]).then(() => undefined);
      }
    },
    roar() {
      for (const spectator of spectators) {
        if (Math.random() < ROAR_SHARE) {
          spectator.quietLeftMs = Math.random() * ROAR_SPREAD_MS;
          spectator.cheersStanding = Math.random() < ROAR_STANDING_SHARE;
        }
      }
    },
    update(deltaMs, azimuth) {
      if (spectators.length === 0) {
        return;
      }
      if (spectators.some(({ host }) => host.isDisposed())) {
        spectators = spectators.filter(({ host }) => !host.isDisposed());
        for (const sheet of ready) {
          sheet.members = sheet.members.filter(({ host }) => !host.isDisposed());
        }
        isReseated = true;
      }
      if (isReseated) {
        // Once for all the stands filled since the last frame, not once per stand.
        isReseated = false;
        for (const sheet of ready) {
          reserve(sheet);
        }
        hostStates = new WeakMap();
      }
      const isTurned = followHosts() || azimuth !== lastAzimuth;
      lastAzimuth = azimuth;
      const changed = new Set<CrowdSheet>(isTurned ? ready : []);
      for (const spectator of spectators) {
        if (advance(spectator, deltaMs)) {
          changed.add(spectator.sheet);
        }
      }
      for (const sheet of changed) {
        draw(sheet, azimuth);
      }
    },
    whenSeated: () => seated,
    dispose() {
      isDisposed = true;
      spectators = [];
      for (const { mesh } of ready) {
        mesh.dispose(false, true);
      }
      ready = [];
    },
  };
}

function quietTime(): number {
  return QUIET_MS.shortest + Math.random() * (QUIET_MS.longest - QUIET_MS.shortest);
}

function framesOf({ sheet, animation }: Spectator, direction: string): readonly AtlasFrame[] {
  return sheet.frames.get(`${animation}-${direction}`) ?? [];
}

function frameDuration({ sheet, animation, frame }: Spectator): number {
  const pace = animation === RESTING ? RESTING_SLOWDOWN : 1;
  return (sheet.durations.get(animation)?.[frame] ?? 1) * PMD_TICK_DURATION_MS * pace;
}

async function loadPicture(url: string): Promise<HTMLImageElement> {
  const picture = new Image();
  picture.src = url;
  await picture.decode();
  return picture;
}

/**
 * The pictures a spectator needs, copied out of the sheet of their trainer: whole, a sheet takes four
 * times the memory, for poses nobody strikes in a stand.
 */
function cutOut(
  scene: Scene,
  id: string,
  picture: HTMLImageElement,
): { texture: DynamicTexture; frames: Map<string, AtlasFrame[]> } {
  const played = [...indexFramesByDirection(getAtlasJson(id))].filter(([key]) =>
    PLAYED.includes(key.slice(0, key.indexOf("-"))),
  );
  // Poses held for a while name the same picture several times.
  const cells = new Map<string, AtlasFrame["frame"]>();
  for (const [, frames] of played) {
    for (const { frame } of frames) {
      cells.set(`${frame.x},${frame.y}`, frame);
    }
  }
  const cellWidth = Math.max(...[...cells.values()].map(({ w }) => w));
  const cellHeight = Math.max(...[...cells.values()].map(({ h }) => h));
  const columns = Math.ceil(Math.sqrt((cells.size * cellHeight) / cellWidth));
  const size = {
    width: columns * cellWidth,
    height: Math.ceil(cells.size / columns) * cellHeight,
  };
  const texture = new DynamicTexture(
    `crowd_${id}`,
    size,
    scene,
    false,
    Texture.NEAREST_SAMPLINGMODE,
  );
  const context = texture.getContext();
  const moved = new Map<string, AtlasFrame["frame"]>();
  for (const [index, [key, { x, y, w, h }]] of [...cells].entries()) {
    const to = { x: (index % columns) * cellWidth, y: Math.floor(index / columns) * cellHeight };
    context.drawImage(picture, x, y, w, h, to.x, to.y, w, h);
    moved.set(key, { ...to, w, h });
  }
  texture.update();
  const frames = new Map(
    played.map(([key, list]) => [
      key,
      list.map(({ frame }) => ({ frame: moved.get(`${frame.x},${frame.y}`) ?? frame })),
    ]),
  );
  return { texture, frames };
}

function createSheet(scene: Scene, id: string, picture: HTMLImageElement): CrowdSheet {
  const { texture, frames } = cutOut(scene, id, picture);
  texture.hasAlpha = true;
  const material = new StandardMaterial(`crowd_${id}`, scene);
  material.diffuseTexture = texture;
  material.emissiveColor = Color3.White();
  material.disableLighting = true;
  material.useAlphaFromDiffuseTexture = true;
  material.backFaceCulling = false;
  material.transparencyMode = Material.MATERIAL_ALPHATEST;
  material.alphaCutOff = 0.5;
  const mesh = new Mesh(`crowd_${id}`, scene);
  mesh.material = material;
  mesh.isPickable = false;
  mesh.renderingGroupId = BABYLON_SPRITE_RENDERING_GROUP;
  // Its quads move without telling their bounds.
  mesh.alwaysSelectAsActiveMesh = true;
  return {
    mesh,
    frames,
    durations: indexAtlasDurations(getAtlasJson(id).meta.animations),
    width: texture.getSize().width,
    height: texture.getSize().height,
    footLift: getOffsets(id).footOffsetY,
    members: [],
  };
}

/** Buffers for as many quads as the sheet has members. */
function reserve({ mesh, members }: CrowdSheet): void {
  mesh.setEnabled(members.length > 0);
  if (members.length === 0) {
    return;
  }
  const data = new VertexData();
  data.positions = new Float32Array(members.length * 12);
  data.uvs = new Float32Array(members.length * 8);
  data.indices = members.flatMap((_, quad) =>
    [0, 1, 2, 0, 2, 3].map((corner) => quad * 4 + corner),
  );
  data.applyToMesh(mesh, true);
}

const look = new Vector3();

function settle(spectator: Spectator): void {
  const { host, seat, place } = spectator;
  const world = host.getWorldMatrix();
  Vector3.TransformCoordinatesToRef(seat.position, world, place);
  Vector3.TransformNormalToRef(seat.facing, world, look);
  spectator.facing = Math.atan2(look.z, look.x);
  spectator.isShown = host.isEnabled();
}

function draw(sheet: CrowdSheet, azimuth: number): void {
  const { mesh, members, width, height, footLift } = sheet;
  if (members.length === 0) {
    return;
  }
  const positions = new Float32Array(members.length * 12);
  const uvs = new Float32Array(members.length * 8);
  const [cos, sin] = [Math.cos(azimuth), Math.sin(azimuth)];
  for (const [quad, spectator] of members.entries()) {
    const { place, floor, facing, isShown } = spectator;
    const frames = framesOf(spectator, computeDisplayDirection(facing, azimuth));
    const frame = frames[Math.min(spectator.frame, frames.length - 1)]?.frame;
    if (frame === undefined || !isShown) {
      continue;
    }
    const nearer = TOWARDS_CAMERA + Math.max(0, Math.cos(facing - azimuth)) * FEET_TOWARDS_CAMERA;
    const level = Math.cos(DIMETRIC_ELEVATION) * nearer;
    const rise = Math.sin(DIMETRIC_ELEVATION) * nearer;
    const half = frame.w / 2 / BABYLON_SPRITE_PIXELS_PER_UNIT;
    const tall = frame.h / BABYLON_SPRITE_PIXELS_PER_UNIT;
    const bottom = place.y + footLift / BABYLON_SPRITE_PIXELS_PER_UNIT - tall / 2;
    const cut = Math.min(1, Math.max(0, (floor - bottom) / tall));
    const [x, z] = [place.x + cos * level, place.z + sin * level];
    const [low, high] = [bottom + cut * tall + rise, bottom + tall + rise];
    positions.set(
      [
        x + sin * half,
        low,
        z - cos * half,
        x - sin * half,
        low,
        z + cos * half,
        x - sin * half,
        high,
        z + cos * half,
        x + sin * half,
        high,
        z - cos * half,
      ],
      quad * 12,
    );
    const [left, right] = [frame.x / width, (frame.x + frame.w) / width];
    const top = 1 - frame.y / height;
    const base = 1 - (frame.y + frame.h * (1 - cut)) / height;
    uvs.set([left, base, right, base, right, top, left, top], quad * 8);
  }
  mesh.updateVerticesData("position", positions);
  mesh.updateVerticesData("uv", uvs);
}
