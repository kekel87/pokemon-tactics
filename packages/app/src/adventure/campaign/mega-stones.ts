import type { HeldItemId } from "@pokemon-tactic/core";
import { MEGA_RING, MEGA_STONES, megaEvolutionWith, megaStoneRank } from "@pokemon-tactic/data";
import type { AdventureSave, OwnedPokemon } from "./adventure-save";
import { isOpen } from "./finished-regions";

/**
 * Les Méga-Gemmes en Aventure (plan 334) : aucun objet n'y est tenu, une gemme du Sac est donc portée d'office par le
 * premier Pokémon de l'équipe qui peut s'en servir, un K.O. après les autres.
 */

/** Le même pour toutes, à ajuster un jour selon la force de la Méga-Évolution (Michaël, 2026-12-28). */
export const MEGA_STONE_PRICE = 10_000;

type StoneOwner = Pick<AdventureSave, "team" | "keyItems">;

export function isMegaStone(itemId: string): itemId is HeldItemId {
  return MEGA_STONES.has(itemId as HeldItemId);
}

/** Une gemme se prend et s'achète une fois assez de régions finies : plus son Pokémon est fort, plus elle attend. */
export function isStoneAwake(save: Pick<AdventureSave, "flags">, stone: HeldItemId): boolean {
  const rank = megaStoneRank(stone);
  return rank === "common" || isOpen(save, rank === "strong" ? "strongStones" : "legendaryStones");
}

/**
 * Les gemmes que la Boutique vend encore au joueur : rien sans le Méga-Anneau, jamais une gemme déjà au Sac. Celles qui
 * vont à ses Pokémon viennent en tête.
 */
export function megaStonesForSale(
  save: Pick<AdventureSave, "team" | "box" | "keyItems" | "flags">,
): HeldItemId[] {
  const { keyItems, team, box } = save;
  if (!keyItems.includes(MEGA_RING)) {
    return [];
  }
  const species = [...new Set([...team, ...box].map((pokemon) => pokemon.species))];
  const missing = [...MEGA_STONES.keys()].filter(
    (stone) => !keyItems.includes(stone) && isStoneAwake(save, stone),
  );
  const isUseful = (stone: HeldItemId): boolean =>
    species.some((id) => megaEvolutionWith(id, stone) !== undefined);
  return [...missing.filter(isUseful), ...missing.filter((stone) => !isUseful(stone))];
}

/** Les gemmes du Sac qui vont à ce Pokémon ; aucune tant que le joueur n'a pas le Méga-Anneau. */
export function megaStonesFor({ keyItems }: StoneOwner, { species }: OwnedPokemon): HeldItemId[] {
  return keyItems.includes(MEGA_RING)
    ? keyItems.filter(isMegaStone).filter((stone) => megaEvolutionWith(species, stone))
    : [];
}

/** Qui porte quoi dans l'équipe, par `uid` : les choix du joueur d'abord, puis chacun dans l'ordre. */
export function carriedMegaStones(save: StoneOwner): ReadonlyMap<string, HeldItemId> {
  const carried = new Map<string, HeldItemId>();
  const free = (stone: HeldItemId): boolean => ![...carried.values()].includes(stone);
  for (const pokemon of save.team) {
    const chosen = megaStonesFor(save, pokemon).find((stone) => stone === pokemon.megaStone);
    if (chosen !== undefined && free(chosen)) {
      carried.set(pokemon.uid, chosen);
    }
  }
  const isFainted = (pokemon: OwnedPokemon): boolean => pokemon.currentHp <= 0;
  const standingFirst = [
    ...save.team.filter((pokemon) => !isFainted(pokemon)),
    ...save.team.filter(isFainted),
  ];
  for (const pokemon of standingFirst) {
    const stone = carried.has(pokemon.uid) ? undefined : megaStonesFor(save, pokemon).find(free);
    if (stone !== undefined) {
      carried.set(pokemon.uid, stone);
    }
  }
  return carried;
}

/** La gemme que ce Pokémon peut prendre à la place de la sienne (Dracaufeu, Mewtwo), s'il y en a une. */
export function otherMegaStone(save: StoneOwner, pokemon: OwnedPokemon): HeldItemId | undefined {
  const own = carriedMegaStones(save).get(pokemon.uid);
  return megaStonesFor(save, pokemon).find((stone) => stone !== own);
}

/** Donne cette gemme à ce Pokémon ; celui qui l'avait choisie prend ce qui reste. */
export function giveMegaStone(save: StoneOwner, uid: string, stone: HeldItemId): void {
  for (const pokemon of save.team) {
    if (pokemon.uid === uid) {
      pokemon.megaStone = stone;
    } else if (pokemon.megaStone === stone) {
      pokemon.megaStone = undefined;
    }
  }
}
