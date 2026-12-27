import {
  type CustomMap,
  checkCustomMap,
  columnAt,
  isSpawnTeamCount,
  type MapCheck,
  type MapFinding,
  pileHeight,
} from "@pokemon-tactic/data";
import type { MapEditorStage, MapMark } from "@pokemon-tactic/render-babylon";
import { teamColorByIndex } from "@pokemon-tactic/render-ports";
import { type CameraControl, createCameraControlHint, type Modal } from "@pokemon-tactic/ui-dom";
import {
  type Cell,
  cellAtLevel,
  MAP_SIDES,
  type MapPick,
  type MapSide,
  pickOnMap,
  varyGround,
} from "@pokemon-tactic/view-core";
import { LOAD_FAILURE_KEYS } from "../app/load-failure";
import type { Navigate, Screen } from "../app/screen-manager";
import {
  MAP_AREA_ALPHA,
  MAP_AREA_COLOR,
  MAP_AREA_REMOVE_COLOR,
  MAP_FAULT_ALPHA,
  MAP_FAULT_COLOR,
  MAP_WARNING_COLOR,
  MAP_ZONE_ALPHA,
  MAP_ZONE_IDLE_ALPHA,
} from "../constants";
import { t } from "../i18n";
import type { BoardInputConsumer } from "../input/input-router";
import { cameraKeyLabels } from "../input/key-legend";
import type { RendererBackend } from "../renderer-backend";
import { getCursorSheetUrl, getInputPromptSheetUrl } from "../team/asset-paths";
import { createMenuMusicMuteButton } from "../ui/dom/panels/settings-panel";
import { renderPreservingFocus } from "../ui/dom/preserve-focus";
import {
  cancelToModalOrBack,
  el,
  registerMenuInput,
  screenHeader,
  screenHeaderSpacer,
} from "../ui/dom/screens/elements";
import { buildPalette, filterPalette } from "./editor-palette";
import {
  actionOf,
  aimsAtDecorations,
  applyAction,
  applyArea,
  type EditorAction,
  type EditorSelection,
  ghostOf,
  pickedSelection,
  targetCell,
} from "./editor-tools";
import { findingText } from "./finding-text";
import {
  newFlatMap,
  openConfirmModal,
  openNewMapModal,
  openOpenMapModal,
  openResizeModal,
} from "./map-dialogs";
import { createMapHistory, type MapHistory } from "./map-history";
import {
  freeMapName,
  identityToSave,
  isDraft,
  isMapSaved,
  loadDraft,
  saveDraft,
  savedMapText,
  saveMap,
} from "./map-storage";
import { mapTrialParams, releaseTrialMap } from "./map-trial";
import { loadDecorationPictures } from "./thumbnails";

/** A fast drag skips cells: the line between two points of the pointer is walked this finely. */
const DRAG_STEP_PIXELS = 6;
/** Below it, a press of the wheel is a click (the pipette) and not a slide of the view. */
const CLICK_SLOP_PIXELS = 4;
const MIDDLE_BUTTON = 1;
const RIGHT_BUTTON = 2;

interface Point {
  readonly x: number;
  readonly y: number;
}

/** What survives a trial battle, the screen being taken down meanwhile. */
interface EditorSession {
  history: MapHistory;
  selection: EditorSelection;
  /** The map as it was created or opened: leaving it untouched loses nothing. */
  untouched: CustomMap | null;
  /** What the map's entry held when last opened or saved here: anything else comes from another tab. */
  knownText: string | null;
}

/** What the drawings and key caps of the battle's camera legend are made from. */
const cameraLegend = {
  getInputPromptSheetUrl,
  getCursorSheetUrl,
  getCameraKeyLabels: cameraKeyLabels,
};

const FIRST_SELECTION: EditorSelection = {
  mode: "blocks",
  tool: "place",
  area: "cell",
  blockId: "grass",
  decorationKind: "tree",
  teamCount: 2,
  team: 0,
};

let session: EditorSession | null = null;

/** The map left in the draft, whose changes are of unknown age, or a new one. */
function openSession(): EditorSession {
  const draft = loadDraft();
  const map = draft?.map ?? newFlatMap();
  window.addEventListener("beforeunload", warnBeforeLoss);
  return {
    history: createMapHistory(map),
    selection: FIRST_SELECTION,
    untouched: draft === null ? map : null,
    knownText: draft?.knownText ?? null,
  };
}

/**
 * The browser asks before closing or reloading a page whose map would not come back: the storage
 * is full, or another tab wrote its own draft over this one. On every screen: the map waits in
 * memory behind the menu and a trial too.
 */
function warnBeforeLoss(event: BeforeUnloadEvent): void {
  const map = session?.history.current();
  if (map !== undefined && map !== session?.untouched && !isMapSaved(map) && !isDraft(map)) {
    event.preventDefault();
  }
}

/** Findings whose cells are wrong in themselves; the others point at a whole zone. */
const CELL_FAULTS: ReadonlySet<MapFinding["code"]> = new Set([
  "blocked-spawns",
  "covered-spawns",
  "stuck-spawns",
  "shared-spawns",
  "empty-cells",
  "decoration-outside",
  "decoration-overlap",
  "decoration-ground",
]);

export function createMapEditorScreen(
  navigate: Navigate,
  backend: RendererBackend,
): Screen<"map-editor"> {
  let root: HTMLElement | null = null;
  let stage: MapEditorStage | null = null;
  let modal: Modal | null = null;
  let unbindInput: (() => void) | null = null;
  const listeners = new AbortController();

  session ??= openSession();
  const state = session;
  let map = state.history.current();
  let check: MapCheck = checkCustomMap(map);
  let focusedFinding: MapFinding | null = null;
  let notice: string | null = null;
  let pointer: Point | null = null;
  let isPressed = false;

  const palette = el("aside", "me-palette", "map-palette");
  const checker = el("section", "me-checker", "map-checker");
  const canvas = el("canvas", "me-canvas", "map-canvas");
  const nameInput = el("input", "me-input me-name", "map-name");
  const searchInput = el("input", "me-input", "map-search");
  const saveState = el("span", "me-save-state", "map-save-state");
  const undoButton = iconButton("↶", t("mapEditor.undo"), "map-undo", () => undo());
  undoButton.title = `${t("mapEditor.undo")} (Ctrl+Z)`;
  const redoButton = iconButton("↷", t("mapEditor.redo"), "map-redo", () => redo());
  redoButton.title = `${t("mapEditor.redo")} (Ctrl+Y)`;
  const tryButton = headerButton(t("mapEditor.try"), "map-try", () => tryMap());
  tryButton.dataset.variant = "primary";

  function headerButton(label: string, testId: string, action: () => void): HTMLButtonElement {
    const node = el("button", "tb-btn", testId);
    node.type = "button";
    node.textContent = label;
    node.addEventListener("click", action);
    return node;
  }

  function iconButton(
    icon: string | HTMLElement,
    label: string,
    testId: string,
    action: () => void,
  ): HTMLButtonElement {
    const node = headerButton("", testId, action);
    node.classList.add("me-icon-btn");
    node.append(icon);
    node.setAttribute("aria-label", label);
    node.title = label;
    return node;
  }

  // --- State ---------------------------------------------------------------

  function select(change: Partial<EditorSelection>): void {
    if (change.mode !== undefined && change.mode !== state.selection.mode) {
      searchInput.value = "";
    }
    state.selection = { ...state.selection, ...change };
    renderPalette();
    paintMarks();
    aim();
  }

  /** Shows a map without recording it: the middle of a drag. */
  function preview(next: CustomMap): void {
    map = next;
    stage?.setMap(map);
  }

  /** Whatever changed the map ends here: checked, kept for a reload, shown. */
  function settle(options: { readonly recenter?: boolean } = {}): void {
    map = state.history.current();
    check = checkCustomMap(map);
    focusedFinding = null;
    notice = saveDraft(map, state.knownText) ? null : t("mapEditor.saveFailed");
    stage?.setMap(map, options);
    paintMarks();
    renderHeader();
    renderPalette();
    renderChecker();
    aim();
  }

  function undo(): void {
    if (state.history.undo()) {
      settle();
    }
  }

  function redo(): void {
    if (state.history.redo()) {
      settle();
    }
  }

  function openMap(next: CustomMap, savedText: string | null = null): void {
    state.history = createMapHistory(next);
    state.untouched = next;
    state.knownText = savedText;
    settle({ recenter: true });
  }

  /** Goes on at once if the map is safe, asks first otherwise. */
  function leavingMap(goOn: () => void): void {
    if (map === state.untouched || isMapSaved(map)) {
      goOn();
      return;
    }
    modal = openConfirmModal({
      title: t("mapEditor.confirm.discardTitle"),
      question: t("mapEditor.confirm.discard", { name: map.name }),
      confirmLabel: t("mapEditor.confirm.discardYes"),
      onConfirm: goOn,
    });
  }

  /** The sides of the grid where the camera shows them: top left, top right, bottom left, bottom right. */
  function sidesOnScreen(): [MapSide, MapSide, MapSide, MapSide] | null {
    if (stage === null) {
      return null;
    }
    const { width, height } = map;
    const middles: Record<MapSide, { x: number; y: number }> = {
      north: stage.clientPointOf(width / 2, 0, 0),
      east: stage.clientPointOf(width, height / 2, 0),
      south: stage.clientPointOf(width / 2, height, 0),
      west: stage.clientPointOf(0, height / 2, 0),
    };
    const across = (side: MapSide, other: MapSide): number => middles[side].x - middles[other].x;
    const [a, b, c, d] = [...MAP_SIDES].sort((side, other) => middles[side].y - middles[other].y);
    if (a === undefined || b === undefined || c === undefined || d === undefined) {
      return null;
    }
    const [topLeft, topRight] = across(a, b) < 0 ? [a, b] : [b, a];
    const [bottomLeft, bottomRight] = across(c, d) < 0 ? [c, d] : [d, c];
    return [topLeft, topRight, bottomLeft, bottomRight];
  }

  function resize(): void {
    const sides = sidesOnScreen();
    if (sides !== null) {
      modal = openResizeModal(map, sides, (next) => {
        state.history.push(next);
        settle();
      });
    }
  }

  function toggleVariedGround(): void {
    state.history.push(varyGround(map, map.hasVariedGround !== true));
    settle();
  }

  function save(): void {
    const { name: ownName } = map;
    const { id, name, isApart } = identityToSave(map, state.knownText);
    if (isApart || name !== ownName) {
      state.history.amend((step) => ({
        ...step,
        id,
        name: step.name === ownName ? name : step.name,
      }));
      map = state.history.current();
    }
    if (saveMap(map)) {
      state.knownText = savedMapText(map.id);
      saveDraft(map, state.knownText);
      notice = isApart ? t("mapEditor.savedApart", { name }) : null;
    } else {
      notice = t("mapEditor.saveFailed");
    }
    renderHeader();
  }

  function tryMap(): void {
    if (check.errors.length > 0) {
      return;
    }
    const { teamCount } = state.selection;
    const painted = Object.keys(map.spawns).map(Number).filter(isSpawnTeamCount);
    const played = map.spawns[teamCount] === undefined ? painted[0] : teamCount;
    if (played !== undefined) {
      navigate("combat", mapTrialParams(map, played));
    }
  }

  // --- Panels --------------------------------------------------------------

  function renderHeader(): void {
    if (document.activeElement !== nameInput) {
      nameInput.value = map.name;
    }
    const isSaved = isMapSaved(map);
    saveState.textContent = notice ?? t(isSaved ? "mapEditor.saved" : "mapEditor.unsaved");
    saveState.dataset.state = notice === null ? (isSaved ? "saved" : "unsaved") : "failed";
    undoButton.disabled = !state.history.canUndo();
    redoButton.disabled = !state.history.canRedo();
    const isPlayable = check.errors.length === 0;
    tryButton.disabled = !isPlayable;
    tryButton.title = isPlayable ? "" : t("mapEditor.check.blocked");
  }

  function renderPalette(): void {
    const scrollTop = palette.querySelector(".me-items")?.scrollTop ?? 0;
    renderPreservingFocus(palette, () => {
      palette.replaceChildren(
        ...buildPalette(map, state.selection, searchInput, select, toggleVariedGround),
      );
      filterPalette(palette, searchInput.value);
    });
    const items = palette.querySelector(".me-items");
    if (items !== null) {
      items.scrollTop = scrollTop;
    }
  }

  function findingRow(finding: MapFinding): HTMLLIElement {
    const row = el("li");
    const node = el("button", "me-finding", `map-finding-${finding.code}`);
    node.type = "button";
    node.textContent = findingText(finding, state.history.current());
    node.addEventListener("click", () => showFinding(finding));
    row.append(node);
    return row;
  }

  function renderChecker(): void {
    renderPreservingFocus(checker, () => {
      const isReady = check.errors.length === 0;
      checker.dataset.state = isReady ? "ready" : "faulty";
      const status = el("h2", "me-checker-title", "map-checker-status");
      status.textContent = t(isReady ? "mapEditor.check.ready" : "mapEditor.check.errors");
      checker.replaceChildren(status);
      if (!isReady) {
        const errors = el("ul", "me-findings", "map-errors");
        errors.append(...check.errors.map(findingRow));
        checker.append(errors);
      }
      if (check.warnings.length > 0) {
        const title = el("h2", "me-checker-title me-checker-warnings");
        title.textContent = t("mapEditor.check.warnings");
        const warnings = el("ul", "me-findings me-warnings", "map-warnings");
        warnings.append(...check.warnings.map(findingRow));
        checker.append(title, warnings);
      }
    });
  }

  function showFinding(finding: MapFinding): void {
    focusedFinding = finding;
    if ("teamCount" in finding) {
      select({
        mode: "spawns",
        teamCount: finding.teamCount,
        ...("team" in finding ? { team: finding.team } : {}),
      });
    } else if (finding.code === "no-spawns") {
      select({ mode: "spawns", team: 0 });
    }
    paintMarks();
    const [cell] = finding.cells;
    if (cell !== undefined) {
      stage?.showCell(cell.x, cell.y);
    }
  }

  // --- Scene ---------------------------------------------------------------

  /** Each cell gets one mark at most: a fault takes the place of the zone it is in. */
  function paintMarks(area: MapMark | null = null): void {
    const { mode, teamCount } = state.selection;
    const marks: MapMark[] = [];
    const taken = new Set<string>();
    const mark = (points: readonly Point[], look: Omit<MapMark, "cells">): void => {
      const cells = points.filter(({ x, y }) => !taken.has(`${x},${y}`));
      for (const { x, y } of cells) {
        taken.add(`${x},${y}`);
      }
      marks.push({ ...look, cells });
    };
    if (area !== null) {
      mark(area.cells, area);
    }
    const markFinding = (finding: MapFinding, color: number): void =>
      mark(finding.cells, {
        color,
        alpha: MAP_FAULT_ALPHA,
        ...("team" in finding ? { label: String(finding.team + 1) } : {}),
      });
    for (const finding of check.errors) {
      if (finding === focusedFinding || CELL_FAULTS.has(finding.code)) {
        markFinding(finding, MAP_FAULT_COLOR);
      }
    }
    if (focusedFinding !== null && check.warnings.includes(focusedFinding)) {
      markFinding(focusedFinding, MAP_WARNING_COLOR);
    }
    const alpha = mode === "spawns" ? MAP_ZONE_ALPHA : MAP_ZONE_IDLE_ALPHA;
    map.spawns[teamCount]?.forEach((cells, team) => {
      mark(cells, { color: teamColorByIndex(team + 1), alpha, label: String(team + 1) });
    });
    stage?.setMarks(marks);
  }

  function pickAt(from: CustomMap, point: Point, action: EditorAction): MapPick | null {
    return stage === null
      ? null
      : pickOnMap(from, stage.rayAt(point.x, point.y), {
          withDecorations: aimsAtDecorations(state.selection, action),
        });
  }

  /** Redraws the ghost under the pointer, wherever it stopped. */
  function aim(): void {
    if (pointer === null) {
      stage?.setGhost(null);
      return;
    }
    const action = actionOf(state.selection, false);
    const pick = pickAt(map, pointer, action);
    stage?.setGhost(pick === null ? null : ghostOf(map, state.selection, action, pick));
  }

  function usePipette(point: Point): void {
    const pick =
      stage === null
        ? null
        : pickOnMap(map, stage.rayAt(point.x, point.y), { withDecorations: true });
    const picked = pick === null ? null : pickedSelection(map, state.selection, pick);
    if (picked !== null) {
      select(picked);
    }
  }

  /**
   * One press, held or not. Every cell is aimed at on the map as it was when the press began, and
   * changed once: holding the button lays a floor, never a tower.
   */
  function startStroke(event: PointerEvent, isRemoving: boolean): void {
    const before = map;
    const action = actionOf(state.selection, isRemoving);
    const touched = new Set<string>();
    let last: Point = { x: event.clientX, y: event.clientY };

    const touch = (point: Point): boolean => {
      const pick = pickAt(before, point, action);
      const cell = pick === null ? null : targetCell(before, state.selection, action, pick);
      if (pick === null || cell === null || touched.has(`${cell.x},${cell.y}`)) {
        return false;
      }
      touched.add(`${cell.x},${cell.y}`);
      const next = applyAction(map, state.selection, action, pick);
      if (next === null) {
        return false;
      }
      map = next;
      return true;
    };
    const strokeTo = (point: Point): void => {
      const distance = Math.hypot(point.x - last.x, point.y - last.y);
      const steps = Math.max(1, Math.ceil(distance / DRAG_STEP_PIXELS));
      let isChanged = false;
      for (let step = 1; step <= steps; step++) {
        const along = step / steps;
        isChanged =
          touch({
            x: last.x + (point.x - last.x) * along,
            y: last.y + (point.y - last.y) * along,
          }) || isChanged;
      }
      last = point;
      if (isChanged) {
        preview(map);
        paintMarks();
      }
    };

    stage?.setGhost(null);
    strokeTo(last);
    trackPointer(event, strokeTo, () => {
      if (map === before) {
        aim();
      } else {
        state.history.push(map);
        settle();
      }
    });
  }

  /**
   * One press that draws a zone, from corner to corner. Always worked out again from the map as it
   * was, so that what is seen before letting go is what stays, and one undo takes it all back.
   */
  function startArea(event: PointerEvent, isRemoving: boolean): void {
    const before = map;
    const action = actionOf(state.selection, isRemoving);
    const start: Point = { x: event.clientX, y: event.clientY };
    const pick = pickAt(before, start, action);
    const from = pick === null ? null : targetCell(before, state.selection, action, pick);
    if (pick === null || from === null) {
      return;
    }
    const height = pileHeight(columnAt(before, from.x, from.y));
    const crossed = (point: Point): Cell | null =>
      stage === null ? null : cellAtLevel(stage.rayAt(point.x, point.y), height);
    // Pressed on the side of a cube or on a tree, the pointer is over another cell of the ground.
    const pressed = crossed(start) ?? from;
    const isTakingAway =
      action === "remove" || (state.selection.mode === "spawns" && state.selection.team === null);
    let shown = "";
    const stretchTo = (point: Point): void => {
      const reached = crossed(point) ?? pressed;
      const to = { x: reached.x + from.x - pressed.x, y: reached.y + from.y - pressed.y };
      const key = `${to.x},${to.y}`;
      if (key === shown) {
        return;
      }
      shown = key;
      const { map: next, cells } = applyArea(before, state.selection, action, pick, to);
      preview(next);
      // Starting cells already show in the colour of their team.
      const isPainting = state.selection.mode === "spawns" && !isTakingAway;
      const color = isTakingAway ? MAP_AREA_REMOVE_COLOR : MAP_AREA_COLOR;
      paintMarks(isPainting ? null : { cells, color, alpha: MAP_AREA_ALPHA });
    };

    stage?.setGhost(null);
    stretchTo(start);
    trackPointer(event, stretchTo, () => {
      if (map === before) {
        paintMarks();
        aim();
      } else {
        state.history.push(map);
        settle();
      }
    });
  }

  function startPress(event: PointerEvent, isRemoving: boolean): void {
    if (state.selection.area === "cell") {
      startStroke(event, isRemoving);
    } else {
      startArea(event, isRemoving);
    }
  }

  function startPan(event: PointerEvent, onClick: () => void): void {
    const start = { x: event.clientX, y: event.clientY };
    let last: Point = start;
    let isPanning = false;
    stage?.setGhost(null);
    trackPointer(
      event,
      (point) => {
        isPanning ||= Math.hypot(point.x - start.x, point.y - start.y) > CLICK_SLOP_PIXELS;
        if (isPanning) {
          stage?.panCameraByPixels(point.x - last.x, point.y - last.y);
          last = point;
        }
      },
      () => {
        if (!isPanning) {
          onClick();
        }
        aim();
      },
    );
  }

  /** Follows one press until it ends, even off the canvas. */
  function trackPointer(
    event: PointerEvent,
    onMove: (point: Point) => void,
    onEnd: () => void,
  ): void {
    const { pointerId } = event;
    const press = new AbortController();
    const signal = AbortSignal.any([press.signal, listeners.signal]);
    isPressed = true;
    canvas.setPointerCapture(pointerId);
    canvas.addEventListener(
      "pointermove",
      (move) => {
        if (move.pointerId === pointerId) {
          pointer = { x: move.clientX, y: move.clientY };
          onMove(pointer);
        }
      },
      { signal },
    );
    const end = (up: PointerEvent): void => {
      if (up.pointerId === pointerId) {
        press.abort();
        isPressed = false;
        onEnd();
      }
    };
    canvas.addEventListener("pointerup", end, { signal });
    canvas.addEventListener("pointercancel", end, { signal });
    canvas.addEventListener("lostpointercapture", end, { signal });
  }

  function onPointerDown(event: PointerEvent): void {
    if (isPressed) {
      return;
    }
    // Leaves the name field, whose letters would otherwise go on being typed.
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    // The middle button would start the browser's own scrolling.
    event.preventDefault();
    pointer = { x: event.clientX, y: event.clientY };
    if (event.button === MIDDLE_BUTTON) {
      startPan(event, () => usePipette({ x: event.clientX, y: event.clientY }));
    } else if (event.shiftKey) {
      startPan(event, () => undefined);
    } else if (event.button === RIGHT_BUTTON) {
      startPress(event, true);
    } else if (state.selection.tool === "pick" && state.selection.mode !== "spawns") {
      usePipette(pointer);
    } else {
      startPress(event, false);
    }
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (!(event.ctrlKey || event.metaKey) || document.querySelector("dialog[open]")) {
      return;
    }
    // By letter, not by place: Z is not at the same place on every keyboard.
    const key = event.key.toLowerCase();
    if (event.target === searchInput && key !== "s") {
      return;
    }
    if (event.target === nameInput) {
      if (key !== "s") {
        return;
      }
      // Takes the name being typed before saving.
      nameInput.blur();
    }
    if (key !== "z" && key !== "y" && key !== "s") {
      return;
    }
    event.preventDefault();
    if (isPressed) {
      // The gesture under way is not a step yet: it must end before anything is taken back or saved.
      return;
    }
    if (key === "s") {
      save();
    } else if (key === "z" && !event.shiftKey) {
      undo();
    } else {
      redo();
    }
  }

  /** The camera answers the same keys as in battle; the rest of the board has no meaning here. */
  const board: BoardInputConsumer = {
    moveCursor: () => undefined,
    confirmCursorTile: () => false,
    cancel: () => false,
    cycleTarget: () => false,
    rotateCamera: (step) => stage?.rotateCamera(step),
    panCamera: (deltaX, deltaY) => stage?.panCameraByPixels(deltaX, deltaY),
    zoomCamera: (step) => stage?.zoomCamera(step),
    setZoomLevel: (index) => stage?.setZoomLevel(index),
    scrollLog: () => undefined,
    toggleLog: () => undefined,
    scrollTimeline: () => undefined,
    openCombatMenu: () => false,
  };

  function goBack(): void {
    navigate("main-menu", undefined);
  }

  // --- Layout --------------------------------------------------------------

  function buildHeader(): HTMLElement {
    const header = screenHeader(goBack);
    nameInput.type = "text";
    nameInput.maxLength = 40;
    nameInput.setAttribute("aria-label", t("mapEditor.name"));
    nameInput.addEventListener("change", () => {
      const name = nameInput.value.trim();
      if (name !== "" && name !== map.name) {
        state.history.push({ ...map, name: freeMapName(name, map.id) });
        settle();
      }
      nameInput.value = map.name;
    });
    searchInput.type = "search";
    searchInput.placeholder = t("mapEditor.search");
    searchInput.setAttribute("aria-label", t("mapEditor.search"));
    searchInput.addEventListener("input", () => filterPalette(palette, searchInput.value));
    const saveButton = headerButton(t("mapEditor.save"), "map-save", save);
    header.append(
      nameInput,
      saveState,
      screenHeaderSpacer(),
      undoButton,
      redoButton,
      headerButton(t("mapEditor.resize"), "map-resize", resize),
      headerButton(t("mapEditor.new"), "map-new", () =>
        leavingMap(() => {
          modal = openNewMapModal(openMap);
        }),
      ),
      headerButton(t("mapEditor.open"), "map-open", () =>
        leavingMap(() => {
          modal = openOpenMapModal(openMap, renderHeader);
        }),
      ),
      saveButton,
      tryButton,
    );
    return header;
  }

  function buildViewControls(): HTMLElement {
    const controls = el("div", "me-view-controls");
    const control = (
      of: CameraControl,
      label: string,
      testId: string,
      action: () => void,
    ): HTMLButtonElement =>
      iconButton(createCameraControlHint(cameraLegend, of), label, testId, action);
    const music = createMenuMusicMuteButton();
    music.className = "tb-btn me-icon-btn";
    controls.append(
      music,
      control("rotateLeft", t("mapEditor.view.left"), "map-turn-left", () =>
        stage?.rotateCamera(-1),
      ),
      control("rotateRight", t("mapEditor.view.right"), "map-turn-right", () =>
        stage?.rotateCamera(1),
      ),
      control("zoomIn", t("mapEditor.view.closer"), "map-zoom-in", () => stage?.zoomCamera(1)),
      control("zoomOut", t("mapEditor.view.further"), "map-zoom-out", () => stage?.zoomCamera(-1)),
    );
    return controls;
  }

  return {
    mount(host, params) {
      releaseTrialMap();
      const { signal } = listeners;
      root = el("div", "scr-root me-root", "map-editor");
      const view = el("main", "me-view");
      const hint = el("p", "me-hint", "map-hint");
      hint.textContent = t("mapEditor.hint");
      view.append(canvas, checker, buildViewControls(), hint);
      const body = el("div", "me-body");
      body.append(palette, view);
      root.append(buildHeader(), body);
      host.append(root);

      stage = backend.createMapEditorStage(canvas, map);
      loadDecorationPictures(stage.pictureDecorations);
      paintMarks();
      if (params?.loadFailure !== undefined) {
        notice = t(LOAD_FAILURE_KEYS[params.loadFailure]);
      }
      renderHeader();
      renderPalette();
      renderChecker();

      canvas.addEventListener("pointerdown", onPointerDown, { signal });
      canvas.addEventListener(
        "pointermove",
        (event) => {
          if (!isPressed) {
            pointer = { x: event.clientX, y: event.clientY };
            aim();
          }
        },
        { signal },
      );
      canvas.addEventListener(
        "pointerleave",
        () => {
          if (!isPressed) {
            pointer = null;
            aim();
          }
        },
        { signal },
      );
      canvas.addEventListener("contextmenu", (event) => event.preventDefault(), { signal });
      canvas.addEventListener(
        "wheel",
        (event) => {
          event.preventDefault();
          stage?.zoomCamera(event.deltaY < 0 ? 1 : -1);
        },
        { signal, passive: false },
      );
      window.addEventListener("keydown", onKeyDown, { signal });
      unbindInput = registerMenuInput(() => isPressed || cancelToModalOrBack(goBack), board);
      installTestHook();
    },
    dispose() {
      modal?.close();
      listeners.abort();
      unbindInput?.();
      stage?.dispose();
      stage = null;
      root?.remove();
      root = null;
    },
  };

  /** Lets a test aim at a cell with the real mouse. Test builds only. */
  function installTestHook(): void {
    if (import.meta.env.VITE_E2E === "true") {
      Object.assign(window, {
        ptMapEditor: {
          map: () => map,
          pointAbove: (x: number, y: number) =>
            stage?.clientPointOf(x + 0.5, y + 0.5, pileHeight(columnAt(map, x, y))),
          pointOf: (x: number, y: number, up: number) => stage?.clientPointOf(x, y, up),
        },
      });
    }
  }
}
