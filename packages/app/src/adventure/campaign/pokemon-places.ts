import { ADVENTURE_TEAM_SIZE, type AdventureSave, type OwnedPokemon } from "./adventure-save";

/** Où est rangé un Pokémon ; un rang au-delà du dernier désigne une place libre. */
export interface PokemonPlace {
  readonly list: "team" | "box";
  readonly index: number;
}

type PokemonLists = Pick<AdventureSave, "team" | "box">;

const isStanding = ({ currentHp }: OwnedPokemon): boolean => currentHp > 0;

/**
 * L'équipe et le PC une fois le Pokémon de `from` posé sur `to` : un échange si la place est prise, sinon il
 * se range au bout. `null` si rien ne bouge ou si c'est interdit : le dernier Pokémon debout reste dans
 * l'équipe, sinon une équipe toute K.O. traverserait tout.
 */
export function placesAfterMove(
  save: PokemonLists,
  from: PokemonPlace,
  to: PokemonPlace,
): PokemonLists | null {
  const next = { team: [...save.team], box: [...save.box] };
  const moved = next[from.list][from.index];
  const other = next[to.list][to.index];
  if (moved === undefined || moved === other) {
    return null;
  }
  if (other === undefined) {
    next[from.list].splice(from.index, 1);
    next[to.list].push(moved);
  } else {
    next[from.list][from.index] = other;
    next[to.list][to.index] = moved;
  }
  const losesLastStanding = save.team.some(isStanding) && !next.team.some(isStanding);
  return next.team.length === 0 || next.team.length > ADVENTURE_TEAM_SIZE || losesLastStanding
    ? null
    : next;
}

/** Applique le déplacement ; faux, et rien ne change, s'il est interdit. */
export function movePokemon(save: PokemonLists, from: PokemonPlace, to: PokemonPlace): boolean {
  const next = placesAfterMove(save, from, to);
  if (next === null) {
    return false;
  }
  save.team = next.team;
  save.box = next.box;
  return true;
}

/** Où est ce Pokémon. */
export function placeOf(save: PokemonLists, uid: string | null): PokemonPlace | null {
  for (const list of ["team", "box"] as const) {
    const index = save[list].findIndex((pokemon) => pokemon.uid === uid);
    if (index !== -1) {
      return { list, index };
    }
  }
  return null;
}

/** Relâche un Pokémon du PC, pour toujours ; faux, et rien ne change, s'il est favori ou dans l'équipe. */
export function releasePokemon(
  save: Pick<AdventureSave, "box" | "pendingMoves">,
  uid: string,
): boolean {
  const released = save.box.find((pokemon) => pokemon.uid === uid);
  if (released === undefined || released.isFavorite === true) {
    return false;
  }
  save.box = save.box.filter((pokemon) => pokemon !== released);
  save.pendingMoves = save.pendingMoves.filter((pending) => pending.uid !== uid);
  return true;
}
