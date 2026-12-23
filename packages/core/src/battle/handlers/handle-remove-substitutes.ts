import { BattleEventType } from "../../enums/battle-event-type";
import type { EffectKind } from "../../enums/effect-kind";
import type { BattleEvent } from "../../types/battle-event";
import type { Effect } from "../../types/effect";
import { manhattanDistance } from "../../utils/manhattan-distance";
import type { EffectContext } from "../effect-handler-registry";
import { hasSubstitute } from "../substitute-system";

/** Grand Nettoyage (tidy-up): every Clone within `radius` goes, on both sides, its user's included. */
export function handleRemoveSubstitutes(context: EffectContext): BattleEvent[] {
  const { attacker, move, state } = context;
  const { radius } = context.effect as Extract<
    Effect,
    { kind: typeof EffectKind.RemoveSubstitutes }
  >;
  const events: BattleEvent[] = [];
  for (const pokemon of state.pokemon.values()) {
    if (
      pokemon.currentHp > 0 &&
      hasSubstitute(pokemon) &&
      manhattanDistance(pokemon.position, attacker.position) <= radius
    ) {
      pokemon.substituteHp = undefined;
      events.push({
        type: BattleEventType.SubstituteBroken,
        pokemonId: pokemon.id,
        breakerId: attacker.id,
        breakerMoveId: move.id,
      });
    }
  }
  return events;
}
