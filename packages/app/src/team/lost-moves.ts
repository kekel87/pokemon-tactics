import { type TeamSet, TeamSetValidationErrorKind, validateTeamSet } from "@pokemon-tactic/core";
import { t } from "../i18n";
import { getMoveInfo, getPlayablePokemonById, getTeamBuilderRegistry } from "./team-builder-data";

/**
 * Moves a saved team holds that their Pokémon no longer learns, by slot. They stay in the team and
 * still work in battle: the screens only point at them.
 */
export function lostMovesBySlot(team: TeamSet): ReadonlyMap<number, ReadonlySet<string>> {
  const lostMoves = new Map<number, Set<string>>();
  const { errors } = validateTeamSet(team, { registry: getTeamBuilderRegistry().validator });
  for (const { kind, slotIndex, context } of errors) {
    if (kind !== TeamSetValidationErrorKind.IllegalMove || slotIndex === undefined) {
      continue;
    }
    const moveId = context?.moveId;
    if (moveId !== undefined) {
      lostMoves.set(slotIndex, (lostMoves.get(slotIndex) ?? new Set()).add(moveId));
    }
  }
  return lostMoves;
}

/** The sentence naming each Pokémon and the moves it no longer learns, or `null` when there are none. */
export function lostMovesNotice(team: TeamSet): string | null {
  const sentences = [...lostMovesBySlot(team)].map(([slotIndex, moveIds]) => {
    const pokemonId = team.slots[slotIndex]?.pokemonId ?? "";
    return t("teamBuilder.lostMoves", {
      pokemon: getPlayablePokemonById(pokemonId)?.name ?? pokemonId,
      moves: [...moveIds]
        .map((moveId) => getMoveInfo(moveId, pokemonId)?.name ?? moveId)
        .join(", "),
    });
  });
  return sentences.length === 0 ? null : sentences.join(" ");
}
