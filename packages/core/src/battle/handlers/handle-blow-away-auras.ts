import { BattleEventType } from "../../enums/battle-event-type";
import type { EffectKind } from "../../enums/effect-kind";
import type { BattleEvent } from "../../types/battle-event";
import type { Effect } from "../../types/effect";
import { auraCastersNear, removeAurasOfCaster } from "../aura-system";
import type { EffectContext } from "../effect-handler-registry";
import { removeFieldTerrainsAt } from "../field-terrain-system";

/**
 * Anti-Brume (defog): Protection, Mur Lumière, Voile Aurore, Rune Protect and Brume fall from the foes
 * within `radius` of the user, and so do the field terrains it stands on.
 */
export function handleBlowAwayAuras({
  attacker,
  effect,
  move,
  state,
}: EffectContext): BattleEvent[] {
  const { radius } = effect as Extract<Effect, { kind: typeof EffectKind.BlowAwayAuras }>;
  const broken = auraCastersNear(state, attacker, radius).flatMap((casterId) =>
    removeAurasOfCaster(state, casterId).map(({ kind }) => ({
      type: BattleEventType.AuraBroken,
      casterId,
      kind,
      breakerId: attacker.id,
      breakerMoveId: move.id,
    })),
  );
  const cleared = removeFieldTerrainsAt(state, attacker.position).map(({ casterId, kind }) => ({
    type: BattleEventType.FieldTerrainExpired,
    casterId,
    kind,
  }));
  return [...broken, ...cleared];
}
