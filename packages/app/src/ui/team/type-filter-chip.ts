import { getTypeName } from "@pokemon-tactic/data";
import { getLanguage } from "../../i18n";
import { getTypeIconUrl } from "../../team/asset-paths";

/** A type to filter a picker by: pressing it turns `type` on or off in `activeTypes`, then calls `onToggle`. */
export function createTypeFilterChip(
  type: string,
  activeTypes: Set<string>,
  testId: string,
  onToggle: () => void,
): HTMLButtonElement {
  // A real button: the keyboard and the gamepad only reach controls that take the focus.
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = "tb-filter-chip";
  // Tests pick a chip by its stable English id, the label being localised.
  chip.dataset.type = type;
  chip.dataset.testid = testId;
  if (activeTypes.has(type)) {
    chip.dataset.state = "active";
  }
  const typeName = getTypeName(type, getLanguage());
  const icon = document.createElement("img");
  icon.src = getTypeIconUrl(type);
  icon.alt = typeName;
  const label = document.createElement("span");
  label.textContent = typeName;
  chip.append(icon, label);
  chip.addEventListener("click", () => {
    if (!activeTypes.delete(type)) {
      activeTypes.add(type);
    }
    onToggle();
  });
  return chip;
}
