import {
  type AtlasFrame,
  getResolvedAtlas,
  hasSprite,
  loadSprites,
} from "@pokemon-tactic/view-core";
import { loadImage } from "./load-world-map-atlas";

/** Les animations de repos essayées dans l'ordre, face au joueur. */
const RESTING = ["Idle", "FlyingIdle", "Hover", "Walk"] as const;

/** En vol, vers la droite. */
const FLYING = ["Hover", "Walk", "Idle"] as const;
/** Ceux dont la marche est debout : l'animation où ils ont les ailes ouvertes. */
const FLYING_POSE: Readonly<Record<string, string>> = {
  dragonite: "Special0",
  charizard: "Charge",
};

export interface SpriteAnimation {
  readonly name: string;
  readonly frames: readonly AtlasFrame[];
}

/** La première des animations que l'espèce a dans cette direction, ses images dans l'ordre. */
function firstAnimation(
  frames: Readonly<Record<string, AtlasFrame>>,
  names: readonly string[],
  direction: "South" | "East",
): SpriteAnimation {
  const name = names.find((each) => frames[`${each}-${direction}-0`] !== undefined) ?? "Idle";
  const found: AtlasFrame[] = [];
  for (
    let frame = frames[`${name}-${direction}-0`];
    frame !== undefined;
    frame = frames[`${name}-${direction}-${found.length}`]
  ) {
    found.push(frame);
  }
  return { name, frames: found };
}

/** Les images de repos d'une espèce, de face. */
export const restingAnimation = (frames: Readonly<Record<string, AtlasFrame>>): SpriteAnimation =>
  firstAnimation(frames, RESTING, "South");

export function flyingAnimation(
  frames: Readonly<Record<string, AtlasFrame>>,
  species: string,
): SpriteAnimation {
  const pose = FLYING_POSE[species];
  return firstAnimation(frames, pose === undefined ? FLYING : [pose, ...FLYING], "East");
}

/**
 * Le sprite de combat de chaque espèce, au repos et de face, sur fond transparent (la silhouette
 * de l'évolution en a besoin : les portraits ont un fond). Les images partagent un même cadre,
 * pieds alignés, pour garder la même échelle d'une forme à l'autre. `null` si une espèce manque ou si
 * son fichier de génération ne vient pas : l'évolution se joue alors sur les portraits.
 */
export async function pokemonStills(species: readonly string[]): Promise<string[] | null> {
  if (!species.every(hasSprite)) {
    return null;
  }
  try {
    await loadSprites(species);
  } catch (error) {
    // biome-ignore lint/suspicious/noConsole: seule trace d'un téléchargement raté, la scène continue sans
    console.warn("evolution sprites failed to load", error);
    return null;
  }
  const sources = await Promise.all(
    species.map(async (id) => {
      const atlas = getResolvedAtlas(id);
      const frame = restingAnimation(atlas.atlasJson.frames).frames[0]?.frame;
      return frame === undefined ? null : { image: await loadImage(atlas.atlasBlobUrl), frame };
    }),
  );
  if (sources.some((source) => source === null)) {
    return null;
  }
  const frames = sources.filter((source) => source !== null);
  const width = Math.max(...frames.map((source) => source.frame.w));
  const height = Math.max(...frames.map((source) => source.frame.h));
  return frames.map(({ image, frame }) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    // Relu aussitôt : gardé hors de la carte graphique, il n'attend pas qu'elle ait fini l'écran.
    canvas
      .getContext("2d", { willReadFrequently: true })
      ?.drawImage(
        image,
        frame.x,
        frame.y,
        frame.w,
        frame.h,
        Math.floor((width - frame.w) / 2),
        height - frame.h,
        frame.w,
        frame.h,
      );
    return canvas.toDataURL("image/png");
  });
}
