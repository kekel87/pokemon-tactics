/**
 * Portraits (plan 135): a single `portraits.webp` grid inside the sprite bundle, cropped so that callers keep a
 * plain `getPortraitUrl(id)` for their `<img src>` or `background-image`.
 */

import {
  TRAINER_CHARACTERS,
  TRAINER_DEFINITION_PREFIX,
  TRAINER_PORTRAIT_PREFIX,
} from "@pokemon-tactic/data";
import { getPortraitCell, getPortraitSheetUrl } from "@pokemon-tactic/view-core";
import { trainerBattlePortraitUrl } from "../adventure/dialogue/sprite-sheet";
import { SheetCrops, TRANSPARENT_PIXEL } from "./sheet-crops";

const portraits = new SheetCrops(getPortraitCell);

/** Decode the portrait sheet once at boot (after the sprite bundle is loaded). */
export function preparePortraitSheet(): Promise<void> {
  return portraits.prepare(getPortraitSheetUrl);
}

export function getPortraitUrl(pokemonId: string): string {
  if (pokemonId.startsWith(TRAINER_PORTRAIT_PREFIX)) {
    const portrait = pokemonId.slice(TRAINER_PORTRAIT_PREFIX.length);
    return trainerBattlePortraitUrl(portrait) ?? TRANSPARENT_PIXEL;
  }
  if (pokemonId.startsWith(TRAINER_DEFINITION_PREFIX)) {
    return trainerPortraitUrl(pokemonId.slice(TRAINER_DEFINITION_PREFIX.length));
  }
  return portraits.url(pokemonId);
}

/**
 * Un dresseur sur la grille (plan 255) n'a pas de case dans la planche des Pokémon : son portrait vient de
 * la planche des dialogues, par le personnage qui porte ce sprite. Pas de cache ici : la planche des
 * dresseurs garde déjà ses découpes, et elle peut finir de charger après le premier appel.
 */
function trainerPortraitUrl(sprite: string): string {
  const character = Object.values(TRAINER_CHARACTERS).find((entry) => entry.sprite === sprite);
  return (character && trainerBattlePortraitUrl(character.portrait)) ?? TRANSPARENT_PIXEL;
}
