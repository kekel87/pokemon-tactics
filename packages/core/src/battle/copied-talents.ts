import { BattleEventType } from "../enums/battle-event-type";
import { StatusType } from "../enums/status-type";
import { AbilityChangeReason, type BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { manhattanDistance } from "../utils/manhattan-distance";
import { effectiveAbilityId } from "./effective-ability";
import { effectiveBaseSpeed } from "./effective-base-speed";
import { applyAbilityChange } from "./handlers/ability-manip/apply-ability-change";

const RECEIVER_RADIUS = 2;
const DANCER_RADIUS = 3;

/** Receveur and Osmose do the same thing. */
const RECEIVING_TALENTS: ReadonlySet<string> = new Set(["receiver", "power-of-alchemy"]);

/** Every talent of the reference that Showdown flags `noreceiver` (the reference does not carry the flag). */
const NOT_RECEIVED: ReadonlySet<string> = new Set([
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

/** Receveur (receiver), Osmose (power-of-alchemy): the teammates of `fallen` nearby take the talent it had when it fell. */
export function receiveTalent(
  state: BattleState,
  fallen: PokemonInstance,
  talentId: string | undefined,
): BattleEvent[] {
  if (talentId === undefined || NOT_RECEIVED.has(talentId)) {
    return [];
  }
  return [...state.pokemon.values()].flatMap((mon) => {
    const abilityId = effectiveAbilityId(mon);
    if (
      mon.id === fallen.id ||
      mon.playerId !== fallen.playerId ||
      mon.currentHp <= 0 ||
      abilityId === undefined ||
      !RECEIVING_TALENTS.has(abilityId) ||
      manhattanDistance(mon.position, fallen.position) > RECEIVER_RADIUS
    ) {
      return [];
    }
    return [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: mon.id,
        abilityId,
        targetIds: [mon.id],
      },
      ...applyAbilityChange(mon, talentId, AbilityChangeReason.RolePlay),
    ];
  });
}

/**
 * Danseuse (dancer): who repeats the dance `performer` has just pulled off, the slowest first. A dance
 * that knocks its user out is not repeated, it would cost the holder its life.
 */
export function dancersAnswering(
  state: BattleState,
  performer: PokemonInstance,
  dance: MoveDefinition,
  danceEvents: readonly BattleEvent[],
): PokemonInstance[] {
  if (dance.flags?.dance !== true || dance.selfKo === true || !hasWorked(performer, danceEvents)) {
    return [];
  }
  return [...state.pokemon.values()]
    .filter(
      (mon) =>
        mon.id !== performer.id &&
        mon.currentHp > 0 &&
        mon.semiInvulnerableState === undefined &&
        effectiveAbilityId(mon) === "dancer" &&
        !mon.statusEffects.some(
          ({ type }) => type === StatusType.Asleep || type === StatusType.Frozen,
        ) &&
        manhattanDistance(mon.position, performer.position) <= DANCER_RADIUS,
    )
    .sort((a, b) => effectiveBaseSpeed(a) - effectiveBaseSpeed(b));
}

function hasWorked(performer: PokemonInstance, events: readonly BattleEvent[]): boolean {
  return events.some(
    (event) =>
      event.type === BattleEventType.StatusApplied ||
      (event.type === BattleEventType.StatChanged && event.stages !== 0) ||
      (event.type === BattleEventType.DamageDealt &&
        event.targetId !== performer.id &&
        (event.effectiveness ?? 0) > 0),
  );
}
