import { BattleEventType } from "../enums/battle-event-type";
import { StatusType } from "../enums/status-type";
import { AbilityChangeReason, type BattleEvent } from "../types/battle-event";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { manhattanDistance } from "../utils/manhattan-distance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { effectiveAbilityId } from "./effective-ability";
import { effectiveBaseSpeed } from "./effective-base-speed";
import { applyAbilityChange } from "./handlers/ability-manip/apply-ability-change";
import { isAbilityUncopyable } from "./handlers/ability-manip/is-ability-uncopyable";

const RECEIVER_RADIUS = 2;
const DANCER_RADIUS = 3;

/** What Receveur leaves alone on top of the talents Imitation can't take: Showdown's `noreceiver`. */
const NOT_RECEIVED: ReadonlySet<string> = new Set([
  "commander",
  "illusion",
  "neutralizing-gas",
  "poison-puppeteer",
  "protosynthesis",
  "quark-drive",
  "receiver",
  "wonder-guard",
]);

/** Receveur (receiver): the teammates of `fallen` nearby take the talent it had when it fell. */
export function receiveTalent(
  state: BattleState,
  fallen: PokemonInstance,
  talentId: string | undefined,
  abilityRegistry: AbilityHandlerRegistry | undefined,
): BattleEvent[] {
  if (
    talentId === undefined ||
    NOT_RECEIVED.has(talentId) ||
    isAbilityUncopyable(abilityRegistry, talentId)
  ) {
    return [];
  }
  return [...state.pokemon.values()]
    .filter(
      (mon) =>
        mon.id !== fallen.id &&
        mon.playerId === fallen.playerId &&
        mon.currentHp > 0 &&
        effectiveAbilityId(mon) === "receiver" &&
        manhattanDistance(mon.position, fallen.position) <= RECEIVER_RADIUS,
    )
    .flatMap((mon) => [
      {
        type: BattleEventType.AbilityActivated,
        pokemonId: mon.id,
        abilityId: "receiver",
        targetIds: [mon.id],
      },
      ...applyAbilityChange(mon, talentId, AbilityChangeReason.RolePlay),
    ]);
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
