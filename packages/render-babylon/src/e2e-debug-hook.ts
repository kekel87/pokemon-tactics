import { VertexBuffer } from "@babylonjs/core/Buffers/buffer";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { Scene } from "@babylonjs/core/scene";
import type { TileMeshMetadata } from "./terrain-extruder.js";

/**
 * E2E scene-graph hook (plan 127). Exposes a **read-only, frozen** surface for Playwright to
 * assert mesh facts (position, visibility, rendering group) — never raw Babylon objects, never
 * pixels. Guarded by `VITE_E2E`: in a production build the env value is undefined, the guard
 * returns early, and nothing is exposed. The PRNG / battle state are never reachable from here.
 */
export interface E2eSceneApi {
  /** True once the map + all initial sprite atlases have loaded (deterministic wait signal). */
  isReady(): boolean;
  /** Drive a tile click (same path as a real canvas pick → orchestrator), to pilot a turn in e2e. */
  clickTile(x: number, y: number): void;
  /** Drive a tile hover (same path as a real canvas pointer-move → orchestrator) — lets e2e assert
   *  hover-only UI (info panel of the hovered Pokemon, threat preview). Aura zones are NO LONGER
   *  hover-driven since plan 182: they are permanent ground rings. */
  hoverTile(x: number, y: number): void;
  /** Confirm the open direction picker with its current facing (the "Attendre"/placement flow) —
   *  lets e2e end a turn to drive end-of-turn effects (status ticks, charge T2, aura/field expiry).
   *  No-op if no picker is open. */
  confirmDirection(): void;
  /**
   * Tap a tile as a FINGER would (plan 183): synthesises a real `pointerdown`/`pointerup` pair with
   * `pointerType: "touch"` on the canvas, so the press travels the actual input layer — pick, drag
   * threshold, and the two-step tap included.
   *
   * Deliberately NOT a variant of `clickTile`: that one short-circuits straight to the orchestrator
   * and every existing e2e test depends on it doing exactly that. This is the only entry point that
   * exercises the touch path, so a two-step tap needs two calls, like a real player.
   *
   * Returns false when the tile could not be projected to a canvas point (map not ready yet).
   */
  tapTile(x: number, y: number): boolean;
  /**
   * Tile the cursor rests on (plan 184), or null when nothing is under it. The keyboard cursor has no
   * other observable signal: it is a mesh whose position only makes sense against the projection.
   */
  cursorTile(): { x: number; y: number } | null;
  meshNames(): string[];
  countByName(name: string): number;
  /** The cells of the board, as drawn: the ground is one mesh per material, not one per cell. */
  terrainTiles(): E2eTerrainTile[];
  meshInfo(name: string): {
    isVisible: boolean;
    isEnabled: boolean;
    renderingGroupId: number;
    position: { x: number; y: number; z: number };
    /** Whether the mesh's material alpha-blends (plan 166 liquid surface / any translucent overlay). */
    transparent: boolean;
  } | null;
  /**
   * World-space bounding box of a mesh (min/max corners), or null if absent. Needed because some
   * meshes bake their world coordinates into the vertex data instead of `position`: the aura rings
   * (plan 182) are GreasedLine meshes built from absolute points, so they sit at the origin and
   * their extent — where the ring is, and which Y plane its stack level rides — is only readable
   * here. Primitives only, like the rest of the surface.
   */
  meshBounds(name: string): {
    min: { x: number; y: number; z: number };
    max: { x: number; y: number; z: number };
  } | null;
  /**
   * On-screen box of a mesh: its world bounding box projected through the active camera, in CSS px
   * relative to the canvas. Null if absent.
   *
   * The only way to assert — or to press — a mesh that is pinned to a SCREEN corner rather than to a
   * tile (the compass and its rotation glyph, plan 183 + chantier glyphes): their world position is
   * recomputed from the camera basis every frame, so it says nothing about where the finger has to
   * land. Primitives only, and read-only: projection touches no scene state.
   */
  meshScreenBox(name: string): {
    left: number;
    top: number;
    right: number;
    bottom: number;
  } | null;
  /** Per-sprite animation state (§11 flying-anim assertions): the animation playing now, the
   *  resting animation it reverts to, the occupied tile and its terrain. Serializable primitives. */
  spriteStates(): {
    pokemonId: string;
    animation: string;
    restingAnimation: string;
    tile: { x: number; y: number };
    terrain: string | undefined;
  }[];
}

export interface E2eTerrainTile {
  x: number;
  y: number;
  /** World height of the highest point drawn on the cell. */
  top: number;
  /** Names of the meshes the cell is drawn by (`terrain_<top|side|liquid>_<texture>`). */
  meshes: string[];
}

export interface E2eSpriteState {
  pokemonId: string;
  animation: string;
  restingAnimation: string;
  tile: { x: number; y: number };
  terrain: string | undefined;
}

const FLOATS_PER_QUAD = 12;

function readTerrainTiles(scene: Scene): E2eTerrainTile[] {
  const tiles = new Map<string, E2eTerrainTile>();
  for (const mesh of scene.meshes) {
    const metadata = mesh.metadata as Partial<TileMeshMetadata> | null;
    const positions = mesh.getVerticesData(VertexBuffer.PositionKind) ?? [];
    metadata?.tileOfQuad?.forEach((cell, quad) => {
      if (cell === null) {
        return;
      }
      const { x, y } = cell;
      const key = `${x},${y}`;
      const tile = tiles.get(key) ?? { x, y, top: 0, meshes: [] };
      tiles.set(key, tile);
      if (!tile.meshes.includes(mesh.name)) {
        tile.meshes.push(mesh.name);
      }
      const first = quad * FLOATS_PER_QUAD;
      for (let index = first + 1; index < first + FLOATS_PER_QUAD; index += 3) {
        tile.top = Math.max(tile.top, positions[index] ?? 0);
      }
    });
  }
  return [...tiles.values()];
}

export function installE2eSceneHook(
  scene: Scene,
  isReady: () => boolean,
  clickTile: (x: number, y: number) => void,
  hoverTile: (x: number, y: number) => void,
  confirmDirection: () => void,
  spriteStates: () => E2eSpriteState[],
  tapTile: (x: number, y: number) => boolean,
  cursorTile: () => { x: number; y: number } | null,
): () => void {
  // biome-ignore lint/style/useNamingConvention: VITE_E2E is an external Vite env var name.
  const e2eFlag = (import.meta as { env?: { VITE_E2E?: string } }).env?.VITE_E2E;
  if (e2eFlag !== "true") {
    return () => undefined;
  }
  const api: E2eSceneApi = Object.freeze({
    isReady,
    clickTile,
    hoverTile,
    confirmDirection,
    tapTile,
    cursorTile,
    meshNames: (): string[] => scene.meshes.map((mesh) => mesh.name),
    countByName: (name: string): number => scene.meshes.filter((mesh) => mesh.name === name).length,
    terrainTiles: () => readTerrainTiles(scene),
    meshInfo: (name: string) => {
      const mesh = scene.getMeshByName(name);
      if (!mesh) {
        return null;
      }
      return {
        isVisible: mesh.isVisible,
        isEnabled: mesh.isEnabled(),
        renderingGroupId: mesh.renderingGroupId,
        position: { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z },
        transparent: mesh.material?.needAlphaBlending() ?? false,
      };
    },
    meshBounds: (name: string) => {
      const mesh = scene.getMeshByName(name);
      if (!mesh) {
        return null;
      }
      // The one write on this otherwise read-only surface, and it is deliberate: the world
      // matrix is a cache the render loop refreshes every frame anyway, and forcing it here
      // makes the bounds correct even when queried before the next frame.
      mesh.computeWorldMatrix(true);
      const box = mesh.getBoundingInfo().boundingBox;
      return {
        min: { x: box.minimumWorld.x, y: box.minimumWorld.y, z: box.minimumWorld.z },
        max: { x: box.maximumWorld.x, y: box.maximumWorld.y, z: box.maximumWorld.z },
      };
    },
    meshScreenBox: (name: string) => {
      const mesh = scene.getMeshByName(name);
      const camera = scene.activeCamera;
      if (!mesh || !camera) {
        return null;
      }
      // Same deliberate refresh as `meshBounds`: the world matrix is a per-frame cache, and forcing
      // it makes the projection correct even when queried between two frames.
      mesh.computeWorldMatrix(true);
      const engine = scene.getEngine();
      const renderWidth = Math.max(1, engine.getRenderWidth());
      const renderHeight = Math.max(1, engine.getRenderHeight());
      // The engine is built without `adaptToDeviceRatio`, so framebuffer px usually EQUAL CSS px —
      // but not on a device with a pixel ratio, and a press is dispatched in CSS px.
      const canvas = engine.getRenderingCanvas();
      const cssPerRenderX = (canvas?.clientWidth ?? renderWidth) / renderWidth;
      const cssPerRenderY = (canvas?.clientHeight ?? renderHeight) / renderHeight;
      const viewport = camera.viewport.toGlobal(renderWidth, renderHeight);
      const transform = scene.getTransformMatrix();
      const identity = Matrix.Identity();
      let left = Number.POSITIVE_INFINITY;
      let top = Number.POSITIVE_INFINITY;
      let right = Number.NEGATIVE_INFINITY;
      let bottom = Number.NEGATIVE_INFINITY;
      for (const corner of mesh.getBoundingInfo().boundingBox.vectorsWorld) {
        const projected = Vector3.Project(corner, identity, transform, viewport);
        const x = projected.x * cssPerRenderX;
        const y = projected.y * cssPerRenderY;
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
      return { left, top, right, bottom };
    },
    spriteStates,
  });
  const holder = globalThis as { __ptE2e__?: E2eSceneApi };
  holder.__ptE2e__ = api;
  // Returns the uninstall so the hook cannot outlive its scene. The map picker preview builds a
  // full combat scene too (`map-preview-stage.ts`), so without this a disposed preview kept
  // answering `isReady() === true` and a harness waiting on "scene ready" waited on nothing.
  // Guarded by identity: a scene created before this one, disposing later, must not unhook the
  // live surface. The mirror order (an older scene still alive when a newer one disposes) leaves
  // no hook at all — deliberately not fixed with a stack: it is unreachable through the screen
  // manager, which disposes before mounting, and it fails safe (`waitReady()` waits instead of
  // lying, which is the failure this whole change is about).
  return () => {
    if (holder.__ptE2e__ === api) {
      holder.__ptE2e__ = undefined;
    }
  };
}
