import {
  AdventureItemEffectKind,
  AdventureItemId,
  CT_TEMPO_MAX,
  MegaBlockReason,
} from "@pokemon-tactic/core";
import { getMoveName, getPokemonName, getTypeName } from "@pokemon-tactic/data";
import { EliminatedChoice } from "@pokemon-tactic/render-ports";
import type {
  ActionMenuView,
  AttackSubmenuMoveView,
  AttackSubmenuView,
  BattleChrome,
  BattleInstruction,
  BattleOutcomeMember,
  BattleOutcomeRewards,
  BattleOutcomeSide,
  BattleOutcomeSummary,
  BattleOutcomeTrainer,
  ConnectionNoticeView,
  InfoPanelData,
  ItemSubmenuEntryView,
  ItemSubmenuView,
  MegaPreviewView,
  SelectedItemView,
  SelectedMoveView,
  TailwindView,
  TileInfoData,
  TimelineView,
  TurnClockView,
  TurnInfoView,
  WeatherView,
} from "@pokemon-tactic/view-core";
import { BattleOutcomeKind } from "@pokemon-tactic/view-core";
import type { ChromeInsetProbe } from "./chrome-insets.js";
import type { UiDomConfig } from "./config.js";
import { createConnectionNotice } from "./connection-notice.js";
import { createControlLegend } from "./control-legend.js";
import { cssUrl, el, scrollByStep } from "./dom-helpers.js";
import { createInfoPanel } from "./info-panel.js";
import { createInfoTooltip, describedWithin } from "./info-tooltip.js";
import { createInputPromptGlyph, INSTRUCTION_GLYPH } from "./input-prompt-glyph.js";
import { createMegaSign } from "./mega-sign.js";
import { createMoveTooltip } from "./move-tooltip.js";
import { guardPress } from "./press-guard.js";
import { readableNumber } from "./readable-number.js";
import { createTailwindHud } from "./tailwind-hud.js";
import { createTileInfoPanel } from "./tile-info-panel.js";
import { createTurnClockHud } from "./turn-clock-hud.js";
import { createTurnTimeline, type TurnTimelineKeyHints } from "./turn-timeline.js";
import { createTypeChip } from "./type-chip.js";
import { createWeatherHud } from "./weather-hud.js";

const INSTRUCTION_KEY: Readonly<Record<BattleInstruction, string>> = {
  selectTarget: "attack.selectTarget",
  aimDirection: "attack.aimDirection",
  confirm: "attack.confirm",
  aimFatalDash: "attack.aimFatalDash",
  confirmFatalDash: "attack.confirmFatalDash",
  selectRetreat: "attack.selectRetreat",
  selectMoveDestination: "move.selectDestination",
  selectDirection: "move.selectDirection",
  selectItemTarget: "item.selectTarget",
  selectBallTarget: "ball.selectTarget",
  ballNotNow: "ball.notNow",
};

const MEGA_BLOCK_KEY: Readonly<Record<MegaBlockReason, string>> = {
  [MegaBlockReason.TeamSpent]: "mega.blocked.teamSpent",
  [MegaBlockReason.Transformed]: "mega.blocked.transformed",
  [MegaBlockReason.TooLate]: "mega.blocked.tooLate",
};

export function playerLabel(playerId: string, config: Pick<UiDomConfig, "translate">): string {
  const number = playerId.match(/player-(\d+)/)?.[1] ?? "1";
  return config.translate("battle.turnOwner.player", { player: number });
}

/**
 * `1 h 07`, `3 min 20`, ou `45 s` sous la minute — où « 0 min 45 » se lirait mal. L'unité de droite
 * est complétée à deux chiffres, sinon `3 min 5` se lit comme 3 min 50.
 *
 * Le palier des heures n'est pas décoratif : la durée mesure le temps de jeu CUMULÉ d'une partie
 * reprise autant de fois que le joueur le veut, donc dépasser l'heure est atteignable — et « 127 min
 * 04 » se lirait mal.
 *
 * Exportée pour le test : c'est la seule part purement calculatoire du récapitulatif (plan 197), le
 * reste construit du DOM que la suite unitaire ne peut pas monter (environnement `node`).
 */
export function formatBattleDuration(
  durationMs: number,
  config: Pick<UiDomConfig, "translate">,
): string {
  const totalSeconds = Math.max(0, Math.round(durationMs / 1000));
  const totalMinutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (totalMinutes === 0) {
    return config.translate("battle.summaryDurationSeconds", { seconds });
  }
  const hours = Math.floor(totalMinutes / 60);
  if (hours === 0) {
    return config.translate("battle.summaryDurationMinutes", {
      minutes: totalMinutes,
      seconds: String(seconds).padStart(2, "0"),
    });
  }
  return config.translate("battle.summaryDurationHours", {
    hours,
    minutes: String(totalMinutes % 60).padStart(2, "0"),
  });
}

/** Le buste d'un dresseur de l'Aventure, son nom en texte alternatif. */
function trainerBust(trainer: BattleOutcomeTrainer, config: UiDomConfig): HTMLElement {
  const bust = el("img", "bc-victory-bust");
  bust.src = config.getPortraitUrl(trainer.portraitId);
  bust.alt = trainer.name;
  bust.decoding = "async";
  return bust;
}

/** Les noms d'un camp ; des anonymes numérotés (« Sbire 1 », « Sbire 2 ») n'en font qu'un : « Sbire ×2 ». */
export function namesOfSide(trainers: readonly Pick<BattleOutcomeTrainer, "name">[]): string[] {
  const counts = new Map<string, number>();
  for (const { name } of trainers) {
    const shared = name.replace(/ \d+$/, "");
    counts.set(shared, (counts.get(shared) ?? 0) + 1);
  }
  return [...counts].map(([name, count]) => (count > 1 ? `${name} ×${count}` : name));
}

/**
 * Aventure (plan 255) : les deux camps face à face, le joueur à gauche. Chaque camp porte le buste
 * et le nom de ses dresseurs (« Pokémon sauvages » sans dresseur) au-dessus de son équipe ; le camp
 * vainqueur est mis en avant, l'autre estompé.
 */
function buildVersus(
  sides: readonly BattleOutcomeSide[],
  winnerId: string | null,
  perspectivePlayerId: string | undefined,
  config: UiDomConfig,
  rosterOf: (members: readonly BattleOutcomeMember[]) => HTMLElement,
  wildSide: string,
): HTMLElement {
  const ordered = [...sides].sort(
    (a, b) =>
      Number(b.playerId === perspectivePlayerId) - Number(a.playerId === perspectivePlayerId),
  );
  const versus = el("div", "bc-versus", "victory-versus");
  ordered.forEach((side, index) => {
    if (index > 0) {
      const separator = el("span", "bc-versus-vs");
      separator.textContent = config.translate("battle.versus");
      versus.append(separator);
    }
    const column = el("div", "bc-versus-side", "victory-side");
    if (winnerId !== null) {
      column.dataset.outcome = side.playerId === winnerId ? "won" : "lost";
    }
    if (side.trainers.length > 0) {
      const busts = el("div", "bc-versus-busts");
      if (side.trainers.length > 1) {
        busts.dataset.group = "true";
      }
      busts.append(...side.trainers.map((trainer) => trainerBust(trainer, config)));
      column.append(busts);
    }
    const names = side.trainers.length > 0 ? namesOfSide(side.trainers) : [wildSide];
    for (const text of names) {
      const name = el("span", "bc-versus-name");
      name.textContent = text;
      column.append(name);
    }
    column.append(rosterOf(side.members));
    versus.append(column);
  });
  return versus;
}

/**
 * Le récapitulatif sous le verdict (plan 197) : la rangée de portraits du camp vainqueur, K.O.
 * grisés, puis les tours et la durée.
 *
 * Rend un tableau — potentiellement **vide** — parce que ses deux morceaux sont indépendamment
 * facultatifs : pas de portraits sur un match nul (aucune équipe à mettre en avant), pas de durée
 * quand l'heure de départ est inconnue.
 */
function buildVictorySummary(
  summary: BattleOutcomeSummary,
  config: UiDomConfig,
  perspectivePlayerId: string | undefined,
  winnerId: string | null,
): readonly HTMLElement[] {
  const parts: HTMLElement[] = [];
  const language = config.getLanguage();

  const rosterOf = (members: readonly BattleOutcomeMember[]): HTMLElement => {
    const roster = el("div", "bc-victory-roster", "victory-roster");
    for (const member of members) {
      const portrait = el("img", "bc-victory-portrait");
      portrait.src = config.getPortraitUrl(member.definitionId);
      // Le nom porte l'information pour un lecteur d'écran : la rangée n'est pas décorative, elle
      // dit qui a survécu.
      portrait.alt = getPokemonName(member.definitionId, language);
      portrait.decoding = "async";
      if (member.ko) {
        // `dataset` et non une classe : l'e2e lit l'état K.O. sans se coupler au style.
        portrait.dataset.ko = "true";
      }
      roster.appendChild(portrait);
    }
    return roster;
  };

  if (summary.sides !== undefined) {
    const wildSide = summary.rewards?.wildSide ?? config.translate("battle.wildSide");
    parts.push(
      buildVersus(summary.sides, winnerId, perspectivePlayerId, config, rosterOf, wildSide),
    );
  } else if (summary.winnerTeam.length > 0) {
    parts.push(rosterOf(summary.winnerTeam));
  }

  const stats = el("p", "bc-victory-stats", "victory-stats");
  /*
   * Clé singulière dédiée : `translate` ne fait qu'un remplacement de gabarit, le projet n'a aucun
   * mécanisme de pluriel — et « 1 tours » est atteignable (une Explosion en 1v1 finit au tour 1).
   */
  const turnsText =
    summary.turns === 1
      ? config.translate("battle.summaryTurnsOne")
      : config.translate("battle.summaryTurns", { count: summary.turns });
  // Pas de durée : un replay, qui n'a rien joué en temps réel (plan 242).
  stats.textContent =
    summary.durationMs === undefined
      ? turnsText
      : `${turnsText} · ${formatBattleDuration(summary.durationMs, config)}`;
  parts.push(stats);
  if (summary.rewards !== undefined) {
    parts.push(buildRewards(summary.rewards, config));
  }

  return parts;
}

/** `data-more` tant qu'une suite se cache plus bas : sur téléphone, aucune barre de défilement ne le dit. */
function markHiddenRest(dialog: HTMLElement): void {
  const refresh = (): void => {
    const hidden = dialog.scrollHeight - dialog.scrollTop - dialog.clientHeight;
    dialog.dataset.more = String(hidden > 1);
  };
  dialog.addEventListener("scroll", refresh, { passive: true });
  if (typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver(refresh);
    observer.observe(dialog);
    dialog.addEventListener("close", () => observer.disconnect(), { once: true });
  }
  refresh();
}

/**
 * Les gains d'un combat de l'Aventure (plan 258) : l'XP, l'argent gagné ou perdu et le solde, puis une
 * ligne par Pokémon avec sa barre d'XP qui se remplit, ses niveaux pris et ses nouvelles capacités.
 */
function buildRewards(rewards: BattleOutcomeRewards, config: UiDomConfig): HTMLElement {
  const language = config.getLanguage();
  const section = el("section", "bc-rewards", "victory-rewards");
  if (rewards.experience > 0) {
    const title = el("h3", "bc-rewards-title");
    title.textContent = config.translate("battle.rewardExperience", {
      amount: readableNumber(rewards.experience, language),
    });
    section.append(title);
  }
  const { money, moneyLost, balance } = rewards;
  const sentences: string[] = [];
  const say = (key: string, amount: number): void => {
    sentences.push(config.translate(key, { amount: readableNumber(amount, language) }));
  };
  if (money > 0) {
    say("battle.rewardMoney", money);
    say("battle.moneyNow", balance);
  } else if (moneyLost !== undefined) {
    if (moneyLost > 0) {
      say("battle.moneyLost", moneyLost);
    }
    say("battle.moneyLeft", balance);
  }
  if (sentences.length > 0) {
    const note = el("p", "bc-rewards-note", "victory-money");
    note.textContent = sentences.join(" ");
    section.append(note);
  }
  const list = el("ul", "bc-rewards-list");
  for (const growth of rewards.pokemon) {
    const row = el("li", "bc-rewards-row", "victory-reward");
    const portrait = el("img", "bc-victory-portrait");
    portrait.src = config.getPortraitUrl(growth.definitionId);
    portrait.alt = "";
    portrait.decoding = "async";
    const body = el("div", "bc-rewards-body");
    const head = el("p", "bc-rewards-head");
    const name = el("span");
    name.textContent = getPokemonName(growth.definitionId, language);
    const level = el("span", "bc-rewards-level");
    const leveled = growth.levelAfter > growth.levelBefore;
    level.textContent = leveled
      ? config.translate("battle.rewardLevelUp", {
          from: growth.levelBefore,
          to: growth.levelAfter,
        })
      : config.translate("battle.rewardLevel", { level: growth.levelAfter });
    if (leveled) {
      level.dataset.leveled = "true";
    }
    head.append(name, level);
    const bar = el("div", "bc-rewards-bar");
    const fill = el("div", "bc-rewards-fill");
    // Seule valeur calculée à l'exécution : la part de la barre, animée de l'avant à l'après.
    fill.style.setProperty("--progress", String(leveled ? 0 : growth.progressBefore));
    requestAnimationFrame(() =>
      requestAnimationFrame(() =>
        fill.style.setProperty("--progress", String(growth.progressAfter)),
      ),
    );
    bar.append(fill);
    body.append(head, bar);
    if (growth.catchUp !== undefined) {
      const note = el("p", "bc-rewards-note", "victory-catch-up");
      const factor = growth.catchUp.toLocaleString(language, { maximumFractionDigits: 1 });
      note.textContent = config.translate("battle.rewardCatchUp", { factor });
      body.append(note);
    }
    for (const move of growth.learnedMoves) {
      const note = el("p", "bc-rewards-note");
      note.textContent = config.translate("battle.rewardLearned", { move });
      body.append(note);
    }
    for (const move of growth.wantsToLearn) {
      const note = el("p", "bc-rewards-note");
      note.textContent = config.translate("battle.rewardWantsToLearn", { move });
      body.append(note);
    }
    row.append(portrait, body);
    list.append(row);
  }
  if (rewards.pokemon.length > 0) {
    section.append(list);
  }
  return section;
}

export interface BattleChromeOptions {
  /** DOM layer over the canvas (game-stage screenLayer). */
  host: HTMLElement;
  /** Leave the combat (victory "back to menu"). */
  onExit: () => void;
  /** Words of the buttons that call `onExit`, when they do not lead to the menu. */
  exitLabelKey?: string;
  /** Restart the same combat (victory "replay" — internal re-mount, not an FSM transition). */
  onReplay: () => void;
  /**
   * Le bouton « Rejouer » du dialogue de victoire est-il proposé ? Défaut : oui.
   *
   * 🔴 Faux en ligne, et pas par prudence : « Rejouer » remonte le combat avec **le même setup**, or
   * le salon a été libéré à la fin de la partie. La partie repartait donc sans réseau mais en croyant
   * les deux camps humains — les places distantes étant rabattues sur `human` — donc le joueur
   * reprenait la main sur **les deux équipes**, sans un mot. C'est le piège que tout le Lot B2 existe
   * pour fermer, ressuscité par un bouton (relevé en revue de code).
   *
   * La revanche en ligne est de toute façon hors V1 : elle demande de rouvrir un salon, pas de
   * remonter un écran.
   */
  canReplay?: boolean;
  /**
   * Le camp du joueur quand il n'y en a qu'un (Aventure) : le titre dit alors « Victoire ! » ou
   * « Défaite… » au lieu de nommer un joueur, et son camp s'affiche à gauche du face-à-face.
   */
  perspectivePlayerId?: string;
  /**
   * Copie le code du replay du combat qui vient de finir (plan 242) ; vrai si c'est fait. Absent = pas
   * de bouton. Le presse-papiers pouvant être refusé (iframe), `onDownloadReplay` en est le repli.
   */
  onCopyReplay?: () => Promise<boolean>;
  /** Télécharge le code du replay en fichier texte (plan 242). */
  onDownloadReplay?: () => void;
  /** Host-injected i18n / asset-path deps (plan 125 Phase 4). */
  config: UiDomConfig;
  /**
   * The probe measuring the timeline's first portrait, owned (and disposed) by the host. Passed in
   * rather than created here so ONE measurement serves both consumers: the renderer pins the compass
   * to it, this chrome places the control legend on it (plan 185).
   */
  insets: ChromeInsetProbe;
  /**
   * Should a freshly-rebuilt menu take the focus? (plan 184) The app answers from the active input
   * source: yes on keyboard / gamepad — every phase calls `replaceChildren`, which drops the focus to
   * `<body>`, so navigation would restart from nothing at each step of a turn — but no at the
   * pointer, where a focus ring appearing under an idle mouse reads as a bug.
   */
  shouldAutoFocusMenu?: () => boolean;
  /**
   * Capuchons de défilement de l'ordre de jeu (plan 189), un à chaque extrémité de la liste.
   * Construits par l'hôte : `ui-dom` ne lit pas les bindings.
   */
  timelineKeyHints?: TurnTimelineKeyHints;
  /**
   * Capuchon de la touche Inspecter (plan 225), posé en haut à droite des panneaux d'info qu'elle
   * parcourt — un bouton manette sans glyphe à l'écran ne se devine pas. Construit par l'hôte, comme
   * les capuchons de l'ordre de jeu : `ui-dom` ne lit pas les bindings.
   */
  inspectKeyHint?: HTMLElement | null;
  /**
   * The screen's lifetime (plan 225): the info tooltip listens on the document to close on a tap
   * elsewhere, and that listener must not outlive the combat.
   */
  signal: AbortSignal;
}

/**
 * Le chrome de combat, plus ce que seul l'hôte appelle (plan 221) : rien de ceci ne passe par le port
 * `BattleChrome`, que l'orchestrateur n'a pas besoin de connaître.
 */
export interface LocalizableBattleChrome extends BattleChrome {
  /**
   * Réécrit dans la langue courante ce que le chrome tient à l'écran : bandeau de tour, menu en
   * cours, ligne d'instruction. Le sous-menu d'attaques porte des textes calculés par l'orchestrateur
   * — c'est lui qui le reconstruit (`BattleOrchestrator.relocalize`).
   */
  relocalize(): void;
  /** Le combat est fini mais son écran reste (Aventure) : « À vous » n'est plus vrai. */
  hideTurnBanner(): void;
  /** Fait défiler le bilan de l'Aventure d'un cran ; `false` s'il n'est pas à l'écran. */
  scrollVictory(delta: 1 | -1): boolean;
  /**
   * Rend le focus à l'entrée de menu qui l'avait en dernier — après un `relocalize` fait sous une
   * modale, où le document est inerte et où aucun `focus()` ne prend.
   */
  refocusMenu(): void;
  /**
   * Inspect mode (plan 225), the keyboard / gamepad way to read the info tooltips: enters it on the
   * first described element of the info panel, or leaves it. Returns false when there is nothing to
   * inspect (no panel on screen), so the press is not swallowed for nothing.
   */
  toggleInspect(): boolean;
  /** Next / previous described element, wrapping. No-op outside inspect mode. */
  stepInspect(delta: 1 | -1): void;
  stopInspect(): void;
  isInspecting(): boolean;
}

/**
 * Tells the open log how far down it may go (`--bc-menu-block-size`, battle-log.css). Between two turns the
 * menu is empty: the last height stands, or the log would jump at each turn.
 */
function publishMenuHeight(host: HTMLElement, menuColumn: HTMLElement): void {
  if (typeof ResizeObserver === "undefined") {
    return;
  }
  new ResizeObserver(() => {
    if (menuColumn.offsetHeight > 0) {
      host.style.setProperty("--bc-menu-block-size", `${menuColumn.offsetHeight}px`);
    }
  }).observe(menuColumn);
}

/**
 * DOM battle chrome (plan 121 step 4b) — the screen-anchored half of the combat
 * UI (décision #487): turn banner, action menu + attack submenu (type icons, PP/
 * CT, Provoc/Entrave/Encore block tags), move tooltip on hover, instruction line,
 * info panel, weather HUD and victory dialog. World-anchored feedback (path
 * tweens, floating text) is 4c.
 */
export function createBattleChrome(options: BattleChromeOptions): LocalizableBattleChrome {
  const { host, onExit, onReplay, config, insets, exitLabelKey = "battle.backToMenu" } = options;
  const shouldAutoFocusMenu = options.shouldAutoFocusMenu ?? ((): boolean => false);

  const root = el("div", "bc-root");
  // Top-centre stack: the turn banner with the weather HUD directly beneath it, so
  // the two never overlap (they were both top-centred and collided before).
  const top = el("div", "bc-top");
  /*
   * La bannière de tour porte le compteur de chrono DANS SON CADRE (retour humain 2026-09-09).
   *
   * Deux boîtes séparées empilaient jusqu'à cinq cadres en haut de l'écran dès qu'un climat était
   * actif — bannière, compteur, bandeau réseau, météo, Vent Arrière. Le nom du Pokemon actif est
   * tombé au passage : il est déjà dans le panneau d'information de gauche, qui ne montre QUE
   * l'actif, et le plateau le marque d'une pulsation. Ce qui reste ici est ce que rien d'autre ne
   * dit : à qui est le tour, et combien de temps il lui reste.
   */
  const bannerBox = el("div", "bc-turn");
  const bannerLine = el("div", "bc-turn-line");
  const banner = el("span", "bc-turn-owner", "combat-turn");
  const turnClockHud = createTurnClockHud();
  bannerLine.append(banner, turnClockHud.value);
  bannerBox.append(bannerLine, turnClockHud.bar);
  const connectionNotice = createConnectionNotice(config);
  const weatherHud = createWeatherHud(config);
  const tailwindHud = createTailwindHud(config);
  top.append(bannerBox, connectionNotice.element, weatherHud.element, tailwindHud.element);

  const bottom = el("div", "bc-bottom");
  const tooltip = createMoveTooltip(config);
  const menuColumn = el("div", "bc-menu-col");
  // The pill is the ROW, not the text node: the glyph sits inside it while `combat-instruction`
  // stays a text-only element, so the ~13 e2e `toHaveText` assertions on it keep matching.
  const instructionRow = el("div", "bc-instruction-row");
  instructionRow.hidden = true;
  const instructionGlyph = createInputPromptGlyph(config);
  const instruction = el("div", "bc-instruction", "combat-instruction");
  instructionRow.append(instructionGlyph.element, instruction);
  const menu = el("div", "bc-menu", "action-menu");
  menuColumn.append(instructionRow, menu);
  bottom.append(tooltip.element, menuColumn);
  root.append(top, bottom);
  host.appendChild(root);
  publishMenuHeight(host, menuColumn);

  /** Focusable entries of the menu as shown, in DOM order (disabled ones are not focus stops). */
  function menuControls(): HTMLElement[] {
    return [...menu.querySelectorAll<HTMLElement>("button:not(:disabled)")];
  }

  /**
   * Re-focus after a rebuild of a NAVIGABLE menu (the action menu, the attack list). Those two call
   * `menu.replaceChildren(...)`, which drops the focus to `<body>` — harmless with a mouse, but it
   * means keyboard and gamepad navigation restarts from nothing on every step of a turn.
   *
   * ⚠️ Deliberately NOT called by the board phases (`showSelectedMove`,
   * `showCancellableInstruction`): there the arrows drive the BOARD, and focusing the lone
   * « Annuler » promised an action Space was not going to take (retour humain 2026-08-21). Gating it
   * on the input context instead would have been fragile — the chrome is rendered BEFORE the phase
   * switches (`battle-orchestrator.ts` sets `inputState` after calling `showSelectedMove`), so the
   * context still read `menu` at that instant. The rule is structural: focus follows the arrows.
   */
  function restoreMenuFocus(index = 0): void {
    if (!shouldAutoFocusMenu()) {
      return;
    }
    const controls = menuControls();
    (controls[index] ?? controls[0])?.focus();
  }

  /** Dernière entrée de menu focalisée — ce que `refocusMenu` rend après une réécriture. */
  let lastFocusedMenuIndex = 0;
  /** Le bilan de l'Aventure, dont « Continuer » est le seul contrôle : ↑ ↓ y font défiler la liste. */
  let victory: { readonly dialog: HTMLDialogElement; readonly exit: HTMLElement } | null = null;
  menu.addEventListener("focusin", (event) => {
    if (!(event.target instanceof HTMLElement)) {
      return;
    }
    const index = menuControls().indexOf(event.target);
    if (index !== -1) {
      lastFocusedMenuIndex = index;
    }
  });

  /**
   * Repeint le menu en cours, `null` quand aucun n'est affiché. L'index est l'entrée à refocaliser :
   * seuls le menu d'actions et la liste d'attaques s'en servent — dans les phases de plateau, les
   * flèches pilotent le curseur (voir `restoreMenuFocus`).
   */
  let replayMenu: ((focusIndex: number) => void) | null = null;
  let lastTurnInfo: TurnInfoView | null = null;
  let currentInstruction: BattleInstruction | null = null;

  /** Text + expected gesture always move together — one call per instruction change. */
  function showInstruction(key: BattleInstruction): void {
    currentInstruction = key;
    instructionRow.hidden = false;
    instruction.textContent = config.translate(INSTRUCTION_KEY[key]);
    instructionGlyph.update(INSTRUCTION_GLYPH[key]);
  }

  // Left column (top→bottom): the turn timeline shrinks to leave room for the info
  // panel pinned at the bottom, so the timeline reacts to the panel instead of
  // overlapping it. All removed with the overlay on teardown (stage.dispose removes
  // the whole subtree).
  /*
   * Camera legend (plan 185). Placed from the timeline's first portrait — the same measurement the
   * renderer pins the compass to, passed in rather than measured again here: the active slot empties
   * during a move-CT preview, and a legend hanging off it in the DOM collapsed onto the compass.
   */
  const controlLegend = createControlLegend(config, insets);
  host.append(controlLegend.element);

  const infoPanel = createInfoPanel(config);
  // Second, narrower panel (plan 177) to the right of the Pokémon panel: terrain + tile modifiers.
  // Both sit in a bottom-pinned row so the tile panel stretches to the InfoPanel's height.
  const tileInfoPanel = createTileInfoPanel();
  // Combat preview (plan 175): two more cards sharing the tile panel's slot — while an attack is
  // being confirmed the arrow + target cards take over and the tile panel steps aside, forming the
  // FFT triptych [attacker InfoPanel] ▷ [attack] ▷ [target]. Never both at once.
  // Cursor card: the SAME component as the left panel (human 2026-07-25), showing whatever the
  // cursor is over — and, during a confirm, the focused target with its forecast layered in.
  const cursorPanel = createInfoPanel(config, "cursor-panel");
  const infoPanelRow = el("div", "bc-infopanel-row");
  infoPanelRow.append(infoPanel.element, tileInfoPanel.element, cursorPanel.element);
  if (options.inspectKeyHint) {
    options.inspectKeyHint.classList.add("bc-inspect-hint");
    infoPanelRow.append(options.inspectKeyHint);
  }
  const timeline = createTurnTimeline(config, options.timelineKeyHints);
  /*
   * Les lignes de la légende descendent dans la colonne latérale de l'ordre de jeu (plan 189, retour
   * humain 2026-08-26) : ancrées sous la boussole, elles finissaient PAR-DESSUS elle. La boussole ne
   * garde que son propre dessin, celui qui dit qu'elle se clique.
   */
  timeline.legendSlot.append(controlLegend.rows);
  const leftColumn = el("div", "bc-left-col");
  leftColumn.append(timeline.element, infoPanelRow);
  host.append(leftColumn);

  /*
   * Info tooltips (plan 225). Mounted on the host, the one ancestor the info panels (left column) and
   * the top HUD (weather, Vent Arrière) share — the bubble is placed against whichever it explains.
   */
  const infoTooltip = createInfoTooltip(host, [infoPanelRow, top], options.signal);

  /**
   * Inspect mode: index into `inspectStops()`, null when off. An INDEX, not an element — the panels
   * rebuild their children on every update, so a held element would go stale under the bubble.
   */
  let inspectIndex: number | null = null;

  /**
   * Inspect stops, in reading order: the Pokémon card the player is looking at (the cursor card when
   * shown, else the active Pokémon's), then the tile's zones beside it, and only then the weather
   * and Vent Arrière at the top — jumping up to the HUD between the two bottom panels read as a
   * detour (retour humain en recette).
   */
  function inspectStops(): HTMLElement[] {
    const pokemonCard = cursorPanel.element.hidden ? infoPanel.element : cursorPanel.element;
    return [pokemonCard, tileInfoPanel.element, weatherHud.element, tailwindHud.element].flatMap(
      describedWithin,
    );
  }

  function stopInspect(): void {
    inspectIndex = null;
    infoTooltip.hide();
  }

  /**
   * Land inspect mode on the stop `next` picks among the current ones — or leave it when there are
   * none. Returns whether a stop was shown.
   */
  function inspectAt(next: (stopCount: number) => number): boolean {
    const stops = inspectStops();
    inspectIndex = stops.length === 0 ? null : next(stops.length);
    const stop = inspectIndex === null ? undefined : stops[inspectIndex];
    if (stop === undefined) {
      infoTooltip.hide();
      return false;
    }
    infoTooltip.show(stop);
    return true;
  }

  /**
   * After panel updates: inspect mode re-anchors on the same stop (clamped, the list may have
   * shrunk) or ends when nothing is left; a hovered element that an update replaced closes.
   *
   * Deferred to a microtask: a full refresh pushes four or five panel updates in a row, and querying
   * the stops after each would force as many layouts for a bubble only the last one decides.
   */
  let refreshQueued = false;
  function refreshInfoTooltip(): void {
    if (refreshQueued) {
      return;
    }
    refreshQueued = true;
    queueMicrotask(() => {
      refreshQueued = false;
      const current = inspectIndex;
      if (current !== null) {
        inspectAt((stopCount) => Math.min(current, stopCount - 1));
        return;
      }
      // A hovered or tapped element may have been rebuilt away, or rewritten in place for another
      // Pokémon (talent and item lines persist across updates): follow its new text, or close.
      const shown = infoTooltip.current();
      if (shown === null) {
        return;
      }
      if (shown.isConnected && shown.dataset.describe) {
        infoTooltip.show(shown);
      } else {
        infoTooltip.hide();
      }
    });
  }

  function button(label: string, onClick: () => void, disabled = false): HTMLButtonElement {
    const node = el("button", "tb-btn bc-btn");
    node.type = "button";
    node.textContent = label;
    node.disabled = disabled;
    node.addEventListener("click", onClick);
    return node;
  }

  /**
   * « Annuler », prefixed with the key that does the same thing (plan 184, retour humain
   * 2026-08-21). Échap and B cancel too, and nothing said so — while a focus ring on this very button
   * was reading as "Space will cancel". A glyph states the binding instead of a highlight implying
   * the wrong one. CSS shows it only for the source in use.
   */
  function cancelButton(onClick: () => void): HTMLButtonElement {
    const node = button(config.translate("action.cancel"), onClick);
    const glyph = el("span", "bc-btn-key");
    glyph.setAttribute("aria-hidden", "true");
    glyph.style.setProperty("--bc-glyph-sheet", cssUrl(config.getInputPromptSheetUrl()));
    node.prepend(glyph);
    return node;
  }

  /** A move row in the attack submenu: type icon + name. */
  function moveRow(move: AttackSubmenuMoveView, onSelect: () => void): HTMLButtonElement {
    const enabled = move.hasTargets;
    const row = el("button", "bc-move-item", "move-item");
    row.type = "button";
    row.dataset.enabled = String(enabled);
    if (!enabled) {
      row.setAttribute("aria-disabled", "true");
    }
    if (move.blockReason) {
      row.dataset.blocked = move.blockReason;
    }

    const icon = el("img", "bc-move-type", "move-type-icon");
    icon.alt = getTypeName(move.definition.type, config.getLanguage());
    icon.loading = "lazy";
    icon.decoding = "async";
    icon.src = config.getTypeIconUrl(move.definition.type);

    const name = el("span", "bc-move-name", "move-name");
    name.textContent = getMoveName(move.definition.id, config.getLanguage());

    // Charge Time "tempo": filled pips = how heavy this move's CT cost is (heavier → act again later).
    const tempo = el("span", "bc-move-tempo", "move-tempo");
    tempo.dataset.tempo = String(move.costTempo);
    tempo.textContent =
      "●".repeat(move.costTempo) + "○".repeat(Math.max(0, CT_TEMPO_MAX - move.costTempo));
    tempo.setAttribute("role", "img");
    tempo.setAttribute("aria-label", `Tempo ${move.costTempo}/${CT_TEMPO_MAX}`);
    row.append(icon, name, tempo);

    // Tooltip on hover/focus — shown for usable moves AND greyed ones (to explain why).
    const open = (): void => tooltip.show(move);
    row.addEventListener("pointerenter", open);
    row.addEventListener("focus", open);
    row.addEventListener("pointerleave", () => tooltip.hide());
    row.addEventListener("blur", () => tooltip.hide());
    if (enabled) {
      row.addEventListener("click", () => {
        tooltip.hide();
        onSelect();
      });
    }
    return row;
  }

  /** Barred, it stays reachable and says why on the button itself: a finger has no hover to ask with. */
  function megaButton(mega: NonNullable<ActionMenuView["mega"]>): HTMLButtonElement {
    const { blockedBy } = mega;
    const node = button("", () => {
      if (blockedBy === null) {
        mega.onSelect();
      }
    });
    node.classList.add("bc-mega-btn");
    node.dataset.testid = "action-mega";
    const label = el("span", "bc-mega-label");
    label.append(createMegaSign("action-mega-sign"), config.translate("action.megaEvolve"));
    node.append(label);
    if (blockedBy !== null) {
      node.setAttribute("aria-disabled", "true");
      node.dataset.blocked = blockedBy;
      const reason = el("span", "bc-mega-reason", "action-mega-reason");
      reason.textContent = config.translate(MEGA_BLOCK_KEY[blockedBy]);
      node.append(reason);
    }
    return node;
  }

  function renderMegaPreview(view: MegaPreviewView, focusIndex = 0): void {
    tooltip.hide();
    instructionRow.hidden = true;
    const card = el("div", "bc-mega", "mega-preview");
    const heading = el("div", "bc-mega-heading");
    const name = el("span", "bc-mega-name", "mega-preview-name");
    name.textContent = view.name;
    heading.append(createMegaSign("mega-preview-sign"), name);
    const types = el("div", "bc-mega-types", "mega-preview-types");
    types.append(
      ...view.types.map((type) =>
        createTypeChip(type.id, type.label, type.iconUrl ? { iconUrl: type.iconUrl } : {}),
      ),
    );
    const ability = el("div", "bc-mega-ability", "mega-preview-ability");
    const abilityName = el("strong");
    abilityName.textContent = view.ability;
    ability.append(abilityName);
    if (view.abilityDescription) {
      const description = el("span", "bc-mega-description");
      description.textContent = view.abilityDescription;
      ability.append(description);
    }
    const stats = el("dl", "bc-mega-stats", "mega-preview-stats");
    for (const { label, before, after } of view.stats) {
      const row = el("div", "bc-mega-stat");
      row.dataset.change = after > before ? "up" : after < before ? "down" : "none";
      const term = el("dt");
      term.textContent = label;
      const value = el("dd");
      value.textContent = after === before ? String(after) : `${before} → ${after}`;
      row.append(term, value);
      stats.append(row);
    }
    card.append(heading, types, ability, stats);
    if (view.isFatal) {
      const warning = el("p", "bc-mega-fatal", "mega-preview-fatal");
      warning.textContent = config.translate("mega.fatal");
      card.append(warning);
    }
    const confirm = button(config.translate("mega.confirm"), view.onConfirm);
    confirm.dataset.testid = "mega-confirm";
    const cancel = cancelButton(view.onCancel);
    cancel.dataset.testid = "mega-cancel";
    menu.replaceChildren(card, confirm, cancel);
    restoreMenuFocus(focusIndex);
  }

  function renderActionMenu(view: ActionMenuView, focusIndex = 0): void {
    tooltip.hide();
    instructionRow.hidden = true;
    // « Annuler le déplacement » va EN DERNIER, sous « Attendre » (retour humain 2026-08-21) :
    // placé en tête, il occupait le premier arrêt de focus — donc celui qu'un Espace ou un A
    // atteint sans viser — et le joueur annulait son déplacement sans le vouloir. La première
    // entrée reste « Déplacement », grisée quand on a déjà bougé, pour que l'ordre du menu ne
    // change pas d'un tour à l'autre.
    // Le dresseur de l'Aventure (plan 255) n'attaque pas : « Objet » et « Poké Ball » prennent la
    // place d'« Attaque » et de l'« Objet » grisé, au même rang, pour que l'ordre du menu ne bouge pas.
    const trainer = view.trainer;
    const actions =
      trainer === undefined
        ? [
            button(config.translate("action.attack"), view.onAttack, !view.canAct),
            ...(view.mega ? [megaButton(view.mega)] : []),
            button(config.translate("action.item"), () => undefined, true),
          ]
        : [
            testable(
              button(config.translate("action.item"), trainer.onItem, !trainer.canUseItem),
              "action-item",
            ),
            testable(
              button(config.translate("action.ball"), trainer.onBall, !trainer.canThrowBall),
              "action-ball",
            ),
          ];
    menu.replaceChildren(
      button(config.translate("action.move"), view.onMove, !view.canMove),
      ...actions,
      button(config.translate("action.wait"), view.onWait),
      button(config.translate("action.status"), () => undefined, true),
      ...(view.canUndoMove ? [button(config.translate("action.undoMove"), view.onUndoMove)] : []),
    );
    restoreMenuFocus(focusIndex);
  }

  function testable<T extends HTMLElement>(node: T, testId: string): T {
    node.dataset.testid = testId;
    return node;
  }

  /** Icône d'un objet du sac, ou rien tant que la planche n'est pas chargée. */
  function itemIcon(itemId: string): HTMLImageElement | null {
    const url = config.getAdventureItemIconUrl?.(itemId) ?? null;
    if (url === null) {
      return null;
    }
    const icon = el("img", "bc-item-icon", "item-icon");
    icon.alt = "";
    icon.decoding = "async";
    icon.src = url;
    return icon;
  }

  function itemEffectText(entry: ItemSubmenuEntryView): string {
    const effect = entry.effect;
    switch (effect.kind) {
      case AdventureItemEffectKind.Heal:
        return config.translate("item.effect.heal", { hp: effect.hp });
      case AdventureItemEffectKind.Cure:
        return config.translate(`item.effect.cure.${effect.cures}`);
      case AdventureItemEffectKind.Ball:
        return entry.itemId === AdventureItemId.MasterBall
          ? config.translate("item.effect.sureCatch")
          : config.translate("item.effect.ball", {
              bonus: effect.ballBonus.toLocaleString(config.getLanguage()),
            });
      case AdventureItemEffectKind.Evolve:
      case AdventureItemEffectKind.Repel:
      case AdventureItemEffectKind.Lure:
        return "";
    }
  }

  /** Une ligne du sac : icône, nom, quantité ; grisée sans action possible (modèle : `moveRow`). */
  function itemRow(entry: ItemSubmenuEntryView, onSelect: () => void): HTMLButtonElement {
    const row = el("button", "bc-move-item", "item-row");
    row.type = "button";
    row.dataset.enabled = String(entry.usable);
    row.dataset.item = entry.itemId;
    if (!entry.usable) {
      row.setAttribute("aria-disabled", "true");
    }
    const label = el("span", "bc-item-label");
    const name = el("span", "bc-move-name", "item-name");
    name.textContent = config.translate(`adventureItem.${entry.itemId}`);
    // Sous le nom : ce qu'il fait.
    const hint = el("small", "bc-item-hint", "item-hint");
    hint.textContent = itemEffectText(entry);
    label.append(name, hint);
    const count = el("span", "bc-item-count", "item-count");
    count.textContent = `×${entry.count}`;
    const icon = itemIcon(entry.itemId);
    row.append(...(icon ? [icon] : []), label, count);
    if (entry.usable) {
      row.addEventListener("click", onSelect);
    }
    return row;
  }

  function renderItemSubmenu(view: ItemSubmenuView, focusIndex = 0): void {
    tooltip.hide();
    instructionRow.hidden = true;
    const list = el("div", "bc-move-list");
    for (const entry of view.items) {
      list.append(itemRow(entry, () => view.onSelect(entry.itemId)));
    }
    if (view.items.length === 0) {
      const empty = el("p", "bc-item-empty", "item-empty");
      empty.textContent = config.translate("item.bagEmpty");
      list.append(empty);
    }
    menu.replaceChildren(list, cancelButton(view.onCancel));
    restoreMenuFocus(focusIndex);
  }

  function renderSelectedItem(item: SelectedItemView): void {
    tooltip.hide();
    const header = el("div", "bc-selected-move");
    const name = el("span", "bc-move-name");
    name.textContent = config.translate(`adventureItem.${item.itemId}`);
    const icon = itemIcon(item.itemId);
    header.append(...(icon ? [icon] : []), name);
    menu.replaceChildren(header, cancelButton(item.onCancel));
  }

  function renderAttackSubmenu(view: AttackSubmenuView, focusIndex = 0): void {
    tooltip.hide();
    instructionRow.hidden = true;
    const list = el("div", "bc-move-list");
    for (const move of view.moves) {
      list.append(moveRow(move, () => view.onSelect(move.definition.id)));
    }
    menu.replaceChildren(list, cancelButton(view.onCancel));
    restoreMenuFocus(focusIndex);
  }

  function renderSelectedMove(move: SelectedMoveView): void {
    tooltip.hide();
    const header = el("div", "bc-selected-move");
    const name = el("span", "bc-move-name");
    // Move-copy (plan 144): a masked called move hides its identity — "???" and no type icon.
    if (move.masked === true) {
      name.textContent = "???";
      header.append(name);
    } else {
      const icon = el("img", "bc-move-type");
      icon.alt = getTypeName(move.definition.type, config.getLanguage());
      icon.loading = "lazy";
      icon.decoding = "async";
      icon.src = config.getTypeIconUrl(move.definition.type);
      name.textContent = getMoveName(move.definition.id, config.getLanguage());
      header.append(icon, name);
    }
    // Cancel sits under the locked-in move, mirroring the attack submenu's own button (plan 183):
    // Escape is the only other way out and does not exist on a touch screen.
    menu.replaceChildren(header, cancelButton(move.onCancel));
  }

  function renderCancelOnly(onCancel: () => void): void {
    tooltip.hide();
    menu.replaceChildren(cancelButton(onCancel));
  }

  function renderTurnInfo(info: TurnInfoView): void {
    /*
     * À QUI est le tour, et rien d'autre (retour humain 2026-09-09).
     *
     * Le nom du Pokemon actif y figurait depuis le plan 201, où l'ajout de l'appartenance avait
     * gardé le nom par prudence. Il est redondant : le panneau d'information de gauche ne montre
     * que l'actif, et le plateau le marque d'une pulsation. Le retirer est ce qui laisse la place
     * au compteur de chrono dans le même cadre, au lieu d'un cinquième encadré empilé.
     *
     * Le numéro de camp se lit dans `playerId` (`player-2` → 2), la V1 n'ayant pas de noms de
     * joueur (décision #906).
     */
    banner.textContent =
      info.owner === "you"
        ? config.translate("battle.turnOwner.you")
        : info.owner === "ai"
          ? config.translate("battle.turnOwner.ai")
          : config.translate("battle.turnOwner.player", {
              player: /^player-(\d+)$/.exec(info.playerId)?.[1] ?? info.playerId,
            });
  }

  return {
    hideTurnBanner: () => {
      bannerBox.hidden = true;
    },

    updateTurnInfo: (info: TurnInfoView) => {
      lastTurnInfo = info;
      renderTurnInfo(info);
    },

    showActionMenu: (view: ActionMenuView) => {
      replayMenu = (focusIndex) => renderActionMenu(view, focusIndex);
      renderActionMenu(view);
    },

    showMegaPreview: (view: MegaPreviewView) => {
      replayMenu = (focusIndex) => renderMegaPreview(view, focusIndex);
      renderMegaPreview(view);
    },

    showAttackSubmenu: (view: AttackSubmenuView) => {
      replayMenu = (focusIndex) => renderAttackSubmenu(view, focusIndex);
      renderAttackSubmenu(view);
    },

    showSelectedMove: (move: SelectedMoveView, key: BattleInstruction) => {
      replayMenu = () => renderSelectedMove(move);
      renderSelectedMove(move);
      showInstruction(key);
    },

    showItemSubmenu: (view: ItemSubmenuView) => {
      replayMenu = (focusIndex) => renderItemSubmenu(view, focusIndex);
      renderItemSubmenu(view);
    },

    showSelectedItem: (item: SelectedItemView, key: BattleInstruction) => {
      replayMenu = () => renderSelectedItem(item);
      renderSelectedItem(item);
      showInstruction(key);
    },

    showCancellableInstruction: (key: BattleInstruction, onCancel: () => void) => {
      replayMenu = () => renderCancelOnly(onCancel);
      renderCancelOnly(onCancel);
      showInstruction(key);
    },

    updateInstruction: (key: BattleInstruction) => {
      showInstruction(key);
    },

    relocalize: () => {
      if (lastTurnInfo !== null) {
        renderTurnInfo(lastTurnInfo);
      }
      replayMenu?.(lastFocusedMenuIndex);
      if (currentInstruction !== null) {
        instruction.textContent = config.translate(INSTRUCTION_KEY[currentInstruction]);
      }
    },

    refocusMenu: () => replayMenu?.(lastFocusedMenuIndex),

    toggleInspect: () => {
      if (inspectIndex !== null) {
        stopInspect();
        return true;
      }
      return inspectAt(() => 0);
    },
    stepInspect: (delta) => {
      const current = inspectIndex;
      if (current !== null) {
        inspectAt((stopCount) => (current + delta + stopCount) % stopCount);
      }
    },
    stopInspect,
    isInspecting: () => inspectIndex !== null,

    hideMenus: () => {
      replayMenu = null;
      tooltip.hide();
      menu.replaceChildren();
      instructionRow.hidden = true;
    },

    updateInfoPanel: (view: InfoPanelData | null) => {
      if (view) {
        infoPanel.update(view);
      } else {
        infoPanel.hide();
      }
      refreshInfoTooltip();
    },

    updateTileInfo: (view: TileInfoData | null) => {
      if (view) {
        tileInfoPanel.update(view);
      } else {
        tileInfoPanel.hide();
      }
      refreshInfoTooltip();
    },

    updateCursorPanel: (view: InfoPanelData | null) => {
      if (view) {
        cursorPanel.update(view);
      } else {
        cursorPanel.hide();
      }
      refreshInfoTooltip();
    },

    updateTurnClock: (view: TurnClockView | null) => turnClockHud.update(view),
    updateConnectionNotice: (view: ConnectionNoticeView | null) => connectionNotice.update(view),
    updateWeather: (view: WeatherView | null) => {
      weatherHud.update(view);
      refreshInfoTooltip();
    },
    updateTailwind: (view: TailwindView | null) => {
      tailwindHud.update(view);
      refreshInfoTooltip();
    },
    updateCameraAzimuth: (azimuth: number) => tailwindHud.setAzimuth(azimuth),

    updateTimeline: (view: TimelineView) => timeline.update(view),

    focusMenuStep: (delta) => {
      const controls = menuControls();
      if (controls.length === 0) {
        return;
      }
      const index = controls.indexOf(document.activeElement as HTMLElement);
      // Nothing focused yet (first arrow press of the turn): enter the menu at its top when
      // stepping down, at its bottom when stepping up.
      const next =
        index === -1
          ? delta > 0
            ? 0
            : controls.length - 1
          : (index + delta + controls.length) % controls.length;
      controls[next]?.focus();
    },
    isMenuFocused: () =>
      document.activeElement !== null && menu.contains(document.activeElement as Node),
    activateFocusedMenuItem: () => {
      const focused = menuControls().find((control) => control === document.activeElement);
      if (!focused) {
        return false;
      }
      focused.click();
      return true;
    },
    scrollTimeline: (delta) => timeline.scrollByStep(delta),
    scrollVictory: (delta) => {
      if (victory?.dialog.open !== true) {
        return false;
      }
      victory.exit.focus({ preventScroll: true });
      scrollByStep(victory.dialog, delta);
      return true;
    },

    showEliminated: (onClosed?: (choice: EliminatedChoice | null) => void) => {
      /*
       * Plan 210, lot D2. Mêmes classes que la victoire juste en dessous, donc même apparence et zéro
       * CSS : c'est la même famille de moment — un verdict qui tombe sur ce joueur — et le lui
       * présenter autrement le ferait passer pour un message d'une autre nature.
       *
       * `bc-eliminated` en plus, pour que `showVictory` puisse le retrouver et le refermer : la partie
       * peut se terminer pendant que ce dialogue est encore ouvert, et deux modales empilées
       * laisseraient le joueur fermer la mauvaise.
       */
      const dialog = el("dialog", "bc-victory", "player-eliminated");
      dialog.classList.add("bc-eliminated");
      const heading = document.createElement("h2");
      heading.textContent = config.translate("battle.eliminated");
      const message = el("p", "bc-victory-message");
      message.textContent = config.translate("battle.eliminatedMessage");
      /*
       * L'issue choisie, retenue pour la porter à `close` (plan 212, Lot C). Reste `null` quand la
       * victoire referme le dialogue : personne n'a choisi, et compter ce cas comme « a continué à
       * regarder » répondrait faux à la seule question que ces compteurs posent.
       */
      let choice: EliminatedChoice | null = null;
      const watch = button(config.translate("battle.keepWatching"), () => {
        choice = EliminatedChoice.KeptWatching;
        dialog.close();
        dialog.remove();
      });
      // Tout contrôle interactif porte un testid (`.claude/rules/multi-input.md`) : le focus ne
      // survit au re-rendu que par famille de testid. Et « Retour au menu » est aussi le libellé de
      // la victoire — un identifiant évite qu'un localisateur e2e les confonde.
      watch.dataset.testid = "eliminated-keep-watching";
      const exit = button(config.translate(exitLabelKey), () => {
        choice = EliminatedChoice.Left;
        dialog.close();
        dialog.remove();
        onExit();
      });
      exit.dataset.testid = "eliminated-back-to-menu";
      // Échap déclenche `cancel` sur un dialogue natif, qui se fermerait alors sans que le joueur ait
      // choisi. Les deux issues sont des choix, et l'une quitte la partie.
      dialog.addEventListener("cancel", (event) => event.preventDefault());
      // Sur `close` et non dans chaque bouton : `showVictory` ferme aussi ce dialogue, et l'écran doit
      // l'apprendre dans ce cas-là comme dans les deux autres.
      dialog.addEventListener("close", () => onClosed?.(choice), { once: true });
      const actions = el("div", "bc-victory-actions");
      actions.append(watch, exit);
      dialog.append(heading, message, actions);
      root.appendChild(dialog);
      dialog.showModal();
    },

    showVictory: (winnerId: string | null, summary: BattleOutcomeSummary) => {
      // Testid plutôt qu'une classe CSS : le harnais e2e a besoin de savoir « le combat est fini »
      // (plan 194) et la règle interdit de viser une classe, couplée au style.
      for (const eliminated of root.querySelectorAll<HTMLDialogElement>("dialog.bc-eliminated")) {
        eliminated.close();
        eliminated.remove();
      }
      const dialog = el("dialog", "bc-victory", "battle-over");
      /*
       * Le titre porte le VERDICT, la phrase le DÉTAIL — motif que le cas « match nul » visait déjà
       * et que le cas victoire manquait : il mettait le NOM du vainqueur en titre, puis « {joueur}
       * gagne ! » juste en dessous, soit la même information deux fois (retour humain 2026-08-27,
       * première fois que cette dialog était vue en recette).
       *
       * Pas de titre « Victoire ! » : `showVictory` ne reçoit que l'id du vainqueur, jamais le camp
       * LOCAL — et en bac à sable les deux équipes peuvent être « joueur », donc il n'existe pas
       * toujours de point de vue à privilégier. Un verdict qui reste vrai quel que soit le gagnant
       * est la seule formulation honnête ici.
       */
      const heading = document.createElement("h2");
      /*
       * C'est `summary.kind` qui décide, plus `winnerId === null` (2026-09-15) : deux fins sans
       * vainqueur se racontent différemment. Un double K.O. conclut la partie sur un nul ; une
       * divergence d'état l'ARRÊTE sans résultat. Annoncer « Match nul » à deux joueurs dont les
       * parties ont cessé de décrire le même combat serait un verdict inventé.
       */
      const perspective = options.perspectivePlayerId;
      heading.textContent =
        perspective !== undefined && winnerId !== null
          ? config.translate(winnerId === perspective ? "battle.victory" : "battle.defeat")
          : winnerId === null
            ? config.translate(
                summary.kind === BattleOutcomeKind.Interrupted
                  ? "battle.interrupted"
                  : "battle.draw",
              )
            : config.translate("battle.wins", { player: playerLabel(winnerId, config) });
      /* Le détail n'existe que sans vainqueur ; sur une victoire il ferait doublon avec le titre. */
      const message = winnerId === null ? el("p", "bc-victory-message") : null;
      if (message) {
        message.textContent = config.translate(
          summary.kind === BattleOutcomeKind.Interrupted
            ? "battle.interruptedMessage"
            : "battle.drawMessage",
        );
      }
      const replay =
        options.canReplay === false
          ? null
          : button(config.translate("battle.restart"), () => {
              dialog.close();
              onReplay();
            });
      // En Aventure, la sortie ramène sur la carte, pas au menu.
      const inAdventure = summary.sides !== undefined;
      const exitLabel = inAdventure ? "battle.continue" : exitLabelKey;
      const exit = button(config.translate(exitLabel), () => {
        if (pressIsAccepted?.() === false) {
          return;
        }
        dialog.close();
        onExit();
      });
      // L'appui qui passe la dernière réplique ouvre ce panneau : martelé, il le fermerait aussitôt.
      const pressIsAccepted = inAdventure ? guardPress(exit) : undefined;
      const actions = el("div", "bc-victory-actions");
      actions.append(...(replay ? [replay] : []), exit);
      /*
       * Le replay (plan 242) : copier le code, ou le télécharger si le presse-papiers est refusé.
       * Une phrase prévient que le code révèle toute l'équipe (objets, talents, attaques jamais
       * révélés) — c'est le prix d'un replay lisible, et le joueur doit le savoir avant de le partager.
       */
      const replayShare: HTMLElement[] = [];
      // Une partie interrompue (divergence en 1v1) n'a ni fin ni vainqueur à rejouer (plan 243).
      const copyReplay =
        summary.kind === BattleOutcomeKind.Interrupted ? undefined : options.onCopyReplay;
      if (copyReplay !== undefined) {
        const copy = button(config.translate("battle.copyReplay"), () => {
          void copyReplay().then((copied) => {
            copy.textContent = config.translate(
              copied ? "battle.replayCopied" : "battle.replayCopyFailed",
            );
          });
        });
        copy.dataset.testid = "copy-replay";
        const share = el("div", "bc-victory-actions bc-replay-buttons");
        share.append(copy);
        const download = options.onDownloadReplay;
        if (download !== undefined) {
          const file = button(config.translate("battle.downloadReplay"), download);
          file.dataset.testid = "download-replay";
          share.append(file);
        }
        // Une section à part sous les choix de fin de partie (retour de recette) : titre, avertissement
        // en gris comme le récapitulatif, puis les deux gestes.
        const section = el("section", "bc-replay-section", "replay-share");
        const title = el("h3", "bc-replay-title");
        title.textContent = config.translate("battle.replaySection");
        const warning = el("p", "bc-replay-warning", "replay-warning");
        warning.textContent = config.translate("battle.replayWarning");
        section.append(title, warning, share);
        replayShare.push(section);
      }
      dialog.append(
        heading,
        ...(message ? [message] : []),
        ...buildVictorySummary(summary, config, perspective, winnerId),
        actions,
        ...replayShare,
      );
      root.appendChild(dialog);
      dialog.showModal();
      markHiddenRest(dialog);
      victory =
        inAdventure && replay === null && replayShare.length === 0 ? { dialog, exit } : null;
    },
  };
}
