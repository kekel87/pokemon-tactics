/** Le plafond d'un joueur sans badge (Rouge Feu et HeartGold). */
export const BASE_OBEDIENCE_LEVEL = 10;

const ROLL_SIDES = 256;

/**
 * Un Pokémon venu d'ailleurs, au-dessus du plafond de badges, ignore-t-il cet ordre ? Premier tirage de
 * `IsMonDisobedient` (pret/pokefirered `ce6406d8`, `src/battle_util.c`), le même dans HeartGold
 * (pret/pokeheartgold `da82c9d3`, `src/battle/battle_controller_player.c`). Les jeux tirent ensuite ce
 * qu'il fait à la place (autre attaque, sieste, coup sur lui-même, rien) : ici, toujours rien.
 */
export function ignoresOrder(level: number, cap: number, random: () => number): boolean {
  if (level <= cap) {
    return false;
  }
  const roll = Math.floor(random() * ROLL_SIDES);
  return Math.floor((roll * (level + cap)) / ROLL_SIDES) >= cap;
}
