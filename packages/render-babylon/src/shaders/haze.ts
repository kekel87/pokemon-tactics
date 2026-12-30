import type { DaylightLook } from "@pokemon-tactic/render-ports";

/** The middle of the board, then half its size, in the world (x, z). */
export type BoardGround = readonly [number, number, number, number];

/** In tiles past the edge of the board: where the haze starts, and where it is at its thickest. */
const HAZE_START = 1.5;
const HAZE_END = 13;
/** Share of the scenery it hides there: a town must stay a town. */
const HAZE_THICKNESS = 0.55;

type Tint = NonNullable<DaylightLook["haze"]>;

/** Maps with no sky over them: smoke in the volcano, the dark in the cave, by day as by night. */
const HAZE_WITHOUT_SKY: Readonly<Record<string, Tint>> = {
  "volcan-actif": [0.17, 0.1, 0.1],
  "grotte-miroitante": [0.08, 0.09, 0.17],
};

/** Needs the uniforms `hazeBoard` (`BoardGround`) and `haze` (`hazeOf`). `hazeAt`: how much of the haze lies over a point of the world. */
export const HAZE_FUNCTION = `
  float hazeAt(vec3 place) {
    vec2 past = max(abs(place.xz - hazeBoard.xy) - hazeBoard.zw, 0.0);
    return haze.a * smoothstep(${HAZE_START.toFixed(1)}, ${HAZE_END.toFixed(1)}, length(past));
  }`;

export function hazeOf(look: DaylightLook | null): readonly [number, number, number, number] {
  return look?.haze === undefined ? [0, 0, 0, 0] : [...look.haze, HAZE_THICKNESS];
}

export function withHazeOf(mapId: string, look: DaylightLook): DaylightLook {
  const haze = HAZE_WITHOUT_SKY[mapId];
  return look.haze === undefined || haze === undefined ? look : { ...look, haze };
}

export function withoutHaze({ haze: _haze, ...look }: DaylightLook): DaylightLook {
  return look;
}
