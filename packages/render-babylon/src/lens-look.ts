import "@babylonjs/core/Shaders/postprocess.vertex";
import { Camera } from "@babylonjs/core/Cameras/camera";
import { TargetCamera } from "@babylonjs/core/Cameras/targetCamera";
import { ShaderStore } from "@babylonjs/core/Engines/shaderStore";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { PostProcess } from "@babylonjs/core/PostProcesses/postProcess";
import type { Scene } from "@babylonjs/core/scene";
import type { LensLook } from "@pokemon-tactic/render-ports";
import { BABYLON_HUD_RENDERING_GROUP } from "./babylon-constants.js";
import { VISIBLE_LAYERS } from "./scenery-ink.js";

/** Out of what a camera sees by default, as the ink's: only the camera of the signs draws it. */
const SIGNS_LAYER = 0x20000000;

ShaderStore.ShadersStore.lensCopyFragmentShader = `
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform vec2 texel;
/** The mean of a block: one pixel kept out of sixteen would flicker as the camera slides. */
void main(void) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 16; i++) {
    vec2 place = vec2(mod(float(i), 4.0), floor(float(i) / 4.0)) - 1.5;
    sum += texture2D(textureSampler, vUV + place * texel).rgb;
  }
  sum /= 16.0;
  // What shines is kept in the alpha channel, and spread with the rest.
  float peak = max(sum.r, max(sum.g, sum.b));
  gl_FragColor = vec4(sum, smoothstep(0.72, 1.0, peak));
}`;

ShaderStore.ShadersStore.lensBlurFragmentShader = `
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform vec2 way;
vec4 at(float step) {
  vec4 one = texture2D(textureSampler, vUV + way * step);
  return one;
}
void main(void) {
  gl_FragColor = at(0.0) * 0.227 + (at(1.385) + at(-1.385)) * 0.316 + (at(3.231) + at(-3.231)) * 0.07;
}`;

ShaderStore.ShadersStore.lensMixFragmentShader = `
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform sampler2D sharp;
uniform vec3 look;
void main(void) {
  vec4 soft = texture2D(textureSampler, vUV);
  vec3 tone = texture2D(sharp, vUV).rgb;
  float away = abs(vUV.y - 0.5) * 2.0;
  tone = mix(tone, soft.rgb, look.x * smoothstep(0.5, 1.0, away));
  tone += soft.rgb * soft.a * look.y * (1.0 - tone);
  vec2 corner = (vUV - 0.5) * 2.0;
  tone *= 1.0 - look.z * smoothstep(0.5, 1.9, dot(corner, corner));
  gl_FragColor = vec4(tone, 1.0);
}`;

/**
 * The lens over the board: blurred edges, glow, dark corners. The signs (life bars, compass, cursor)
 * are drawn after it by a camera of their own, sharp and at full light.
 */
export function createLensLook(scene: Scene, camera: Camera, look: LensLook): { dispose(): void } {
  const signsCamera = new TargetCamera("signs", Vector3.Zero(), scene, false);
  signsCamera.mode = Camera.ORTHOGRAPHIC_CAMERA;
  signsCamera.layerMask = SIGNS_LAYER;
  const previousCameras = scene.activeCameras;
  scene.activeCameras = [camera, signsCamera];
  const observer = scene.onBeforeRenderObservable.add(() => {
    signsCamera.position.copyFrom(camera.position);
    signsCamera.setTarget(camera.position.add(camera.getDirection(Vector3.Forward())));
    signsCamera.minZ = camera.minZ;
    signsCamera.maxZ = camera.maxZ;
    signsCamera.orthoLeft = camera.orthoLeft;
    signsCamera.orthoRight = camera.orthoRight;
    signsCamera.orthoTop = camera.orthoTop;
    signsCamera.orthoBottom = camera.orthoBottom;
    for (const mesh of scene.meshes) {
      if (mesh.renderingGroupId === BABYLON_HUD_RENDERING_GROUP) {
        mesh.layerMask = SIGNS_LAYER;
      }
    }
  });

  const nearest = Texture.NEAREST_SAMPLINGMODE;
  const smooth = Texture.BILINEAR_SAMPLINGMODE;
  const copy = new PostProcess("lens-copy", "lensCopy", ["texel"], null, 1, camera, nearest);
  copy.samples = 4;
  copy.onApply = (effect) => effect.setFloat2("texel", 1 / copy.width, 1 / copy.height);
  const passes = [copy];
  // Two rounds, the second wider: one alone leaves the grain of the pixels in the blur.
  for (const reach of [1, 2.2]) {
    const across = new PostProcess("lens-across", "lensBlur", ["way"], null, 0.25, camera, smooth);
    across.onApply = (effect) => effect.setFloat2("way", reach / across.width, 0);
    const down = new PostProcess("lens-down", "lensBlur", ["way"], null, 0.25, camera, smooth);
    down.onApply = (effect) => effect.setFloat2("way", 0, reach / down.height);
    passes.push(across, down);
  }
  const mix = new PostProcess("lens-mix", "lensMix", ["look"], ["sharp"], 0.25, camera, smooth);
  mix.onApply = (effect) => {
    effect.setTextureFromPostProcess("sharp", copy);
    effect.setFloat3("look", look.blur, look.glow, look.corners);
  };
  passes.push(mix);

  return {
    dispose() {
      scene.onBeforeRenderObservable.remove(observer);
      scene.activeCameras = previousCameras;
      scene.activeCamera = camera;
      for (const mesh of scene.meshes) {
        if (mesh.layerMask === SIGNS_LAYER) {
          mesh.layerMask = VISIBLE_LAYERS;
        }
      }
      for (const pass of passes) {
        pass.dispose(camera);
      }
      signsCamera.dispose();
    },
  };
}
