import "@babylonjs/core/Shaders/postprocess.vertex";
import type { Camera } from "@babylonjs/core/Cameras/camera";
import { ShaderStore } from "@babylonjs/core/Engines/shaderStore";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { PostProcess } from "@babylonjs/core/PostProcesses/postProcess";
import type { LensLook } from "@pokemon-tactic/render-ports";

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
  gl_FragColor = vec4(sum / 16.0, 1.0);
}`;

ShaderStore.ShadersStore.lensBlurFragmentShader = `
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform vec2 way;
void main(void) {
  vec3 sum = texture2D(textureSampler, vUV).rgb * 0.227;
  sum += (texture2D(textureSampler, vUV + way * 1.385).rgb + texture2D(textureSampler, vUV - way * 1.385).rgb) * 0.316;
  sum += (texture2D(textureSampler, vUV + way * 3.231).rgb + texture2D(textureSampler, vUV - way * 3.231).rgb) * 0.07;
  gl_FragColor = vec4(sum, 1.0);
}`;

ShaderStore.ShadersStore.lensMixFragmentShader = `
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform sampler2D sharp;
uniform vec4 look;
void main(void) {
  vec3 soft = texture2D(textureSampler, vUV).rgb;
  vec3 tone = texture2D(sharp, vUV).rgb;
  float away = abs(vUV.y - 0.5) * 2.0;
  tone = mix(tone, soft, look.x * smoothstep(0.52, 1.0, away));
  tone += max(soft - 0.52, 0.0) * look.y;
  vec2 corner = (vUV - 0.5) * 2.0;
  tone *= 1.0 - look.z * smoothstep(0.5, 1.9, dot(corner, corner));
  float light = dot(tone, vec3(0.299, 0.587, 0.114));
  tone += (light - 0.45) * look.w * vec3(0.1, 0.035, -0.1);
  gl_FragColor = vec4(tone, 1.0);
}`;

/** The 2D-HD look, over the finished picture: blurred edges, glow, dark corners, warm lights. */
export function createLensLook(camera: Camera, look: LensLook): { dispose(): void } {
  const nearest = Texture.NEAREST_SAMPLINGMODE;
  const smooth = Texture.BILINEAR_SAMPLINGMODE;
  const copy = new PostProcess("lens-copy", "lensCopy", ["texel"], null, 1, camera, nearest);
  copy.onApply = (effect) => effect.setFloat2("texel", 1 / copy.width, 1 / copy.height);
  const across = new PostProcess("lens-across", "lensBlur", ["way"], null, 0.25, camera, smooth);
  across.onApply = (effect) => effect.setFloat2("way", 1 / across.width, 0);
  const down = new PostProcess("lens-down", "lensBlur", ["way"], null, 0.25, camera, smooth);
  down.onApply = (effect) => effect.setFloat2("way", 0, 1 / down.height);
  const mix = new PostProcess("lens-mix", "lensMix", ["look"], ["sharp"], 0.25, camera, smooth);
  mix.onApply = (effect) => {
    effect.setTextureFromPostProcess("sharp", copy);
    effect.setFloat4("look", look.blur, look.glow, look.corners, look.warmth);
  };
  return {
    dispose() {
      for (const pass of [copy, across, down, mix]) {
        pass.dispose(camera);
      }
    },
  };
}
