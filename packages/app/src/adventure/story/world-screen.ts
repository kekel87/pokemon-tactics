import { type AdventureRegionId, badgesOf } from "@pokemon-tactic/data";
import { el } from "../../ui/dom/screens/elements";
import type { AdventureSave } from "../campaign/adventure-save";
import { hasFlag } from "../campaign/adventure-store";
import { hasLeft } from "../campaign/region-travel";
import { PLANISPHERE, REGION_PLACES } from "../world-map/planisphere";
import type { PanelButton } from "./pokemon-parts";
import { ALL_REGIONS, regionBadgeCount } from "./regions";
import { story } from "./story-text";

interface WorldScreen {
  readonly save: AdventureSave;
  readonly button: PanelButton;
  readonly choose: (region: AdventureRegionId) => void;
}

/** Le planisphère : toutes les régions, où en est Red dans chacune, et un clic pour y voler. */
export function worldScreen({ save, button, choose }: WorldScreen): HTMLElement {
  return planisphere((region) => {
    const place = button("", () => choose(region.id), `adv-world-${region.id}`);
    const progress = el("small");
    progress.textContent = progressText(save, region);
    place.append(regionName(region), progress);
    if (region.id === save.region) {
      place.ariaCurrent = "location";
    }
    return place;
  });
}

type Region = (typeof ALL_REGIONS)[number];

export function regionName(region: Region): HTMLElement {
  const name = el("strong");
  name.textContent = story(region.name);
  return name;
}

/** La carte du monde, avec le bouton que `placeOf` donne à chaque région. */
export function planisphere(placeOf: (region: Region) => HTMLButtonElement): HTMLElement {
  const world = el("div", "adv-world", "adventure-world");
  const image = el("div", "adv-world-image");
  image.style.backgroundImage = `url("${PLANISPHERE.url}")`;
  world.append(image, regionPins());
  for (const region of ALL_REGIONS) {
    const place = placeOf(region);
    place.className = "adv-world-region";
    const [x, y] = REGION_PLACES[region.id].label;
    // Position propre à chaque région, lue dans sa table.
    place.style.insetInlineStart = `${(x / PLANISPHERE.width) * 100}%`;
    place.style.insetBlockStart = `${(y / PLANISPHERE.height) * 100}%`;
    world.append(place);
  }
  return world;
}

const SVG = "http://www.w3.org/2000/svg";

/** Un point sur chaque région, relié à son étiquette posée au large. */
function regionPins(): SVGSVGElement {
  const pins = document.createElementNS(SVG, "svg");
  pins.setAttribute("class", "adv-world-pins");
  pins.setAttribute("viewBox", `0 0 ${PLANISPHERE.width} ${PLANISPHERE.height}`);
  pins.ariaHidden = "true";
  for (const { pin, label } of Object.values(REGION_PLACES)) {
    const line = document.createElementNS(SVG, "line");
    const dot = document.createElementNS(SVG, "circle");
    const attributes = { x1: pin[0], y1: pin[1], x2: label[0], y2: label[1] };
    for (const [name, value] of Object.entries(attributes)) {
      line.setAttribute(name, String(value));
    }
    dot.setAttribute("cx", String(pin[0]));
    dot.setAttribute("cy", String(pin[1]));
    dot.setAttribute("r", "7");
    pins.append(line, dot);
  }
  return pins;
}

function progressText(save: AdventureSave, region: Region): string {
  if (hasFlag(save, region.story.championFlag)) {
    return story("world.finished");
  }
  if (region.id !== save.region && !hasLeft(save, region.id)) {
    return story("world.new");
  }
  return story("world.badges", {
    count: regionBadgeCount({ ...save, region: region.id }),
    total: badgesOf(region.story).length,
  });
}
