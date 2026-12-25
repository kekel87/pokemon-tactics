import { BattleEventType } from "../enums/battle-event-type";
import { EffectKind } from "../enums/effect-kind";
import type { PokemonType } from "../enums/pokemon-type";
import type { StatName } from "../enums/stat-name";
import type { Grid } from "../grid/Grid";
import { type BattleEvent, StatChangeOrigin } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { manhattanDistance } from "../utils/manhattan-distance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { abilityScaledStages } from "./ability-scaled-stages";
import { applyStatStage } from "./apply-stat-stage";
import { effectiveAbilityId } from "./effective-ability";
import { effectiveHeldItem } from "./effective-held-item";
import { ejectToSpawn } from "./forced-teleport";
import type { HeldItemHandlerRegistry } from "./held-item-handler-registry";
import { consumeHeldItem } from "./held-item-transfer";

/** Feuille Copieuse (mirror-herb) copies the foes within this Manhattan distance, as Saisie does. */
export const MIRROR_HERB_RADIUS = 3;

const STAGE_REWRITES: ReadonlySet<EffectKind> = new Set([
  EffectKind.ResetStatStages,
  EffectKind.CopyStatStages,
  EffectKind.InvertStatStages,
  EffectKind.SwapStatStages,
  EffectKind.TransferStatStages,
]);

/** Buée Noire, Permucœur, Renversement…: stages are rewritten, not raised or lowered (canon). */
export function rewritesStatStages(move: MoveDefinition): boolean {
  return move.effects.some((effect) => STAGE_REWRITES.has(effect.kind));
}

export interface StatChangeItemContext {
  state: BattleState;
  grid: Grid;
  itemRegistry: HeldItemHandlerRegistry | null;
  abilityRegistry: AbilityHandlerRegistry | null;
  typesOf: (pokemon: PokemonInstance) => PokemonType[];
  /** What an ejected holder is sent away from. */
  threat: Position;
}

function loweredIds(events: readonly BattleEvent[]): Set<string> {
  const ids = new Set<string>();
  for (const event of events) {
    if (
      event.type === BattleEventType.StatChanged &&
      event.stages < 0 &&
      event.origin !== StatChangeOrigin.GivenBack
    ) {
      ids.add(event.targetId);
    } else if (event.type === BattleEventType.EntryHazardTriggered && event.speedStages) {
      ids.add(event.pokemonId);
    }
  }
  return ids;
}

function consumed(holder: PokemonInstance, itemId: string, effects: BattleEvent[]): BattleEvent[] {
  consumeHeldItem(holder);
  return [
    {
      type: BattleEventType.HeldItemActivated,
      pokemonId: holder.id,
      itemId,
      targetIds: [holder.id],
    },
    ...effects,
    { type: BattleEventType.HeldItemConsumed, pokemonId: holder.id, itemId },
  ];
}

/** Every stage the foes near `holder` gained in `events`, summed by stat. */
function nearbyFoeRises(
  state: BattleState,
  holder: PokemonInstance,
  events: readonly BattleEvent[],
): Map<StatName, number> {
  const rises = new Map<StatName, number>();
  for (const event of events) {
    if (
      event.type !== BattleEventType.StatChanged ||
      event.stages <= 0 ||
      event.origin === StatChangeOrigin.Aura ||
      event.origin === StatChangeOrigin.GivenBack
    ) {
      continue;
    }
    const foe = state.pokemon.get(event.targetId);
    if (
      foe !== undefined &&
      foe.playerId !== holder.playerId &&
      manhattanDistance(foe.position, holder.position) <= MIRROR_HERB_RADIUS
    ) {
      rises.set(event.stat, (rises.get(event.stat) ?? 0) + event.stages);
    }
  }
  return rises;
}

/** Raise `holder` by what the foes nearby gained. No event when its stats are already maxed. */
function copyRises(
  holder: PokemonInstance,
  rises: ReadonlyMap<StatName, number>,
  abilityRegistry: AbilityHandlerRegistry | null,
): BattleEvent[] {
  return [...rises].flatMap(
    ([stat, stages]) =>
      applyStatStage(
        holder,
        stat,
        abilityScaledStages(abilityRegistry ?? undefined, holder, holder, stages),
      ).events,
  );
}

/**
 * What answers the stat changes of `events`, just resolved: Sac Fuite (eject-pack) sends its lowered
 * holder home, Opportuniste (opportunist) and Feuille Copieuse (mirror-herb) copy what the foes nearby
 * gained. An item that can do nothing (no free tile, stats already maxed) is kept. The reactions are
 * never fed back in: neither copy wakes another one (canon).
 */
export function statChangeItemReactions(
  context: StatChangeItemContext,
  events: readonly BattleEvent[],
): BattleEvent[] {
  const { state, itemRegistry, abilityRegistry } = context;
  const lowered = loweredIds(events);
  // Who stands near whom is read before anybody is sent home.
  const holders = [...state.pokemon.values()].flatMap((holder) => {
    const item = effectiveHeldItem(state, holder, itemRegistry);
    const isOpportunist = abilityRegistry?.getForPokemon(holder)?.copiesFoeStatRises === true;
    if (holder.currentHp <= 0 || (item === undefined && !isOpportunist)) {
      return [];
    }
    const rises =
      isOpportunist || item?.copiesFoeStatRises === true
        ? nearbyFoeRises(state, holder, events)
        : new Map<StatName, number>();
    return [{ holder, item, isOpportunist, rises }];
  });
  const reactions: BattleEvent[] = [];
  for (const { holder, item, isOpportunist, rises } of holders) {
    if (isOpportunist) {
      const raised = copyRises(holder, rises, abilityRegistry);
      const abilityId = effectiveAbilityId(holder);
      if (raised.length > 0 && abilityId !== undefined) {
        reactions.push(
          {
            type: BattleEventType.AbilityActivated,
            pokemonId: holder.id,
            abilityId,
            targetIds: [holder.id],
          },
          ...raised,
        );
      }
    }
    if (item?.ejectsHolderOnStatDrop === true && lowered.has(holder.id)) {
      const teleported = ejectToSpawn(
        state,
        context.grid,
        holder,
        context.typesOf(holder),
        context.threat,
      );
      if (teleported !== null) {
        reactions.push(...consumed(holder, item.id, [teleported]));
      }
    } else if (item?.copiesFoeStatRises === true) {
      const raised = copyRises(holder, rises, abilityRegistry);
      if (raised.length > 0) {
        reactions.push(...consumed(holder, item.id, raised));
      }
    }
  }
  return reactions;
}
