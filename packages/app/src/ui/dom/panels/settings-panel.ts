import { CombatSpeed, nextCombatSpeed, nextInCycle } from "@pokemon-tactic/view-core";
import { areStatisticsAllowed } from "../../../analytics/statistics-choice";
import { chooseStatistics, countAction, TelemetryAction } from "../../../analytics/telemetry";
import { isAdventureUnlocked } from "../../../app/adventure-unlock";
import { musicDisplayName } from "../../../audio/music-names";
import { playMenuMusic } from "../../../audio/music-player";
import { getLanguage, nextLanguage, setLanguage, t } from "../../../i18n";
import type { TranslationKey } from "../../../i18n/types";
import { InputSource } from "../../../input/input-source";
import {
  isFullscreen,
  isFullscreenSupported,
  onFullscreenChange,
  toggleFullscreen,
} from "../../../platform/fullscreen";
import { shouldOfferIosInstall } from "../../../platform/pwa";
import {
  type GameSettings,
  getSettings,
  MAX_VOLUME,
  TURN_CRIES,
  TurnCries,
  updateSettings,
  VOLUME_SETTINGS,
  VOLUME_STEP,
  type VolumeSetting,
} from "../../../settings";
import { openMenuThemePickerModal } from "../../music-select/MusicPickerModal";
import { el, menuButton } from "../screens/elements";
import { EMBEDDED_PANEL_CLASS, type Panel, type PanelOptions } from "./panel";

/** Les onglets des réglages, dans l'ordre affiché. */
export const SettingsTab = {
  General: "general",
  Combat: "combat",
  Sound: "sound",
} as const;
export type SettingsTab = (typeof SettingsTab)[keyof typeof SettingsTab];

const SETTINGS_TABS: readonly SettingsTab[] = Object.values(SettingsTab);

/** Le panneau des réglages, dont l'hôte fait défiler les onglets (gâchettes, A et E). */
export interface SettingsPanel extends Panel {
  cycleTab(step: 1 | -1): void;
}

const COMBAT_SPEED_ACTION: Record<CombatSpeed, TelemetryAction> = {
  [CombatSpeed.Normal]: TelemetryAction.CombatSpeedNormal,
  [CombatSpeed.Instant]: TelemetryAction.CombatSpeedInstant,
};

const TURN_CRIES_ACTION: Record<TurnCries, TelemetryAction> = {
  [TurnCries.None]: TelemetryAction.TurnCriesNone,
  [TurnCries.Mine]: TelemetryAction.TurnCriesMine,
  [TurnCries.All]: TelemetryAction.TurnCriesAll,
};

/** The volume a mute button gives back when its slider sits at zero. */
const UNMUTED_VOLUME = 50;

/** One line of the sound settings: a mute button and a volume slider over one pair of settings. */
interface VolumeLine {
  label: TranslationKey;
  /** The volume and the mute the line is over. */
  keys: VolumeSetting;
  sliderTestId: string;
  muteTestId: string;
  changed: TelemetryAction;
}

const MENU_MUSIC_LINE: VolumeLine = {
  label: "settings.menuMusicVolume",
  keys: VOLUME_SETTINGS.menuMusic,
  sliderTestId: "setting-menu-music-volume",
  muteTestId: "setting-menu-music-mute",
  changed: TelemetryAction.MenuMusicVolumeChange,
};

/** The overall volume first — its mute silences everything — then one line per kind of sound. */
const VOLUME_LINES: readonly VolumeLine[] = [
  {
    label: "settings.volume",
    keys: VOLUME_SETTINGS.overall,
    sliderTestId: "setting-volume",
    muteTestId: "setting-mute",
    changed: TelemetryAction.VolumeChange,
  },
  {
    label: "settings.effectsVolume",
    keys: VOLUME_SETTINGS.effects,
    sliderTestId: "setting-effects-volume",
    muteTestId: "setting-effects-mute",
    changed: TelemetryAction.EffectsVolumeChange,
  },
  {
    label: "settings.musicVolume",
    keys: VOLUME_SETTINGS.battleMusic,
    sliderTestId: "setting-music-volume",
    muteTestId: "setting-music-mute",
    changed: TelemetryAction.MusicVolumeChange,
  },
  MENU_MUSIC_LINE,
  {
    label: "settings.interfaceVolume",
    keys: VOLUME_SETTINGS.interface,
    sliderTestId: "setting-interface-volume",
    muteTestId: "setting-interface-mute",
    changed: TelemetryAction.InterfaceVolumeChange,
  },
];

// Written key by key rather than as `{ [line.keys.volume]: … }`: a computed key over a union widens to
// an index signature, and the patch would no longer be checked against `GameSettings`.
function volumePatch(line: VolumeLine, volume: number): Partial<GameSettings> {
  const patch: Partial<GameSettings> = {};
  patch[line.keys.volume] = volume;
  return patch;
}

function mutedPatch(line: VolumeLine, muted: boolean): Partial<GameSettings> {
  const patch: Partial<GameSettings> = {};
  patch[line.keys.muted] = muted;
  return patch;
}

interface MuteControl {
  readonly button: HTMLButtonElement;
  toggle(): void;
  /** Reads the settings again, changed elsewhere (the slider). */
  refresh(): void;
}

/**
 * A mute button — a speaker glyph (a text glyph like the chrome's other icon buttons, until the
 * icon pack) named by what a press does. Muting keeps the volume.
 */
function createMuteControl(
  line: VolumeLine,
  onVolumeGiven?: (volume: number) => void,
): MuteControl {
  const label = t(line.label);
  const refreshMute = (): void => {
    const settings = getSettings();
    // A volume of zero is silence too: the button says so, and a press brings the sound back.
    const silent = settings[line.keys.muted] || settings[line.keys.volume] === 0;
    mute.textContent = silent ? "🔇" : "🔊";
    const action = t(silent ? "settings.volume.unmute" : "settings.volume.mute");
    // The overall line keeps the bare name; the others say which sound they cut.
    mute.setAttribute(
      "aria-label",
      line.keys === VOLUME_SETTINGS.overall ? action : `${action} — ${label}`,
    );
  };
  const toggleMute = (): void => {
    const settings = getSettings();
    if (!settings[line.keys.muted] && settings[line.keys.volume] === 0) {
      // A slider at zero has nothing to give back: the button gives an audible volume.
      updateSettings(volumePatch(line, UNMUTED_VOLUME));
      onVolumeGiven?.(UNMUTED_VOLUME);
    } else {
      if (line.keys === VOLUME_SETTINGS.overall && !settings.muted) {
        countAction(TelemetryAction.VolumeMute);
      }
      updateSettings(mutedPatch(line, !settings[line.keys.muted]));
    }
    refreshMute();
  };
  const mute = menuButton("", toggleMute);
  mute.dataset.testid = line.muteTestId;
  refreshMute();
  return { button: mute, toggle: toggleMute, refresh: refreshMute };
}

/** The menu music's own button, for a screen that plays it without showing the settings. */
export function createMenuMusicMuteButton(): HTMLButtonElement {
  return createMuteControl(MENU_MUSIC_LINE).button;
}

/** A mute button and its volume slider; touching the slider brings the sound back. */
function createVolumeControl(line: VolumeLine): HTMLElement {
  const label = t(line.label);
  const mute = createMuteControl(line, (volume) => {
    slider.value = String(volume);
  });
  // Entrée sur le curseur coupe déjà le son : ↑ depuis « Retour » s'arrêtait sur l'icône.
  mute.button.dataset.navSkip = `${InputSource.Keyboard} ${InputSource.Gamepad}`;
  const slider = el("input", undefined, line.sliderTestId);
  slider.type = "range";
  slider.min = "0";
  slider.max = String(MAX_VOLUME);
  slider.step = String(VOLUME_STEP);
  slider.value = String(getSettings()[line.keys.volume]);
  slider.setAttribute("aria-label", label);
  // Au clavier et à la manette, ↑ ↓ arrivent sur le curseur, qui garde ← → pour lui : valider dessus
  // coupe ou remet ce son, sans avoir à rejoindre le bouton. Entrée au clavier ; à la manette, A
  // produit un `click()` synthétique (`detail` nul), qu'un vrai clic de souris n'est pas.
  slider.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      mute.toggle();
    }
  });
  slider.addEventListener("click", (event) => {
    if (event.detail === 0) {
      mute.toggle();
    }
  });
  slider.addEventListener("input", () => {
    updateSettings({ ...volumePatch(line, Number(slider.value)), ...mutedPatch(line, false) });
    mute.refresh();
  });
  // Une fois par ouverture du panneau : au clavier et à la manette, `change` part à chaque cran.
  slider.addEventListener("change", () => countAction(line.changed), { once: true });
  const control = el("div", "mn-volume");
  control.append(mute.button, slider);
  return control;
}

export interface SettingsPanelOptions extends PanelOptions {
  /** Ouvrir les Contrôles — un écran de la FSM côté Réglages, un niveau de plus côté modale. */
  readonly onOpenControls: () => void;
  /**
   * Ouvert pendant une partie (menu de combat). Ce qui ne se règle que depuis les menus — le thème
   * des menus — n'y est pas proposé. Distinct de `embedded`, qui ne parle que de mise en page.
   */
  readonly inBattle?: boolean;
  /** L'onglet ouvert d'abord. Par défaut Combat pendant une partie, Général sinon. */
  readonly initialTab?: SettingsTab;
}

/**
 * Réglages : langue, plein écran, accès aux Contrôles.
 *
 * La prévisualisation de dégâts n'est plus ici (plan 198) : c'est devenu un paramètre de PARTIE,
 * choisi à l'écran de sélection d'équipe à côté de « Placement auto » (décision #893).
 *
 * Extrait de `settings-screen.ts` par le plan 187 sans changement de comportement : le menu de
 * combat monte ce même panneau, de sorte qu'un réglage changé en pleine partie n'a pas à quitter le
 * combat — ce qui, avec la sémantique d'abandon de « Quitter », le perdrait.
 */
export function createSettingsPanel(options: SettingsPanelOptions): SettingsPanel {
  const { onBack, onOpenControls, embedded = false, inBattle = false } = options;
  let activeTab = options.initialTab ?? (inBattle ? SettingsTab.Combat : SettingsTab.General);
  /** Remplacée à chaque changement de langue — d'où le `get element()` plus bas. */
  let root: HTMLElement | null = null;
  let unbindFullscreen: (() => void) | null = null;
  let fullscreenToggle: HTMLButtonElement | null = null;
  /** La modale du thème des menus vit sur `document.body` : le panneau la referme en partant. */
  let closeMenuThemePicker: (() => void) | null = null;

  /**
   * Refresh just the fullscreen label. Leaving fullscreen through Escape or a system gesture has to
   * show through, but rebuilding the panel for one word would drop the keyboard focus (plan 184).
   */
  const refreshFullscreenLabel = (): void => {
    if (fullscreenToggle) {
      fullscreenToggle.textContent = isFullscreen() ? t("settings.on") : t("settings.off");
    }
  };

  const row = (label: string, control: HTMLElement): HTMLElement => {
    const container = el("div", "mn-row");
    const labelElement = el("span", "mn-row-label");
    labelElement.textContent = label;
    container.append(labelElement, control);
    return container;
  };

  const tabButton = (tab: SettingsTab): HTMLElement | null =>
    root?.querySelector<HTMLElement>(`[data-testid='settings-tab-${tab}']`) ?? null;

  const showTab = (tab: SettingsTab): void => {
    activeTab = tab;
    for (const button of root?.querySelectorAll<HTMLElement>("[role='tab']") ?? []) {
      button.setAttribute("aria-selected", String(button === tabButton(tab)));
    }
    for (const rows of root?.querySelectorAll<HTMLElement>("[role='tabpanel']") ?? []) {
      rows.hidden = rows.dataset.tab !== tab;
    }
  };

  const createTabs = (): HTMLElement => {
    const tabs = el("div", "mn-tabs");
    tabs.setAttribute("role", "tablist");
    for (const tab of SETTINGS_TABS) {
      const button = el("button", "tb-btn mn-tab", `settings-tab-${tab}`);
      button.type = "button";
      button.dataset.variant = "ghost";
      button.setAttribute("role", "tab");
      button.textContent = t(`settings.tab.${tab}`);
      button.addEventListener("click", () => showTab(tab));
      tabs.append(button);
    }
    return tabs;
  };

  const createRows = (tab: SettingsTab): HTMLElement => {
    const rows = el("div", "mn-rows");
    rows.setAttribute("role", "tabpanel");
    rows.setAttribute("aria-label", t(`settings.tab.${tab}`));
    rows.dataset.tab = tab;
    return rows;
  };

  const render = (): void => {
    const rebuilt = el("div", "mn-screen");
    if (embedded) {
      rebuilt.classList.add(EMBEDDED_PANEL_CLASS);
    }
    fullscreenToggle = null;

    const title = el("h1", "mn-title");
    title.textContent = t("settings.title");

    const general = createRows(SettingsTab.General);
    const combat = createRows(SettingsTab.Combat);
    const sound = createRows(SettingsTab.Sound);
    // Changer la langue retraduit chaque libellé, donc celui-ci reconstruit vraiment le panneau —
    // puis remet le focus où il était, sinon un joueur au clavier perd sa place. Proposée aussi en
    // plein combat depuis le plan 221 : l'écran de combat se réécrit tout entier, journal compris.
    const languageToggle = menuButton(getLanguage().toUpperCase(), () => {
      // Réglages réellement touchés (plan 196).
      countAction(TelemetryAction.LanguageChange);
      setLanguage(nextLanguage(getLanguage()));
      render();
      root?.querySelector<HTMLElement>("[data-testid='setting-language']")?.focus();
    });
    languageToggle.dataset.testid = "setting-language";
    general.append(row(t("settings.language"), languageToggle));

    // Plein écran (plan 180-a) : masque la barre d'URL du navigateur, qui ampute une bande d'un
    // viewport paysage déjà à l'étroit sur téléphone. La ligne n'apparaît que si l'API existe —
    // sur iPhone elle est absente (Safari ne l'implémente pas), et une bascule inerte serait pire
    // que pas de bascule. Là-bas, c'est la ligne d'installation ci-dessous qui prend le relais.
    if (isFullscreenSupported()) {
      fullscreenToggle = menuButton(isFullscreen() ? t("settings.on") : t("settings.off"), () => {
        // Pas d'`await` avant l'appel : `toggleFullscreen` doit consommer l'activation
        // utilisateur de ce clic, sinon la demande est rejetée. Le rendu suit via
        // `fullscreenchange`, ce qui couvre aussi les sorties non déclenchées par nous
        // (Échap, geste système).
        countAction(TelemetryAction.FullscreenToggle);
        void toggleFullscreen();
      });
      fullscreenToggle.dataset.testid = "setting-fullscreen";
      general.append(row(t("settings.fullscreen"), fullscreenToggle));
    }

    // iPhone : le plein écran ne s'obtient qu'en installant le site à l'écran d'accueil, et aucune
    // API ne peut le proposer (`beforeinstallprompt` n'existe pas sur iOS) — d'où une simple
    // marche à suivre. Masquée dès que l'app tourne déjà installée.
    if (shouldOfferIosInstall()) {
      const hint = el("span", "mn-row-hint", "setting-install-hint");
      hint.textContent = t("settings.installAppIosHint");
      general.append(row(t("settings.installApp"), hint));
    }

    // Vitesse des combats (plan 233) : bascule Normale / Instantanée, appliquée en direct — y compris depuis
    // le menu de combat, puisque ce n'est qu'un réglage d'affichage.
    const combatSpeedToggle = menuButton(
      t(`settings.combatSpeed.${getSettings().combatSpeed}`),
      () => {
        const speed = nextCombatSpeed(getSettings().combatSpeed);
        // Réglages réellement touchés (plan 196) : le cran choisi, pour savoir lequel reste.
        countAction(COMBAT_SPEED_ACTION[speed]);
        updateSettings({ combatSpeed: speed });
        combatSpeedToggle.textContent = t(`settings.combatSpeed.${getSettings().combatSpeed}`);
      },
    );
    combatSpeedToggle.dataset.testid = "setting-combat-speed";
    combat.append(row(t("settings.combatSpeed"), combatSpeedToggle));

    const toggles = [
      ["adventureAutoPlacement", "setting-adventure-auto-placement"],
      ["weatherEffects", "setting-weather-effects"],
    ] as const;
    for (const [key, testid] of toggles) {
      if (key === "adventureAutoPlacement" && !isAdventureUnlocked()) {
        continue;
      }
      const label = (): string => t(getSettings()[key] ? "settings.on" : "settings.off");
      const toggle = menuButton(label(), () => {
        updateSettings({ [key]: !getSettings()[key] });
        toggle.textContent = label();
      });
      toggle.dataset.testid = testid;
      combat.append(row(t(`settings.${key}`), toggle));
    }

    // Le son (plans 238 et 239) : le volume général, puis un volume par type de son — chacun une
    // sourdine en icône et un curseur, comme une app ordinaire.
    for (const line of VOLUME_LINES) {
      sound.append(row(t(line.label), createVolumeControl(line)));
    }

    // Le thème des menus (plan 240). Absent des réglages ouverts depuis un combat : le choisir y
    // lancerait la musique de menu par-dessus la partie.
    if (!inBattle) {
      const menuTheme = menuButton(musicDisplayName(getSettings().menuMusicId), () => {
        closeMenuThemePicker = openMenuThemePickerModal({
          currentMusicId: getSettings().menuMusicId,
          onPick: (musicId) => {
            updateSettings({ menuMusicId: musicId });
            menuTheme.textContent = musicDisplayName(musicId);
            // S'entend tout de suite : on est dans les menus.
            playMenuMusic(musicId);
          },
        });
      });
      menuTheme.dataset.testid = "setting-menu-theme";
      sound.append(row(t("settings.menuTheme"), menuTheme));
    }

    const turnCriesToggle = menuButton(t(`settings.turnCries.${getSettings().turnCries}`), () => {
      const turnCries = nextInCycle(TURN_CRIES, getSettings().turnCries);
      countAction(TURN_CRIES_ACTION[turnCries]);
      updateSettings({ turnCries });
      turnCriesToggle.textContent = t(`settings.turnCries.${turnCries}`);
    });
    turnCriesToggle.dataset.testid = "setting-turn-cries";
    combat.append(row(t("settings.turnCries"), turnCriesToggle));

    const controls = menuButton(t("settings.configure"), onOpenControls);
    controls.dataset.testid = "setting-controls";
    general.append(row(t("settings.controls"), controls));

    // Le refus que la CNIL demande, avec ce qui est gardé et pourquoi (`visit-beacon.ts`).
    const statisticsLabel = (): string =>
      t(areStatisticsAllowed() ? "settings.on" : "settings.off");
    const statisticsToggle = menuButton(statisticsLabel(), () => {
      chooseStatistics(!areStatisticsAllowed());
      statisticsToggle.textContent = statisticsLabel();
    });
    statisticsToggle.dataset.testid = "setting-statistics";
    const statisticsHint = el("p", "mn-row-hint", "setting-statistics-hint");
    statisticsHint.textContent = t("settings.statisticsHint");
    general.append(row(t("settings.statistics"), statisticsToggle), statisticsHint);

    const back = menuButton(t("settings.back"), onBack);

    const panels = el("div", "mn-tab-panels");
    panels.append(general, combat, sound);
    rebuilt.append(title, createTabs(), panels, back);
    // Reconstruction en place quand le panneau est déjà monté (changement de langue) — l'hôte n'a
    // rien à re-brancher. Premier rendu : personne ne nous a encore accroché, on se contente d'être.
    root?.replaceWith(rebuilt);
    root = rebuilt;
    showTab(activeTab);
  };

  render();
  // Le plein écran peut être quitté sans passer par la bascule (Échap, geste système) : on relit
  // l'état réel du document plutôt qu'un état local qui dériverait — mais on ne rafraîchit que
  // le libellé concerné, pas tout le panneau (plan 184 : un re-rendu perd le focus clavier).
  unbindFullscreen = onFullscreenChange(refreshFullscreenLabel);

  return {
    get element(): HTMLElement {
      // Un changement de langue reconstruit la racine : l'hôte doit lire l'actuelle, pas celle qu'il
      // a reçue au montage. `render()` a déjà tourné, donc elle existe.
      if (root === null) {
        throw new Error("settings panel used before render");
      }
      return root;
    },
    cycleTab(step) {
      const count = SETTINGS_TABS.length;
      const next = SETTINGS_TABS[(SETTINGS_TABS.indexOf(activeTab) + step + count) % count];
      if (next === undefined) {
        return;
      }
      showTab(next);
      // Le contrôle focalisé part avec son onglet : ↓ repart du nouveau.
      tabButton(next)?.focus();
    },
    dispose() {
      unbindFullscreen?.();
      unbindFullscreen = null;
      closeMenuThemePicker?.();
      closeMenuThemePicker = null;
      root?.remove();
      root = null;
    },
  };
}
