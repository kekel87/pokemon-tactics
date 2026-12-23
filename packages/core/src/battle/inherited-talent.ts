import { BattleEventType } from "../enums/battle-event-type";
import { AbilityChangeReason, type BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { manhattanDistance } from "../utils/manhattan-distance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { effectiveAbilityId } from "./effective-ability";
import { applyAbilityChange } from "./handlers/ability-manip/apply-ability-change";
import { isAbilityUncopyable } from "./handlers/ability-manip/is-ability-uncopyable";

const POWER_OF_ALCHEMY = "power-of-alchemy";
const HEIR_RADIUS = 2;

/** Not inherited, on top of what Imitation can't copy: Showdown's `noreceiver`. */
const NOT_INHERITED: ReadonlySet<string> = new Set([
  "commander",
  "illusion",
  "neutralizing-gas",
  "poison-puppeteer",
  POWER_OF_ALCHEMY,
  "protosynthesis",
  "quark-drive",
  "receiver",
]);

/** Osmose (power-of-alchemy): the teammates of `fallen` nearby take the talent it had when it fell. */
export function inheritTalent(
  state: BattleState,
  fallen: PokemonInstance,
  talentId: string | undefined,
  abilityRegistry: AbilityHandlerRegistry | null,
): BattleEvent[] {
  if (
    talentId === undefined ||
    NOT_INHERITED.has(talentId) ||
    isAbilityUncopyable(abilityRegistry ?? undefined, talentId)
  ) {
    return [];
  }
  return [...state.pokemon.values()]
    .filter(
      (mon) =>
        mon.id !== fallen.id &&
        mon.playerId === fallen.playerId &&
        mon.currentHp > 0 &&
        effectiveAbilityId(mon) === POWER_OF_ALCHEMY &&
        manhattanDistance(mon.position, fallen.position) <= HEIR_RADIUS,
    )
    .flatMap((mon) => [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: mon.id,
        abilityId: POWER_OF_ALCHEMY,
        targetIds: [mon.id],
      },
      ...applyAbilityChange(mon, talentId, AbilityChangeReason.RolePlay),
    ]);
}
