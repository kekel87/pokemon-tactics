import { BattleEventType } from "../../enums/battle-event-type";
import type { EffectKind } from "../../enums/effect-kind";
import type { BattleEvent } from "../../types/battle-event";
import type { Effect } from "../../types/effect";
import type { EffectContext } from "../effect-handler-registry";
import { activeHeldItemId } from "../field-global-system";
import { isHealBlocked } from "../heal-block-system";
import { effectiveWeather, weatherOfMoves, weatherUnder } from "../weather-system";

export function handleHealSelf(context: EffectContext): BattleEvent[] {
  const effect = context.effect as Extract<Effect, { kind: typeof EffectKind.HealSelf }>;
  const pokemon = context.attacker;

  if (isHealBlocked(pokemon)) {
    return [{ type: BattleEventType.HealPrevented, pokemonId: pokemon.id }];
  }

  let percent = effect.percent;
  if (effect.percentInWeather !== undefined) {
    const moveWeather = weatherOfMoves(
      context.abilityRegistry?.getForPokemon(pokemon),
      effectiveWeather(context.state, (target) => {
        if (target.currentHp <= 0) {
          return false;
        }
        const handler = context.abilityRegistry?.getForPokemon(target);
        return handler?.suppressesWeatherEffects === true;
      }),
    );
    const feltWeather = weatherUnder(activeHeldItemId(context.state, pokemon), moveWeather);
    percent = effect.percentInWeather[feltWeather] ?? effect.percent;
  }

  const healed = Math.min(pokemon.maxHp - pokemon.currentHp, Math.floor(pokemon.maxHp * percent));
  if (healed <= 0) {
    return [];
  }
  pokemon.currentHp += healed;
  return [{ type: BattleEventType.HpRestored, pokemonId: pokemon.id, amount: healed }];
}
