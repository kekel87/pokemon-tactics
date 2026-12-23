import type { AbilityHandlerRegistry } from "../battle/ability-handler-registry";
import type { HeldItemHandlerRegistry } from "../battle/held-item-handler-registry";
import type { PokemonType } from "../enums/pokemon-type";
import type { StatName } from "../enums/stat-name";
import type { BattleState } from "./battle-state";
import type { MoveDefinition } from "./move-definition";
import type { PokemonInstance } from "./pokemon-instance";

/** A stat drop inflicted on `target` by an opponent (`source`): by a move, or by Intimidation. */
export interface OpponentStatDrop {
  state: BattleState;
  abilityRegistry: AbilityHandlerRegistry | undefined;
  itemRegistry: HeldItemHandlerRegistry | undefined;
  target: PokemonInstance;
  /** The target's current types (Flora-Voile only covers Grass-type Pokémon). */
  targetTypes: readonly PokemonType[];
  source: PokemonInstance;
  sourceTypes: readonly PokemonType[];
  stat: StatName;
  stages: number;
  /** The move behind the drop, when there is one: Force Fongique only acts through it. */
  move?: MoveDefinition;
  /** Sent back by Armure Miroir: another one does not return it a second time. */
  isBounced?: boolean;
}
