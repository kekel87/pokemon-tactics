import {
  type AtlasFrame,
  getResolvedAtlas,
  hasSprite,
  loadSprites,
} from "@pokemon-tactic/view-core";
import { loadImage } from "./load-world-map-atlas";

/** Les animations de repos essayées dans l'ordre, face au joueur. */
const RESTING = ["Idle", "FlyingIdle", "Hover", "Walk"] as const;

/** Les images de repos d'une espèce, de face, dans l'ordre, et le nom de leur animation. */
export function restingAnimation(frames: Readonly<Record<string, AtlasFrame>>): {
  readonly name: string;
  readonly frames: readonly AtlasFrame[];
} {
  const name = RESTING.find((animation) => frames[`${animation}-South-0`] !== undefined) ?? "Idle";
  return { name, frames: animationFrames(frames, name, "South") };
}

/** Les images d'une animation dans une direction, dans l'ordre ; vide si l'atlas ne l'a pas. */
export function animationFrames(
  frames: Readonly<Record<string, AtlasFrame>>,
  name: string,
  facing: string,
): AtlasFrame[] {
  const sequence: AtlasFrame[] = [];
  for (
    let frame = frames[`${name}-${facing}-0`];
    frame !== undefined;
    frame = frames[`${name}-${facing}-${sequence.length}`]
  ) {
    sequence.push(frame);
  }
  return sequence;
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
    canvas
      .getContext("2d")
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
