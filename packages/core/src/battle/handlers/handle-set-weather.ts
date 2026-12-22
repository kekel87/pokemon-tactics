import type { EffectKind } from "../../enums/effect-kind";
import type { BattleEvent } from "../../types/battle-event";
import type { Effect } from "../../types/effect";
import type { EffectContext } from "../effect-handler-registry";
import { summonWeather } from "../summon-weather";
import { WEATHER_DEFAULT_DURATION } from "../weather-system";

export function handleSetWeather(context: EffectContext): BattleEvent[] {
  const effect = context.effect as Extract<Effect, { kind: typeof EffectKind.SetWeather }>;
  return summonWeather(context.state, {
    setter: context.attacker,
    weather: effect.weather,
    baseTurns: effect.turns ?? WEATHER_DEFAULT_DURATION,
  });
}
