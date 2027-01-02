import { getCursorSheetUrl } from "../../team/asset-paths";

/** Un dessin de la feuille de curseurs Kenney, de la couleur du texte ; sa place dans la feuille est dans `sheet-icon.css`. */
export function sheetIcon(name: "boot" | "reset"): HTMLSpanElement {
  const icon = document.createElement("span");
  icon.className = "sheet-icon";
  icon.dataset.icon = name;
  icon.style.maskImage = `url("${getCursorSheetUrl()}")`;
  return icon;
}
