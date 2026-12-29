import { MAX_KNOWN_MOVES, MAX_LEVEL } from "@pokemon-tactic/core";
import {
  getLegalMoves,
  getSpecialMoves,
  MACHINE_OF_BADGE,
  movesByLevel,
  SHOP_MACHINES,
} from "@pokemon-tactic/data";
import { regionOf } from "../story/regions";
import { type AdventureSave, isPlayableMove, type OwnedPokemon } from "./adventure-save";

/** Les attaques qu'on change depuis l'Équipe, hors combat (plan 347) : tout ce qui est ouvert est gratuit. */
export interface TeachableMove {
  readonly moveId: string;
  /** Le niveau où il l'a apprise ; absent d'une CT, 0 : en évoluant. */
  readonly level?: number;
}

type MachineOwner = Pick<AdventureSave, "badges" | "machines">;

/** Les CT du joueur : celles des badges, dans l'ordre où il les a gagnés, puis celles qu'il a achetées. */
export function ownedMachines(save: MachineOwner): readonly string[] {
  return [
    ...new Set(
      [...save.badges.map((badge) => MACHINE_OF_BADGE[badge]), ...(save.machines ?? [])].filter(
        (moveId): moveId is string => moveId !== undefined && isPlayableMove(moveId),
      ),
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
  save: MachineOwner,
  { species }: Pick<OwnedPokemon, "species">,
): readonly TeachableMove[] {
  const learnable = getLegalMoves(species);
  return ownedMachines(save)
    .filter((moveId) => learnable.has(moveId))
    .map((moveId) => ({ moveId }));
}

const ALL_MACHINES: ReadonlySet<string> = new Set([
  ...Object.values(MACHINE_OF_BADGE),
  ...Object.values(SHOP_MACHINES).flat(),
]);

/** Les CT que vend la région en cours. */
export function machinesForSale(save: AdventureSave): readonly string[] {
  return SHOP_MACHINES[regionOf(save).id].filter(isPlayableMove);
}

/** Le prix d'une CT suit sa puissance ; une attaque de statut vaut une attaque moyenne. */
export function machinePrice(power: number | null): number {
  if (power === null || power === 0) {
    return 5_000;
  }
  return power <= 60 ? 3_000 : power <= 80 ? 5_000 : power <= 100 ? 10_000 : 20_000;
}

/**
 * Celles d'un maître des capacités, qu'il ne sait apprendre ni en montant de niveau ni par une CT du joueur ;
 * les attaques d'œuf et d'événement en sont, puisqu'aucune CT ne les donne.
 */
export function specialMovesOf(
  save: MachineOwner,
  { species }: Pick<OwnedPokemon, "species">,
): readonly TeachableMove[] {
  const elsewhere = new Set([
    ...ownedMachines(save),
    ...movesByLevel(species, MAX_LEVEL).map(({ moveId }) => moveId),
  ]);
  const neverSold = [...getLegalMoves(species)].filter((moveId) => !ALL_MACHINES.has(moveId));
  return [...new Set([...getSpecialMoves(species), ...neverSold])]
    .filter((moveId) => isPlayableMove(moveId) && !elsewhere.has(moveId))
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
