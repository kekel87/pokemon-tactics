import { BattleEventType } from "../enums/battle-event-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { type BattleEvent, StatChangeOrigin } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { manhattanDistance } from "../utils/manhattan-distance";
import { applyStatStage } from "./apply-stat-stage";
import { effectiveAbilityId } from "./effective-ability";
import { withStatOrigin } from "./stat-change-origin";
import { clampStages } from "./stat-modifier";

function chebyshevDistance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

/**
 * True when the aura source no longer carries the ability that produced this position-linked status
 * (ability-manip family, plan 153: Suc Digestif suppresses it, Soucigraine/Échange replaces it).
 * Used only for the ability-driven Intimidation aura (`intimidate`); move-sourced volatiles
 * (Attirance/Infatuation, Barrage/Regard Noir traps) are left alone — they have no backing ability.
 */
function sourceLostAbility(sourceId: string, abilityId: string, state: BattleState): boolean {
  const source = state.pokemon.get(sourceId);
  if (!source) {
    return true;
  }
  return effectiveAbilityId(source) !== abilityId;
}

function isSourceGone(sourceId: string, state: BattleState): boolean {
  const source = state.pokemon.get(sourceId);
  return !source || source.currentHp <= 0;
}

function isSourceNoLongerAdjacent(
  pokemon: PokemonInstance,
  sourceId: string,
  state: BattleState,
): boolean {
  const source = state.pokemon.get(sourceId);
  if (!source || source.currentHp <= 0) {
    return true;
  }
  return chebyshevDistance(pokemon.position, source.position) > 1;
}

/** Beside it unless the trap reaches further (Myria-Vagues), then in steps like every other radius. */
function isSourceTooFar(
  pokemon: PokemonInstance,
  sourceId: string,
  linkRadius: number | undefined,
  state: BattleState,
): boolean {
  const source = state.pokemon.get(sourceId);
  if (linkRadius === undefined || source === undefined) {
    return isSourceNoLongerAdjacent(pokemon, sourceId, state);
  }
  return manhattanDistance(pokemon.position, source.position) > linkRadius;
}

function processIntimidated(pokemon: PokemonInstance, state: BattleState): BattleEvent[] {
  const events: BattleEvent[] = [];

  for (let i = pokemon.volatileStatuses.length - 1; i >= 0; i--) {
    const status = pokemon.volatileStatuses[i];
    if (!status || status.type !== StatusType.Intimidated || !status.sourceId) {
      continue;
    }

    if (
      !isSourceNoLongerAdjacent(pokemon, status.sourceId, state) &&
      !sourceLostAbility(status.sourceId, "intimidate", state)
    ) {
      continue;
    }

    pokemon.volatileStatuses.splice(i, 1);

    // Raw write: giving the stages back isn't a fresh boost.
    const currentStage = pokemon.statStages[StatName.Attack];
    const givenBack = clampStages(currentStage, -(status.appliedStages ?? 0)) - currentStage;
    if (givenBack !== 0) {
      pokemon.statStages[StatName.Attack] = currentStage + givenBack;
      events.push({
        type: BattleEventType.StatChanged,
        targetId: pokemon.id,
        stat: StatName.Attack,
        stages: givenBack,
        origin: StatChangeOrigin.GivenBack,
      });
    }
    // Acharné / Battant leave with the aura that woke them (plan 227).
    for (const { stat, stages } of status.retaliation ?? []) {
      const { events: undone } = applyStatStage(pokemon, stat, -stages);
      events.push(...undone.map((event) => withStatOrigin(event, StatChangeOrigin.GivenBack)));
    }
  }

  return events;
}

function processInfatuated(pokemon: PokemonInstance, state: BattleState): BattleEvent[] {
  const events: BattleEvent[] = [];

  for (let i = pokemon.volatileStatuses.length - 1; i >= 0; i--) {
    const status = pokemon.volatileStatuses[i];
    if (!status || status.type !== StatusType.Infatuated || !status.sourceId) {
      continue;
    }

    if (!isSourceNoLongerAdjacent(pokemon, status.sourceId, state)) {
      continue;
    }

    pokemon.volatileStatuses.splice(i, 1);
    events.push({
      type: BattleEventType.StatusRemoved,
      targetId: pokemon.id,
      status: StatusType.Infatuated,
    });
  }

  return events;
}

function processPositionLinkedTrapped(pokemon: PokemonInstance, state: BattleState): BattleEvent[] {
  const events: BattleEvent[] = [];

  for (let i = pokemon.volatileStatuses.length - 1; i >= 0; i--) {
    const status = pokemon.volatileStatuses[i];
    // Position-linked traps use remainingTurns === -1 and always have a sourceId. They come from
    // moves (Barrage / Regard Noir) AND from the Magnépiège aura (`magnet-pull`, onAuraCheck). Either
    // way only death / distance releases them: ability loss on the source (Gaz Inhibiteur…) does NOT.
    if (
      !status ||
      status.type !== StatusType.Trapped ||
      status.remainingTurns !== -1 ||
      !status.sourceId
    ) {
      continue;
    }

    if (
      !isSourceGone(status.sourceId, state) &&
      !isSourceTooFar(pokemon, status.sourceId, status.linkRadius, state)
    ) {
      continue;
    }

    pokemon.volatileStatuses.splice(i, 1);
    events.push({
      type: BattleEventType.StatusRemoved,
      targetId: pokemon.id,
      status: StatusType.Trapped,
    });
  }

  return events;
}

export function checkPositionLinkedStatuses(state: BattleState): BattleEvent[] {
  const events: BattleEvent[] = [];

  for (const pokemon of state.pokemon.values()) {
    if (pokemon.currentHp <= 0) {
      continue;
    }
    events.push(...processIntimidated(pokemon, state));
    events.push(...processInfatuated(pokemon, state));
    events.push(...processPositionLinkedTrapped(pokemon, state));
  }

  return events;
}
