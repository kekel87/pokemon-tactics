import type { DaylightLook } from "@pokemon-tactic/render-ports";

/** The middle of the board, then half its size, in the world (x, z). */
export type BoardGround = readonly [number, number, number, number];

/** In tiles past the edge of the board: where the haze starts, and where it hides everything. */
const HAZE_START = 0.5;
const HAZE_END = 11;

/** Needs the uniforms `hazeBoard` (`BoardGround`) and `haze` (`hazeOf`). `hazeAt`: how much of the haze lies over a point of the world. */
export const HAZE_FUNCTION = `
  float hazeAt(vec3 place) {
    vec2 past = max(abs(place.xz - hazeBoard.xy) - hazeBoard.zw, 0.0);
    return haze.a * smoothstep(${HAZE_START.toFixed(1)}, ${HAZE_END.toFixed(1)}, length(past));
  }`;

export function hazeOf(look: DaylightLook | null): readonly [number, number, number, number] {
  return look?.haze === undefined ? [0, 0, 0, 0] : [...look.haze, 1];
}

export function withoutHaze({ haze: _haze, ...look }: DaylightLook): DaylightLook {
  return look;
}
