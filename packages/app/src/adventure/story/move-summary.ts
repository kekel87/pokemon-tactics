import { getTypeName } from "@pokemon-tactic/data";
import { createTypeChip } from "@pokemon-tactic/ui-dom";
import { getLanguage } from "../../i18n";
import { getCategoryIconUrl } from "../../team/asset-paths";
import { getMoveInfo } from "../../team/team-builder-data";
import { el } from "../../ui/dom/screens/elements";
import { story } from "./story-text";

/** Nom, type, catégorie et puissance d'une attaque, sur une ligne ; `species` : celui qui l'emploie. */
export function moveSummary(species: string, moveId: string): HTMLElement[] {
  const info = getMoveInfo(moveId, species);
  const name = el("span", "adv-move-name");
  name.textContent = info?.name ?? moveId;
  const summary: HTMLElement[] = [name];
  if (info !== null) {
    const category = document.createElement("img");
    category.src = getCategoryIconUrl(info.category);
    category.alt = "";
    const power = el("small", "adv-move-power");
    power.textContent =
      info.power === null || info.power === 0 ? "" : story("moves.power", { power: info.power });
    summary.push(createTypeChip(info.type, getTypeName(info.type, getLanguage())), category, power);
  }
  return summary;
}
