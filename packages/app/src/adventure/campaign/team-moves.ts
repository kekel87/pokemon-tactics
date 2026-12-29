import { MAX_KNOWN_MOVES } from "@pokemon-tactic/core";
import { getLegalMoves, MACHINE_OF_BADGE, movesByLevel } from "@pokemon-tactic/data";
import { type AdventureSave, isPlayableMove, type OwnedPokemon } from "./adventure-save";

/** Les attaques qu'on change depuis l'Équipe, hors combat (plan 347) : tout ce qui est ouvert est gratuit. */
export interface TeachableMove {
  readonly moveId: string;
  /** Le niveau où il l'a apprise ; absent d'une CT, 0 : en évoluant. */
  readonly level?: number;
}

/** Les CT du joueur, dans l'ordre où il les a gagnées : les badges le disent, une vieille partie les a donc toutes. */
export function ownedMachines(save: Pick<AdventureSave, "badges">): readonly string[] {
  return [
    ...new Set(
      save.badges
        .map((badge) => MACHINE_OF_BADGE[badge])
        .filter((moveId): moveId is string => moveId !== undefined && isPlayableMove(moveId)),
    ),
  ];
}

/** Celles de son niveau, oubliées ou non, les dernières apprises en tête. */
export function levelMovesOf({
  species,
  level,
}: Pick<OwnedPokemon, "species" | "level">): readonly TeachableMove[] {
  return movesByLevel(species, level)
    .filter(({ moveId }) => isPlayableMove(moveId))
    .reverse();
}

/** Les CT du joueur que ce Pokémon sait apprendre. */
export function machineMovesOf(
  save: Pick<AdventureSave, "badges">,
  { species }: Pick<OwnedPokemon, "species">,
): readonly TeachableMove[] {
  const learnable = getLegalMoves(species);
  return ownedMachines(save)
    .filter((moveId) => learnable.has(moveId))
    .map((moveId) => ({ moveId }));
}

/** Met `moveId` à la place `slot` ; une attaque déjà connue ne se prend pas deux fois. */
export function teachMove(
  save: Pick<AdventureSave, "team" | "box">,
  uid: string,
  slot: number,
  moveId: string,
): void {
  const pokemon = [...save.team, ...save.box].find((owned) => owned.uid === uid);
  if (pokemon === undefined || pokemon.moveIds.includes(moveId)) {
    return;
  }
  pokemon.moveIds[Math.min(slot, pokemon.moveIds.length, MAX_KNOWN_MOVES - 1)] = moveId;
}
