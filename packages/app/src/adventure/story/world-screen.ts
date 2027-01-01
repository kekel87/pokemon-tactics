import { type AdventureRegionId, badgesOf } from "@pokemon-tactic/data";
import { el } from "../../ui/dom/screens/elements";
import type { AdventureSave } from "../campaign/adventure-save";
import { hasFlag } from "../campaign/adventure-store";
import { hasLeft } from "../campaign/region-travel";
import type { PanelButton } from "./pokemon-parts";
import { ALL_REGIONS, regionBadgeCount } from "./regions";
import { story } from "./story-text";

/** Le centre de chaque étiquette, en pourcentage de l'image (`scripts/build-planisphere.ts`). */
const PLACES: Readonly<Record<AdventureRegionId, readonly [left: number, top: number]>> = {
  kanto: [68, 54],
  johto: [54, 62],
  hoenn: [45, 78],
  sinnoh: [71, 17],
  unova: [88, 45],
  kalos: [20, 47],
  alola: [87, 82],
  galar: [14, 23],
  paldea: [11, 78],
};

interface WorldScreen {
  readonly save: AdventureSave;
  readonly button: PanelButton;
  readonly choose: (region: AdventureRegionId) => void;
}

/** Le planisphère : toutes les régions, où en est Red dans chacune, et un clic pour y voler. */
export function worldScreen({ save, button, choose }: WorldScreen): HTMLElement {
  const world = el("div", "adv-world", "adventure-world");
  const image = el("img", "adv-world-image");
  image.src = "assets/world-map/planisphere.png";
  image.alt = "";
  world.append(image);
  for (const region of ALL_REGIONS) {
    const isHere = region.id === save.region;
    const place = button("", () => choose(region.id), `adv-world-${region.id}`);
    place.className = "adv-world-region";
    const name = el("strong");
    name.textContent = story(region.name);
    const progress = el("small");
    progress.textContent = progressText(save, region);
    place.append(name, progress);
    if (isHere) {
      place.ariaCurrent = "location";
    }
    const [left, top] = PLACES[region.id];
    // Position propre à chaque région, lue dans la table ci-dessus.
    place.style.insetInlineStart = `${left}%`;
    place.style.insetBlockStart = `${top}%`;
    world.append(place);
  }
  return world;
}

function progressText(save: AdventureSave, region: (typeof ALL_REGIONS)[number]): string {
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
