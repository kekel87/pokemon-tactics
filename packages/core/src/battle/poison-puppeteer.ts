import { BattleEventType } from "../enums/battle-event-type";
import { EffectKind } from "../enums/effect-kind";
import { StatusType } from "../enums/status-type";
import type { BattleEvent } from "../types/battle-event";
import type { EffectContext } from "./effect-handler-registry";
import { effectiveAbilityId } from "./effective-ability";
import { inflictAbilityStatus } from "./inflict-ability-status";

/** Emprise Toxique (poison-puppeteer): whoever the holder's move has just poisoned is confused too. */
export function puppeteerConfusions(
  context: EffectContext,
  events: readonly BattleEvent[],
): BattleEvent[] {
  const { attacker, effect, state } = context;
  if (effect.kind !== EffectKind.Status || effectiveAbilityId(attacker) !== "poison-puppeteer") {
    return [];
  }
  return events.flatMap((event) => {
    const isPoisoned =
      event.type === BattleEventType.StatusApplied &&
      (event.status === StatusType.Poisoned || event.status === StatusType.BadlyPoisoned);
    const target = isPoisoned ? state.pokemon.get(event.targetId) : undefined;
    if (target === undefined || target.id === attacker.id) {
      return [];
    }
    const confusion = inflictAbilityStatus({
      state,
      source: attacker,
      sourceTypes: context.attackerTypes,
      target,
      targetTypes: context.targetTypesMap.get(target.id) ?? [],
      status: StatusType.Confused,
      random: context.random,
      abilityRegistry: context.abilityRegistry,
      statusRules: context.statusRules,
    });
    return confusion.length === 0
      ? []
      : [
          {
            type: BattleEventType.AbilityActivated,
            pokemonId: attacker.id,
            abilityId: "poison-puppeteer",
            targetIds: [target.id],
          },
          ...confusion,
        ];
  });
}
