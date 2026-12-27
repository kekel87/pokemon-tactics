import {
  BLOCK_CATALOG,
  type CustomMap,
  DECORATION_CATALOG,
  pokemonPerTeam,
  SPAWN_TEAM_COUNTS,
} from "@pokemon-tactic/data";
import { teamColorToHex } from "@pokemon-tactic/render-ports";
import { AREA_SHAPES } from "@pokemon-tactic/view-core";
import { getLanguage, t } from "../i18n";
import { buildSearchText, matchesSearch } from "../team/search-index";
import { el } from "../ui/dom/screens/elements";
import { EDITOR_TOOLS, type EditorMode, type EditorSelection } from "./editor-tools";
import { blockThumbnail, decorationThumbnail } from "./thumbnails";

const AREAS: readonly EditorSelection["area"][] = ["cell", ...AREA_SHAPES];
const MODES: readonly EditorMode[] = ["blocks", "decorations", "spawns"];

function choice(testId: string, isChosen: boolean, onChoose: () => void): HTMLButtonElement {
  const node = el("button", "tb-btn me-choice", testId);
  node.type = "button";
  node.setAttribute("aria-pressed", String(isChosen));
  node.addEventListener("click", onChoose);
  return node;
}

function group(testId: string, className: string, children: readonly HTMLElement[]): HTMLElement {
  const node = el("div", className, testId);
  node.append(...children);
  return node;
}

/** The side panel: what to lay and how. Built anew from the selection at each change. */
export function buildPalette(
  map: CustomMap,
  selection: EditorSelection,
  search: HTMLInputElement,
  onSelect: (change: Partial<EditorSelection>) => void,
  onVaryGround: () => void,
): HTMLElement[] {
  const modes = MODES.map((mode) => {
    const node = choice(`map-mode-${mode}`, selection.mode === mode, () => onSelect({ mode }));
    node.textContent = t(`mapEditor.mode.${mode}`);
    return node;
  });
  return [
    group("map-modes", "me-modes", modes),
    ...(selection.mode === "spawns"
      ? [areaControls(selection, onSelect), ...spawnControls(map, selection, onSelect)]
      : layingControls(selection, search, onSelect)),
    ...(selection.mode === "blocks" ? [varyGroundControl(map, onVaryGround)] : []),
  ];
}

/** Of the map, not of the next gesture: it stands apart, below the blocks. */
function varyGroundControl(map: CustomMap, onVaryGround: () => void): HTMLElement {
  const node = choice("map-vary-ground", map.hasVariedGround === true, onVaryGround);
  node.textContent = t("mapEditor.varyGround");
  node.title = t("mapEditor.varyGround.hint");
  return node;
}

/** Shows only what answers the search, in the language of the game. */
export function filterPalette(palette: HTMLElement, query: string): void {
  let shownCount = 0;
  for (const item of palette.querySelectorAll<HTMLElement>(".me-items > .me-choice")) {
    item.hidden = !matchesSearch(buildSearchText(item.textContent ?? ""), query);
    shownCount += item.hidden ? 0 : 1;
  }
  const nothing = palette.querySelector<HTMLElement>(".me-nothing");
  if (nothing !== null) {
    nothing.hidden = shownCount > 0;
  }
}

function areaControls(
  selection: EditorSelection,
  onSelect: (change: Partial<EditorSelection>) => void,
): HTMLElement {
  const areas = AREAS.map((area) => {
    const node = choice(`map-area-${area}`, selection.area === area, () => onSelect({ area }));
    node.textContent = t(`mapEditor.area.${area}`);
    return node;
  });
  return group("map-areas", "me-tools", areas);
}

function layingControls(
  selection: EditorSelection,
  search: HTMLInputElement,
  onSelect: (change: Partial<EditorSelection>) => void,
): HTMLElement[] {
  const isBlocks = selection.mode === "blocks";
  const tools = EDITOR_TOOLS.filter((tool) => isBlocks || tool !== "replace").map((tool) => {
    // « Replace » is for cubes: laying a decoration already takes the place of the one there.
    const chosen =
      selection.tool === tool || (tool === "place" && !isBlocks && selection.tool === "replace");
    const node = choice(`map-tool-${tool}`, chosen, () => onSelect({ tool }));
    node.textContent = t(`mapEditor.tool.${tool}`);
    return node;
  });

  /** Choosing something to lay means laying it: out of the eraser and the pipette. */
  const layingTool = selection.tool === "replace" ? "replace" : "place";
  const language = getLanguage();
  const items = isBlocks
    ? BLOCK_CATALOG.filter((block) => block.isPlaceable).map((block) => {
        const node = choice(`map-block-${block.id}`, selection.blockId === block.id, () =>
          onSelect({ blockId: block.id, tool: layingTool }),
        );
        node.append(blockThumbnail(block), block.name[language]);
        return node;
      })
    : DECORATION_CATALOG.map(({ kind, name }) => {
        const node = choice(`map-decoration-${kind}`, selection.decorationKind === kind, () =>
          onSelect({ decorationKind: kind, tool: "place" }),
        );
        node.append(decorationThumbnail(kind), name[language]);
        return node;
      });
  const nothing = el("p", "me-nothing", "map-search-none");
  nothing.textContent = t("mapEditor.search.none");
  return [
    group("map-tools", "me-tools", tools),
    areaControls(selection, onSelect),
    search,
    nothing,
    group("map-items", "me-items", items),
  ];
}

function spawnControls(
  map: CustomMap,
  selection: EditorSelection,
  onSelect: (change: Partial<EditorSelection>) => void,
): HTMLElement[] {
  const { teamCount, team } = selection;
  const formatTitle = el("h2", "me-section-title");
  formatTitle.textContent = t("mapEditor.spawns.format");
  const formats = SPAWN_TEAM_COUNTS.map((count) => {
    const node = choice(`map-format-${count}`, teamCount === count, () =>
      onSelect({ teamCount: count, team: team === null ? null : 0 }),
    );
    node.textContent = String(count);
    return node;
  });

  const zones = map.spawns[teamCount] ?? [];
  const teams = Array.from({ length: teamCount }, (_, index) => {
    const node = choice(`map-team-${index + 1}`, team === index, () => onSelect({ team: index }));
    const swatch = el("span", "me-swatch");
    // Runtime value: the colour of the team, from the game's own table.
    swatch.style.backgroundColor = teamColorToHex(index);
    const label = el("span", "me-team-name");
    label.textContent = t("mapEditor.spawns.team", { team: index + 1 });
    const count = el("span", "me-team-count");
    count.textContent = t("mapEditor.spawns.count", {
      count: zones[index]?.length ?? 0,
      needed: pokemonPerTeam(teamCount),
    });
    node.append(swatch, label, count);
    return node;
  });
  const eraser = choice("map-team-erase", team === null, () => onSelect({ team: null }));
  eraser.textContent = t("mapEditor.spawns.erase");
  return [
    formatTitle,
    group("map-formats", "me-tools", formats),
    group("map-teams", "me-teams", [...teams, eraser]),
  ];
}
