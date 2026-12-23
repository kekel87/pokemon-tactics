import { BattleEventType } from "../enums/battle-event-type";
import { AbilityChangeReason, type BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { manhattanDistance } from "../utils/manhattan-distance";
import { effectiveAbilityId } from "./effective-ability";
import { applyAbilityChange } from "./handlers/ability-manip/apply-ability-change";

const POWER_OF_ALCHEMY = "power-of-alchemy";
const HEIR_RADIUS = 2;

/** Every talent of the reference that Showdown flags `noreceiver` (the reference does not carry the flag). */
const NOT_INHERITED: ReadonlySet<string> = new Set([
  "as-one-glastrier",
  "as-one-spectrier",
  "battle-bond",
  "comatose",
  "commander",
  "disguise",
  "flower-gift",
  "forecast",
  "hunger-switch",
  "ice-face",
  "illusion",
  "imposter",
  "multitype",
  "neutralizing-gas",
  "poison-puppeteer",
  "power-construct",
  "power-of-alchemy",
  "protosynthesis",
  "quark-drive",
  "receiver",
  "rks-system",
  "schooling",
  "shields-down",
  "stance-change",
  "tera-shell",
  "tera-shift",
  "teraform-zero",
  "trace",
  "wonder-guard",
  "zen-mode",
  "zero-to-hero",
]);

/** Osmose (power-of-alchemy): the teammates of `fallen` nearby take the talent it had when it fell. */
export function inheritTalent(
  state: BattleState,
  fallen: PokemonInstance,
  talentId: string | undefined,
): BattleEvent[] {
  if (talentId === undefined || NOT_INHERITED.has(talentId)) {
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
