import type { Camera } from "@babylonjs/core/Cameras/camera";
import { TargetCamera } from "@babylonjs/core/Cameras/targetCamera";
import { Constants } from "@babylonjs/core/Engines/constants";
import { ShaderStore } from "@babylonjs/core/Engines/shaderStore";
import { ShaderMaterial } from "@babylonjs/core/Materials/shaderMaterial";
import { RenderTargetTexture } from "@babylonjs/core/Materials/Textures/renderTargetTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import type { Scene } from "@babylonjs/core/scene";
import type { SceneryLook } from "@pokemon-tactic/render-ports";
import { BABYLON_SPRITE_PIXELS_PER_UNIT } from "./babylon-constants.js";

/** Out of what a camera sees by default (0x0FFFFFFF): only the ink camera draws it. */
export const SCENERY_INK_LAYER = 0x10000000;
/** What a camera of Babylon sees unless told otherwise. */
export const VISIBLE_LAYERS = 0x0fffffff;
/** The grid grows by steps, for a zoom not to make a new texture at each frame. */
const GRID_STEP = 64;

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
uniform vec2 inkScale;
uniform vec2 inkOffset;
uniform vec2 inkPixel;
uniform float inkTexels;
uniform float depthUnit;
uniform float outline;
uniform float tint;
uniform float fold;
uniform float plain;
uniform vec2 grade;

float depthAt(vec2 uv) { return texture2D(inkDepth, uv).r / depthUnit; }

/** Slope of the object along one way, over \`reach\` sprite pixels, blind to what stands behind or before. */
float slopeAlong(vec2 uv, vec2 way, float reach, float mark, float depth) {
  vec2 step = way * inkPixel * reach;
  float before = depthAt(uv - step) - depth;
  float after = depthAt(uv + step) - depth;
  float limit = 3.5 * reach;
  bool hasBefore = abs(texture2D(inkColor, uv - step).a - mark) < 0.004 && abs(before) < limit;
  bool hasAfter = abs(texture2D(inkColor, uv + step).a - mark) < 0.004 && abs(after) < limit;
  if (hasBefore && hasAfter) { return (after - before) / (2.0 * reach); }
  if (hasAfter) { return after / reach; }
  if (hasBefore) { return -before / reach; }
  return 0.0;
}

void main(void) {
  vec2 uv = 0.5 + vPlace * inkScale + inkOffset;
  vec4 here = texture2D(inkColor, uv);
  bool isEmpty = here.a < 0.05;
  float depth = isEmpty ? 1.0e6 : depthAt(uv);

  float line = 0.0;
  float crease = 0.0;
  float front = depth;
  vec3 edge = vec3(0.0);
  if (outline > 0.0) {
    for (int i = 0; i < 16; i++) {
      float angle = float(i) * 0.7853981634;
      float reach = i < 8 ? outline : outline * 0.5;
      // On the grid a diagonal is one pixel away too, or a corner would stay open.
      vec2 way = inkTexels == 1.0 ? sign(floor(vec2(cos(angle), sin(angle)) * 2.0 + 0.5)) : vec2(cos(angle), sin(angle));
      if (inkTexels == 1.0) { reach = max(1.0, floor(reach + 0.5)); if (i >= 8 && outline < 2.0) { break; } if (abs(way.x * way.y) > 0.5) { continue; } }
      vec2 there = uv + way * inkPixel * reach;
      float mark = texture2D(inkColor, there).a;
      if (mark < 0.05) { continue; }
      float other = depthAt(there);
      float jump = depth - other;
      bool isSame = abs(mark - here.a) < 0.004;
      // A spectator sits against the seat: any step before it is an edge.
      bool isAround = !isSame && mark < 0.09 && jump > -1.0;
      if (isEmpty || isAround || (!isSame && here.a > 0.09 && jump > 4.0 + 2.0 * reach)) { line = 1.0; if (other <= front) { front = other; edge = texture2D(inkColor, there).rgb; } }
      else if (isSame && jump > 8.0 + 2.0 * reach) { crease = 1.0; }
    }
  }
  if (isEmpty && line == 0.0) { discard; }

  vec3 tone = here.rgb;
  if (plain > 0.5 && !isEmpty && here.a > 0.09 && here.a < 0.98) {
    vec2 slope = 0.3333 * vec2(
      slopeAlong(uv, vec2(1.0, 0.0), 2.0, here.a, depth) + slopeAlong(uv, vec2(1.0, 0.0), 4.0, here.a, depth) + slopeAlong(uv, vec2(1.0, 0.0), 6.0, here.a, depth),
      slopeAlong(uv, vec2(0.0, 1.0), 2.0, here.a, depth) + slopeAlong(uv, vec2(0.0, 1.0), 4.0, here.a, depth) + slopeAlong(uv, vec2(0.0, 1.0), 6.0, here.a, depth));
    // From the upper left and the front, as the sprites are.
    float light = dot(normalize(vec3(slope, 1.0)), normalize(vec3(-0.55, 0.8, 0.45)));
    tone *= light > 0.74 ? vec3(1.1, 1.09, 1.02) : light > 0.3 ? vec3(0.9, 0.9, 0.93) : vec3(0.62, 0.61, 0.74);
  }
  tone = mix(vec3(dot(tone, vec3(0.299, 0.587, 0.114))), tone, grade.x);
  tone = (tone - 0.5) * grade.y + 0.5;
  tone *= 1.0 - fold * crease;
  gl_FragColor = vec4(mix(clamp(tone, 0.0, 1.0), edge * tint, line), 1.0);
  // A line lies on the edge it goes around, a little before it: the ground at the foot must not cover it.
  gl_FragDepth = (line > 0.0 ? front - 3.0 * outline : depth) * depthUnit;
}`;

export interface SceneryInk {
  /** Draws what is on `SCENERY_INK_LAYER` that way; null stops. */
  setLook(look: SceneryLook | null): void;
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
  let target: RenderTargetTexture | null = null;

  const material = new ShaderMaterial("scenery-ink", scene, "sceneryInk", {
    attributes: ["position"],
    uniforms: [
      "inkScale",
      "inkOffset",
      "inkPixel",
      "inkTexels",
      "depthUnit",
      "outline",
      "tint",
      "fold",
      "plain",
      "grade",
    ],
    samplers: ["inkColor", "inkDepth"],
  });
  material.backFaceCulling = false;
  const sheet = CreatePlane("scenery-ink", { size: 1 }, scene);
  sheet.material = material;
  sheet.alwaysSelectAsActiveMesh = true;
  sheet.isPickable = false;
  sheet.setEnabled(false);

  const uniforms = { scale: [1, 1], offset: [0, 0], pixel: [0, 0], texels: 1, unit: 1 };
  material.onBindObservable.add(() => {
    const effect = material.getEffect();
    if (target === null || look === null) {
      return;
    }
    effect.setTexture("inkColor", target);
    effect.setDepthStencilTexture("inkDepth", target);
    effect.setFloat2("inkScale", uniforms.scale[0] ?? 1, uniforms.scale[1] ?? 1);
    effect.setFloat2("inkOffset", uniforms.offset[0] ?? 0, uniforms.offset[1] ?? 0);
    effect.setFloat2("inkPixel", uniforms.pixel[0] ?? 0, uniforms.pixel[1] ?? 0);
    effect.setFloat("inkTexels", uniforms.texels);
    effect.setFloat("depthUnit", uniforms.unit);
    effect.setFloat("outline", look.outline);
    effect.setFloat("tint", look.outlineTint);
    effect.setFloat("fold", look.fold);
    effect.setFloat("plain", look.isPlain ? 1 : 0);
    effect.setFloat2("grade", look.saturation, look.contrast);
  });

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
    target.renderListPredicate = (mesh) => mesh.layerMask === SCENERY_INK_LAYER;
    scene.customRenderTargets.push(target);
  }

  const right = Vector3.Right();
  const up = Vector3.Up();
  const observer = scene.onBeforeRenderObservable.add(() => {
    if (look === null) {
      return;
    }
    const [screenWidth, screenHeight] = [engine.getRenderWidth(), engine.getRenderHeight()];
    const viewWidth = (camera.orthoRight ?? 1) - (camera.orthoLeft ?? 0);
    const viewHeight = (camera.orthoTop ?? 1) - (camera.orthoBottom ?? 0);
    const screenPerPixel = screenHeight / viewHeight / BABYLON_SPRITE_PIXELS_PER_UNIT;
    // From afar a pixel of the screen holds more than one of a sprite: the grid would add nothing.
    const isGrid = look.isPixelated && screenPerPixel >= 1;
    const texelsPerUnit = isGrid ? BABYLON_SPRITE_PIXELS_PER_UNIT : screenHeight / viewHeight;
    const cover = (length: number): number => Math.ceil(length / GRID_STEP + 0.1) * GRID_STEP;
    const width = isGrid ? cover(viewWidth * texelsPerUnit) : screenWidth;
    const height = isGrid ? cover(viewHeight * texelsPerUnit) : screenHeight;
    targetOf(width, height);

    camera.getWorldMatrix();
    camera.getDirectionToRef(Vector3.Right(), right);
    camera.getDirectionToRef(Vector3.Up(), up);
    // The grid holds to the world: it does not crawl over the objects when the camera slides.
    const drift = (way: Vector3): number => {
      if (!isGrid) {
        return 0;
      }
      const at = Vector3.Dot(camera.position, way) * texelsPerUnit;
      return (Math.round(at) - at) / texelsPerUnit;
    };
    const [driftX, driftY] = [drift(right), drift(up)];
    inkCamera.position
      .copyFrom(camera.position)
      .addInPlace(right.scale(driftX))
      .addInPlace(up.scale(driftY));
    inkCamera.setTarget(inkCamera.position.add(Vector3.Cross(right, up).normalize()));
    inkCamera.minZ = camera.minZ;
    inkCamera.maxZ = camera.maxZ;
    const [inkWidth, inkHeight] = [width / texelsPerUnit, height / texelsPerUnit];
    inkCamera.orthoLeft = -inkWidth / 2;
    inkCamera.orthoRight = inkWidth / 2;
    inkCamera.orthoTop = inkHeight / 2;
    inkCamera.orthoBottom = -inkHeight / 2;

    const texels = texelsPerUnit / BABYLON_SPRITE_PIXELS_PER_UNIT;
    uniforms.scale = [viewWidth / inkWidth, viewHeight / inkHeight];
    uniforms.offset = [-driftX / inkWidth, -driftY / inkHeight];
    uniforms.texels = isGrid ? 1 : texels;
    // Never thinner than a pixel of the screen.
    uniforms.pixel = [Math.max(1, texels) / width, Math.max(1, texels) / height];
    uniforms.unit = 1 / BABYLON_SPRITE_PIXELS_PER_UNIT / (camera.maxZ - camera.minZ);
  });

  return {
    setLook(next) {
      look = next;
      sheet.setEnabled(next !== null);
      if (next === null) {
        drop();
      }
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
