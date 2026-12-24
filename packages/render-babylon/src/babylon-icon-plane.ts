import { Constants } from "@babylonjs/core/Engines/constants";
import { Material } from "@babylonjs/core/Materials/material";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { MeshBuilder } from "@babylonjs/core/Meshes/meshBuilder";
import type { Scene } from "@babylonjs/core/scene";

export interface IconPlane {
  readonly mesh: Mesh;
  readonly material: StandardMaterial;
  /** L'image : la ball la fait tourner sur elle-même (`wAng`). */
  readonly texture: Texture;
  dispose(): void;
}

/**
 * Une icône carrée (objet de l'Aventure, plan 255) sur un plan face à la caméra, dans le groupe du
 * HUD : même matériau que les textes flottants, échantillonnage au plus proche pour le pixel art.
 */
export function createIconPlane(
  scene: Scene,
  options: { url: string; worldSize: number; renderingGroupId: number },
): IconPlane {
  const texture = new Texture(options.url, scene, {
    noMipmap: true,
    samplingMode: Constants.TEXTURE_NEAREST_SAMPLINGMODE,
  });
  texture.hasAlpha = true;
  const material = new StandardMaterial("hud_icon_mat", scene);
  material.diffuseTexture = texture;
  material.emissiveColor = new Color3(1, 1, 1);
  material.disableLighting = true;
  material.useAlphaFromDiffuseTexture = true;
  material.backFaceCulling = false;
  material.transparencyMode = Material.MATERIAL_ALPHABLEND;
  material.disableDepthWrite = true;
  const mesh = MeshBuilder.CreatePlane("hud_icon_plane", { size: options.worldSize }, scene);
  mesh.material = material;
  mesh.isPickable = false;
  mesh.renderingGroupId = options.renderingGroupId;
  mesh.billboardMode = Mesh.BILLBOARDMODE_ALL;
  return {
    mesh,
    material,
    texture,
    dispose: () => {
      material.dispose();
      texture.dispose();
      mesh.dispose();
    },
  };
}
