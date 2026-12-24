import { Constants } from "@babylonjs/core/Engines/constants";
import { Material } from "@babylonjs/core/Materials/material";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Scene } from "@babylonjs/core/scene";
import type { BallThrowPlayback } from "@pokemon-tactic/render-ports";
import { BALL_SHAKE_MS } from "@pokemon-tactic/render-ports";
import { combatClock } from "@pokemon-tactic/view-core";
import {
  BABYLON_BALL_ARC_PEAK,
  BABYLON_BALL_BOUNCE_HEIGHT,
  BABYLON_BALL_BREAK_SIZE,
  BABYLON_BALL_BURST_COLOR,
  BABYLON_BALL_BURST_MS,
  BABYLON_BALL_CAPTURE_DIM,
  BABYLON_BALL_CAPTURE_MS,
  BABYLON_BALL_FLIGHT_MS,
  BABYLON_BALL_FLIGHT_TURNS,
  BABYLON_BALL_HAND_HEIGHT,
  BABYLON_BALL_OPEN_MS,
  BABYLON_BALL_OPEN_SIZE,
  BABYLON_BALL_REST_HEIGHT,
  BABYLON_BALL_SHAKE_TILT,
  BABYLON_BALL_SIZE,
  BABYLON_BALL_STAR_COLOR,
  BABYLON_BALL_STAR_RISE,
  BABYLON_HUD_RENDERING_GROUP,
} from "./babylon-constants.js";
import type { IconPlane } from "./babylon-icon-plane.js";
import { createTextPlane } from "./babylon-text-plane.js";

const BURST_TEXTURE_PX = 64;
const STAR_COUNT = 3;

/** Une animation pilotée par l'horloge du combat : `step` reçoit la progression de 0 à 1. */
function animate(
  scene: Scene,
  durationMs: number,
  step: (progress: number) => void,
): Promise<void> {
  return new Promise((resolve) => {
    let elapsed = 0;
    const finish = (): void => {
      scene.onBeforeRenderObservable.remove(observer);
      scene.onDisposeObservable.remove(disposeObserver);
      resolve();
    };
    const observer = scene.onBeforeRenderObservable.add(() => {
      elapsed += combatClock.deltaMs;
      const progress = Math.min(1, elapsed / durationMs);
      step(progress);
      if (progress >= 1) {
        finish();
      }
    });
    const disposeObserver = scene.onDisposeObservable.add(finish);
  });
}

/** Un halo blanc qui grandit et s'efface : l'ouverture de la ball, ou le Pokémon qui en sort. */
function burst(scene: Scene, center: Vector3, size: number): Promise<void> {
  const texture = new DynamicTexture(
    "ball_burst_tex",
    { width: BURST_TEXTURE_PX, height: BURST_TEXTURE_PX },
    scene,
    false,
    Constants.TEXTURE_BILINEAR_SAMPLINGMODE,
  );
  const context = texture.getContext();
  const half = BURST_TEXTURE_PX / 2;
  const gradient = context.createRadialGradient(half, half, 0, half, half, half);
  gradient.addColorStop(0, BABYLON_BALL_BURST_COLOR);
  gradient.addColorStop(0.45, BABYLON_BALL_BURST_COLOR);
  gradient.addColorStop(1, "transparent");
  context.fillStyle = gradient;
  context.fillRect(0, 0, BURST_TEXTURE_PX, BURST_TEXTURE_PX);
  texture.update();
  texture.hasAlpha = true;
  const material = new StandardMaterial("ball_burst_mat", scene);
  material.diffuseTexture = texture;
  material.emissiveColor = new Color3(1, 1, 1);
  material.disableLighting = true;
  material.useAlphaFromDiffuseTexture = true;
  material.transparencyMode = Material.MATERIAL_ALPHABLEND;
  material.disableDepthWrite = true;
  const mesh = MeshBuilder.CreatePlane("ball_burst", { size }, scene);
  mesh.material = material;
  mesh.isPickable = false;
  mesh.renderingGroupId = BABYLON_HUD_RENDERING_GROUP;
  mesh.billboardMode = Mesh.BILLBOARDMODE_ALL;
  mesh.position.copyFrom(center);
  return animate(scene, BABYLON_BALL_BURST_MS, (progress) => {
    const eased = 1 - (1 - progress) ** 3;
    mesh.scaling.setAll(0.2 + eased);
    material.alpha = 1 - progress;
  }).then(() => {
    material.dispose();
    texture.dispose();
    mesh.dispose();
  });
}

/** Trois étoiles qui jaillissent de la ball fermée : la capture est faite. */
function stars(scene: Scene, center: Vector3, sideways: Vector3): Promise<void> {
  const planes = Array.from({ length: STAR_COUNT }, () =>
    createTextPlane(scene, {
      text: "★",
      color: BABYLON_BALL_STAR_COLOR,
      worldHeight: 0.22,
      renderingGroupId: BABYLON_HUD_RENDERING_GROUP,
      billboard: true,
    }),
  );
  return animate(scene, BABYLON_BALL_CAPTURE_MS, (progress) => {
    const eased = 1 - (1 - progress) ** 2;
    planes.forEach((plane, index) => {
      const spread = (index - (STAR_COUNT - 1) / 2) * 0.35 * eased;
      plane.mesh.position.copyFrom(center.add(sideways.scale(spread)));
      plane.mesh.position.y += BABYLON_BALL_STAR_RISE * eased;
      plane.material.alpha = 1 - progress ** 2;
    });
  }).then(() => {
    for (const plane of planes) {
      plane.dispose();
    }
  });
}

/**
 * Une ball en vol (plans 258 et 259) : elle tourne sur elle-même le long d'un arc parabolique de la
 * main du dresseur jusqu'au sol devant le sauvage, rebondit en s'ouvrant dans un éclair blanc, tremble
 * en penchant à chaque secousse, puis se ferme avec un éclat d'étoiles ou éclate en libérant le sauvage.
 */
export function throwBall(
  scene: Scene,
  plane: IconPlane,
  from: { x: number; y: number; z: number },
  to: { x: number; y: number; z: number },
): BallThrowPlayback {
  const start = new Vector3(from.x, from.y + BABYLON_BALL_HAND_HEIGHT, from.z);
  const end = new Vector3(to.x, to.y + BABYLON_BALL_REST_HEIGHT, to.z);
  const peak = Math.max(start.y, end.y) + BABYLON_BALL_ARC_PEAK;
  // L'image tourne autour de son centre : le plan reste face à la caméra.
  const spin = (angle: number): void => {
    plane.texture.wAng = angle;
  };
  plane.mesh.position.copyFrom(start);
  const sideways = (): Vector3 =>
    scene.activeCamera?.getDirection(Vector3.Right()) ?? Vector3.Right();
  let disposed = false;
  const landed = animate(scene, BABYLON_BALL_FLIGHT_MS, (progress) => {
    const position = Vector3.Lerp(start, end, progress);
    // Une parabole qui passe par les deux bouts et culmine à `peak`.
    const base = start.y + (end.y - start.y) * progress;
    const rise = peak - (start.y + end.y) / 2;
    position.y = base + 4 * rise * progress * (1 - progress);
    plane.mesh.position.copyFrom(position);
    spin(-progress * Math.PI * 2 * BABYLON_BALL_FLIGHT_TURNS);
  }).then(() => spin(0));
  const whenAlive = (run: () => Promise<void>): Promise<void> =>
    disposed ? Promise.resolve() : run();
  function dispose(): void {
    if (disposed) {
      return;
    }
    disposed = true;
    plane.dispose();
  }
  return {
    landed,
    open: () =>
      whenAlive(() =>
        Promise.all([
          burst(scene, end, BABYLON_BALL_OPEN_SIZE),
          animate(scene, BABYLON_BALL_OPEN_MS, (progress) => {
            // Un rebond qui retombe à sa place, la ball qui s'entrouvre en basculant.
            plane.mesh.position.copyFrom(end);
            plane.mesh.position.y += Math.sin(progress * Math.PI) * BABYLON_BALL_BOUNCE_HEIGHT;
            spin(Math.sin(progress * Math.PI) * BABYLON_BALL_SHAKE_TILT);
          }),
        ]).then(() => spin(0)),
      ),
    shake: () =>
      whenAlive(() =>
        animate(scene, BALL_SHAKE_MS, (progress) => {
          // La ball bascule sur sa base : l'image tourne autour de son centre, le plan se décale
          // d'autant pour que le bas reste posé au sol.
          const tilt = -Math.sin(progress * Math.PI * 2) * BABYLON_BALL_SHAKE_TILT;
          const half = BABYLON_BALL_SIZE / 2;
          plane.mesh.position.copyFrom(end.add(sideways().scale(half * Math.sin(tilt))));
          plane.mesh.position.y += half * (1 - Math.cos(tilt));
          spin(tilt);
        }),
      ),
    capture: () =>
      whenAlive(() => {
        // Le « clic » : la ball s'assombrit un instant, les étoiles montent.
        const color = plane.material.emissiveColor;
        return Promise.all([
          stars(scene, end, sideways()),
          animate(scene, BABYLON_BALL_CAPTURE_MS, (progress) => {
            color.setAll(
              1 - BABYLON_BALL_CAPTURE_DIM * Math.sin(Math.min(1, progress * 3) * Math.PI),
            );
          }),
        ]).then(() => {
          color.setAll(1);
        });
      }),
    breakOut: () =>
      whenAlive(() => {
        plane.mesh.setEnabled(false);
        return burst(scene, end, BABYLON_BALL_BREAK_SIZE);
      }),
    dispose,
  };
}
