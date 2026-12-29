import type { InputContext } from "@pokemon-tactic/view-core";
import { CURSOR_ACTION_DIRECTION, LogicalAction } from "./logical-action.js";

/**
 * Pixels de pan par frame quand l'entrée est à fond. ~8 px à 60 fps = ~480 px/s : assez pour traverser
 * une carte sans que le geste paraisse brusque.
 *
 * Plus propre au stick depuis le plan 189 (d'où le renommage) : le clavier tenu émet la même action à
 * la même cadence, et vaut donc l'amplitude PLEINE. Le stick est analogique, le clavier est
 * tout-ou-rien — c'est la seule différence entre les deux, et elle ne se traduit pas ici.
 *
 * ⚠️ **Négatif**, et c'est le point (retour humain 2026-08-21) : `panCamera` parle le langage d'un
 * GLISSÉ de souris (on tire le plateau, il suit le doigt), alors qu'un stick parle celui d'un regard
 * (je pousse à droite, je regarde à droite) — les deux sont opposés. L'inversion est un réglage
 * (`invertRightStick`) ; ce défaut-là est le sens naturel du stick.
 */
const PAN_STEP_PX = -8;

/** Where the arrows point on screen — never a grid direction (the camera rotates). */
export const ScreenDirection = {
  Up: "up",
  Down: "down",
  Left: "left",
  Right: "right",
} as const;

export type ScreenDirection = (typeof ScreenDirection)[keyof typeof ScreenDirection];

/**
 * The board and its camera. Implemented by the combat screen over the scene during battle, and by
 * the placement flow while placing — never both at once, which is what keeps "one consumer per
 * (context, action)" true.
 */
export interface BoardInputConsumer {
  moveCursor(direction: ScreenDirection): void;
  /**
   * Validate the tile under the cursor (the keyboard/gamepad equivalent of a click). Returns false
   * when there is no cursor yet, so the key is not swallowed for nothing.
   */
  confirmCursorTile(): boolean;
  /** Returns whether anything was actually cancelled. */
  cancel(): boolean;
  /** Returns whether it consumed the input, so the producer knows to swallow the key. */
  cycleTarget(delta: 1 | -1): boolean;
  rotateCamera(step: 1 | -1): void;
  /** Pan continu, en pixels de canvas (stick droit). */
  panCamera(deltaX: number, deltaY: number): void;
  zoomCamera(step: 1 | -1): void;
  setZoomLevel(index: number): void;
  scrollLog(delta: 1 | -1): void;
  /** Ouvrir / refermer le journal de combat (plan 186). */
  toggleLog(): void;
  scrollTimeline(delta: 1 | -1): void;
  /**
   * Ouvrir le menu de combat (plan 187). Renvoie false quand l'ouverture est refusée — menu déjà
   * ouvert, ou dialogue de victoire à l'écran, qui porte déjà ses propres sorties.
   *
   * Vit sur le consommateur PLATEAU parce que c'est exactement là qu'il doit vivre : les deux
   * registrations en combat (bataille et placement) en fournissent un, aucun écran de menu n'en
   * fournit — la route est donc exacte par construction, sans test de contexte à écrire.
   */
  openCombatMenu(): boolean;
}

/** A DOM menu whose buttons take the focus: the combat action menu, or a menu screen. */
export interface MenuInputConsumer {
  /**
   * Move the focus toward a SCREEN direction. All four are handed over — a menu screen is a
   * two-dimensional layout, and stepping through DOM order made ← and → dead keys while ↓ hopped
   * diagonally between columns (retour humain 2026-08-21). A single-column menu ignores ← →.
   */
  focusMove(direction: ScreenDirection): void;
  /**
   * Fallback when no button of the menu holds the focus. Returns FALSE when the browser should
   * handle the press instead — a focused `<button>` already activates on Space/Enter, and swallowing
   * the key here would mean either a double activation or none at all.
   */
  confirm(): boolean;
  cancel(): boolean;
  /** Next or previous tab: the camera's rotation controls, which a menu without a board leaves free. */
  cycleTab?(step: 1 | -1): void;
}

/**
 * Inspect mode over the combat info panels (plan 225). While it is on, it owns the arrows (step
 * through what is described), Confirm and Cancel (leave): the board and the menu wait underneath.
 */
export interface InspectInputConsumer {
  /** Enter or leave; false when there is nothing to inspect, so the press is not swallowed. */
  toggle(): boolean;
  isActive(): boolean;
  step(delta: 1 | -1): void;
  stop(): void;
}

/**
 * Les commandes d'un replay (plan 242). En lecture de replay le contexte est `spectating` : aucune
 * touche n'y est un geste de jeu, et sans ceci la manette n'aurait aucun moyen d'atteindre la barre
 * de lecture (aucune navigation par focus dans un combat, les flèches y mènent le curseur).
 *
 * Chaque méthode rend `false` quand elle n'a rien fait, pour que la touche ne soit pas avalée —
 * sous une modale (victoire, menu de combat), `Valider` appartient à la modale.
 */
export interface ReplayInputConsumer {
  togglePlay(): boolean;
  step(delta: 1 | -1): boolean;
}

export interface InputRouterOptions {
  /**
   * The active context. `"screen"` covers everything outside a battle (menu screens), where only
   * focus navigation and Cancel/back make sense.
   */
  context: () => InputContext | "screen";
  board: () => BoardInputConsumer | null;
  menu: () => MenuInputConsumer | null;
  /** Only the combat screen offers one; placement and menu screens have no info panels. */
  inspect?: () => InspectInputConsumer | null;
  /** Only a replay offers one (plan 242). */
  replay?: () => ReplayInputConsumer | null;
}

export interface InputRouter {
  /** Returns true when a consumer acted on the action (so the producer can swallow the key). */
  handle(action: LogicalAction): boolean;
}

/**
 * Routes one logical action to exactly ONE consumer, decided by the current context (plan 184).
 *
 * This is the central arbitration the five scattered `keydown` listeners never had. The invariant —
 * an action reaches at most one consumer — is what replaces `combat-scene.ts`'s
 * `stopImmediatePropagation()`, and it is covered by a test: a future "re-place mid-battle" mode
 * would otherwise silently reintroduce the ambiguity that call used to paper over.
 */
export function createInputRouter(options: InputRouterOptions): InputRouter {
  const { context, board, menu, inspect, replay } = options;

  /**
   * Camera, zoom and panel scrolling are context-independent: looking around while the action menu
   * is open is legitimate (the mouse wheel already does it today). Only `locked` blocks them.
   */
  const handleViewAction = (action: LogicalAction, target: BoardInputConsumer): boolean => {
    switch (action) {
      case LogicalAction.RotateCameraLeft:
        target.rotateCamera(-1);
        return true;
      case LogicalAction.RotateCameraRight:
        target.rotateCamera(1);
        return true;
      case LogicalAction.ZoomIn:
        target.zoomCamera(1);
        return true;
      case LogicalAction.ZoomOut:
        target.zoomCamera(-1);
        return true;
      case LogicalAction.ZoomLevel1:
        target.setZoomLevel(0);
        return true;
      case LogicalAction.ZoomLevel2:
        target.setZoomLevel(1);
        return true;
      case LogicalAction.ZoomLevel3:
        target.setZoomLevel(2);
        return true;
      case LogicalAction.ToggleBattleLog:
        target.toggleLog();
        return true;
      // Traité ici, donc soumis au même verrou que le reste : pendant `locked` (animation en cours)
      // le menu ne s'ouvre pas (plan 187 décision 14). Les verrous durent moins d'une seconde, et une
      // exception rouvrirait la question « que se passe-t-il si le joueur quitte au milieu d'une
      // animation » pour un gain nul.
      case LogicalAction.OpenCombatMenu:
        return target.openCombatMenu();
      case LogicalAction.ScrollLogUp:
        target.scrollLog(-1);
        return true;
      case LogicalAction.ScrollLogDown:
        target.scrollLog(1);
        return true;
      case LogicalAction.ScrollTimelineUp:
        target.scrollTimeline(-1);
        return true;
      case LogicalAction.ScrollTimelineDown:
        target.scrollTimeline(1);
        return true;
      case LogicalAction.PanCameraUp:
        target.panCamera(0, -PAN_STEP_PX);
        return true;
      case LogicalAction.PanCameraDown:
        target.panCamera(0, PAN_STEP_PX);
        return true;
      case LogicalAction.PanCameraLeft:
        target.panCamera(-PAN_STEP_PX, 0);
        return true;
      case LogicalAction.PanCameraRight:
        target.panCamera(PAN_STEP_PX, 0);
        return true;
      default:
        return false;
    }
  };

  return {
    handle(action) {
      const activeContext = context();
      // `locked` coupe TOUT, actions de vue comprises : une action se résout, on n'y touche pas.
      // Un tour distant, lui, passe par `watching` — voir plus bas.
      if (activeContext === "locked") {
        return false;
      }

      const boardConsumer = board();
      if (boardConsumer && handleViewAction(action, boardConsumer)) {
        return true;
      }

      /*
       * `watching` — le tour d'un autre joueur — laisse REGARDER, et rien de plus : la vue que
       * `handleViewAction` vient de traiter (caméra, zoom, journal, timeline) et le curseur de case
       * juste en dessous. Jamais `Confirmer`, `Annuler`, le cycle de cible ni le menu : la partie
       * n'est pas à nous.
       *
       * Distinct de `locked`, qui coupe tout : un tour distant dure le temps que l'autre réfléchit,
       * pas la seconde d'une animation, et immobiliser la caméra pendant ce temps rendait le combat
       * en ligne pénible (retour de recette, plan 201).
       *
       * 🔴 POURQUOI LE CURSEUR Y EST ADMIS (2026-09-15, inventaire d'avant-release). Le plan 201
       * avait libéré la vue mais laissé le curseur coupé, ce qui créait une ASYMÉTRIE MULTI-ENTRÉE
       * mesurée : `onTileHover` ne se bloque qu'en phase `animating`, donc à la SOURIS le survol
       * repeint le panneau d'info pendant tout le tour distant — au clavier et à la manette, rien.
       * Le joueur au pad ne pouvait pas inspecter le plateau pendant une attente qui monte à ~11 min
       * à douze camps. Voir `.claude/rules/multi-input.md`.
       *
       * Ça ne contredit pas le grief de 2026-08-21 qui avait fait couper le curseur : celui-ci
       * visait un curseur PÉRIMÉ, laissé sur le Pokemon du tour précédent et affichant sa fiche
       * « comme si on visait encore quelque chose ». L'effacement à l'ENTRÉE du contexte reste en
       * place (`onInputContextChanged`, combat-screen.ts) ; ce qui est rendu, c'est l'inspection
       * ACTIVE, à la demande. Une flèche repart alors du point de vue de la caméra — le Pokemon qui
       * joue — puisque `stepCursor` retombe sur `cameraFocusTile` quand le curseur est vide.
       */
      const direction = CURSOR_ACTION_DIRECTION[action as keyof typeof CURSOR_ACTION_DIRECTION];

      /*
       * Inspect mode (plan 225) passes before the board and the menu: reading the panels is allowed
       * in every unlocked context — the player's turn, a menu, and `watching`, where waiting for the
       * other side is exactly when one reads the enemy's talent.
       */
      const inspector = inspect?.() ?? null;
      if (action === LogicalAction.InspectInfo) {
        return inspector?.toggle() ?? false;
      }
      if (inspector?.isActive()) {
        if (direction !== undefined) {
          inspector.step(direction === "up" || direction === "left" ? -1 : 1);
          return true;
        }
        if (action === LogicalAction.Confirm || action === LogicalAction.Cancel) {
          inspector.stop();
          return true;
        }
      }

      if (direction !== undefined) {
        if (
          activeContext === "board" ||
          activeContext === "watching" ||
          activeContext === "spectating"
        ) {
          if (!boardConsumer) {
            return false;
          }
          boardConsumer.moveCursor(direction);
          return true;
        }
        const menuConsumer = menu();
        if (!menuConsumer) {
          return false;
        }
        menuConsumer.focusMove(direction);
        return true;
      }

      // Tout le reste est un geste de JEU : `watching` s'arrête ici.
      if (activeContext === "watching") {
        return false;
      }
      // `spectating` (plan 241, voir `InputContext`) y ajoute `Annuler`, qui n'a rien à annuler et
      // ouvre donc le menu de combat — seule sortie d'un combat qui ne rend jamais la main.
      if (activeContext === "spectating") {
        const player = replay?.() ?? null;
        if (player !== null) {
          switch (action) {
            case LogicalAction.Confirm:
              return player.togglePlay();
            case LogicalAction.CycleTargetNext:
              return player.step(1);
            case LogicalAction.CycleTargetPrevious:
              return player.step(-1);
            default:
              break;
          }
        }
        return action === LogicalAction.Cancel && (menu()?.cancel() ?? false);
      }

      switch (action) {
        case LogicalAction.RotateCameraLeft:
        case LogicalAction.RotateCameraRight: {
          const menuConsumer = activeContext === "screen" ? menu() : null;
          if (menuConsumer?.cycleTab === undefined) {
            return false;
          }
          menuConsumer.cycleTab(action === LogicalAction.RotateCameraRight ? 1 : -1);
          return true;
        }
        case LogicalAction.Confirm:
          if (activeContext === "board") {
            return boardConsumer?.confirmCursorTile() ?? false;
          }
          return menu()?.confirm() ?? false;
        case LogicalAction.Cancel:
          if (activeContext === "board") {
            return boardConsumer?.cancel() ?? false;
          }
          return menu()?.cancel() ?? false;
        case LogicalAction.CycleTargetNext:
          return activeContext === "board" && (boardConsumer?.cycleTarget(1) ?? false);
        case LogicalAction.CycleTargetPrevious:
          return activeContext === "board" && (boardConsumer?.cycleTarget(-1) ?? false);
        default:
          return false;
      }
    },
  };
}
