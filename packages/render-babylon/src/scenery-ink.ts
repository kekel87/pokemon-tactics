import type { Camera } from "@babylonjs/core/Cameras/camera";
import { TargetCamera } from "@babylonjs/core/Cameras/targetCamera";
import { Constants } from "@babylonjs/core/Engines/constants";
import { ShaderStore } from "@babylonjs/core/Engines/shaderStore";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { RenderTargetTexture } from "@babylonjs/core/Materials/Textures/renderTargetTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Frustum } from "@babylonjs/core/Maths/math.frustum";
import { Plane } from "@babylonjs/core/Maths/math.plane";
import { Matrix, Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import type { Scene } from "@babylonjs/core/scene";
import type { DaylightLook, SceneryLook } from "@pokemon-tactic/render-ports";
import { BABYLON_SPRITE_PIXELS_PER_UNIT } from "./babylon-constants.js";
import { type BoardGround, HAZE_FUNCTION, hazeOf } from "./shaders/haze.js";
import { INK_MARKS } from "./shaders/scenery-ink-plugin.js";

/** Out of what a camera sees by default (0x0FFFFFFF): only the ink camera draws it. */
export const SCENERY_INK_LAYER = 0x10000000;
/** What a camera of Babylon sees unless told otherwise. */
export const VISIBLE_LAYERS = 0x0fffffff;

ShaderStore.ShadersStore.sceneryInkVertexShader = `
precision highp float;
attribute vec3 position;
varying vec2 vPlace;
void main(void) {
  vPlace = position.xy;
  gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
}`;

/** Depths are in sprite pixels: \`depthUnit\` is what one is worth in the depth buffer. */
ShaderStore.ShadersStore.sceneryInkFragmentShader = `
precision highp float;
varying vec2 vPlace;
uniform sampler2D inkColor;
uniform highp sampler2D inkDepth;
uniform vec2 inkPixel;
uniform float inkTexels;
uniform float depthUnit;
uniform float outline;
uniform float fold;
uniform vec2 grade;
uniform float ink;
uniform float isDay;
uniform mat4 clipToWorld;
uniform vec4 hazeBoard;
uniform vec4 haze;
${HAZE_FUNCTION}

float depthAt(vec2 uv) { return texture2D(inkDepth, uv).r / depthUnit; }

bool isMarked(float one, float other) { return abs(one - other) < ${INK_MARKS.apart}; }

/** Slope of the object along one way, over \`reach\` sprite pixels, blind to what stands behind or before. */
float slopeAlong(vec2 uv, vec2 way, float reach, float mark, float depth) {
  vec2 step = way * inkPixel * reach;
  float limit = 3.5 * reach;
  float before = 0.0;
  float after = 0.0;
  bool hasBefore = isMarked(texture2D(inkColor, uv - step).a, mark);
  if (hasBefore) { before = depthAt(uv - step) - depth; hasBefore = abs(before) < limit; }
  bool hasAfter = isMarked(texture2D(inkColor, uv + step).a, mark);
  if (hasAfter) { after = depthAt(uv + step) - depth; hasAfter = abs(after) < limit; }
  if (hasBefore && hasAfter) { return (after - before) / (2.0 * reach); }
  if (hasAfter) { return after / reach; }
  if (hasBefore) { return -before / reach; }
  return 0.0;
}

void main(void) {
  vec2 uv = 0.5 + vPlace;
  vec4 here = texture2D(inkColor, uv);
  bool isEmpty = here.a < ${INK_MARKS.leastObject};
  float depth = isEmpty ? 1.0e6 : depthAt(uv);

  float line = 0.0;
  float crease = 0.0;
  float front = depth;
  vec3 drawn = here.rgb;
  for (int i = 0; i < 16; i++) {
    // The inner ring is for the thin things a thick line would step over.
    if (i == 8 && outline * inkTexels < 1.5) { break; }
    float angle = float(i) * 0.7853981634;
    float reach = i < 8 ? outline : outline * 0.5;
    vec2 there = uv + vec2(cos(angle), sin(angle)) * inkPixel * reach;
    float mark = texture2D(inkColor, there).a;
    if (mark < ${INK_MARKS.leastObject}) { continue; }
    float other = depthAt(there);
    float jump = depth - other;
    bool isSame = isMarked(mark, here.a);
    bool isBefore = !isSame && !isEmpty && jump > 4.0 + 2.0 * reach;
    if (isEmpty || isBefore) {
      line = 1.0;
      if (other < front) { front = other; drawn = texture2D(inkColor, there).rgb; }
    }
    else if (isSame && jump > 8.0 + 2.0 * reach) { crease = 1.0; }
  }
  if (isEmpty && line == 0.0) { discard; }

  vec3 tone = here.rgb;
  // By day the sun of the map has already lit it.
  if (isDay == 0.0 && line == 0.0 && here.a < ${INK_MARKS.leastOwnLight}) {
    vec2 slope = 0.3333 * vec2(
      slopeAlong(uv, vec2(1.0, 0.0), 2.0, here.a, depth) + slopeAlong(uv, vec2(1.0, 0.0), 4.0, here.a, depth) + slopeAlong(uv, vec2(1.0, 0.0), 6.0, here.a, depth),
      slopeAlong(uv, vec2(0.0, 1.0), 2.0, here.a, depth) + slopeAlong(uv, vec2(0.0, 1.0), 4.0, here.a, depth) + slopeAlong(uv, vec2(0.0, 1.0), 6.0, here.a, depth));
    // From the upper left and the front, as the sprites are.
    float light = dot(normalize(vec3(slope, 1.0)), normalize(vec3(-0.55, 0.8, 0.45)));
    tone *= light > 0.74 ? vec3(1.1, 1.09, 1.02) : light > 0.3 ? vec3(0.9, 0.9, 0.93) : vec3(0.62, 0.61, 0.74);
  }
  tone = mix(tone, drawn, line);
  tone = mix(vec3(dot(tone, vec3(0.299, 0.587, 0.114))), tone, grade.x);
  tone = (tone - 0.5) * grade.y + 0.5;
  tone *= 1.0 - fold * crease;
  tone = clamp(tone, 0.0, 1.0) * (1.0 - ink * line);
  // The object already fades in the haze; the line drawn over it follows.
  if (line > 0.0 && haze.a > 0.0) {
    vec3 place = (clipToWorld * vec4(vPlace * 2.0, front * depthUnit * 2.0 - 1.0, 1.0)).xyz;
    tone = mix(tone, haze.rgb, hazeAt(place));
  }
  gl_FragColor = vec4(tone, 1.0);
  // A line lies on the edge it goes around, a little before it: the ground at the foot must not cover it.
  gl_FragDepth = (line > 0.0 ? front - 3.0 * outline : depth) * depthUnit;
}`;

export interface SceneryInk {
  /** Draws what is on `SCENERY_INK_LAYER` that way; null stops. */
  setLook(look: SceneryLook | null): void;
  /** By day the light comes from the map, and the line gives way to it; null for the usual one. */
  setDaylight(look: DaylightLook | null): void;
  /** Where the board lies: the lines fade with the scenery past its edge. */
  setBoard(board: BoardGround): void;
  dispose(): void;
}

/**
 * Draws the scenery apart, then lays it back in the scene with its depth, so that one shader can draw
 * around whole objects. Everything else is drawn as before, in front of it or behind.
 */
export function createSceneryInk(scene: Scene, camera: Camera): SceneryInk {
  const engine = scene.getEngine();
  const inkCamera = new TargetCamera("scenery-ink", Vector3.Zero(), scene, false);
  inkCamera.mode = camera.mode;
  inkCamera.layerMask = SCENERY_INK_LAYER;
  let look: SceneryLook | null = null;
  let daylight: DaylightLook | null = null;
  let target: RenderTargetTexture | null = null;
  let board: BoardGround = [0, 0, 0, 0];
  const clipToWorld = Matrix.Identity();
  const frustum = Array.from({ length: 6 }, () => new Plane(0, 0, 0, 0));

  const material = new ShaderMaterial("scenery-ink", scene, "sceneryInk", {
    attributes: ["position"],
    uniforms: [
      "inkPixel",
      "inkTexels",
      "depthUnit",
      "outline",
      "fold",
      "grade",
      "ink",
      "isDay",
      "clipToWorld",
      "hazeBoard",
      "haze",
    ],
    samplers: ["inkColor", "inkDepth"],
  });
  material.backFaceCulling = false;
  const sheet = CreatePlane("scenery-ink", { size: 1 }, scene);
  sheet.material = material;
  sheet.alwaysSelectAsActiveMesh = true;
  sheet.isPickable = false;
  sheet.setEnabled(false);

  const uniforms = { pixelX: 0, pixelY: 0, texels: 1, unit: 1 };
  material.onBindObservable.add(() => {
    const effect = material.getEffect();
    if (target === null || look === null) {
      return;
    }
    effect.setTexture("inkColor", target);
    effect.setDepthStencilTexture("inkDepth", target);
    effect.setFloat2("inkPixel", uniforms.pixelX, uniforms.pixelY);
    effect.setFloat("inkTexels", uniforms.texels);
    effect.setFloat("depthUnit", uniforms.unit);
    effect.setFloat("outline", look.outline * (daylight?.outline ?? 1));
    effect.setFloat("ink", daylight?.ink ?? 1);
    effect.setFloat("isDay", daylight === null ? 0 : 1);
    effect.setMatrix("clipToWorld", clipToWorld);
    effect.setFloat4("hazeBoard", ...board);
    effect.setFloat4("haze", ...hazeOf(daylight));
    effect.setFloat("fold", look.fold);
    effect.setFloat2("grade", look.saturation, look.contrast);
  });

  function isInkedOnScreen(mesh: AbstractMesh): boolean {
    return mesh.layerMask === SCENERY_INK_LAYER && mesh.isEnabled() && mesh.isInFrustum(frustum);
  }

  function drop(): void {
    if (target !== null) {
      scene.customRenderTargets.splice(scene.customRenderTargets.indexOf(target), 1);
      target.dispose();
      target = null;
    }
  }

  function targetOf(width: number, height: number): void {
    const size = target?.getSize();
    if (size?.width === width && size.height === height) {
      return;
    }
    drop();
    target = new RenderTargetTexture("scenery-ink", { width, height }, scene, {
      generateMipMaps: false,
      generateDepthBuffer: false,
      samplingMode: Texture.NEAREST_SAMPLINGMODE,
      type: Constants.TEXTURETYPE_UNSIGNED_BYTE,
    });
    target.createDepthStencilTexture(0, false, false, 1, Constants.TEXTUREFORMAT_DEPTH32_FLOAT);
    target.clearColor = new Color4(0, 0, 0, 0);
    target.activeCamera = inkCamera;
    target.renderListPredicate = isInkedOnScreen;
    scene.customRenderTargets.push(target);
  }

  const observer = scene.onBeforeRenderObservable.add(() => {
    if (look === null) {
      return;
    }
    inkCamera.position.copyFrom(camera.position);
    inkCamera.setTarget(camera.position.add(camera.getDirection(Vector3.Forward())));
    inkCamera.minZ = camera.minZ;
    inkCamera.maxZ = camera.maxZ;
    inkCamera.orthoLeft = camera.orthoLeft;
    inkCamera.orthoRight = camera.orthoRight;
    inkCamera.orthoTop = camera.orthoTop;
    inkCamera.orthoBottom = camera.orthoBottom;
    // Babylon sorts out what is off screen for the scene, not for a texture with its own list.
    const worldToClip = inkCamera.getViewMatrix(true).multiply(inkCamera.getProjectionMatrix(true));
    Frustum.GetPlanesToRef(worldToClip, frustum);
    worldToClip.invertToRef(clipToWorld);

    // The sheet costs a full screen of pixels: a machine without a graphics card feels it.
    const hasInk = scene.meshes.some(isInkedOnScreen);
    sheet.setEnabled(hasInk);
    if (!hasInk) {
      return;
    }
    const [width, height] = [engine.getRenderWidth(), engine.getRenderHeight()];
    targetOf(width, height);

    const viewHeight = (camera.orthoTop ?? 1) - (camera.orthoBottom ?? 0);
    uniforms.texels = height / viewHeight / BABYLON_SPRITE_PIXELS_PER_UNIT;
    // Never thinner than a pixel of the screen.
    uniforms.pixelX = Math.max(1, uniforms.texels) / width;
    uniforms.pixelY = Math.max(1, uniforms.texels) / height;
    uniforms.unit = 1 / BABYLON_SPRITE_PIXELS_PER_UNIT / (camera.maxZ - camera.minZ);
  });

  return {
    setLook(next) {
      look = next;
      if (next === null) {
        sheet.setEnabled(false);
        drop();
      }
    },
    setDaylight(next) {
      daylight = next;
    },
    setBoard(next) {
      board = next;
    },
    dispose() {
      scene.onBeforeRenderObservable.remove(observer);
      drop();
      sheet.dispose();
      material.dispose();
      inkCamera.dispose();
    },
  };
}
