import "./styles/layers.css";
// ui-dom component styles imported individually (not via the package index.css):
// Vite-dev does not resolve nested @imports inside a dependency's CSS, so the
// index.css @import chain silently unloaded every ui-dom style in dev.
import "@pokemon-tactic/ui-dom/styles/modal.css";
import "@pokemon-tactic/ui-dom/styles/type-chip.css";
import "@pokemon-tactic/ui-dom/styles/mega-sign.css";
import "@pokemon-tactic/ui-dom/styles/status-chip.css";
import "@pokemon-tactic/ui-dom/styles/info-panel.css";
import "@pokemon-tactic/ui-dom/styles/tile-info-panel.css";
import "@pokemon-tactic/ui-dom/styles/placement.css";
import "@pokemon-tactic/ui-dom/styles/battle-chrome.css";
import "@pokemon-tactic/ui-dom/styles/battle-log.css";
import "@pokemon-tactic/ui-dom/styles/fullscreen-button.css";
import "@pokemon-tactic/ui-dom/styles/combat-menu-button.css";
import "@pokemon-tactic/ui-dom/styles/move-tooltip.css";
import "@pokemon-tactic/ui-dom/styles/info-tooltip.css";
import "@pokemon-tactic/ui-dom/styles/turn-timeline.css";
import "@pokemon-tactic/ui-dom/styles/control-legend.css";
import "@pokemon-tactic/ui-dom/styles/connection-notice.css";
import "@pokemon-tactic/ui-dom/styles/turn-clock-hud.css";
import "@pokemon-tactic/ui-dom/styles/weather-hud.css";
import "./styles/tokens.css";
import "./styles/game-overlay.css";
// Team Builder component styles + the overlay-contract adapter (Jalon 2c).
import "./styles/index.css";
import "./styles/team-builder-overlay.css";
import "./styles/menu-screens.css";
import "./styles/controls-screen.css";
import "./styles/combat-menu.css";
import "./styles/replay-bar.css";
import "./styles/components/map-picker.css";
import "./styles/components/screen-shell.css";
import "./styles/components/screen-header.css";
import "./styles/lobby.css";
import "./styles/adventure.css";
import "./styles/map-editor.css";
import { usePropPacks } from "@pokemon-tactic/render-babylon";
import { countError, initTelemetry, recordLoadTime } from "./analytics/telemetry.js";
import { initBrowserBack } from "./app/browser-back.js";
import { type Navigate, ScreenManager } from "./app/screen-manager.js";
import { loadPersistedScreen } from "./app/screen-persistence.js";
import { atelierBootConfig } from "./atelier-boot.js";
import { menuAudioReady } from "./audio/audio-preload.js";
import { installInterfaceSounds, withInterfaceSounds } from "./audio/interface-sounds.js";
import { playMenuMusic } from "./audio/music-player.js";
import { createCombatScreen } from "./babylon/combat-screen.js";
import { getLanguage, initLanguage, onLanguageChange } from "./i18n/index.js";
import { initBindings } from "./input/bindings-store.js";
import { initInputSystem } from "./input/input-system.js";
import { resolveKeyLabels } from "./input/key-legend.js";
import { mapUrlFromId } from "./maps/map-identity.js";
import { startWakeLock } from "./platform/wake-lock.js";
import { getRendererBackend } from "./renderer-backend.js";
import { sandboxBootConfig } from "./sandbox-boot.js";
import { getSettings, initSettings } from "./settings/index.js";
import {
  DEFAULT_SANDBOX_CONFIG,
  normalizeSandboxConfig,
  type SandboxConfig,
} from "./types/SandboxConfig.js";
import { createBattleModeScreen } from "./ui/dom/screens/battle-mode-screen.js";
import { createControlsScreen } from "./ui/dom/screens/controls-screen.js";
import { createCreditsScreen } from "./ui/dom/screens/credits-screen.js";
import { createLobbyScreen } from "./ui/dom/screens/lobby-screen.js";
import { createMainMenuScreen } from "./ui/dom/screens/main-menu-screen.js";
import { createMyTeamsScreen } from "./ui/dom/screens/my-teams-screen.js";
import { createSettingsScreen } from "./ui/dom/screens/settings-screen.js";
import { createTeamEditScreen } from "./ui/dom/screens/team-edit-screen.js";
import { createTeamSelectScreen } from "./ui/dom/screens/team-select-screen.js";
import { mountOrientationPrompt } from "./ui/OrientationPrompt.js";
import { runSplash } from "./ui/SplashScreen.js";

const root = document.getElementById("game-root");
if (!root) {
  throw new Error("Element #game-root not found");
}

usePropPacks(__PROP_PACKS__);

// Lire `pt-lang` (localStorage) sur TOUT chemin de boot — y compris l'entrée directe sandbox/combat
// (`?config`/`?combat`) qui ne passe pas par le menu. Sans ça, la langue restait figée au défaut
// (FR) hors navigation menu → HUD de combat en FR même avec `pt-lang=en` (bug backlog).
initLanguage();
// `<html lang>` suit la langue du jeu (plan 222) : lecteurs d'écran, césure et traduction automatique
// du navigateur s'y fient, et `index.html` le fige à « en ».
document.documentElement.lang = getLanguage();
onLanguageChange((language) => {
  document.documentElement.lang = language;
});
// Idem pour les réglages (`pt-settings`) : sans cette lecture au boot, `getSettings()` restait sur
// les défauts en mémoire et un réglage persisté (ex. Prévisualisation dégâts OFF) redevenait ON au
// rechargement — et le gating du panneau de preview (plan 175) ne s'appliquait jamais.
initSettings();
initBindings();
// Télémétrie (plan 196) : n'installe qu'un écouteur `visibilitychange` — les compteurs partent
// groupés au masquage de l'onglet, jamais un envoi par clic. Neutralisée d'office hors des deux
// hôtes de publication, donc muette en développement, dans le bac à sable et sous Playwright.
initTelemetry();
// Couche d'entrée device-agnostique (plan 184) : un seul écouteur clavier pour toute l'app, et le
// suivi de la source active (souris / doigt / clavier / manette). Montée au boot, avant tout écran :
// les écrans et le combat s'y enregistrent à leur montage, y compris les chemins d'entrée directs
// (`?config`/`?combat`) qui ne passent pas par le menu.
// Les sons d'interface (plan 240) s'entendent du routeur où passe toute action du clavier et de la
// manette, des clics et des fenêtres : aucun écran n'a à les demander, la navigation n'est pas touchée.
initInputSystem(withInterfaceSounds);
installInterfaceSounds();
// Real keyboard layout for the control legend (plan 185), fire-and-forget: the API is Chromium-only
// and the legend falls back to the game's language until (or unless) it answers. Kicked here so the
// answer has landed long before any combat mounts.
void resolveKeyLabels();

// Invite « tourne ton écran » (plan 179) : montée après `initLanguage()` pour que son texte parte
// dans la bonne langue. Sa visibilité est purement CSS (portrait + pointeur grossier), donc elle
// vit hors de la FSM d'écrans et couvre tous les chemins de boot, sandbox et combat direct inclus.
mountOrientationPrompt(document.body);

// Garde l'écran allumé pendant qu'on réfléchit à son tour (plan 180-b). Best-effort : absent de
// certains navigateurs, relâché par le navigateur en arrière-plan (d'où la ré-acquisition interne),
// et impuissant face à un verrouillage manuel ou à une décharge d'onglet sous pression mémoire.
startWakeLock();

const query = new URLSearchParams(window.location.search);
// Routes (plan 120 step 9):
//   default        → FSM boot on the main menu
//   VITE_SANDBOX   → straight into a player-vs-dummy sandbox combat (pnpm dev:sandbox)
//   ?combat=1      → straight to the combat screen (dev shortcut, Jalon 3 demo content)
//   ?map=<name>    → battlefield map (id of the registry, else a `.tmj` name) used by the combat route
const mapName = query.get("map") ?? "desert";
const mapUrl = mapUrlFromId(mapName) ?? `assets/maps/${mapName}.tmj`;
// Plan 125/126: the rendering backend is consumed through a seam so it stays
// swappable. The menus/team UI are engine-agnostic DOM; only the combat screen +
// sandbox studio consume the backend. Babylon is currently the sole engine.
const backend = getRendererBackend();

// E2E / dev: `?sandbox=1[&seed=N]` or `?config=<urlencoded JSON SandboxConfig>` boots a sandbox
// battle straight from the URL, so Playwright can vary the seeded scenario per navigation. Gated
// to dev/test builds (stripped from prod) — never a URL-driven battle injector in the shipped app.
// The env path (`VITE_SANDBOX_CONFIG`) still wins when set.
const urlSandboxAllowed = import.meta.env.DEV || import.meta.env.VITE_E2E === "true";
const sandboxConfigParam = urlSandboxAllowed ? query.get("config") : null;
const hasUrlSeed = query.has("seed");
const sandboxUrlSeed = Number(query.get("seed"));
const sandboxEnabled =
  Boolean(import.meta.env.VITE_SANDBOX) ||
  (urlSandboxAllowed && (query.has("sandbox") || sandboxConfigParam !== null));

function resolveSandboxConfig(): SandboxConfig {
  if (sandboxBootConfig) {
    return sandboxBootConfig;
  }
  if (sandboxConfigParam) {
    return normalizeSandboxConfig(JSON.parse(sandboxConfigParam));
  }
  if (hasUrlSeed && Number.isFinite(sandboxUrlSeed)) {
    return normalizeSandboxConfig({ seed: sandboxUrlSeed });
  }
  return DEFAULT_SANDBOX_CONFIG;
}
const sandboxConfig: SandboxConfig = resolveSandboxConfig();

async function boot(root: HTMLElement): Promise<void> {
  // Splash gate (plan 135): download the sprite bundle + decode the portrait sheet before
  // any screen renders a Pokemon. One gate covers every boot path (menu/combat/sandbox).
  // The menus' sound loads behind the same bar — on the way to a menu only: the sandbox, the move
  // workshop and `?combat` never show one.
  const opensOnMenu = !(
    import.meta.env.VITE_ATELIER ||
    import.meta.env.VITE_MAP_VIEWER ||
    sandboxEnabled ||
    query.has("combat")
  );
  await runSplash(root, opensOnMenu ? menuAudioReady : undefined);
  recordLoadTime();

  const reportScreenError = (error: unknown): void => {
    countError(error);
    // biome-ignore lint/suspicious/noConsole: surfacing a failed screen transition (otherwise swallowed by the FSM chain)
    console.error(error);
  };
  const navigate: Navigate = (id, params) => {
    manager.navigate(id, params).catch(reportScreenError);
  };
  const manager = new ScreenManager(
    root,
    {
      "main-menu": () => createMainMenuScreen(navigate),
      // Le mode Aventure se charge à son ouverture : le mode Combat n'en paie pas le poids au démarrage.
      adventure: async () =>
        (await import("./ui/dom/screens/adventure-screen.js")).createAdventureScreen(navigate),
      "world-map": async () =>
        (await import("./ui/dom/screens/world-map-screen.js")).createWorldMapScreen(navigate),
      "battle-mode": () => createBattleModeScreen(navigate),
      lobby: () => createLobbyScreen(navigate),
      "team-select": () => createTeamSelectScreen(navigate),
      "my-teams": () => createMyTeamsScreen(navigate),
      "team-edit": () => createTeamEditScreen(navigate),
      settings: () => createSettingsScreen(navigate),
      controls: () => createControlsScreen(navigate),
      credits: () => createCreditsScreen(navigate),
      combat: () => createCombatScreen(navigate, backend),
      // The viewer takes the editor's place, where the trial of a map already comes back to.
      "map-editor": async () =>
        import.meta.env.VITE_MAP_VIEWER
          ? (await import("./map-viewer/map-viewer-screen.js")).createMapViewerScreen(
              navigate,
              backend,
            )
          : (await import("./map-editor/map-editor-screen.js")).createMapEditorScreen(
              navigate,
              backend,
            ),
    },
    // Le thème des menus (plans 239 et 240) joue sur tout écran qui n'est pas le combat, lequel
    // lance la sienne : redemandé à chaque écran, il continue sans coupure d'un menu au suivant.
    (id) => {
      if (id !== "combat" && !import.meta.env.VITE_MAP_VIEWER) {
        playMenuMusic(getSettings().menuMusicId);
      }
    },
  );
  // Retour du navigateur (plan 205) : le bouton précédent, le bouton latéral de la souris et le
  // geste de retour du téléphone remontent d'un écran au lieu de quitter le jeu. Le retour est
  // routé dans le `cancel` de l'`InputSystem`, là où arrivent déjà `Échap` et le bouton B.
  //
  // Monté ICI, et pas à côté d'`initInputSystem()` comme le reste de la couche d'entrée, parce
  // qu'il lui faut le gestionnaire d'écrans : la RACINE se lit, elle ne se déduit pas de
  // « personne n'a consommé l'annulation ». La déduire faisait quitter le jeu depuis toute modale
  // d'écran de menu, et pendant la fenêtre de montage asynchrone de `team-select`.
  //
  // Le bac à sable n'a pas de racine au sens du gestionnaire (il ne monte aucun écran) : son
  // `current` reste `null`, donc le retour y remonte sans jamais sortir. C'est une route de dev, et
  // le piège se lève dès que son « Retour au menu » appelle `manager.start(...)`, qui pose enfin
  // `current`.
  //
  // Conséquence du déplacement, relevée en revue : les écouteurs d'armement n'existent plus pendant
  // `runSplash`. Un geste fait pendant le chargement des sprites n'arme donc rien. Sans effet au
  // menu principal (la racine sort de toute façon) ; visible seulement sur une reprise directe d'un
  // écran non-racine, où il faut un geste APRÈS le splash.
  initBrowserBack(() => manager.current === "main-menu");
  // Both dev tools are loaded on demand, behind guards written as literal `import.meta.env` reads:
  // Vite folds them to `false` in a production build, so their chunks are never emitted (plan 235).
  // A variable or an object property in the condition would keep them in the bundle. The sandbox
  // guard therefore restates `sandboxEnabled` (VITE_SANDBOX) and `urlSandboxAllowed`
  // (DEV / VITE_E2E): a new way to enable the studio must be added to both.
  if (import.meta.env.VITE_ATELIER) {
    // Atelier des attaques (plan 233, `pnpm dev:atelier`): a dev screen mounted directly, like the
    // sandbox studio, with no way back to the menu — it is its own app.
    import("./babylon/move-workshop.js")
      .then(({ mountMoveWorkshop }) => mountMoveWorkshop(root, atelierBootConfig, backend))
      .catch(reportScreenError);
  } else if (
    (import.meta.env.VITE_SANDBOX || import.meta.env.DEV || import.meta.env.VITE_E2E === "true") &&
    sandboxEnabled
  ) {
    // The sandbox studio is mounted directly (not via the manager), so "Back to
    // menu" is a boot-level entry, not a guarded in-app navigation: `studio.dispose()` tears down
    // the battle and the studio chrome, then `start` (unguarded) the main menu.
    import("./babylon/sandbox-studio.js")
      .then(({ mountSandboxStudio }) => {
        const studio = mountSandboxStudio(
          root,
          sandboxConfig,
          (id, params) => {
            studio.dispose();
            manager.start(id, params).catch(reportScreenError);
          },
          backend,
        );
      })
      .catch(reportScreenError);
  } else if (import.meta.env.VITE_MAP_VIEWER) {
    manager.start("map-editor", undefined).catch(reportScreenError);
  } else if (query.has("combat")) {
    manager.start("combat", { mapUrl }).catch(reportScreenError);
  } else {
    // Reprise silencieuse de l'écran quitté (plan 180-b) : un onglet déchargé pendant la veille
    // revient là où le joueur en était. Seuls les écrans sans paramètre sont restaurables — un
    // combat perdu retombe donc sur le menu (sa restauration est le lot 180-c). Les routes sandbox
    // et `?combat=` ci-dessus sont exclues à dessein : ce sont des entrées de dev, elles doivent
    // rester déterministes.
    manager.start(loadPersistedScreen() ?? "main-menu", undefined).catch(reportScreenError);
  }
}

void boot(root);
