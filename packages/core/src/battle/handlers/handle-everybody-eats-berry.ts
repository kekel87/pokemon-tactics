import type { BattleEvent } from "../../types/battle-event";
import { eatHeldBerry } from "../eat-held-berry";
import type { EffectContext } from "../effect-handler-registry";
import { moveFailed } from "../move-failed";

/**
 * Thérémonie (teatime): its user and everybody it reaches eat their berry. The item is read raw:
 * neither Tension, Maladresse nor Zone Magique spoils the tea. Fails when nobody has a berry.
 */
export function handleEverybodyEatsBerry(context: EffectContext): BattleEvent[] {
  const { attacker, targets, state, itemRegistry } = context;
  const guests = [
    { eater: attacker, types: context.attackerTypes },
    ...targets.map((eater) => ({ eater, types: context.targetTypesMap.get(eater.id) ?? [] })),
  ];
  const events = guests.flatMap(({ eater, types }) => {
    const berry = eater.heldItemId === undefined ? undefined : itemRegistry?.get(eater.heldItemId);
    return berry?.isBerry === true ? eatHeldBerry(state, eater, types, berry) : [];
  });
  return events.length > 0 ? events : moveFailed(attacker.id, context.move);
}
