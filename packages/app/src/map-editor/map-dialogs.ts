import {
  BLOCK_CATALOG,
  type CustomMap,
  createFlatMap,
  customMapFromTiled,
  MAP_MAX_SIZE,
  MAP_MIN_SIZE,
  type MapFileError,
  parseCustomMap,
} from "@pokemon-tactic/data";
import { Modal, type ModalOptions } from "@pokemon-tactic/ui-dom";
import {
  isMapSizeAllowed,
  lostToResize,
  type MapSide,
  type MapSizeChange,
  resizedSize,
  resizeMap,
  varyGround,
} from "@pokemon-tactic/view-core";
import { downloadTextFile } from "../app/download-file";
import { getLanguage, t } from "../i18n";
import { loadTiledMap } from "../maps/load-tiled-map";
import { ALL_MAPS, type MapEntry } from "../maps/maps-registry";
import { el } from "../ui/dom/screens/elements";
import { deleteSavedMap, freeMapName, listSavedMaps, newMapId, type SavedMap } from "./map-storage";

const DEFAULT_SIZE = 12;
const DEFAULT_GROUND = "grass";

function button(label: string, testId: string, action: () => void): HTMLButtonElement {
  const node = el("button", "tb-btn", testId);
  node.type = "button";
  node.textContent = label;
  node.addEventListener("click", action);
  return node;
}

/**
 * The second click of a double-click on the button that opened the window falls on its backdrop,
 * which would close it at once.
 */
function editorModal(options: ModalOptions): Modal {
  const modal = new Modal(options);
  const dialog = modal.getBody().closest("dialog");
  dialog?.addEventListener(
    "click",
    (event) => {
      if (event.target === dialog && event.detail > 1) {
        event.stopImmediatePropagation();
      }
    },
    { capture: true },
  );
  return modal;
}

export function newFlatMap(
  width = DEFAULT_SIZE,
  height = DEFAULT_SIZE,
  blockId = DEFAULT_GROUND,
): CustomMap {
  const flat = createFlatMap({
    id: newMapId(),
    name: freeMapName(t("mapEditor.defaultName")),
    width,
    height,
    blockId,
  });
  return varyGround(flat, true);
}

export function openConfirmModal(options: {
  title: string;
  question: string;
  confirmLabel: string;
  onConfirm: () => void;
}): Modal {
  const modal = editorModal({
    title: options.title,
    closeAriaLabel: t("teamBuilder.aria.close"),
  });
  const question = el("p", "me-dialog-text");
  question.textContent = options.question;
  const actions = el("div", "me-dialog-actions");
  const cancel = button(t("mapEditor.confirm.no"), "map-confirm-no", () => modal.close());
  cancel.dataset.variant = "ghost";
  const confirm = button(options.confirmLabel, "map-confirm-yes", () => {
    modal.close();
    options.onConfirm();
  });
  confirm.dataset.variant = "danger";
  actions.append(cancel, confirm);
  modal.getBody().append(question, actions);
  return modal;
}

function sizeField(label: string, testId: string): { row: HTMLElement; read: () => number } {
  const row = el("label", "me-field");
  const input = el("input", "me-input", testId);
  input.type = "number";
  input.min = String(MAP_MIN_SIZE);
  input.max = String(MAP_MAX_SIZE);
  input.value = String(DEFAULT_SIZE);
  row.append(label, input);
  return {
    row,
    read: () => {
      const value = Math.round(input.valueAsNumber);
      return Number.isNaN(value)
        ? DEFAULT_SIZE
        : Math.min(MAP_MAX_SIZE, Math.max(MAP_MIN_SIZE, value));
    },
  };
}

/** The blocks a ground can be made of. */
function groundOptions(): HTMLOptionElement[] {
  return BLOCK_CATALOG.filter((block) => block.isPlaceable && block.height === 1).map((block) => {
    const option = el("option");
    option.value = block.id;
    option.textContent = block.name[getLanguage()];
    return option;
  });
}

export function openNewMapModal(onCreate: (map: CustomMap) => void): Modal {
  const modal = editorModal({
    title: t("mapEditor.newMap.title"),
    closeAriaLabel: t("teamBuilder.aria.close"),
  });
  const width = sizeField(t("mapEditor.newMap.width"), "map-new-width");
  const depth = sizeField(t("mapEditor.newMap.depth"), "map-new-depth");
  const ground = el("label", "me-field");
  const select = el("select", "me-input", "map-new-ground");
  select.append(...groundOptions());
  select.value = DEFAULT_GROUND;
  ground.append(t("mapEditor.newMap.ground"), select);

  const actions = el("div", "me-dialog-actions");
  const create = button(t("mapEditor.newMap.create"), "map-new-create", () => {
    modal.close();
    onCreate(newFlatMap(width.read(), depth.read(), select.value));
  });
  create.dataset.variant = "primary";
  actions.append(create);
  modal.getBody().append(width.row, depth.row, ground, actions);
  return modal;
}

const SCREEN_CORNERS = ["topLeft", "topRight", "bottomLeft", "bottomRight"] as const;

/** `sides`: top left, top right, bottom left, bottom right, as the camera shows the map. */
export function openResizeModal(
  map: CustomMap,
  sides: readonly [MapSide, MapSide, MapSide, MapSide],
  onResize: (map: CustomMap) => void,
): Modal {
  const modal = editorModal({
    title: t("mapEditor.resize.title"),
    closeAriaLabel: t("teamBuilder.aria.close"),
  });
  let change: MapSizeChange = { north: 0, east: 0, south: 0, west: 0 };

  const size = el("p", "me-resize-size", "map-resize-size");
  size.setAttribute("aria-live", "polite");
  const loss = el("p", "me-dialog-error", "map-resize-loss");
  loss.setAttribute("role", "status");
  const apply = button(t("mapEditor.resize.apply"), "map-resize-apply", () => {
    const next = resizeMap(map, change, ground.value === "" ? null : ground.value);
    if (next !== null) {
      modal.close();
      onResize(next);
    }
  });
  const ground = el("select", "me-input", "map-resize-ground");
  const likeEdge = el("option");
  likeEdge.value = "";
  likeEdge.textContent = t("mapEditor.resize.likeEdge");
  ground.append(likeEdge, ...groundOptions());

  const refreshers: (() => void)[] = [];
  const refresh = (): void => {
    for (const update of refreshers) {
      update();
    }
    const next = resizedSize(map, change);
    size.textContent = t("mapEditor.resize.size", { width: next.width, depth: next.height });
    const lost = lostToResize(map, change);
    loss.hidden = lost.cells === 0;
    loss.textContent = loss.hidden ? "" : t("mapEditor.resize.loss", { ...lost });
    apply.dataset.variant = loss.hidden ? "primary" : "danger";
    apply.disabled = Object.values(change).every((rows) => rows === 0);
  };

  const steppers = el("div", "me-resize-sides");
  sides.forEach((side, index) => {
    const corner = SCREEN_CORNERS[index];
    if (corner === undefined) {
      return;
    }
    const name = t(`mapEditor.resize.${corner}`);
    const label = el("span", "me-resize-side-name");
    label.textContent = name;
    const count = el("output", "me-resize-count", `map-resize-count-${side}`);
    const step = (by: 1 | -1): HTMLButtonElement => {
      const stepped = (): MapSizeChange => ({ ...change, [side]: change[side] + by });
      const node = button(
        by > 0 ? "+" : "−",
        `map-resize-${by > 0 ? "add" : "cut"}-${side}`,
        () => {
          if (isMapSizeAllowed(resizedSize(map, stepped()))) {
            change = stepped();
            refresh();
          }
        },
      );
      node.setAttribute(
        "aria-label",
        t(by > 0 ? "mapEditor.resize.add" : "mapEditor.resize.cut", { side: name }),
      );
      // Not `disabled`: at the limit, the button pressed would lose the focus to nothing.
      refreshers.push(() => {
        node.setAttribute("aria-disabled", String(!isMapSizeAllowed(resizedSize(map, stepped()))));
      });
      return node;
    };
    const row = el("div", "me-resize-stepper");
    row.append(step(-1), count, step(1));
    refreshers.push(() => {
      const rows = change[side];
      count.textContent = rows > 0 ? `+${rows}` : String(rows).replace("-", "−");
    });
    const box = el("div", "me-resize-side");
    box.append(label, row);
    steppers.append(box);
  });

  const hint = el("p", "me-dialog-text");
  hint.textContent = t("mapEditor.resize.hint");
  const field = el("label", "me-field");
  field.append(t("mapEditor.resize.ground"), ground);
  const actions = el("div", "me-dialog-actions");
  actions.append(apply);
  modal.getBody().append(hint, steppers, size, field, loss, actions);
  refresh();
  return modal;
}

function refusalText(error: MapFileError, detail: string): string {
  return t(`mapEditor.error.${error}`, { detail });
}

/** A copy under a new id: neither the game's maps nor an imported one are ever written over. */
async function copyOfGameMap(entry: MapEntry): Promise<CustomMap> {
  const loaded = await loadTiledMap(entry.url);
  const name = t("mapEditor.copyName", { name: entry.displayName[getLanguage()] });
  return { ...customMapFromTiled(loaded), id: newMapId(), name: freeMapName(name) };
}

/** `onOpen` also gets the entry the map was read from, null for a copy that has none yet. */
export function openOpenMapModal(
  onOpen: (map: CustomMap, savedText: string | null) => void,
  onDelete: () => void,
): Modal {
  let isClosed = false;
  const modal = editorModal({
    title: t("mapEditor.openMap.title"),
    closeAriaLabel: t("teamBuilder.aria.close"),
    size: "picker",
    onClose: () => {
      isClosed = true;
    },
  });
  const feedback = el("p", "me-dialog-error", "map-open-error");
  feedback.setAttribute("role", "alert");
  feedback.hidden = true;
  const refuse = (text: string): void => {
    feedback.textContent = text;
    feedback.hidden = false;
  };
  /** A map still loading when the window closes is given up: another one is being edited by then. */
  const open = (map: CustomMap, savedText: string | null = null): void => {
    if (!isClosed) {
      modal.close();
      onOpen(map, savedText);
    }
  };

  const mine = el("ul", "me-map-list", "map-list-mine");
  const showMine = (): void => {
    const maps = listSavedMaps();
    let unreadableCount = 0;
    mine.replaceChildren(
      ...maps.map((saved) => {
        const { reading } = saved;
        const name = reading.ok
          ? reading.map.name
          : t("mapEditor.openMap.unreadable", { number: String(++unreadableCount) });
        return savedMapRow(saved, name);
      }),
    );
    if (maps.length === 0) {
      const none = el("li", "me-dialog-text");
      none.textContent = t("mapEditor.openMap.none");
      mine.append(none);
    }
  };

  const savedMapRow = (saved: SavedMap, name: string): HTMLLIElement => {
    const { id, text, reading } = saved;
    const row = el("li", "me-map-row");
    const label = reading.ok ? `${name} (${reading.map.width}×${reading.map.height})` : name;
    const openButton = button(label, "map-open-mine", () => {
      if (reading.ok) {
        open(reading.map, text);
      } else {
        refuse(refusalText(reading.error, reading.detail));
      }
    });
    openButton.classList.add("me-map-open");
    const exportButton = button(t("mapEditor.openMap.export"), "map-export", () =>
      downloadTextFile(`${name}.json`, text, "application/json"),
    );
    exportButton.dataset.variant = "ghost";
    const deleteButton = button(t("mapEditor.openMap.delete"), "map-delete", () => {
      openConfirmModal({
        title: t("mapEditor.confirm.deleteTitle"),
        question: t("mapEditor.confirm.delete", { name }),
        confirmLabel: t("mapEditor.openMap.delete"),
        onConfirm: () => {
          deleteSavedMap(id);
          showMine();
          onDelete();
        },
      });
    });
    deleteButton.dataset.variant = "danger";
    row.append(openButton, exportButton, deleteButton);
    return row;
  };
  showMine();

  const game = el("ul", "me-map-list", "map-list-game");
  game.append(
    ...ALL_MAPS.map((entry) => {
      const row = el("li", "me-map-row");
      const openButton = button(
        `${entry.displayName[getLanguage()]} (${entry.size})`,
        "map-open-game",
        () => {
          copyOfGameMap(entry).then(
            (map) => open(map),
            (error) => {
              // biome-ignore lint/suspicious/noConsole: la cause ne sert qu'au développeur, le joueur lit le message
              console.error("map open failed", entry.id, error);
              refuse(t("mapEditor.openMap.failed"));
            },
          );
        },
      );
      openButton.classList.add("me-map-open");
      openButton.dataset.mapId = entry.id;
      row.append(openButton);
      return row;
    }),
  );

  const file = el("input", undefined, "map-import-file");
  file.type = "file";
  file.accept = ".json,application/json";
  file.hidden = true;
  file.addEventListener("change", () => {
    const chosen = file.files?.[0];
    // Emptied at once: picking the same file again must still fire `change`.
    file.value = "";
    void chosen?.text().then((text) => {
      const reading = parseCustomMap(text);
      if (reading.ok) {
        open({ ...reading.map, id: newMapId(), name: freeMapName(reading.map.name) });
      } else {
        refuse(refusalText(reading.error, reading.detail));
      }
    });
  });
  const importButton = button(t("mapEditor.openMap.import"), "map-import", () => file.click());

  const mineTitle = el("h3", "me-section-title");
  mineTitle.textContent = t("mapEditor.openMap.mine");
  const gameTitle = el("h3", "me-section-title");
  gameTitle.textContent = t("mapEditor.openMap.game");
  const lists = el("div", "me-dialog-scroll");
  lists.append(mineTitle, mine, importButton, file, gameTitle, game);
  modal.getBody().append(feedback, lists);
  return modal;
}
