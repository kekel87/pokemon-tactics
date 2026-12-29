import { getPokemonName } from "@pokemon-tactic/data";
import { getLanguage } from "../../i18n";
import { getPortraitUrl } from "../../team/portrait-sheet";
import { el } from "../../ui/dom/screens/elements";
import type { OwnedPokemon } from "../campaign/adventure-save";
import { story } from "./story-text";

/** L'en-tête d'un écran sur un seul Pokémon : portrait, nom, niveau, puis ce qui va au bout. */
export function pokemonHead({ species, level }: OwnedPokemon, end: HTMLElement): HTMLElement {
  const head = el("div", "adv-moves-head");
  const portrait = document.createElement("img");
  portrait.src = getPortraitUrl(species);
  portrait.alt = "";
  const title = el("h2");
  title.textContent = getPokemonName(species, getLanguage());
  const levelText = el("span");
  levelText.textContent = story("panel.level", { level });
  head.append(portrait, title, levelText, end);
  return head;
}
