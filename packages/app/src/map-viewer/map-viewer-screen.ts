import "../styles/map-viewer.css";
import { Direction, type MapDefinition } from "@pokemon-tactic/core";
import {
  type CustomMap,
  checkCustomMap,
  customMapFromTiled,
  isSpawnTeamCount,
  mapDefinitionOf,
  parseCustomMap,
  type SpawnTeamCount,
} from "@pokemon-tactic/data";
import { type CombatScene, teamColorByIndex } from "@pokemon-tactic/render-ports";
import { createTileInfoPanel, type GameStage, mountGameStage } from "@pokemon-tactic/ui-dom";
import {
  loadTiledMap,
  preloadCombatSprites,
  worldFacingFromDirection,
} from "@pokemon-tactic/view-core";
import type { Navigate, Screen } from "../app/screen-manager";
import { attachPointerSourceForScene } from "../babylon/combat-screen";
import { findingText } from "../map-editor/finding-text";
import { mapTrialParams, releaseTrialMap } from "../map-editor/map-trial";
import { ALL_MAPS, MAPS_REGISTRY, type MapEntry } from "../maps/maps-registry";
import type { RendererBackend } from "../renderer-backend";
import { el, registerMenuInput } from "../ui/dom/screens/elements";
import { createRemarkBox } from "./remark-box";
import { SCENERY_TRIALS } from "./scenery-looks";
import { tileFacts } from "./tile-facts";
import { MAPS_CHANGED_EVENT, type WorkshopMap } from "./workshop-contract";
import { fetchWorkshopMaps, workshopMapUrl } from "./workshop-server";

/** The furthest shows a map of 32 cells and its scenery, the closest a Pokemon. */
const ZOOM_LEVELS: readonly number[] = [0.26, 0.35, 0.45, 0.6, 0.8, 1.1, 1.8];
const ZONE_ALPHA = 0.45;
const FPS_PERIOD_MS = 1000;
const RELOAD_DELAY_MS = 200;
const COMMON_PLACES = "Lieux communs";
const STADIUM = "Stade de Combat";
const ADVENTURE = "Aventure";
/** Who stands on a map of the game, on its first starting cells. */
const STAND_INS = ["pikachu", "charizard", "snorlax"] as const;

type Cast = WorkshopMap["cast"];

/** One line of the list: a map of the game or a proposed one. */
interface Entry {
  readonly key: string;
  readonly name: string;
  readonly group: string;
  readonly place: string;
  readonly intent: string;
  readonly url: string;
  readonly cast: Cast;
  readonly isProposed: boolean;
  readonly fault: string | null;
  /** The map of the game to compare it with. */
  readonly former: MapEntry | null;
}

interface Shown {
  readonly entry: Entry;
  readonly isFormer: boolean;
}

/** Kept while a trial battle is played: the viewer comes back to the same map, seen the same way. */
const session = {
  key: "",
  quarter: 0,
  isGridVisible: false,
  areZonesVisible: false,
  trial: 1,
  outline: 1,
};

function gameEntry(entry: MapEntry): Entry {
  const isStadium = MAPS_REGISTRY.includes(entry);
  return {
    key: `jeu:${entry.id}`,
    name: entry.displayName.fr,
    group: isStadium ? STADIUM : `${ADVENTURE} · ${COMMON_PLACES}`,
    place: isStadium ? STADIUM : "Partout dans l'Aventure",
    intent: entry.description.fr,
    url: entry.url,
    cast: [],
    isProposed: false,
    fault: null,
    former: null,
  };
}

function proposedEntry({ id, region, replaces, ...card }: WorkshopMap): Entry {
  return {
    ...card,
    key: id,
    group: region === undefined ? STADIUM : `${ADVENTURE} · ${region}`,
    url: workshopMapUrl(id),
    isProposed: true,
    // Une carte embarquée a déjà pris la place de l'ancienne : plus rien à comparer.
    former:
      ALL_MAPS.find((entry) => entry.id === replaces && !entry.url.endsWith(`/${id}.json`)) ?? null,
  };
}

async function readMap(url: string): Promise<CustomMap> {
  if (!url.endsWith(".json")) {
    return customMapFromTiled(await loadTiledMap(url));
  }
  const reading = parseCustomMap(await (await fetch(url)).text());
  if (!reading.ok) {
    throw new Error(`Carte illisible (${reading.error}) : ${reading.detail}`);
  }
  return reading.map;
}

function standInsOf(map: CustomMap, count: SpawnTeamCount): Cast {
  const zones = map.spawns[count] ?? [];
  const isSideBySide = Math.abs((zones[0]?.[0]?.x ?? 0) - (zones[1]?.[0]?.x ?? 0)) > map.width / 2;
  return zones.flatMap((zone, team) =>
    STAND_INS.flatMap((pokemon, rank) => {
      const cell = zone[rank * 2];
      if (cell === undefined) {
        return [];
      }
      const isFirstHalf = isSideBySide ? cell.x < map.width / 2 : cell.y < map.height / 2;
      const looks = isSideBySide
        ? isFirstHalf
          ? "east"
          : "west"
        : isFirstHalf
          ? "south"
          : "north";
      return [[pokemon, cell.x, cell.y, team, looks] as const];
    }),
  );
}

const FACING = {
  north: Direction.North,
  east: Direction.East,
  south: Direction.South,
  west: Direction.West,
} as const;

/** Every map, of the game and proposed, to look at, comment on and try (`pnpm dev:map`). */
export function createMapViewerScreen(
  navigate: Navigate,
  backend: RendererBackend,
): Screen<"map-editor"> {
  const root = el("div", "mv-root", "map-viewer");
  const list = el("nav", "mv-list", "map-viewer-list");
  const view = el("div", "mv-view");
  const card = el("aside", "mv-card", "map-viewer-card");
  const message = el("p", "mv-message", "map-viewer-message");
  const frames = el("span", "mv-frames", "map-viewer-frames");
  const remark = createRemarkBox();
  const listeners = new AbortController();

  let entries: Entry[] = ALL_MAPS.map(gameEntry);
  let shown: Shown | null = null;
  let map: CustomMap | null = null;
  let definition: MapDefinition | null = null;
  let teamCount: SpawnTeamCount = 2;
  let stage: GameStage | null = null;
  let combat: CombatScene | null = null;
  let detachPointer: (() => void) | null = null;
  let unbindInput: (() => void) | null = null;
  let latestShow = 0;
  let isDisposed = false;

  function button(label: string, testId: string, action: () => void): HTMLButtonElement {
    const node = el("button", "tb-btn", testId);
    node.type = "button";
    node.textContent = label;
    node.addEventListener("click", action);
    return node;
  }

  function toggle(
    label: string,
    testId: string,
    field: "isGridVisible" | "areZonesVisible",
  ): HTMLButtonElement {
    const node = button(label, testId, () => {
      session[field] = !session[field];
      node.setAttribute("aria-pressed", String(session[field]));
      applyLook();
    });
    node.setAttribute("aria-pressed", String(session[field]));
    return node;
  }

  function rotate(step: 1 | -1): void {
    session.quarter += step;
    combat?.rotateCamera(step);
  }

  /** The drawings of the scenery side by side: only the drawing changes, the camera stays. */
  function createTrialBar(): HTMLElement {
    const bar = el("div", "mv-trials", "map-viewer-trials");
    const row = el("div", "mv-row");
    const note = el("p", "mv-trial-note");
    const thickness = el("label", "mv-trial-thickness");
    const slider = el("input", "", "map-viewer-outline");
    slider.type = "range";
    slider.min = "0.5";
    slider.max = "2";
    slider.step = "0.25";
    slider.value = String(session.outline);
    const value = el("span");
    thickness.append("Épaisseur du trait", slider, value);
    const nodes = SCENERY_TRIALS.map((trial, index) =>
      button(`${index} ${trial.name}`, "map-viewer-trial", () => choose(index)),
    );
    const choose = (index: number): void => {
      session.trial = index;
      const trial = SCENERY_TRIALS[index];
      for (const [at, node] of nodes.entries()) {
        node.setAttribute("aria-pressed", String(at === index));
      }
      note.textContent = trial?.note ?? "";
      thickness.style.visibility = trial?.look ? "visible" : "hidden";
      value.textContent = `${session.outline} px`.replace(".", ",");
      applyTrial();
    };
    slider.addEventListener("input", () => {
      session.outline = Number(slider.value);
      choose(session.trial);
    });
    window.addEventListener(
      "keydown",
      (event) => {
        const index = event.code.startsWith("Digit") ? Number(event.code.slice(5)) : -1;
        if (index in SCENERY_TRIALS && !(event.target instanceof HTMLTextAreaElement)) {
          event.preventDefault();
          event.stopPropagation();
          choose(index);
        }
      },
      { signal: listeners.signal, capture: true },
    );
    row.append(...nodes);
    bar.append(row, note, thickness);
    choose(session.trial);
    return bar;
  }

  function applyTrial(): void {
    const look = SCENERY_TRIALS[session.trial]?.look ?? null;
    combat?.setSceneryLook(look === null ? null : { ...look, outline: session.outline });
  }

  function applyLook(): void {
    applyTrial();
    combat?.setGridVisible(session.isGridVisible);
    const zones = session.areZonesVisible ? (map?.spawns[teamCount] ?? []) : [];
    combat?.setSpawnZoneHighlights(
      zones.map((positions, team) => ({
        positions,
        color: teamColorByIndex(team),
        alpha: ZONE_ALPHA,
      })),
    );
  }

  function clearStage(): void {
    detachPointer?.();
    detachPointer = null;
    combat?.dispose();
    combat = null;
    stage?.dispose();
    stage = null;
  }

  async function show(next: Shown): Promise<void> {
    const turn = ++latestShow;
    const isStale = (): boolean => turn !== latestShow || isDisposed;
    shown = next;
    session.key = next.entry.key;
    map = null;
    definition = null;
    remark.open(next.entry.key);
    clearStage();
    renderList();
    renderCard();
    const { fault } = next.entry;
    message.textContent = fault === null ? "Chargement…" : `Carte à corriger : ${fault}`;
    message.hidden = false;
    if (fault !== null) {
      return;
    }
    const url =
      next.isFormer && next.entry.former !== null ? next.entry.former.url : next.entry.url;
    const read = await readMap(url);
    if (isStale()) {
      return;
    }
    map = read;
    definition = mapDefinitionOf(read);
    const counts = Object.keys(read.spawns).map(Number).filter(isSpawnTeamCount);
    teamCount = counts.includes(teamCount) ? teamCount : (counts[0] ?? 2);
    renderCard();

    const cast =
      next.isFormer || next.entry.cast.length === 0 ? standInsOf(read, teamCount) : next.entry.cast;
    await preloadCombatSprites(cast.map(([pokemon]) => pokemon));
    if (isStale()) {
      return;
    }
    const newStage = mountGameStage(view);
    const scene = backend.createCombatScene({
      canvas: newStage.canvas,
      mapUrl: url,
      pokemon: [],
      zoomLevels: ZOOM_LEVELS,
    });
    stage = newStage;
    combat = scene;
    const pointer = attachPointerSourceForScene(newStage.canvas, scene);
    detachPointer = () => pointer?.dispose();
    const panel = createTileInfoPanel();
    const corner = el("div", "mv-tile");
    corner.append(panel.element);
    newStage.screenLayer.append(corner);
    scene.onTileHover((pick) => {
      const facts =
        pick === null || map === null || definition === null
          ? null
          : tileFacts(map, definition, teamCount, pick);
      if (facts === null) {
        panel.hide();
      } else {
        panel.update(facts);
      }
    });
    await scene.ready;
    if (isStale()) {
      return;
    }
    for (const [pokemonId, x, y, team, looks] of cast) {
      scene.addPokemon({
        pokemonId,
        spawn: { x, y },
        team: team + 1,
        facing: worldFacingFromDirection(FACING[looks]),
      });
    }
    scene.frameMap();
    for (let turned = 0; turned !== session.quarter; turned += Math.sign(session.quarter)) {
      scene.rotateCamera(session.quarter > 0 ? 1 : -1);
    }
    applyLook();
    await scene.whenReady();
    if (!isStale()) {
      message.hidden = true;
      view.dataset.shown = `${next.entry.key}${next.isFormer ? ":ancienne" : ""}`;
    }
  }

  function open(next: Shown): void {
    delete view.dataset.shown;
    show(next).catch((error: unknown) => {
      message.hidden = false;
      message.textContent = error instanceof Error ? error.message : String(error);
    });
  }

  function tryMap(): void {
    if (map !== null) {
      navigate("combat", mapTrialParams(map, teamCount));
    }
  }

  function renderList(): void {
    const groups = [...new Set(entries.map(({ group }) => group))].sort(
      (a, b) => Number(b === STADIUM) - Number(a === STADIUM) || a.localeCompare(b, "fr"),
    );
    list.replaceChildren(
      ...groups.map((group) => {
        const section = el("section", "mv-group");
        const title = el("h2", "mv-group-title");
        title.textContent = group;
        const byProposal = entries
          .filter((entry) => entry.group === group)
          .sort((a, b) => Number(b.isProposed) - Number(a.isProposed));
        section.append(
          title,
          ...byProposal.map((entry) => {
            const node = button(entry.name, "map-viewer-entry", () =>
              open({ entry, isFormer: false }),
            );
            node.dataset.key = entry.key;
            node.setAttribute("aria-current", String(entry.key === shown?.entry.key));
            const mark = el("span", "mv-mark");
            mark.dataset.kind =
              entry.fault === null ? (entry.isProposed ? "proposed" : "game") : "fault";
            mark.textContent =
              entry.fault === null ? (entry.isProposed ? "proposition" : "en jeu") : "à corriger";
            node.append(mark);
            return node;
          }),
        );
        return section;
      }),
    );
  }

  function renderCard(): void {
    if (shown === null) {
      return;
    }
    const { entry, isFormer } = shown;
    const title = el("h1", "mv-title");
    title.textContent = isFormer ? `${entry.name}, l'ancienne` : entry.name;
    const place = el("p", "mv-place");
    place.textContent =
      map === null ? entry.place : `${entry.place} · ${map.width} × ${map.height} cases`;
    const intent = el("p", "mv-intent");
    intent.textContent = isFormer ? (entry.former?.description.fr ?? "") : entry.intent;
    const parts: HTMLElement[] = [title, place, intent];

    if (entry.former !== null) {
      parts.push(
        button(isFormer ? "Voir la nouvelle" : "Voir l'ancienne", "map-viewer-compare", () =>
          open({ entry, isFormer: !isFormer }),
        ),
      );
    }

    const looks = el("div", "mv-row");
    looks.append(
      button("⟲ A", "map-viewer-left", () => rotate(-1)),
      button("E ⟳", "map-viewer-right", () => rotate(1)),
      button("Tout voir", "map-viewer-frame", () => combat?.frameMap()),
      toggle("Grille", "map-viewer-grid", "isGridVisible"),
      toggle("Départs", "map-viewer-zones", "areZonesVisible"),
    );
    parts.push(looks);

    if (map !== null) {
      const drawn = map;
      const { errors, warnings } = checkCustomMap(drawn);
      const trial = el("div", "mv-row");
      const formats = el("select", "tb-btn", "map-viewer-format");
      formats.setAttribute("aria-label", "Nombre d'équipes");
      for (const count of Object.keys(drawn.spawns).map(Number).filter(isSpawnTeamCount)) {
        const option = el("option");
        option.value = String(count);
        option.textContent = `${count} équipes`;
        option.selected = count === teamCount;
        formats.append(option);
      }
      formats.addEventListener("change", () => {
        const count = Number(formats.value);
        if (isSpawnTeamCount(count)) {
          teamCount = count;
          applyLook();
        }
      });
      const tryButton = button("Lancer un combat d'essai", "map-viewer-try", tryMap);
      tryButton.dataset.variant = "primary";
      tryButton.disabled = errors.length > 0;
      trial.append(formats, tryButton);
      parts.push(trial);
      if (entry.isProposed && errors.length + warnings.length > 0) {
        const faults = el("ul", "mv-faults");
        for (const finding of [...errors, ...warnings]) {
          const line = el("li");
          line.textContent = findingText(finding, drawn);
          faults.append(line);
        }
        parts.push(faults);
      }
    }
    card.replaceChildren(...parts, remark.element);
  }

  async function refresh(): Promise<void> {
    const proposed = (await fetchWorkshopMaps()).map(proposedEntry);
    if (isDisposed) {
      return;
    }
    entries = [...proposed, ...ALL_MAPS.map(gameEntry)];
    const wanted = entries.find(({ key }) => key === session.key) ?? entries[0];
    if (wanted !== undefined) {
      open({ entry: wanted, isFormer: shown?.isFormer === true && wanted.former !== null });
    }
  }

  const refreshOrSay = (): void => {
    refresh().catch((error: unknown) => {
      message.hidden = false;
      message.textContent = `Les propositions ne se chargent pas : ${String(error)}`;
      renderList();
    });
  };

  function countFrames(): void {
    let count = 0;
    let since = performance.now();
    const tick = (now: number): void => {
      if (isDisposed) {
        return;
      }
      count++;
      if (now - since >= FPS_PERIOD_MS) {
        frames.textContent = `${Math.round((count * 1000) / (now - since))} images/s`;
        count = 0;
        since = now;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  return {
    mount(host) {
      releaseTrialMap();
      view.append(message, frames, createTrialBar());
      root.append(list, view, card);
      host.append(root);
      unbindInput = registerMenuInput(() => false, {
        moveCursor: (direction) => combat?.moveCursor(direction),
        confirmCursorTile: () => false,
        cancel: () => false,
        cycleTarget: () => false,
        rotateCamera: rotate,
        panCamera: (deltaX, deltaY) => combat?.panCameraByPixels(deltaX, deltaY),
        zoomCamera: (step) => combat?.zoomCamera(step),
        setZoomLevel: (index) => combat?.setZoomLevel(index),
        scrollLog: () => undefined,
        toggleLog: () => undefined,
        scrollTimeline: () => undefined,
        openCombatMenu: () => false,
      });
      let reload: ReturnType<typeof setTimeout> | undefined;
      const onChange = (): void => {
        clearTimeout(reload);
        reload = setTimeout(refreshOrSay, RELOAD_DELAY_MS);
      };
      import.meta.hot?.on(MAPS_CHANGED_EVENT, onChange);
      listeners.signal.addEventListener("abort", () => {
        clearTimeout(reload);
        import.meta.hot?.off(MAPS_CHANGED_EVENT, onChange);
      });
      countFrames();
      refreshOrSay();
    },
    dispose() {
      isDisposed = true;
      listeners.abort();
      unbindInput?.();
      clearStage();
      remark.dispose();
      root.remove();
    },
  };
}
