import { CHOICE_ARMING_DELAY_MS, guardPress } from "@pokemon-tactic/ui-dom";
import { countAction, TelemetryAction } from "../../analytics/telemetry";
import { MusicDim, setMusicDim } from "../../audio/music-player";
import { t } from "../../i18n";
import type { TranslationKey } from "../../i18n/types";
import { activateFocusedControl, focusInDirection } from "../../input/focus-navigation";
import { InputSource } from "../../input/input-source";
import { getInputSystem } from "../../input/input-system";
import { createControlsPanel } from "./panels/controls-panel";
import type { Panel } from "./panels/panel";
import { createSettingsPanel, SettingsTab } from "./panels/settings-panel";
import { el, menuButton } from "./screens/elements";

/**
 * Menu de combat (plan 187) — Reprendre / Paramètres / Recommencer / Quitter.
 *
 * **Ce n'est pas une pause.** Le combat continue de tourner derrière : l'IA joue, les animations se
 * déroulent, et le futur chronomètre du multijoueur tournera. En ligne une pause est structurellement
 * impossible ; plutôt que d'écrire un mécanisme de suspension à retirer en Phase 7, il n'existe qu'un
 * seul comportement, validé dès le solo. Rien n'est donc à « reprendre » à la fermeture, et le nom ne
 * promet rien de faux.
 *
 * Il existe parce que l'écran de contrôles du plan 186 n'était atteignable que depuis le menu
 * principal : changer une touche en pleine partie demandait de quitter le combat, donc — avec la
 * sémantique d'abandon de « Retour au menu » — de le perdre.
 *
 * ## Comment il prend l'entrée
 *
 * En **empilant sa propre registration** sur la pile de l'`InputSystem` (plan 184), dont le sommet est
 * l'actif. Pendant qu'il est ouvert il est donc le seul consommateur, **sans qu'une ligne des
 * consommateurs du combat ait changé** et sans priorité à arbitrer. Conséquence voulue : ni curseur,
 * ni caméra, ni zoom pendant ce temps — le plateau est derrière la modale.
 *
 * Il ne réutilise pas `bindScreenInput` : celui-ci abandonne *Annuler* dès qu'un `dialog[open]`
 * existe (« une modale possède `Échap` ») — or ici la modale, c'est nous.
 *
 * ## Ce qu'il ne fait jamais
 *
 * **Annuler quoi que ce soit.** Une visée en cours, un sélecteur d'orientation ouvert, une cible
 * choisie : tout est retrouvé intact à la fermeture, parce qu'on empile sans rien démonter. C'est ce
 * qui distingue son ouverture d'`Échap`, qui lui remonte d'un cran dans le flux d'attaque.
 */
export interface CombatMenuOptions {
  /** `screenLayer` du GameStage : la modale meurt avec l'écran de combat. */
  readonly host: HTMLElement;
  /**
   * Quelle phase ce menu sert (plan 189).
   *
   * `"placement"` n'offre **pas** « Abandonner » : cette entrée purge la sauvegarde de reprise, qui
   * n'existe pas encore pendant le placement — le combat n'a pas commencé. Sa sortie s'appelle donc
   * « Quitter », et elle **confirme** : rien de sauvegardable n'est perdu, mais les Pokemon déjà posés
   * le sont (décisions 4 et 5). C'est la même mécanique qu'« Abandonner » — détruire ce qui est en
   * cours et rendre la main au menu principal — sous le nom qui dit la vérité à ce moment-là.
   *
   * `"replay"` n'a aucune partie à perdre : « Recommencer » et « Quitter » s'y font sans confirmation.
   */
  readonly variant?: CombatMenuVariant;
  /**
   * ABANDONNER : rendre la main au menu principal **et** détruire la partie en cours (la sauvegarde
   * de reprise part avec elle). Derrière une confirmation.
   */
  readonly onAbandon: () => void;
  /** Ce que dit cette sortie là où elle ne coûte pas la partie : l'Aventure. */
  readonly abandonLabels?: AbandonLabels;
  /**
   * RECOMMENCER : abandonner et relancer le même combat depuis le placement (le `onReplay` du chrome).
   *
   * Optionnel, pour la même raison qu'`onQuitKeepingSave` plus bas : l'entrée n'est rendue que là où
   * recommencer veut dire quelque chose. **Jamais en ligne** — le `onReplay` du chrome remonte le
   * setup EN LOCAL, ce qui donnerait un hot-seat sur les deux camps pendant que le salon reste tenu
   * et que l'adversaire attend un tour qui ne viendra jamais.
   *
   * 🔴 C'est une ASYMÉTRIE qu'on referme : le dialogue de victoire portait déjà la garde
   * (`canReplay`, plan 201, revue de code), ce menu non — la même protection n'existait que d'un
   * côté. Une option absente plutôt qu'un booléen, pour qu'un appelant ne puisse pas cacher l'entrée
   * tout en gardant le rappel vivant. La revanche en ligne reste hors V1 (docs/multiplayer.md).
   */
  readonly onRestart?: () => void;
  /**
   * QUITTER : rendre la main au menu principal **en gardant la partie reprenable**.
   *
   * Optionnel, et c'est le point : l'entrée n'est rendue que là où une sauvegarde existe vraiment.
   * Le studio sandbox n'en a pas — l'y afficher promettrait une reprise qui n'aurait rien à reprendre.
   *
   * Ça referme au passage une incohérence relevée par la revue design : jusqu'ici **fermer l'onglet**
   * préservait la partie alors que le menu ne le proposait nulle part. Le chemin accidentel devient
   * un choix explicite. Pas de confirmation : rien n'est perdu, et une confirmation sur une action
   * réversible use le réflexe jusqu'à ce qu'on valide sans lire — y compris devant l'abandon.
   */
  readonly onQuitKeepingSave?: () => void;
  /**
   * Renvoie vrai quand un chronomètre de tour tourne derrière — c'est-à-dire en ligne (plan 202, étape 6).
   *
   * 🔴 Dette notée par le plan 187 et payée ici : ce menu **n'est pas une pause** (décision #819) et
   * rien n'est suspendu à son ouverture. Tant que le seul enjeu était l'IA qui continue de jouer, ça
   * pouvait se déduire. Depuis qu'un compte à rebours mesure le temps du joueur, ouvrir ce menu lui
   * **coûte son tour sans le dire** — un piège qu'il faut refermer par une phrase.
   *
   * Relu à chaque rendu de la racine : un joueur éliminé qui regarde la fin n'a plus de tour à perdre.
   */
  readonly timeKeepsRunning?: () => boolean;
  /**
   * Appelé à la fermeture quand ce qui avait le focus à l'ouverture a disparu du document — une
   * bascule de langue a réécrit l'écran derrière la modale (plan 221). L'hôte sait ce qui le
   * remplace ; ce menu, non.
   */
  readonly onFocusOrphaned?: (lost: HTMLElement) => void;
}

/** L'entrée du menu, et la question qui la confirme. */
export interface AbandonLabels {
  readonly entry: TranslationKey;
  readonly confirm: TranslationKey;
}

export interface CombatMenu {
  /**
   * Ouvre le menu. Renvoie false quand l'ouverture est refusée — déjà ouvert, ou un autre `dialog`
   * est à l'écran (le dialogue de victoire, qui porte déjà ses propres sorties).
   */
  open(): boolean;
  close(): void;
  readonly isOpen: boolean;
  dispose(): void;
}

/**
 * Quelle phase le menu sert. Énumération fermée plutôt qu'union de littéraux : le code BRANCHE
 * dessus, et c'est la convention du projet pour tout `kind` / `variant` / `status`.
 */
export const CombatMenuVariant = {
  Battle: "battle",
  Placement: "placement",
  Replay: "replay",
} as const;
export type CombatMenuVariant = (typeof CombatMenuVariant)[keyof typeof CombatMenuVariant];

/** La sortie destructrice qu'une confirmation garde. */
export const ConfirmAction = {
  Abandon: "abandon",
  Restart: "restart",
} as const;
export type ConfirmAction = (typeof ConfirmAction)[keyof typeof ConfirmAction];

/** Les niveaux, du plus superficiel au plus profond. `Annuler` en dépile un. */
type Level =
  | { readonly kind: "root" }
  | { readonly kind: "settings"; readonly tab?: SettingsTab }
  | { readonly kind: "controls" }
  | {
      readonly kind: "confirm";
      readonly action: ConfirmAction;
      /**
       * Ce que « Confirmer » déclenche, **porté par le niveau** (plan 213, lot F).
       *
       * 🔴 Ce que ça change : l'appel de `onRestart` était optionnel — `onRestart?.()` — avec un
       * commentaire affirmant que ce niveau n'est atteignable que si `onRestart` existe. C'était
       * vrai, et invérifiable : `onRestart` est déstructuré hors de la fermeture, donc TypeScript ne
       * propage pas le rétrécissement du `if (onRestart)` jusqu'au gestionnaire. En portant le
       * rappel ici, l'inatteignabilité devient STRUCTURELLE — le niveau ne peut pas se construire
       * sans lui, et il n'y a plus rien à affirmer en commentaire.
       */
      readonly run: () => void;
    };

export function createCombatMenu(options: CombatMenuOptions): CombatMenu {
  const {
    host,
    onAbandon,
    abandonLabels = { entry: "combatMenu.abandon", confirm: "combatMenu.confirmAbandon" },
    onRestart,
    onQuitKeepingSave,
    variant = CombatMenuVariant.Battle,
    timeKeepsRunning,
    onFocusOrphaned,
  } = options;
  const isPlacement = variant === CombatMenuVariant.Placement;
  const isReplay = variant === CombatMenuVariant.Replay;

  let dialog: HTMLDialogElement | null = null;
  let body: HTMLElement | null = null;
  let panel: Panel | null = null;
  /** Fait défiler les onglets des réglages, quand ils sont ouverts. */
  let cycleTab: ((step: 1 | -1) => void) | null = null;
  let unregisterInput: (() => void) | null = null;
  /** Pile de niveaux : `Annuler` en dépile un, et referme quand il ne reste que la racine. */
  let levels: Level[] = [];
  /** Ce qui avait le focus à l'ouverture — on le lui rend à la fermeture. */
  let openedFrom: HTMLElement | null = null;

  const disposePanel = (): void => {
    panel?.dispose();
    panel = null;
    cycleTab = null;
  };

  const renderRoot = (): HTMLElement => {
    const list = el("div", "cm-buttons");
    if (timeKeepsRunning?.() === true) {
      /*
       * En tête de liste, avant le premier bouton : la prévenir après les choix serait la lire trop
       * tard. Pas un bouton — rien à activer, et elle ne doit pas prendre le focus au clavier.
       *
       * 🔴 L'icône est un ÉLÉMENT à elle (retour humain 2026-09-09) et non un caractère dans la
       * phrase : un emoji tombe sur la police système, dont les métriques ne sont pas celles de la
       * police pixel du jeu — il pendait sous la ligne de texte. En élément propre, un
       * `align-items: center` le recale, et la ligne se cadre comme le reste du menu.
       */
      const warning = el("p", "cm-clock-warning", "combat-menu-clock-warning");
      const glyph = el("span", "cm-clock-glyph");
      glyph.textContent = "⏱";
      glyph.setAttribute("aria-hidden", "true");
      const label = el("span", "cm-clock-text");
      label.textContent = t("combatMenu.timeKeepsRunning");
      warning.append(glyph, label);
      list.append(warning);
    }
    const entry = (
      labelKey: TranslationKey,
      testid: string,
      onClick: () => void,
    ): HTMLButtonElement => {
      const button = menuButton(t(labelKey), onClick);
      button.dataset.testid = testid;
      return button;
    };
    // Ordre voulu par l'humain (2026-08-25) : Reprendre, Paramètres, Recommencer, Abandonner, Quitter.
    list.append(
      // « Reprendre » d'abord : c'est l'action par défaut, et c'est la SEULE sortie d'un joueur au
      // doigt, qui n'a ni `Échap` ni B.
      entry("combatMenu.resume", "combat-menu-resume", close),
      entry("combatMenu.settings", "combat-menu-settings", () => push({ kind: "settings" })),
    );
    // Les actions qui détruisent la partie, chacune derrière une confirmation. « Recommencer » ne
    // s'affiche qu'où il a un sens — donc pas en ligne (voir `onRestart`).
    if (onRestart) {
      list.append(
        entry("combatMenu.restart", "combat-menu-restart", () => {
          if (isReplay) {
            close();
            onRestart();
            return;
          }
          push({ kind: "confirm", action: ConfirmAction.Restart, run: onRestart });
        }),
      );
    }
    if (isReplay) {
      list.append(
        entry("combatMenu.quit", "combat-menu-quit", () => {
          close();
          onAbandon();
        }),
      );
      return list;
    }
    // Au placement, « Quitter » EST la sortie destructrice (voir `variant`) : une seule entrée, qui
    // confirme. En combat, les deux existent et ne font pas la même chose.
    list.append(
      isPlacement
        ? entry("combatMenu.quit", "combat-menu-quit", () =>
            push({ kind: "confirm", action: ConfirmAction.Abandon, run: onAbandon }),
          )
        : entry(abandonLabels.entry, "combat-menu-abandon", () =>
            push({ kind: "confirm", action: ConfirmAction.Abandon, run: onAbandon }),
          ),
    );
    // La sortie sûre : sans confirmation, et seulement là où il y a une sauvegarde à garder — donc
    // jamais au placement, où « Quitter » est déjà la sortie destructrice ci-dessus.
    if (onQuitKeepingSave && !isPlacement) {
      list.append(
        entry("combatMenu.quit", "combat-menu-quit", () => {
          countAction(TelemetryAction.CombatMenuQuit);
          close();
          onQuitKeepingSave();
        }),
      );
    }
    return list;
  };

  const renderConfirm = (level: Extract<Level, { kind: "confirm" }>): HTMLElement => {
    const { action, run } = level;
    const wrapper = el("div", "cm-confirm");
    const question = el("p", "cm-confirm-text");
    // Un libellé par action (plan 187 décision 17) : « la partie sera perdue » est vrai des deux mais
    // imprécis pour Recommencer — même carte, mêmes équipes, c'est la TENTATIVE qui saute.
    question.textContent = t(
      action === ConfirmAction.Restart
        ? isPlacement
          ? "combatMenu.confirmRestartPlacement"
          : "combatMenu.confirmRestart"
        : isPlacement
          ? "combatMenu.confirmQuitPlacement"
          : abandonLabels.confirm,
    );
    const confirm = menuButton(t("combatMenu.confirm"), () => {
      if (!pressIsAccepted()) {
        return;
      }
      // Compté à la CONFIRMATION et non à l'ouverture de la question : ce qu'on veut savoir est par
      // quelle sortie on part, pas combien de fois on a hésité (plan 196).
      countAction(
        action === ConfirmAction.Abandon
          ? TelemetryAction.CombatMenuForfeit
          : TelemetryAction.CombatMenuRestart,
      );
      close();
      run();
    });
    // Sur un petit écran il apparaît sous le doigt qui vient de toucher « Abandonner ».
    const pressIsAccepted = guardPress(confirm, CHOICE_ARMING_DELAY_MS);
    confirm.dataset.testid = "combat-menu-confirm";
    const cancel = menuButton(t("combatMenu.cancel"), () => pop());
    cancel.dataset.testid = "combat-menu-confirm-cancel";
    const actions = el("div", "cm-confirm-actions");
    // « Annuler » en premier : le choix sûr se présente avant le choix irréversible.
    actions.append(cancel, confirm);
    wrapper.append(question, actions);
    return wrapper;
  };

  // Exhaustif sans `default` : un cinquième niveau ne pourra pas hériter du titre en silence.
  const titleFor = (level: Level): string => {
    switch (level.kind) {
      case "settings":
        return t("settings.title");
      case "controls":
        return t("controls.title");
      case "root":
      case "confirm":
        return t("combatMenu.title");
    }
  };

  const render = (): void => {
    const level = levels.at(-1);
    if (!dialog || !body || !level) {
      return;
    }
    disposePanel();
    let content: HTMLElement;
    switch (level.kind) {
      case "root":
        content = renderRoot();
        break;
      case "settings": {
        const settings = createSettingsPanel({
          onBack: () => pop(),
          onOpenControls: () => {
            // On revient des Contrôles sur l'onglet d'où l'on y est entré.
            levels[levels.length - 1] = { kind: "settings", tab: SettingsTab.General };
            push({ kind: "controls" });
          },
          embedded: true,
          inBattle: true,
          ...(level.tab === undefined ? {} : { initialTab: level.tab }),
        });
        panel = settings;
        cycleTab = settings.cycleTab;
        content = settings.element;
        break;
      }
      case "controls":
        panel = createControlsPanel({ onBack: () => pop(), embedded: true });
        content = panel.element;
        break;
      case "confirm":
        content = renderConfirm(level);
        break;
    }
    // Les panneaux portent déjà leur propre titre : en ajouter un second le doublerait — on ne le
    // construit donc que pour les deux niveaux qui en ont besoin.
    if (level.kind === "root" || level.kind === "confirm") {
      const title = el("h2", "cm-title");
      title.textContent = titleFor(level);
      body.replaceChildren(title, content);
    } else {
      body.replaceChildren(content);
    }
    focusFirst();
  };

  /**
   * Le focus entre dans la modale à chaque changement de niveau, mais SEULEMENT au clavier et à la
   * manette : un anneau de focus qui apparaît sous une souris immobile se lit comme un bug (plan 184).
   */
  const focusFirst = (): void => {
    if (getInputSystem()?.tracker.isFocusDriven() !== true) {
      return;
    }
    // `focusableControls()` privilégie déjà le `dialog[open]` : la navigation est piégée dedans.
    focusInDirection("down");
  };

  const push = (level: Level): void => {
    levels.push(level);
    render();
  };

  const pop = (): void => {
    if (levels.length <= 1) {
      close();
      return;
    }
    levels.pop();
    render();
  };

  function close(): void {
    disposePanel();
    unregisterInput?.();
    unregisterInput = null;
    levels = [];
    body = null;
    const closing = dialog;
    dialog = null;
    if (closing) {
      // `close()` déclenche l'événement `close`, pas `cancel` : rien à neutraliser ici.
      closing.close();
      closing.remove();
      setMusicDim(MusicDim.Paused, false);
    }
    // Le focus revient à ce qui a ouvert la modale (règle projet `html.md`) : sans ça, il retombe sur
    // `<body>` et la navigation clavier / manette repart de zéro au lieu de reprendre où elle était.
    // `isConnected` parce que « Recommencer » démonte tout l'écran — il n'y a alors plus rien à viser.
    const trigger = openedFrom;
    openedFrom = null;
    if (trigger?.isConnected === true) {
      trigger.focus();
    } else if (trigger !== null) {
      onFocusOrphaned?.(trigger);
    }
  }

  const registerInput = (): void => {
    const system = getInputSystem();
    if (!system) {
      return;
    }
    unregisterInput = system.register({
      context: () => "screen",
      menu: {
        focusMove: (direction) => focusInDirection(direction),
        confirm: () => {
          // À la manette il faut activer soi-même : un appui de pad n'est pas un événement clavier,
          // donc aucune activation native ne suit. Au clavier c'est le navigateur qui active le
          // bouton focalisé, et réclamer la touche ici l'en empêcherait.
          if (system.tracker.current() !== InputSource.Gamepad) {
            return false;
          }
          return activateFocusedControl();
        },
        cancel: () => {
          // Une capture de touche en cours n'arrive jamais ici : l'`InputSystem` la sert avant le
          // routeur (voir `panels/panel.ts`), donc `Échap` y renonce à la capture sans nous consulter.
          pop();
          return true;
        },
        cycleTab: (step) => cycleTab?.(step),
      },
    });
  };

  return {
    open() {
      // Un dialogue déjà ouvert garde la main. En pratique c'est celui de la victoire, qui porte déjà
      // ses propres sorties (Rejouer / Retour au menu) — deux modales empilées n'auraient aucun sens,
      // et `focusableControls()` ne saurait laquelle servir.
      if (dialog !== null || document.querySelector("dialog[open]") !== null) {
        return false;
      }
      // Ce que le plan 187 a livré sert-il ? Compté APRÈS le garde-fou ci-dessus, donc une seule
      // fois par ouverture réelle (plan 196).
      countAction(TelemetryAction.CombatMenuOpen);
      openedFrom = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const created = document.createElement("dialog");
      created.className = "cm-dialog";
      created.dataset.testid = "combat-menu";
      // `Échap` natif NEUTRALISÉ (plan 187 décision 10). Sans ça, une frappe d'`Échap` fermerait la
      // modale ET produirait l'action logique `Cancel` — laquelle, n'ayant plus rien à annuler,
      // rouvrirait aussitôt le menu. Une seule porte : l'action logique.
      created.addEventListener("cancel", (event) => event.preventDefault());
      body = el("div", "cm-body");
      created.append(body);
      host.append(created);
      dialog = created;
      created.showModal();
      // La musique passe en retrait sans se couper (plan 239) : le curseur Musique des réglages,
      // ouverts d'ici, reste audible.
      setMusicDim(MusicDim.Paused, true);
      levels = [{ kind: "root" }];
      registerInput();
      render();
      return true;
    },
    close,
    get isOpen() {
      return dialog !== null;
    },
    dispose() {
      close();
    },
  };
}
