import {
  WORLD_MAP_DAY_BLEND_SHARE,
  WORLD_MAP_DAY_PHASE_SECONDS,
  WORLD_MAP_DAY_TINTS,
} from "./constants";

/** La lumière à un instant : teinte multipliée, et part de nuit (0 le jour, 1 en pleine nuit). */
export interface WorldMapDaylight {
  readonly tint: readonly [number, number, number];
  readonly night: number;
}

/** Jour, soir, nuit : `WORLD_MAP_DAY_PHASE_SECONDS` chacun, la fin de chaque phase fondue dans la suivante. */
export function worldMapDaylight(time: number): WorldMapDaylight {
  const phases = WORLD_MAP_DAY_TINTS.length;
  const position = (time / WORLD_MAP_DAY_PHASE_SECONDS) % phases;
  const from = Math.floor(position);
  const to = (from + 1) % phases;
  const within = position - from;
  const start = 1 - WORLD_MAP_DAY_BLEND_SHARE;
  const blend = within < start ? 0 : (within - start) / WORLD_MAP_DAY_BLEND_SHARE;
  const fromTint = WORLD_MAP_DAY_TINTS[from] ?? [255, 255, 255];
  const toTint = WORLD_MAP_DAY_TINTS[to] ?? [255, 255, 255];
  const mix = (channel: 0 | 1 | 2): number =>
    Math.round(fromTint[channel] + (toTint[channel] - fromTint[channel]) * blend);
  const nightIndex = phases - 1;
  const night = (from === nightIndex ? 1 - blend : 0) + (to === nightIndex ? blend : 0);
  return { tint: [mix(0), mix(1), mix(2)], night };
}
