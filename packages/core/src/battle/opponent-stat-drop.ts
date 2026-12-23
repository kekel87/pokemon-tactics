import { BattleEventType } from "../enums/battle-event-type";
import { PokemonType } from "../enums/pokemon-type";
import type { StatName } from "../enums/stat-name";
import type { BlockResult } from "../types/ability-definition";
import type { BattleEvent } from "../types/battle-event";
import { ProtectionReason } from "../types/battle-event";
import type { OpponentStatDrop } from "../types/opponent-stat-drop";
import { abilityScaledStages } from "./ability-scaled-stages";
import { resolveDefensiveAbility } from "./ability-suppression";
import { applyStatStage } from "./apply-stat-stage";
import { isProtectedFromStatDecrease } from "./aura-system";
import { effectiveHeldItem } from "./effective-held-item";
import { veilHolderCovering } from "./veil-system";

/**
 * Whether a stat drop inflicted by an opponent is stopped before it lands, in canon order: the
 * target's ability (Corps Sain, Hyper Cutter, Regard Vif… — Brise Moule on the source ignores the
 * breakable ones), then its held item (Talisman Sain), then a Brume aura. Shared by stat-lowering
 * moves and Intimidation (plan 227), which used to bypass all three.
 */
export function resolveOpponentStatDropBlock(drop: OpponentStatDrop): BlockResult {
  const abilityBlock = resolveDefensiveAbility(
    drop.abilityRegistry,
    drop.target,
    drop.source,
    drop.move,
  )?.onStatChangeBlocked?.({
    self: drop.target,
    stat: drop.stat,
    stages: drop.stages,
    source: drop.source,
    ...(drop.isBounced === true ? {} : { bounceBack: () => bounceBack(drop) }),
  });
  if (abilityBlock?.blocked) {
    return abilityBlock;
  }

  // Flora-Voile (flower-veil): a holder within r2 shields the Grass-type Pokémon of its side.
  if (drop.targetTypes.includes(PokemonType.Grass)) {
    const veil = veilHolderCovering(drop.state, drop.target, "flower-veil", drop.source, drop.move);
    if (veil !== undefined) {
      return {
        blocked: true,
        events: [
          {
            type: BattleEventType.AbilityActivated,
            pokemonId: veil.id,
            abilityId: "flower-veil",
            targetIds: [drop.target.id],
          },
        ],
      };
    }
  }

  const itemBlock = effectiveHeldItem(
    drop.state,
    drop.target,
    drop.itemRegistry,
  )?.onStatChangeBlocked?.({
    self: drop.target,
    stat: drop.stat,
    stages: drop.stages,
    source: drop.source,
  });
  if (itemBlock?.blocked) {
    return itemBlock;
  }

  const mistProtection = isProtectedFromStatDecrease(drop.state, drop.source, drop.target);
  if (mistProtection.protected) {
    return {
      blocked: true,
      events: [
        {
          type: BattleEventType.StatChangeBlocked,
          pokemonId: drop.target.id,
          stat: drop.stat,
          reason: ProtectionReason.Mist,
          protectingCasterId: mistProtection.casterId,
        },
      ],
    };
  }

  return { blocked: false, events: [] };
}

/** Armure Miroir: the drop returns to its source, which answers it like any other. */
function bounceBack(drop: OpponentStatDrop): BattleEvent[] {
  return applyOpponentStatDrop({
    ...drop,
    target: drop.source,
    targetTypes: drop.sourceTypes,
    source: drop.target,
    sourceTypes: drop.targetTypes,
    isBounced: true,
  }).events;
}

/** Acharné / Battant (defiant / competitive): retaliation once an opponent's drop has landed. */
export function notifyOpponentStatLowered(drop: OpponentStatDrop): BattleEvent[] {
  // Acharné / Battant answer a foe only: an ally's Effilochage does not wake them (Showdown).
  if (drop.source.playerId === drop.target.playerId) {
    return [];
  }
  return (
    drop.abilityRegistry?.getForPokemon(drop.target)?.onAfterStatLowered?.({
      self: drop.target,
      stat: drop.stat,
      stages: drop.stages,
      source: drop.source,
    }) ?? []
  );
}

/**
 * The whole opponent stat drop when nothing sits between the block and the write — Intimidation
 * (plan 227): blockers, then `applyStatStage`, then Acharné / Battant. Stat-lowering moves keep
 * their own sequence because Clone checks in the middle; both share the two steps above.
 * Contestation turns the drop into a boost, which nothing blocks and nothing avenges.
 */
export function applyOpponentStatDrop(drop: OpponentStatDrop): {
  events: BattleEvent[];
  actualChange: number;
  /** The target's own stat boosts woken by the drop (Acharné / Battant), for an aura to undo. */
  retaliation: { stat: StatName; stages: number }[];
} {
  const stages = abilityScaledStages(
    drop.abilityRegistry,
    drop.target,
    drop.source,
    drop.stages,
    drop.move,
  );
  const block =
    stages < 0 ? resolveOpponentStatDropBlock({ ...drop, stages }) : { blocked: false, events: [] };
  if (block.blocked) {
    return { events: block.events, actualChange: 0, retaliation: [] };
  }
  const { events, actualChange } = applyStatStage(drop.target, drop.stat, stages);
  const retaliation: { stat: StatName; stages: number }[] = [];
  if (actualChange < 0) {
    for (const event of notifyOpponentStatLowered({ ...drop, stages: actualChange })) {
      events.push(event);
      if (event.type === BattleEventType.StatChanged && event.targetId === drop.target.id) {
        retaliation.push({ stat: event.stat, stages: event.stages });
      }
    }
  }
  return { events, actualChange, retaliation };
}
