import { t } from "../../i18n";
import type { TranslationKey } from "../../i18n/types";
import { getBindings, type RemappableAction } from "../../input/bindings-store";
import { LogicalAction } from "../../input/logical-action";
import { keyText, padButtonName } from "../../ui/dom/panels/controls-panel";
import { el } from "../../ui/dom/screens/elements";

/** Touches et boutons d'une ligne de légende ; vide quand l'action n'est liée à rien. */
interface LegendKeys {
  readonly keyboard: string;
  readonly gamepad: string;
}

function keyboardOf(action: RemappableAction): string {
  const binding = getBindings()
    .current()
    .keyboard[action].find((slot) => slot !== null);
  return binding ? keyText(binding) : "";
}

function gamepadOf(action: RemappableAction): string {
  const index = getBindings().current().gamepad[action];
  return index === null || index === undefined ? "" : padButtonName(index);
}

/** Plusieurs actions sur une même ligne (les quatre directions, zoom avant / arrière). */
function joined(
  actions: readonly RemappableAction[],
  read: (action: RemappableAction) => string,
): string {
  return actions
    .map(read)
    .filter((text) => text !== "")
    .join(" ");
}

/** Les quatre touches du panoramique ; sur le pavé numérique, « Pavé 8246 » plutôt que quatre fois « Pavé ». */
function panKeys(): string {
  const codes = PAN_ACTIONS.map(
    (action) =>
      getBindings()
        .current()
        .keyboard[action].find((slot) => slot !== null && !slot.shift)?.code,
  );
  const digits = codes.map((code) => /^Numpad([0-9])$/.exec(code ?? "")?.[1]);
  if (digits.every((digit) => digit !== undefined)) {
    return t("controls.key.numpad", { value: digits.join("") });
  }
  return joined(PAN_ACTIONS, keyboardOf);
}

function row(keys: LegendKeys | null, labelKey: TranslationKey): HTMLElement {
  const line = el("div", "wm-legend-row");
  if (keys) {
    // Sans touche liée, la ligne ne dit rien à un joueur au clavier : le CSS la range.
    line.dataset.unboundKeyboard = String(keys.keyboard === "");
    for (const [device, text] of [
      ["keyboard", keys.keyboard],
      ["gamepad", keys.gamepad],
    ] as const) {
      const key = el("kbd", "wm-key");
      key.dataset.device = device;
      key.textContent = text;
      key.hidden = text === "";
      line.append(key);
    }
  }
  const label = el("span");
  label.textContent = t(labelKey);
  line.append(label);
  return line;
}

function group(device: string, rows: readonly HTMLElement[]): HTMLElement {
  const box = el("div", "wm-legend-group");
  box.dataset.device = device;
  box.append(...rows);
  return box;
}

const CURSOR_ACTIONS: readonly RemappableAction[] = [
  LogicalAction.CursorUp,
  LogicalAction.CursorDown,
  LogicalAction.CursorLeft,
  LogicalAction.CursorRight,
];
const PAN_ACTIONS: readonly RemappableAction[] = [
  LogicalAction.PanCameraUp,
  LogicalAction.PanCameraDown,
  LogicalAction.PanCameraLeft,
  LogicalAction.PanCameraRight,
];

/**
 * Légende des contrôles de la carte, lue dans la table des liaisons (jamais recopiée) : un groupe par
 * appareil, le CSS montre celui que le joueur utilise (`data-input-source`, comme le reste du chrome).
 */
export function createWorldMapLegend(): HTMLElement {
  const legend = el("div", "wm-legend", "world-map-legend");
  const ride = row(
    {
      keyboard: keyboardOf(LogicalAction.CycleTargetPrevious),
      gamepad: gamepadOf(LogicalAction.CycleTargetPrevious),
    },
    "worldMap.legend.ride",
  );
  ride.classList.add("wm-legend-ride");
  legend.append(
    group("pointer", [
      row(null, "worldMap.legend.click"),
      row(null, "worldMap.legend.rightClick"),
      row(null, "worldMap.legend.wheel"),
    ]),
    group("touch", [
      row(null, "worldMap.legend.tap"),
      row(null, "worldMap.legend.longPress"),
      row(null, "worldMap.legend.pinch"),
    ]),
    group("keys", [
      row(
        { keyboard: joined(CURSOR_ACTIONS, keyboardOf), gamepad: t("controls.padAxis") },
        "worldMap.legend.choose",
      ),
      row(
        { keyboard: keyboardOf(LogicalAction.Confirm), gamepad: gamepadOf(LogicalAction.Confirm) },
        "worldMap.legend.go",
      ),
      row(
        {
          keyboard: keyboardOf(LogicalAction.CycleTargetNext),
          gamepad: gamepadOf(LogicalAction.CycleTargetNext),
        },
        "worldMap.legend.actions",
      ),
      ride,
      row(
        {
          keyboard: keyboardOf(LogicalAction.OpenCombatMenu),
          gamepad: gamepadOf(LogicalAction.OpenCombatMenu),
        },
        "worldMap.legend.menu",
      ),
      row({ keyboard: panKeys(), gamepad: t("controls.padStick") }, "worldMap.legend.camera"),
      row(
        {
          keyboard: joined([LogicalAction.ZoomIn, LogicalAction.ZoomOut], keyboardOf),
          gamepad: joined([LogicalAction.ZoomIn, LogicalAction.ZoomOut], gamepadOf),
        },
        "worldMap.legend.zoom",
      ),
      row(
        { keyboard: keyboardOf(LogicalAction.Cancel), gamepad: gamepadOf(LogicalAction.Cancel) },
        "worldMap.legend.back",
      ),
    ]),
  );
  return legend;
}
