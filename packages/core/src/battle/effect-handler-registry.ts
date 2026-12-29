import type { EffectKind } from "../enums/effect-kind";
import type { PokemonType } from "../enums/pokemon-type";
import type { BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { Effect } from "../types/effect";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import type { StatusRules } from "../types/status-rules";
import type { TypeChart } from "../types/type-chart";
import type { RandomFn } from "../utils/prng";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import type { HeldItemHandlerRegistry } from "./held-item-handler-registry";

export type { TypeChart };

export interface SharedEffectState {
  lastDamageDealt: number;
  /** Where each target stood as the move reached it: Bouton Fuite may send it away meanwhile. */
  tilesAtImpact?: ReadonlyMap<string, Position>;
  loweredPokemonIds?: Set<string>;
  /** Targets that lost HP themselves (their Clone didn't take the hit). */
  woundedPokemonIds?: Set<string>;
  /** Targets the attack reached themselves, even for no damage (Tête de Gel), and by how many hits. */
  struckPokemonIds?: Map<string, number>;
}

export function markStruck(shared: SharedEffectState, target: PokemonInstance): void {
  shared.struckPokemonIds ??= new Map<string, number>();
  shared.struckPokemonIds.set(target.id, (shared.struckPokemonIds.get(target.id) ?? 0) + 1);
}

export interface EffectContext {
  attacker: PokemonInstance;
  targets: PokemonInstance[];
  move: MoveDefinition;
  effect: Effect;
  state: BattleState;
  typeChart: TypeChart;
  attackerTypes: PokemonType[];
  targetTypesMap: Map<string, PokemonType[]>;
  /** Effective types of any Pokémon on the field, for reactions that reach beyond the targets. */
  typesOf?: (pokemon: PokemonInstance) => PokemonType[];
  /** Resolve a move id to its type (type-manip moves: Conversion, Conversion 2). */
  moveTypeOf: (moveId: string) => PokemonType | undefined;
  targetPosition: Position;
  random: RandomFn;
  /** Verrouillage, spent on this move: none of its hits can miss. */
  hasLockedOn?: boolean;
  /** By target: in an area, each one stands at its own height. */
  heightModifierMap: Map<string, number>;
  terrainModifier: number;
  facingModifierMap: Map<string, number>;
  statusRules?: StatusRules;
  abilityRegistry?: AbilityHandlerRegistry;
  itemRegistry?: HeldItemHandlerRegistry;
  shared: SharedEffectState;
  /**
   * Living mons (`currentHp > 0`) standing inside the Manhattan diamond of `radius` centred on
   * `center` — team-agnostic. Backs the area reset (Buée Noire) without a persistent zone system.
   */
  pokemonInRadius: (center: Position, radius: number) => PokemonInstance[];
}

export type EffectHandler = (context: EffectContext) => BattleEvent[];

export class EffectHandlerRegistry {
  private readonly handlers = new Map<EffectKind, EffectHandler>();

  register(kind: EffectKind, handler: EffectHandler): void {
    this.handlers.set(kind, handler);
  }

  process(context: EffectContext): BattleEvent[] {
    const handler = this.handlers.get(context.effect.kind);
    if (!handler) {
      return [];
    }
    return handler(context);
  }

  has(kind: EffectKind): boolean {
    return this.handlers.has(kind);
  }
}
