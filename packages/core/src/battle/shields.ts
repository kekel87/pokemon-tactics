import { DefensiveKind } from "../enums/defensive-kind";
import { EffectKind } from "../enums/effect-kind";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { abilityScaledStages } from "./ability-scaled-stages";
import { applyStatStage } from "./apply-stat-stage";
import { isContactNullified } from "./contact-nullified";
import type { EffectContext } from "./effect-handler-registry";
import { handleStatus } from "./handlers/handle-status";
import { inflictRecoil } from "./inflict-recoil";
import { notifyOpponentStatLowered, resolveOpponentStatDropBlock } from "./opponent-stat-drop";

interface Shield {
  readonly stopsStatusMoves: boolean;
  /** What it costs to strike it with contact: a share of the attacker's HP, a drop of one of its stats, a status. */
  readonly contactCost?: {
    readonly hpFraction?: number;
    readonly statDrop?: { readonly stat: StatName; readonly stages: number };
    readonly status?: StatusType;
  };
}

/** The shields that stop a whole move, but from behind. */
const SHIELDS: Partial<Record<DefensiveKind, Shield>> = {
  [DefensiveKind.Protect]: { stopsStatusMoves: true },
  [DefensiveKind.Detect]: { stopsStatusMoves: true },
  [DefensiveKind.SpikyShield]: { stopsStatusMoves: true, contactCost: { hpFraction: 1 / 8 } },
  [DefensiveKind.KingsShield]: {
    stopsStatusMoves: false,
    contactCost: { statDrop: { stat: StatName.Attack, stages: -1 } },
  },
  [DefensiveKind.Obstruct]: {
    stopsStatusMoves: false,
    contactCost: { statDrop: { stat: StatName.Defense, stages: -2 } },
  },
  [DefensiveKind.SilkTrap]: {
    stopsStatusMoves: false,
    contactCost: { statDrop: { stat: StatName.Speed, stages: -1 } },
  },
  [DefensiveKind.BurningBulwark]: {
    stopsStatusMoves: false,
    contactCost: { status: StatusType.Burned },
  },
};

export function shieldOf(kind: DefensiveKind): Shield | undefined {
  return SHIELDS[kind];
}

type StruckContext = Omit<EffectContext, "effect" | "pokemonInRadius">;

/** What a shield takes from whoever strikes it with contact: once a move, however many hits it has. */
export function shieldContactCost(
  context: StruckContext,
  defender: PokemonInstance,
): BattleEvent[] {
  const { attacker, abilityRegistry } = context;
  const cost =
    defender.activeDefense === null
      ? undefined
      : shieldOf(defender.activeDefense.kind)?.contactCost;
  if (
    cost === undefined ||
    context.move.flags?.contact !== true ||
    attacker.currentHp <= 0 ||
    isContactNullified(context)
  ) {
    return [];
  }
  const events: BattleEvent[] = [];
  if (
    cost.hpFraction !== undefined &&
    abilityRegistry?.getForPokemon(attacker)?.blocksIndirectDamage !== true
  ) {
    events.push(
      ...inflictRecoil(attacker, Math.max(1, Math.floor(attacker.maxHp * cost.hpFraction))),
    );
  }
  if (cost.statDrop !== undefined) {
    events.push(...lowerAttackerStat(context, defender, cost.statDrop.stat, cost.statDrop.stages));
  }
  if (cost.status !== undefined) {
    events.push(...afflictAttacker(context, defender, cost.status));
  }
  return events;
}

/** The holder of the shield gives the status, through every usual gate but the Clone of the striker. */
function afflictAttacker(
  context: StruckContext,
  defender: PokemonInstance,
  status: StatusType,
): BattleEvent[] {
  const { attacker, attackerTypes, move, targetTypesMap } = context;
  return handleStatus({
    ...context,
    attacker: defender,
    attackerTypes: targetTypesMap.get(defender.id) ?? [],
    targets: [attacker],
    targetTypesMap: new Map([[attacker.id, attackerTypes]]),
    move: { ...move, flags: { ...move.flags, bypasssub: true } },
    effect: { kind: EffectKind.Status, status, chance: 100 },
    pokemonInRadius: () => [],
  });
}

function lowerAttackerStat(
  context: StruckContext,
  defender: PokemonInstance,
  stat: StatName,
  baseStages: number,
): BattleEvent[] {
  const { attacker, abilityRegistry } = context;
  const stages = abilityScaledStages(abilityRegistry, attacker, defender, baseStages);
  const drop = {
    state: context.state,
    abilityRegistry,
    itemRegistry: context.itemRegistry,
    target: attacker,
    targetTypes: context.attackerTypes,
    source: defender,
    stat,
    stages,
  };
  const block = stages < 0 ? resolveOpponentStatDropBlock(drop) : undefined;
  if (block?.blocked === true) {
    return block.events;
  }
  const { events, actualChange } = applyStatStage(attacker, stat, stages);
  if (actualChange >= 0) {
    return events;
  }
  context.shared.loweredPokemonIds ??= new Set<string>();
  context.shared.loweredPokemonIds.add(attacker.id);
  return [...events, ...notifyOpponentStatLowered({ ...drop, stages: actualChange })];
}
