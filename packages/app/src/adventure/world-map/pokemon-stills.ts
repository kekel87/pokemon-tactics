import { type AtlasFrame, getResolvedAtlas, hasSprite } from "@pokemon-tactic/view-core";

/** Les animations de repos essayées dans l'ordre, face au joueur. */
const RESTING = ["Idle", "FlyingIdle", "Hover", "Walk"] as const;

function firstRestingFrame(frames: Readonly<Record<string, AtlasFrame>>): AtlasFrame | undefined {
  for (const animation of RESTING) {
    const frame = frames[`${animation}-South-0`];
    if (frame !== undefined) {
      return frame;
    }
  }
  return undefined;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Image not loaded: ${url}`));
    image.src = url;
  });
}

/**
 * Le sprite de combat de chaque espèce, au repos et de face, sur fond transparent (la silhouette
 * de l'évolution en a besoin : les portraits ont un fond). Les images partagent un même cadre,
 * pieds alignés, pour garder la même échelle d'une forme à l'autre. `null` si une espèce manque.
 */
export async function pokemonStills(species: readonly string[]): Promise<string[] | null> {
  if (!species.every(hasSprite)) {
    return null;
  }
  const sources = await Promise.all(
    species.map(async (id) => {
      const atlas = getResolvedAtlas(id);
      const frame = firstRestingFrame(atlas.atlasJson.frames)?.frame;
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
