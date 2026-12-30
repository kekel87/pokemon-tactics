import { getPortraitUrl } from "../../team/portrait-sheet";
import { el } from "../../ui/dom/screens/elements";
import { ADVENTURE_TEAM_SIZE, type AdventureSave } from "../campaign/adventure-save";
import { hpGauge, levelText, pokemonName } from "./pokemon-parts";
import { story } from "./story-text";

/** L'équipe posée sur la carte ; `open` reçoit le Pokémon choisi. */
export function teamBarCells(save: AdventureSave, open: (uid: string) => void): HTMLElement[] {
  return Array.from({ length: ADVENTURE_TEAM_SIZE }, (_, index) => {
    const pokemon = save.team[index];
    if (pokemon === undefined) {
      const free = el("div", "adv-bar-cell");
      free.dataset.state = "empty";
      free.textContent = story("team.free");
      return free;
    }
    const cell = el("button", "adv-bar-cell", "adv-bar-pokemon");
    cell.type = "button";
    cell.dataset.fainted = String(pokemon.currentHp <= 0);
    const portrait = el("img");
    portrait.src = getPortraitUrl(pokemon.species);
    portrait.alt = "";
    const text = el("span", "adv-bar-text");
    const name = el("strong");
    name.textContent = pokemonName(pokemon);
    text.append(name, levelText(pokemon), hpGauge(pokemon));
    cell.append(portrait, text);
    cell.addEventListener("click", () => open(pokemon.uid));
    return cell;
  });
}
