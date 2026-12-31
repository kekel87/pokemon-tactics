import {
  type AiProfile,
  type BattleEvent,
  BattleEventType,
  type BattleState,
  createPrng,
  hasSubstitute,
  type LocalizedText,
  type MapDefinition,
  type PlacementTeam,
  PlayerController,
  PlayerId,
  profileForDifficulty,
  resolveAiDifficulty,
} from "@pokemon-tactic/core";
import { getCurrentUnitName, getMoveName, getUnitName, localizedText } from "@pokemon-tactic/data";
import {
  deriveAiSeedsBySeat,
  ONLINE_PLACEMENT_WINDOW_MS,
  ONLINE_TURN_DURATION_MS,
} from "@pokemon-tactic/network";
import type {
  BattleChrome,
  BattleOutcomeRewards,
  CombatPokemonHandle,
  CombatScene,
  FieldTerrainSpec,
  PresentationContext,
  TurnClockView,
  WeatherKind,
} from "@pokemon-tactic/render-ports";
import {
  DAYLIGHT_LOOK,
  EliminatedChoice,
  getTeamColorByPlayerId,
  HAZY_DAY_LOOK,
  HAZY_NIGHT_LOOK,
  LENS_LOOKS,
  NIGHT_LOOK,
} from "@pokemon-tactic/render-ports";
import type {
  ChromeInsetProbe,
  CombatMenuButton,
  FullscreenButton,
  GameStage,
  TurnClockHud,
  UiDomConfig,
} from "@pokemon-tactic/ui-dom";
import {
  createBattleChrome,
  createBattleLog,
  createBattleLogRow,
  createChromeInsetProbe,
  createCombatMenuButton,
  createFullscreenButton,
  createKeyHint,
  createTurnClockHud,
  mountGameStage,
  withKeyHint,
} from "@pokemon-tactic/ui-dom";
import {
  AiTeamController,
  AiTeamMemory,
  type BattleFeedback,
  BattleOrchestrator,
  type BattleOrchestratorConfig,
  type BattleSetupResult,
  combatClock,
  createFloatingTextSpawner,
  FIELD_TERRAIN_COLOR_ELECTRIC,
  FIELD_TERRAIN_COLOR_GRASSY,
  type InputContext,
  loadTiledMap,
  preloadCombatSprites,
} from "@pokemon-tactic/view-core";
import type { AdventureCombatContext } from "../adventure/campaign/adventure-combat";
import { assistedPlacementFor } from "../adventure/campaign/assisted-placement";
import { battleFormat, findMapFormat } from "../adventure/campaign/close-spawn-zones";
import { mountTutorialHints } from "../adventure/campaign/tutorial-hints";
import { adventureItemIcons } from "../adventure/dialogue/sprite-sheet";
import {
  abandonBattleTelemetry,
  attachBattleRuntime,
  beginBattleTelemetry,
  endBattleTelemetry,
  observeBattleTelemetry,
} from "../analytics/battle-telemetry-session.js";
import { healthRatiosBySide, soleLocalSide } from "../analytics/team-telemetry.js";
import { AbandonSource, countAction, TelemetryAction } from "../analytics/telemetry.js";
import { type BattleResumeSave, battleResumeStore } from "../app/battle-persistence.js";
import { downloadTextFile } from "../app/download-file";
import { LoadFailure, loadFailureOf } from "../app/load-failure.js";
import {
  encodeReplayCode,
  type ReplayData,
  ReplayFailure,
  type SharedReplay,
  shareableSetup,
} from "../app/replay-code.js";
import type { Navigate, Screen } from "../app/screen-manager.js";
import type { CombatSetup, ScreenParamsById } from "../app/screens.js";
import { battleAudioReady } from "../audio/audio-preload";
import { createBattleAudio } from "../audio/battle-audio";
import { cryId } from "../audio/cry-id";
import {
  continueBattleMusic,
  MusicDim,
  playBattleMusic,
  setMusicDim,
  stopBattleMusic,
  stopMusic,
} from "../audio/music-player";
import { ADVENTURE_SOUND_IDS, soundBundleReady } from "../audio/sound-bank";
import { forcedBattleSeed } from "../capture-seed";
import { HighlightKind } from "../enums/highlight-kind.js";
import { getLanguage, onLanguageChange, t } from "../i18n/index.js";
import type { TranslationKey } from "../i18n/types.js";
import {
  activateFocusedControl,
  focusInDirection,
  isModalOpen,
} from "../input/focus-navigation.js";
import type { ReplayInputConsumer } from "../input/input-router.js";
import { InputSource } from "../input/input-source.js";
import { getInputSystem } from "../input/input-system.js";
import { cameraKeyLabels, combatMenuKeyHint, keyHintOf } from "../input/key-legend.js";
import { LogicalAction } from "../input/logical-action.js";
import { attachPointerSource, type PointerSource } from "../input/pointer-source.js";
import { type ConnectionNotice, wireOnlineBattle } from "../network/online-battle.js";
import { getOnlineRoom, releaseOnlineRoom } from "../network/online-room.js";
import {
  isFullscreen,
  isFullscreenSupported,
  onFullscreenChange,
  toggleFullscreen,
} from "../platform/fullscreen.js";
import type { RendererBackend } from "../renderer-backend.js";
import { getSettings, onSettingsChange } from "../settings/index";
import {
  getCategoryIconUrl,
  getCursorSheetUrl,
  getInputPromptSheetUrl,
  getStatusIconUrl,
  getStatusLabelUrl,
  getTypeIconUrl,
  getWeatherIconUrl,
} from "../team/asset-paths.js";
import { nextMusicId, takeMusicId } from "../team/next-draw.js";
import { getItemIconUrl, getPortraitUrl } from "../team/team-builder-data.js";
import { warmBattleFiles } from "../team/warm-battle-files.js";
import { type AbandonLabels, CombatMenuVariant, createCombatMenu } from "../ui/dom/combat-menu.js";
import { mountReplayBar, type ReplayBar } from "../ui/dom/replay-bar.js";
import { type LoadingOverlayHandle, showLoadingOverlay } from "../ui/LoadingOverlay.js";
import {
  type BattleInputs,
  buildBattle,
  fastForwardBattle,
  replayFingerprint,
  resumeBattle,
} from "./battle-resume.js";
import { measureLooks } from "./lens-measure";
import {
  type PlacementFlow,
  type PlacementNetwork,
  type PlacementResult,
  startPlacementFlow,
} from "./placement-flow.js";
import { createReplayDriver, type ReplayDriver } from "./replay-driver.js";
import { trainerReactions } from "./trainer-reactions.js";

// confirmAttack defaults to true (plan 123 4d-3): a target click locks the
// target into a confirm step (with preview flash + damage preview); a second
// click confirms, Escape backs out.
const BATTLE_CONFIRM_ATTACK = true;

/**
 * Combat FSM screen (plan 120): owns the game-stage scaffold + Babylon combat
 * scene lifecycle. With a CombatSetup (from team-select) it runs the placement
 * phase (step 6) — the battle loop takes over at step 7. Without one
 * (`?combat=1` dev route) it mounts the Jalon 3 demo content (12 Pokemon, click
 * highlights, two static Champs). The temporary "back to menu" button stands
 * in for the victory overlay (step 8).
 */

// 12 sprites = a max 6v6 combat, to stress 60fps. Mixed shadowSizes (0/1/2)
// keep the grounding comparison; spread across rows to exercise occlusion.
// Flyers exercise the glide fallback chain (Jalon 3d). Demo roster for the
// `?combat=1` dev shortcut (empty when the sandbox studio drives placement).
export const DEMO_POKEMON = [
  { pokemonId: "magnemite", spawn: { x: 2, y: 1 }, team: 1 },
  { pokemonId: "pidgey", spawn: { x: 5, y: 1 }, team: 1 },
  { pokemonId: "pikachu", spawn: { x: 8, y: 1 }, team: 1 },
  { pokemonId: "butterfree", spawn: { x: 11, y: 1 }, team: 1 },
  { pokemonId: "bulbasaur", spawn: { x: 2, y: 6 }, team: 1 },
  { pokemonId: "charmander", spawn: { x: 11, y: 6 }, team: 1 },
  { pokemonId: "blastoise", spawn: { x: 2, y: 7 }, team: 2 },
  { pokemonId: "golbat", spawn: { x: 11, y: 7 }, team: 2 },
  { pokemonId: "dragonite", spawn: { x: 2, y: 12 }, team: 2 },
  // Onix stands on the Electric-field anchor to exercise the pill/Pokémon layering.
  { pokemonId: "onix", spawn: { x: 10, y: 10 }, team: 2 },
  { pokemonId: "gyarados", spawn: { x: 8, y: 12 }, team: 2 },
  { pokemonId: "charizard", spawn: { x: 11, y: 12 }, team: 2 },
];

const DEMO_MOVE_RANGE = 3;
const FIELD_TERRAIN_DEMO_RADIUS = 3;

function manhattanDisk(
  centerX: number,
  centerY: number,
  min: number,
  max: number,
): { x: number; y: number }[] {
  const tiles: { x: number; y: number }[] = [];
  for (let y = centerY - max; y <= centerY + max; y++) {
    for (let x = centerX - max; x <= centerX + max; x++) {
      const distance = Math.abs(x - centerX) + Math.abs(y - centerY);
      if (distance >= min && distance <= max && x >= 0 && y >= 0) {
        tiles.push({ x, y });
      }
    }
  }
  return tiles;
}

function mountDemoContent(combat: CombatScene): void {
  // Jalon 3b demo (battle orchestrator lands at plan 120 step 7): clicking a
  // tile paints a Manhattan move range + outline, plus an attack ring one step
  // out — to verify picking and highlights on the extruded terrain.
  combat.onTileClick((pick) => {
    const move = manhattanDisk(pick.x, pick.y, 0, DEMO_MOVE_RANGE);
    combat.setTileHighlights(HighlightKind.Move, move);
    combat.setTileHighlights(HighlightKind.Attack, manhattanDisk(pick.x, pick.y, 4, 4));
    combat.setTileOutline(move);
  });

  // Jalon 3e demo: two static Champs zones to verify fill, perimeter, DOM pill.
  const champZone = (
    anchor: { x: number; y: number },
    color: number,
    teamColor: number,
    remainingTurns: number,
  ): FieldTerrainSpec => ({
    anchor,
    color,
    teamColor,
    remainingTurns,
    tiles: manhattanDisk(anchor.x, anchor.y, 0, FIELD_TERRAIN_DEMO_RADIUS),
  });
  combat.setFieldTerrains([
    champZone({ x: 4, y: 4 }, FIELD_TERRAIN_COLOR_GRASSY, getTeamColorByPlayerId("player-1"), 5),
    champZone(
      { x: 10, y: 10 },
      FIELD_TERRAIN_COLOR_ELECTRIC,
      getTeamColorByPlayerId("player-2"),
      3,
    ),
  ]);
}

/**
 * Chrome de la phase de placement (plan 189).
 *
 * Le menu de combat naissait dans `runBattle`, donc **après** cette phase : pendant qu'on posait ses
 * Pokemon, il n'existait ni sortie, ni accès aux Paramètres — un joueur qui découvrait là que sa
 * touche tombait mal devait attendre le début du combat. Trou signalé par le plan 187, refermé ici.
 *
 * Une rangée **réduite** : le plein écran et le bouton du menu, **pas** le journal — il n'y a aucun
 * combat dont tenir le journal. Et une seule instance de menu vivante à la fois : celle-ci est
 * détruite au passage de relais, avant que `runBattle` ne monte la sienne.
 */
/** Ce que le chrome de placement rend à `createCombatScreen` : sa destruction, et son ouverture. */
interface PlacementChrome {
  dispose(): void;
  /** Ouvrir le menu — routé par le flux de placement, qui ne possède pas le menu lui-même. */
  open(): boolean;
  /** Le compte à rebours de la phase (plan 211). Sans effet hors ligne, où il n'y en a pas. */
  updateClock(view: TurnClockView | null): void;
}

/** Les deux boutons icône seule du chrome, au placement comme en combat, dans la langue courante. */
function relabelChromeButtons(
  fullscreenButton: FullscreenButton,
  combatMenuButton: CombatMenuButton,
): void {
  fullscreenButton.setLabel(t("settings.fullscreen"));
  combatMenuButton.setLabel(t("combatMenu.open"));
}

function mountPlacementChrome(options: {
  stage: GameStage;
  /** Absent en ligne : y recommencer remonterait le setup en local (voir `onRestart` du menu). */
  onRestart?: () => void;
  onQuit: () => void;
  /**
   * Monte le compte à rebours de la phase de placement, en haut de l'écran (plan 211).
   *
   * 🔴 Absent hors ligne, comme le chrono de combat : le placement n'est chronométré qu'en réseau,
   * où tout le monde attend le plus lent (décision #946, même raison).
   *
   * Retour humain à la recette du 2026-09-15 : le compteur n'existait que dans le récapitulatif
   * d'attente, donc on ne le voyait qu'APRÈS avoir fini de poser — c'est-à-dire au moment où il ne
   * sert plus à rien. Il court pourtant dès la première case.
   */
  showClock?: boolean;
  /** Voir `CombatMenuOptions.onFocusOrphaned`. */
  onFocusOrphaned?: (lost: HTMLElement) => void;
}): PlacementChrome {
  const { stage, onRestart, onQuit, onFocusOrphaned } = options;
  const combatMenu = createCombatMenu({
    host: stage.screenLayer,
    variant: CombatMenuVariant.Placement,
    ...(onRestart === undefined ? {} : { onRestart }),
    ...(onFocusOrphaned === undefined ? {} : { onFocusOrphaned }),
    // Au placement, la sortie destructrice s'appelle « Quitter » et confirme : rien n'est sauvegardé
    // encore, mais les Pokemon déjà posés sont perdus (plan 189, décisions 4 et 5).
    onAbandon: onQuit,
  });
  const fullscreenButton = createFullscreenButton({
    label: t("settings.fullscreen"),
    isSupported: isFullscreenSupported,
    isFullscreen,
    // Appelé directement depuis le clic, sans `await` en amont : l'activation utilisateur doit encore
    // tenir quand `requestFullscreen()` part.
    onToggle: () => void toggleFullscreen(),
  });
  const stopFullscreenWatch = new AbortController();
  onFullscreenChange(() => fullscreenButton.refresh(), { signal: stopFullscreenWatch.signal });
  const combatMenuButton = createCombatMenuButton({
    label: t("combatMenu.open"),
    onOpen: () => combatMenu.open(),
  });
  /*
   * La MÊME bannière qu'en combat, réutilisée telle quelle : `.bc-turn` pour le cadre, la ligne pour
   * le libellé et le temps, la barre dessous. Réutiliser plutôt que redéclarer, comme le demande la
   * règle de rationalisation des écrans — et le joueur retrouve au placement le compteur qu'il lira
   * pendant tout le combat, au même endroit et avec la même alerte sous 10 s.
   */
  let clockHud: TurnClockHud | null = null;
  let clockBox: HTMLElement | null = null;
  let clockLabel: HTMLElement | null = null;
  if (options.showClock === true) {
    clockHud = createTurnClockHud();
    const line = document.createElement("div");
    line.className = "bc-turn-line";
    const label = document.createElement("span");
    label.className = "bc-turn-owner";
    label.dataset.testid = "placement-clock-label";
    label.textContent = t("placement.window.label");
    clockLabel = label;
    line.append(label, clockHud.value);
    clockBox = document.createElement("div");
    clockBox.className = "bc-turn pc-clock";
    clockBox.dataset.testid = "placement-clock";
    clockBox.append(line, clockHud.bar);
    stage.screenLayer.append(clockBox);
  }

  // Les libellés que ce chrome a posés une fois (plan 221) : le menu ouvert, lui, se réécrit seul.
  const stopLanguageWatch = onLanguageChange(() => {
    relabelChromeButtons(fullscreenButton, combatMenuButton);
    if (clockLabel !== null) {
      clockLabel.textContent = t("placement.window.label");
    }
  });

  const row = createBattleLogRow(
    fullscreenButton.element,
    // Le capuchon de la touche sous le bouton (plan 189, décision 10). Vaut ici comme en combat : la
    // phase de placement est justement celle où on cherche les Paramètres sans savoir par où passer.
    withKeyHint(
      combatMenuButton.element,
      createKeyHint(getInputPromptSheetUrl(), combatMenuKeyHint(), "combat-menu-key-hint"),
    ),
  );
  stage.screenLayer.append(row);
  return {
    // Exposée pour que le flux de placement puisse router `Start` et `Échap` vers ELLE : le flux ne
    // possède pas le menu, il n'en connaît que l'ouverture.
    open: () => combatMenu.open(),
    updateClock: (view) => clockHud?.update(view),
    dispose() {
      stopFullscreenWatch.abort();
      stopLanguageWatch();
      combatMenu.dispose();
      clockHud?.destroy();
      clockBox?.remove();
      row.remove();
    },
  };
}

/**
 * Le setup d'un REJEU : le même, moins l'identifiant de partie (plan 204).
 *
 * 🔴 Un rejeu est une NOUVELLE partie. L'identifiant est persisté avec le reste du setup dans la
 * sauvegarde de reprise, donc un remontage le rejouerait tel quel — et la déduplication de la
 * télémétrie avalerait la partie rejouée comme un doublon de la précédente : ni départ, ni fin, ni
 * durée, sans un mot. `beginBattleTelemetry` en tire un neuf quand il n'en reçoit pas.
 *
 * Relevé en revue de code, jamais atteint en recette : il faut rejouer une partie EN LIGNE pour le
 * voir, et la déduplication ne concerne qu'elle.
 */
function setupForReplay(setup: CombatSetup): CombatSetup {
  const { battleId: _restart, ...rest } = setup;
  // « Aléatoire » retire une musique à chaque partie (plan 239). Le choix n'est gelé qu'en local :
  // en ligne le tirage appartient à l'hôte, et chaque pair retirerait la sienne.
  return rest.musicChoiceId === undefined
    ? rest
    : { ...rest, musicId: takeMusicId(rest.musicChoiceId) };
}

/** L'écran où l'on revient d'un combat du Stade, ou de l'essai d'une carte. */
function exitScreenOf(setup: CombatSetup | undefined): "main-menu" | "map-editor" {
  return setup?.mapTrial === true ? "map-editor" : "main-menu";
}

/**
 * Ce que l'Aventure ajoute au combat, après-combat compris (plan 311) : chargé avec un combat
 * d'Aventure, le Stade n'en paie pas le poids. Un import statique d'un de ses modules ramènerait les
 * dresseurs, les rencontres et les textes de toutes les régions au démarrage du jeu.
 */
type AdventureBattleLayer = typeof import("../adventure/story/after-battle-layer.js");

/**
 * The next local game's files, once this battle has all of its own: its sounds may still be on their
 * way when it opens (see `battleAudioReady`).
 */
async function warmNextGame(
  fighters: readonly string[],
  nextGame: NonNullable<ScreenParamsById["combat"]["nextGame"]>,
): Promise<void> {
  await soundBundleReady(fighters.map(cryId));
  await warmBattleFiles(() => nextGame.teams, nextMusicId(nextGame.musicChoiceId));
}

/** Mixed into the battle seed so the medley's draws never line up with the battle's own. */
const MEDLEY_SEED_SALT = 0x4d45444c;

/**
 * The battle's music (plan 239), from the moment the screen mounts — placement included. A setup
 * without a music choice (sandbox, move workshop, a save from before the music) plays none.
 */
function startBattleMusic(setup: CombatSetup | undefined): void {
  if (setup?.musicId === undefined) {
    stopMusic();
    return;
  }
  // En Aventure, le thème a démarré sur la carte, à l'entrée en combat : il continue (plan 258).
  if (setup.adventure !== undefined) {
    continueBattleMusic(setup.musicId);
    return;
  }
  // The medley's order comes from a generator of its own, seeded like the battle: online, every
  // peer hears the same tracks without a word exchanged, and no shared generator is advanced.
  playBattleMusic(
    setup.musicId,
    setup.seeds === undefined ? Math.random : createPrng(setup.seeds.battle ^ MEDLEY_SEED_SALT),
  );
}

async function mountPlacement(
  combat: CombatScene,
  stage: GameStage,
  mapUrl: string,
  setup: CombatSetup,
  onComplete: (result: PlacementResult, map: MapDefinition) => void,
  openCombatMenu?: () => boolean,
  publishClock: (view: TurnClockView | null) => void = () => undefined,
): Promise<PlacementFlow> {
  const onlinePlacement = onlinePlacementFor(setup, publishClock);
  const [loaded] = await Promise.all([loadTiledMap(mapUrl), combat.ready]);
  /*
   * 🔴 EN LIGNE, pas de repli : le format vient du message de lancement, donc ne pas le retrouver
   * veut dire que cette machine n'a pas la même carte que celle qui a été annoncée. Retomber sur le
   * premier format donnerait d'autres zones de départ et une autre taille d'équipe — silencieusement,
   * chez ce pair seul. Mieux vaut échouer ici que jouer une partie dont personne ne verrait qu'elle
   * n'est pas la même des deux côtés. Relevé en revue de code du plan 211.
   *
   * Hors ligne le repli reste : une seule machine, et un format introuvable y vient d'une sauvegarde
   * ou d'une URL bricolée, où jouer le premier format est plus utile que refuser.
   */
  if (setup.localSeat !== undefined && findMapFormat(loaded.map, setup.formatKey) === undefined) {
    throw new Error(
      `format "${setup.formatKey}" introuvable sur la carte "${mapUrl}" : les pairs ne jouent pas la même chose`,
    );
  }
  const adventure = setup.adventure;
  const format = battleFormat(
    loaded.map,
    setup.formatKey,
    adventure === undefined ? undefined : setup.teams,
  );
  if (format === undefined) {
    throw new Error(`Map "${mapUrl}" has no formats`);
  }
  /*
   * `battle_started` part ICI, au même endroit que le seed (plan 196, décision #857).
   *
   * Contre-intuitif mais décisif : la composition doit voyager au DÉMARRAGE. Chez Showdown, l'usage
   * d'un Pokemon est sa présence dans une équipe, pas le fait qu'il ait agi — si elle partait avec
   * `battle_ended`, toutes les parties abandonnées disparaîtraient des statistiques d'usage, et
   * l'abandon est justement la population qu'on veut mesurer.
   *
   * Le setup part ENTIER : c'est la télémétrie qui en lit les champs (plan 227).
   */
  beginBattleTelemetry({ ...setup, mapUrl });
  return startPlacementFlow({
    combat,
    map: loaded.map,
    format,
    teams: setup.teams,
    autoPlacement: setup.autoPlacement,
    ...(adventure === undefined
      ? {}
      : {
          assisted: assistedPlacementFor(adventure.trainerIds, format, loaded.map),
        }),
    /*
     * Le seed est tiré ICI, avant le placement, et le combat reprendra celui-là.
     *
     * Une seule source d'entropie pour toute la partie : le placement en faisait une seconde, sur
     * `Math.random`, donc les douze Pokemon se posaient ailleurs à chaque lancement — et une capture
     * censée être reproductible ne l'était pas.
     *
     * En ligne, la graine vient de l'HÔTE (plan 199) : deux pairs qui tireraient chacun la leur
     * auraient deux plateaux différents avant le premier tour.
     */
    randomSeed: setup.seeds?.placement ?? randomSeed(),
    openCombatMenu,
    host: stage.screenLayer,
    onComplete: (result) => onComplete(result, loaded.map),
    ...(onlinePlacement === undefined ? {} : { online: onlinePlacement }),
  });
}

/**
 * Le placement à la main EN LIGNE (plan 211) — `undefined` en local, et en ligne quand le placement
 * est automatique.
 *
 * 🔴 Le placement auto ne passe PAS par ici, et c'est délibéré : les deux pairs tirent sur la même
 * graine (`seeds.placement`), donc ils posent aux mêmes cases sans échanger un octet. C'est le chemin
 * qui a toujours marché ; brancher le réseau dessus n'ajouterait qu'un aller-retour inutile et un
 * moyen de le casser.
 *
 * `localSeat` est le drapeau « cette partie est en ligne », comme partout ailleurs dans ce fichier.
 *
 * 🔴 **Le salon manquant JETTE**, il ne dégrade pas. Retomber sur le hot-seat ferait reposer les deux
 * camps sur cet écran pendant que le pair d'en face reste en simultané : désynchronisation garantie,
 * sans un mot — exactement le défaut que ce plan répare. Relevé en revue de code, où la
 * justification d'origine (« reprise d'une partie dont la session est morte ») décrivait un chemin
 * qui n'existe pas : rien n'est sauvegardé avant le combat, donc on ne reprend jamais un placement.
 */
function onlinePlacementFor(
  setup: CombatSetup,
  publishClock: (view: TurnClockView | null) => void,
): PlacementNetwork | undefined {
  if (setup.localSeat === undefined || setup.autoPlacement) {
    return undefined;
  }
  const room = getOnlineRoom();
  if (room === null) {
    throw new Error(
      "placement à la main en ligne demandé sans salon : impossible d'échanger les placements",
    );
  }
  return {
    localSeat: setup.localSeat,
    publishPlacement: (placements) => room.sendPlacement(placements),
    subscribeToPlacements: (listener) =>
      room.onPlacement((message) =>
        listener({ seat: message.seat, placements: [...message.placements] }),
      ),
    /*
     * 🔴 Le chien de garde TOURNE déjà pendant le placement — le salon est verrouillé dès le
     * lancement, et la migration d'hôte avec — mais personne ne l'écoutait : `wireOnlineBattle` ne
     * se branche qu'une fois le combat monté. Un pair qui partait pendant le placement laissait donc
     * les autres attendre indéfiniment un placement qui ne viendrait jamais.
     *
     * Le flux se charge de le DIRE dans son récapitulatif ; il n'y a rien d'autre à faire ici.
     * Prononcer un forfait demanderait un moteur, qui n'existe pas encore à ce stade.
     */
    subscribeToPeerAbsent: (listener) => room.onPeerAbsent(listener),
    windowMs: ONLINE_PLACEMENT_WINDOW_MS,
    // `owner: "you"` sans condition : cette fenêtre est la MIENNE. En combat le compteur distingue
    // mon tour de celui d'en face ; au placement tout le monde court en même temps, et ce qui
    // s'affiche ici est mon propre temps restant.
    publishClock: (view) => publishClock(view === null ? null : { ...view, owner: "you" }),
  };
}

/**
 * Wire a built battle into the board/chrome/orchestrator and start the loop
 * (plan 120 step 7b). Shared by the placement path (`startBattleLoop`) and the
 * sandbox boot path (`startSandboxBattle`, in `sandbox-studio.ts`); the only difference is how the engine
 * is built and which AI hook is installed (`wireTurnReady`). Tile clicks +
 * Escape/Space are routed to the orchestrator (the latter via the AbortController).
 */
export function runBattle(options: {
  backend: RendererBackend;
  combat: CombatScene;
  stage: GameStage;
  /**
   * The ONE probe measuring the timeline's first portrait, owned by `mountContent` (which disposes
   * it). Both consumers read it: the renderer pins the compass to it, the DOM chrome places the
   * control legend on it (plan 185). A second probe would mean two `ResizeObserver` on the same
   * element and two reference boxes — and a lifecycle nobody owns.
   */
  insets: ChromeInsetProbe;
  battle: BattleSetupResult;
  handles: ReadonlyMap<string, CombatPokemonHandle>;
  onExit: () => void;
  signal: AbortSignal;
  onReplay: () => void;
  wireTurnReady: (battle: BattleSetupResult) => BattleOrchestrator["onTurnReady"];
  /**
   * Fog ennemi (plan 176): withhold enemy exact HP / unrevealed held item / Substitute HP, and read
   * the forecast's damage in % of max HP. Always on in a real battle (it is a rule, not a setting);
   * the sandbox studio drives it from `config.fogOfWar`.
   */
  enemyInfoHidden: boolean;
  /**
   * Prévisualisation des dégâts (plan 198) : paramètre de PARTIE gelé pour toute la durée du combat,
   * jamais relu dans `getSettings()` en cours de route (décision #893). Les chemins qui ont une
   * configuration de partie passent `setup.damagePreview` ; le bac à sable, seul chemin qui monte un
   * vrai combat sans configuration de partie, retombe sur la préférence persistée.
   */
  damagePreview: boolean;
  /** Players a human drives — the fog reads through their eyes, never the acting AI's (plan 176). */
  humanPlayerIds: readonly string[];
  /**
   * Places que CETTE machine pilote (plan 201). Absente en local, où elle vaut `humanPlayerIds` :
   * en ligne elle est ce qui distingue mon camp de celui du pair, que le setup rabat tous deux sur
   * `human`.
   *
   * 🔴 Sa PRÉSENCE est le drapeau « cette partie est en ligne », et deux gardes en dépendent —
   * `canReplay` du dialogue de victoire et `onRestart` du menu de combat. Elle n'a qu'une origine,
   * `setup.localSeat`, salon vivant ou non. La passer pour une raison qui ne serait PAS le réseau
   * (restreindre le point de vue d'un hot-seat local, par exemple) ferait disparaître
   * « Recommencer » en silence là où il a un sens.
   */
  localPlayerIds?: readonly string[];
  /** Une action du joueur local, à diffuser aux pairs (plan 201). */
  onLocalAction?: BattleOrchestratorConfig["onLocalAction"];
  /** Aventure : le thème qui part quand le joueur gagne, au lieu de la musique tamisée (plan 258). */
  victoryMusicId?: string;
  /** Aventure : ce qui se joue entre la fin du combat et le panneau, qu'il ouvre avec ses gains (plan 311). */
  beforeVictoryPanel?: (showPanel: (rewards: BattleOutcomeRewards | undefined) => void) => void;
  /** Aventure : à qui va un combat abandonné ; le K.O. final peut déjà être tombé, son animation encore en cours. */
  winnerIfAbandoned?: () => string;
  /** Voir `CombatMenuOptions.abandonLabels`. */
  abandonLabels?: AbandonLabels;
  /** Où mène la sortie du résultat quand ce n'est pas le menu. */
  exitLabelKey?: TranslationKey;
  /** Une action distante refusée, avec son rang dans le barème (plan 201, décision D1). */
  onRemoteActionRejected?: BattleOrchestratorConfig["onRemoteActionRejected"];
  /** Entrée et sortie de l'attente d'un tour distant — le chien de garde s'y accroche (plan 202). */
  onWaitingRemote?: BattleOrchestratorConfig["onWaitingRemote"];
  onRemoteActionGap?: BattleOrchestratorConfig["onRemoteActionGap"];
  /**
   * Annonce l'abandon volontaire aux pairs (plan 202, étape 6). Absent en local.
   *
   * Branché sur l'entrée « Abandonner » qui existe déjà : c'est son effet en ligne qui manquait.
   */
  onResign?: () => void;
  /**
   * Le chrome vient d'être monté (plan 202).
   *
   * Existe parce que le bandeau d'état du réseau est alimenté par `packages/network`, dont le
   * câblage est monté **avant** le chrome : sans ce point d'accès il faudrait réordonner tout le
   * montage, ou faire remonter le chrome par la valeur de retour et toucher les trois chemins de
   * combat. Un rappel coûte deux lignes et n'en dérange aucun.
   */
  onChromeReady?: (chrome: BattleChrome) => void;
  /** Chronomètre de tour. Absent = partie hors ligne, aucun compteur (plan 202, décision #946). */
  turnClock?: BattleOrchestratorConfig["turnClock"];
  /**
   * Somme de contrôle d'état (plan 203, Lot B4). Absente = partie hors ligne, personne avec qui
   * comparer — même mécanisme que `turnClock` juste au-dessus.
   *
   * 🔴 **Ce passe-plat manquait, et son absence rendait tout le Lot B4 inerte dans l'application.**
   * `runResolvedBattle` posait bien `stateChecksum` dans l'objet passé à `runBattle`, mais
   * `runBattle` ne le déclarait pas ici et ne le réexpédiait donc pas à l'orchestrateur : le champ
   * était jeté en silence. Et TypeScript ne pouvait pas le dire — l'objet est bâti par des `...`
   * conditionnels, ce qui désactive le contrôle des propriétés excédentaires. Les tests unitaires ne
   * le voyaient pas non plus, `createWiring` étant testé en direct sans passer par l'écran. Trouvé
   * en écrivant l'e2e, et c'est exactement ce que l'e2e existe pour attraper.
   */
  stateChecksum?: BattleOrchestratorConfig["stateChecksum"];
  /**
   * Events of a battle rebuilt from its saved action log (plan 181). Pushed into the log ONLY, so a
   * resumed battle comes back with its history — never through `feedback`, which would re-spawn every
   * damage number of the whole battle over the sprites.
   */
  initialLogEvents?: readonly BattleEvent[];
  /** Called after each action the engine accepted — the hook the resume save hangs on (plan 181). */
  onActionCommitted?: () => void;
  /** Called once the battle can no longer be resumed: it ended, or the player walked away. */
  onBattleClosed?: () => void;
  /** Every presented battle event, for scenery that reacts to the fight (sandbox trainers, plan 252). */
  onBattleEvent?: (event: BattleEvent) => void;
  /**
   * Temps de jeu cumulé de la partie, pour la durée du récapitulatif de victoire (plan 197). Absent
   * pour un replay, qui n'a rien joué en temps réel : la victoire n'affiche alors que les tours.
   */
  getElapsedMs?: () => number;
  /** Commandes clavier/manette d'un replay (plan 242) : lecture/pause et pas, en contexte spectateur. */
  replayInput?: ReplayInputConsumer;
  /**
   * Export du code de replay (plan 242), proposé sur le dialogue de victoire. Absent hors d'une
   * partie réelle (bac à sable, atelier) et pendant un replay, qui n'a pas de nouveau combat à offrir.
   */
  replayExport?: { copy: () => Promise<boolean>; download: () => void };
  /** Les temps forts de la mise en scène (plan 233) — l'atelier des attaques en trace sa séquence. */
  onPresentationCue?: BattleOrchestratorConfig["onPresentationCue"];
  /** Les sons attendus par la mise en scène sont finis : l'atelier ne reboucle qu'après eux, le bac à sable y marque sa pause. */
  onPresentationSettled?: () => void | Promise<void>;
  /** Faux dans l'atelier des attaques : il rejoue UNE attaque, le cri du tour suivant y détonne. */
  turnCries?: boolean;
}): BattleOrchestrator {
  const {
    backend,
    combat,
    stage,
    insets,
    battle,
    handles,
    onExit,
    signal,
    onReplay,
    wireTurnReady,
    enemyInfoHidden,
    damagePreview,
    humanPlayerIds,
    localPlayerIds,
    onLocalAction,
    onRemoteActionRejected,
    onWaitingRemote,
    onRemoteActionGap,
    onResign,
    onChromeReady,
    turnClock,
    stateChecksum,
    initialLogEvents,
    onActionCommitted,
    onBattleClosed,
    onBattleEvent,
    getElapsedMs,
    onPresentationCue,
    onPresentationSettled,
    victoryMusicId,
    beforeVictoryPanel,
    winnerIfAbandoned,
    abandonLabels,
    exitLabelKey,
  } = options;
  const board = backend.createBattleBoardView(combat, handles);
  const inputSystem = getInputSystem();
  // Le son du combat (plan 238) : branché ici pour que la partie, le bac à sable et l'atelier
  // l'entendent tous trois.
  const battleAudio = createBattleAudio({
    species: [...battle.state.pokemon.values()].map((pokemon) => pokemon.definitionId),
    speciesOf: (pokemonId) => battle.state.pokemon.get(pokemonId)?.definitionId,
    isSoundMove: (moveId) => battle.moveDefinitions.get(moveId)?.flags?.sound === true,
    turnCries: options.turnCries ?? true,
  });
  signal.addEventListener("abort", battleAudio.dispose, { once: true });
  // Host-injected i18n / asset-path deps for the reusable DOM chrome (plan 125 Phase 4).
  const uiConfig: UiDomConfig = {
    translate: (key, params) => t(key as TranslationKey, params),
    getLanguage,
    getTypeIconUrl,
    getCategoryIconUrl,
    getWeatherIconUrl,
    getInputPromptSheetUrl,
    getCursorSheetUrl,
    getCameraKeyLabels: cameraKeyLabels,
    getPortraitUrl,
    getItemIconUrl,
    getAdventureItemIconUrl: (itemId) => adventureItemIcons.url(itemId),
  };
  if (battle.state.adventure !== undefined) {
    // Le sac du dresseur (plan 255) : chargée dès l'entrée en combat, la planche est prête bien
    // avant que le joueur ouvre « Objet » ; sans elle, les lignes s'affichent sans icône.
    void adventureItemIcons.load().catch(() => undefined);
  }
  const chrome = createBattleChrome({
    host: stage.screenLayer,
    insets,
    onExit: () => {
      // Leaving for the menu abandons the battle: its save must go with it, or the menu would offer to
      // resume a battle the player just quit.
      onBattleClosed?.();
      onExit();
    },
    onReplay: () => {
      // "Replay" restarts the whole placement→battle flow from scratch; the old log describes a battle
      // that no longer exists.
      onBattleClosed?.();
      onReplay();
    },
    ...(exitLabelKey === undefined ? {} : { exitLabelKey }),
    // Pas de replay à partager en Aventure : le combat appartient à la partie, pas au Stade.
    ...(options.replayExport === undefined || battle.state.adventure !== undefined
      ? {}
      : {
          onCopyReplay: options.replayExport.copy,
          onDownloadReplay: options.replayExport.download,
        }),
    // Jamais en ligne : le salon est libéré à la fin de la partie, donc remonter le même setup
    // rendrait la main sur les deux camps (plan 201, revue de code). La revanche est hors V1.
    // Ni en ligne ni en Aventure, où rejouer effacerait une défaite et rembourserait les balls.
    canReplay: localPlayerIds === undefined && battle.state.adventure === undefined,
    ...(battle.state.adventure === undefined ? {} : { perspectivePlayerId: PlayerId.Player1 }),
    config: uiConfig,
    signal,
    inspectKeyHint: createKeyHint(
      getInputPromptSheetUrl(),
      keyHintOf(LogicalAction.InspectInfo),
      "inspect-key-hint",
    ),
    /*
     * Capuchons de défilement de l'ordre de jeu (plan 189), un à chaque extrémité de la liste : c'est
     * là que le défilement se produit, donc là que la direction du capuchon veut dire quelque chose.
     * Affichés en permanence — la liste déborde toujours, 4K comprise (décision 7).
     */
    timelineKeyHints: {
      scrollUp: createKeyHint(
        getInputPromptSheetUrl(),
        keyHintOf(LogicalAction.ScrollTimelineUp),
        "timeline-scroll-up-key-hint",
      ),
      scrollDown: createKeyHint(
        getInputPromptSheetUrl(),
        keyHintOf(LogicalAction.ScrollTimelineDown),
        "timeline-scroll-down-key-hint",
      ),
    },
    // Keyboard and gamepad navigate by focus, and every phase rebuilds the menu — so the fresh menu
    // has to take the focus back, or navigation restarts from nothing at each step (plan 184).
    // Which menus take it is the chrome's call: only the two the arrows navigate (see
    // `restoreMenuFocus`), never a board phase's lone « Annuler ».
    shouldAutoFocusMenu: () => inputSystem?.tracker.isFocusDriven() === true,
  });
  /*
   * Menu de combat (plan 187). Né ici, et nulle part ailleurs : `runBattle` est la seule fonction qui
   * possède à la fois le `screenLayer`, les deux sorties du chrome et la registration d'entrée du
   * combat — les trois choses dont ce menu a besoin. Les trois chemins de combat (placement, reprise,
   * sandbox) passent par elle, donc tous les trois l'obtiennent.
   *
   * Ce n'est PAS une pause : rien n'est suspendu à l'ouverture (voir `combat-menu.ts`).
   */
  const combatMenu = createCombatMenu({
    host: stage.screenLayer,
    ...(options.replayInput === undefined ? {} : { variant: CombatMenuVariant.Replay }),
    // Abandonner et Recommencer détruisent la partie : ils purgent la sauvegarde comme le fait le
    // dialogue de victoire. C'est ce que leur confirmation annonce.
    onAbandon: () => {
      /*
       * 🔴 L'abandon compte AUSSI (revue de code, 2026-09-16). En solo — 21 parties sur 22 du
       * trafic — `onResign` n'existe pas, donc le moteur ne produit aucun `BattleEnded` : le geste
       * le plus explicite de « j'arrête cette partie » ne laissait AUCUNE trace portant le tour, la
       * durée et les PV, c'est-à-dire les trois champs pour lesquels le lot F existe.
       *
       * Distinct de « Quitter » à dessein : celui-ci purge la sauvegarde, donc c'est un départ
       * définitif ; l'autre la garde, donc le joueur compte peut-être revenir. Les confondre
       * mélangerait les hésitants et ceux qui claquent la porte — or ce sont les seconds dont les
       * 77 % d'abandon parlent.
       *
       * Avant `onResign` : en ligne, celui-ci ferme la partie côté moteur, et un abandon bâti après
       * rendrait `null`.
       */
      abandonBattleTelemetry(AbandonSource.Abandon);
      // En ligne, l'adversaire doit apprendre POURQUOI un camp disparaît, et il doit l'apprendre
      // AVANT que `onBattleClosed` ne libère le salon : après, il n'y a plus de canal pour le dire
      // (plan 202, étape 6). Sans effet en local, où `onResign` n'est pas fourni.
      onResign?.();
      onBattleClosed?.();
      if (winnerIfAbandoned !== undefined) {
        // L'écran reste pour l'après-combat : même fin qu'une défaite, panneau compris.
        orchestrator.abandonBattle(winnerIfAbandoned());
        return;
      }
      onExit();
    },
    ...(abandonLabels === undefined ? {} : { abandonLabels }),
    /*
     * « Recommencer » n'est offert qu'HORS LIGNE, et c'est exactement la garde `canReplay` du
     * dialogue de victoire quelques lignes plus haut. Jusqu'ici elle n'existait que d'un côté : le
     * dialogue était gardé, le menu non, si bien qu'un joueur en ligne pouvait relancer un hot-seat
     * local sur les deux camps avec le salon toujours tenu et l'adversaire en attente d'un tour qui
     * ne viendrait jamais (revue du plan 204).
     */
    ...(localPlayerIds === undefined && battle.state.adventure === undefined
      ? {
          onRestart: () => {
            onBattleClosed?.();
            onReplay();
          },
        }
      : {}),
    // Quitter, lui, sort SANS purger — la partie reste reprenable depuis le menu principal. Fourni
    // seulement quand une sauvegarde existe : `onBattleClosed` n'est passé que par le vrai combat
    // (`store.clear()`), pas par le studio sandbox. Là-bas, l'entrée ne s'affiche donc pas plutôt
    // que de promettre une reprise sans rien à reprendre.
    // Pas en Aventure : un combat ne s'y reprend pas (`persist`), quitter vaut abandon.
    onQuitKeepingSave:
      onBattleClosed === undefined || battle.state.adventure !== undefined
        ? undefined
        : () => {
            // Un départ délibéré, à distinguer d'une coupure subie (plan 212, Lot F) : ce sont deux
            // populations différentes, et les confondre rendrait le taux d'abandon illisible.
            abandonBattleTelemetry(AbandonSource.Menu);
            onExit();
          },
    // Un chronomètre tourne dès que la partie est en ligne (plan 202) : le menu grignote alors le
    // temps du joueur, et la dette du plan 187 était de ne pas le dire. Sauf à un spectateur, qui
    // n'a plus de tour.
    timeKeepsRunning: () => turnClock !== undefined && inputContext !== "spectating",
    // Une bascule de langue a réécrit le menu d'actions sous la modale : l'entrée qui avait le focus
    // n'existe plus, c'est le chrome qui sait laquelle la remplace (plan 221).
    onFocusOrphaned: () => chrome.refocusMenu(),
  });
  signal.addEventListener("abort", () => combatMenu.dispose(), { once: true });

  onChromeReady?.(chrome);

  // Shared name resolvers for the log + floating texts (instance id → localised names). The language
  // is read at each call, never captured: it can change mid-combat (plan 221).
  const pokemonNameOf = (id: string): string => {
    const pokemon = battle.state.pokemon.get(id);
    return pokemon ? getUnitName(pokemon, getLanguage()) : id;
  };
  // The floating texts show the mon as it stands; the log, which rewrites past lines, follows the
  // Mega Evolutions by itself.
  const currentNameOf = (id: string): string => {
    const pokemon = battle.state.pokemon.get(id);
    return pokemon ? getCurrentUnitName(pokemon, getLanguage()) : id;
  };
  const abilityNameOf = (id: string): string | null =>
    battle.abilityRegistry.get(id)?.name[getLanguage()] ?? null;
  const itemNameOf = (id: string): string | null =>
    battle.itemRegistry.get(id)?.name[getLanguage()] ?? null;
  // Tooltip texts (plan 225). `localizedText` falls back to English; a blank one opens no bubble
  // (`setDescription` drops it).
  const descriptionOf = (text: LocalizedText | undefined): string | undefined =>
    text && localizedText(text, getLanguage());

  const battleLog = createBattleLog({
    context: {
      getPokemonName: pokemonNameOf,
      getMoveName: (moveId) => getMoveName(moveId, getLanguage()),
      getAbilityName: abilityNameOf,
      getItemName: itemNameOf,
      get language() {
        return getLanguage();
      },
      translate: uiConfig.translate,
    },
    teamOf: (id) => {
      const pokemon = battle.state.pokemon.get(id);
      return pokemon ? Number(pokemon.playerId.match(/(\d+)/)?.[1] ?? "1") : null;
    },
    translate: uiConfig.translate,
    /*
     * Les capuchons de touche du journal (plan 189, décision 8) : celui qui l'ouvre dans son en-tête,
     * ceux qui le font défiler en pied de liste — et ces deux-là ne s'affichent que quand elle déborde.
     *
     * Les positions sortent du magasin de bindings, jamais écrites en dur : un remappage doit changer
     * ce que le joueur voit ici, sinon la légende mentirait dès la première touche déplacée.
     */
    keyHints: {
      scrollUp: createKeyHint(
        getInputPromptSheetUrl(),
        keyHintOf(LogicalAction.ScrollLogUp),
        "log-scroll-up-key-hint",
      ),
      scrollDown: createKeyHint(
        getInputPromptSheetUrl(),
        keyHintOf(LogicalAction.ScrollLogDown),
        "log-scroll-down-key-hint",
      ),
    },
    // Un replay se lit dans le journal : il naît ouvert (retour de recette, plan 242) — sauf sous le
    // seuil « étroit » du projet, où ouvert il couvre le plateau et chevauche la barre de lecture
    // (mesuré à 568×320).
    startExpanded:
      options.replayInput !== undefined &&
      !window.matchMedia("(height < 500px), (width < 900px)").matches,
  });
  signal.addEventListener("abort", () => battleLog.destroy(), { once: true });
  // Bouton plein écran à gauche du journal (plan 180-a) : second point d'entrée, celui des
  // réglages obligeant à quitter le combat — or c'est en plein combat, sur téléphone, que la barre
  // d'URL coûte le plus. Il vit dans la même rangée que le journal pour rester collé à son bord
  // gauche quelle que soit sa largeur (replié, plafonné à 40vw, élargi sur téléphone).
  const fullscreenButton = createFullscreenButton({
    label: t("settings.fullscreen"),
    isSupported: isFullscreenSupported,
    isFullscreen,
    // Appelé directement depuis le clic, sans `await` en amont : l'activation utilisateur doit
    // encore tenir quand `requestFullscreen()` part.
    onToggle: () => void toggleFullscreen(),
  });
  // Le bouton disparaît une fois en plein écran, y compris sur une sortie qu'il n'a pas déclenchée
  // (Échap, geste système) — d'où l'abonnement plutôt qu'un simple rafraîchissement au clic.
  // Branché sur le `signal` du combat, comme les autres écouteurs de cette fonction : la sortie de
  // l'écran le retire, sinon un combat quitté en laisserait un derrière lui à chaque partie.
  onFullscreenChange(() => fullscreenButton.refresh(), { signal });
  // Entrée tactile du menu de combat (plan 187) : un téléphone n'a ni `Échap` ni `Start`. Entre le
  // plein écran et le journal (retour humain 2026-08-25) — la rangée existe, rien n'y flotte de plus.
  const combatMenuButton = createCombatMenuButton({
    label: t("combatMenu.open"),
    onOpen: () => combatMenu.open(),
  });
  stage.screenLayer.append(
    createBattleLogRow(
      fullscreenButton.element,
      // Chaque bouton du chrome annonce sa touche SOUS lui (plan 189, décision 10) — les deux ici,
      // dans la rangée, parce que c'est elle qui empile un bouton et son indice.
      withKeyHint(
        combatMenuButton.element,
        createKeyHint(getInputPromptSheetUrl(), combatMenuKeyHint(), "combat-menu-key-hint"),
      ),
      // Sous le PANNEAU et non dans son en-tête : replié, le journal *est* son bouton, donc l'indice
      // tombe pile dessous — et il ne peut pas être rogné par l'`overflow: hidden` du panneau.
      withKeyHint(
        battleLog.element,
        createKeyHint(
          getInputPromptSheetUrl(),
          keyHintOf(LogicalAction.ToggleBattleLog),
          "log-open-key-hint",
        ),
      ),
    ),
  );
  /*
   * Le bouton du menu n'est actif que quand le menu peut RÉELLEMENT s'ouvrir : hors verrou
   * d'animation (décision 14) et sans autre modale à l'écran (décision 15). Une seule règle, relue
   * par les deux endroits qui la font changer — sinon les deux écritures dépendent de leur ordre
   * d'exécution, et `enterBattleOver` change justement le contexte AVANT d'ouvrir la victoire.
   *
   * Sans ce grisage, le bouton reste cliquable et l'ouverture est refusée en silence : c'est le seul
   * appareil qui n'a aucun autre retour, et on tape trois fois dessus en croyant à un bug (décision 18).
   */
  let inputContext: InputContext = "locked";
  const refreshCombatMenuButton = (): void => {
    combatMenuButton.setEnabled(inputContext !== "locked" && !isModalOpen());
  };
  refreshCombatMenuButton();
  // Host-injected presentation deps (plan 125, décision #4): the orchestrator +
  // view-builders + floating-text mapper stay renderer-agnostic; the app-shell
  // wires the real i18n / settings / asset-path here.
  const presentationContext: PresentationContext = {
    translate: (key, params) => t(key as TranslationKey, params),
    getLanguage,
    getPortraitUrl,
    getItemIconUrl,
    getItemName: itemNameOf,
    getAbilityName: abilityNameOf,
    getItemDescription: (id) => descriptionOf(battle.itemRegistry.get(id)?.shortDescription),
    getAbilityDescription: (id) => descriptionOf(battle.abilityRegistry.get(id)?.shortDescription),
    getPokemonTypes: (definitionId) => battle.pokemonDefinitions.get(definitionId)?.types ?? [],
    getTypeIconUrl,
    getStatusIconUrl,
    getStatusLabelUrl,
    getAdventureItemIconUrl: (itemId) => adventureItemIcons.url(itemId),
    isDamagePreviewEnabled: () => damagePreview,
    isEnemyInfoHidden: () => enemyInfoHidden,
  };
  const spawnFloatingText = createFloatingTextSpawner(
    combat,
    battle.state,
    {
      getPokemonName: currentNameOf,
      getAbilityName: abilityNameOf,
      getItemName: itemNameOf,
      getCurrentHp: (id) => battle.state.pokemon.get(id)?.currentHp ?? 0,
      translate: presentationContext.translate,
      getLanguage: presentationContext.getLanguage,
    },
    (itemId) => adventureItemIcons.url(itemId),
  );
  /*
   * Ce que la télémétrie ne peut pas atteindre seule (plan 212, Lots E et F) : la liste des Pokemon
   * en lice, et de quoi lire les PV par camp au moment où le joueur s'en va.
   *
   * Ici et pas dans `beginBattleTelemetry` : celui-ci part avec le seed, AVANT le placement, donc
   * avant que `battle.state` n'existe (décision #857). Sans effet hors d'une partie mesurée.
   */
  attachBattleRuntime({
    pokemonIds: battle.state.pokemon.keys(),
    /*
     * Le camp de CETTE machine, pour dire de quel côté se tenait un partant. `localPlayerIds` en
     * ligne, `humanPlayerIds` en local — et `null` dès qu'il y en a plusieurs : en hot-seat tous les
     * camps sont locaux, donc « qui abandonne » n'a pas de réponse et en inventer une serait pire
     * que de ne rien compter.
     */
    localSide: soleLocalSide(localPlayerIds ?? humanPlayerIds),
    readHealthRatios: () => healthRatiosBySide(battle.state),
    hasGraphicsCard: combat.hasGraphicsCard,
  });
  // History of a resumed battle: the log alone, and before the live feed starts, so the restored lines
  // sit above whatever happens next.
  for (const event of initialLogEvents ?? []) {
    battleLog.report(event);
  }
  const feedback: BattleFeedback = {
    report: (event) => {
      battleLog.report(event);
      spawnFloatingText(event);
      // Télémétrie (plan 196) : point unique et exhaustif du flux d'événements, déjà utilisé par
      // `onBattleClosed`. No-op quand aucune partie n'a été ouverte (bac à sable, reprise).
      observeBattleTelemetry(event);
      onBattleEvent?.(event);
      if (event.type === BattleEventType.BattleEnded) {
        // Le match nul (plan 191) passe ici aussi : `winnerId` vaut alors `null`.
        endBattleTelemetry();
        onBattleClosed?.();
      }
    },
  };
  /**
   * Le combat peut se terminer **menu ouvert** — l'IA achève le dernier Pokemon du joueur pendant
   * qu'il lit ses réglages. Le menu s'efface alors devant le dialogue de victoire, qui porte ses
   * propres sorties (plan 187).
   *
   * Décoré ici, au seul endroit où le chrome est remis à l'orchestrateur, qui l'appelle en un point
   * unique : la couverture est donc exhaustive, sans que le menu écoute les événements du combat ni
   * que `view-core` apprenne son existence.
   */
  let weather: WeatherKind | null = null;
  const showWeather = (): void => combat.setWeather(getSettings().weatherEffects ? weather : null);
  onSettingsChange(showWeather, signal);
  const chromeWithMenuAwareVictory: typeof chrome = {
    ...chrome,
    updateWeather: (view) => {
      chrome.updateWeather(view);
      weather = view?.kind ?? null;
      showWeather();
    },
    showVictory: (winnerId, summary) => {
      combatMenu.close();
      if (victoryMusicId !== undefined && winnerId === PlayerId.Player1) {
        continueBattleMusic(victoryMusicId);
      } else {
        // La musique se retire derrière l'écran de résultat sans s'arrêter (plan 239).
        setMusicDim(MusicDim.BattleOver, true);
      }
      if (battle.state.adventure !== undefined) {
        chrome.hideTurnBanner();
      }
      const showPanel = (rewards: BattleOutcomeRewards | undefined): void => {
        // Le menu refuse de s'ouvrir tant que la victoire est à l'écran (décision 15) : le bouton doit
        // donc le DIRE, sinon on tape trois fois dessus en croyant à un bug (décision 18). Le contexte
        // `battle_over` valant `menu` et non `locked`, la bascule ci-dessous ne l'aurait pas couvert.
        chrome.showVictory(winnerId, rewards === undefined ? summary : { ...summary, rewards });
        // Après l'ouverture, pour que la règle voie la modale qui vient d'apparaître.
        refreshCombatMenuButton();
      };
      if (beforeVictoryPanel === undefined) {
        showPanel(undefined);
      } else {
        beforeVictoryPanel(showPanel);
      }
    },
    showEliminated: () => {
      // Un menu ouvert par-dessous resterait accessible derrière la modale.
      combatMenu.close();
      /*
       * Rafraîchi à la FERMETURE (revue du plan 210, Major 2). Pendant que la modale est ouverte, le
       * passage du tour distant (`locked` → `watching`) rafraîchit le bouton et le GRISE, puisqu'une
       * modale est là. Sans rappel à la fermeture, « Continuer à regarder » le laissait grisé jusqu'à
       * l'action distante suivante — tout un chronomètre de tour, et au doigt c'est le seul accès à
       * « Quitter ».
       */
      chrome.showEliminated((choice) => {
        /*
         * Le mode spectateur sert-il à quelqu'un ? (plan 212, Lot C.) `choice` vaut `null` quand
         * c'est la victoire qui a refermé le dialogue : le joueur n'a rien choisi, et rien n'est
         * compté — sinon « a continué à regarder » gonflerait de tous ceux qui n'ont rien décidé.
         */
        if (choice === EliminatedChoice.KeptWatching) {
          countAction(TelemetryAction.EliminatedKeptWatching);
        } else if (choice === EliminatedChoice.Left) {
          countAction(TelemetryAction.EliminatedLeft);
        }
        refreshCombatMenuButton();
      });
      // Et à l'OUVERTURE : un éliminé est déjà en `spectating`, contexte qui ne change plus — aucun
      // passage de tour ne viendra griser le bouton sous la modale (plan 241).
      refreshCombatMenuButton();
    },
  };
  const orchestrator = new BattleOrchestrator(
    battle.engine,
    battle.state,
    battle.moveDefinitions,
    board,
    chromeWithMenuAwareVictory,
    feedback,
    {
      confirmAttack: BATTLE_CONFIRM_ATTACK,
      humanPlayerIds,
      ...(localPlayerIds === undefined ? {} : { localPlayerIds }),
      ...(onLocalAction === undefined ? {} : { onLocalAction }),
      ...(onRemoteActionRejected === undefined ? {} : { onRemoteActionRejected }),
      ...(onWaitingRemote === undefined ? {} : { onWaitingRemote }),
      ...(onRemoteActionGap === undefined ? {} : { onRemoteActionGap }),
      ...(turnClock === undefined ? {} : { turnClock }),
      ...(stateChecksum === undefined ? {} : { stateChecksum }),
      /*
       * Une partie ARRÊTÉE sans conclure se referme exactement comme une partie finie (2026-09-15).
       *
       * Même corps que la branche `BattleEnded` de `feedback.report` ci-dessus, et c'est tout le
       * sujet : l'interruption ne passe pas par le moteur, donc elle n'émet aucun `BattleEnded` —
       * sans ce câblage, elle affichait son verdict mais ne refermait rien. Salon en ligne retenu,
       * sauvegarde de reprise laissée en place, partie jamais comptée close en télémétrie.
       */
      onBattleInterrupted: () => {
        /*
         * L'abandon D'ABORD (plan 212, Lot F) : il ne produit rien si la partie a conclu, et
         * `endBattleTelemetry` derrière ne produit rien si l'abandon a déjà pris le collecteur.
         * Les deux se gardent l'un l'autre, et une partie n'émet jamais les deux événements.
         */
        abandonBattleTelemetry(AbandonSource.Diverged);
        endBattleTelemetry();
        onBattleClosed?.();
      },
      onActionCommitted,
      onPresentationCue: (cue) => {
        battleAudio.onCue(cue);
        onPresentationCue?.(cue);
      },
      presentationSettled: async () => {
        await battleAudio.settled();
        await onPresentationSettled?.();
      },
      ...(getElapsedMs === undefined ? {} : { getElapsedMs }),
    },
    presentationContext,
  );
  orchestrator.onTurnReady = wireTurnReady(battle);
  /*
   * La langue se change en plein combat, depuis les Paramètres du menu (plan 221, qui renverse la
   * décision #828). Tout ce qui tient du texte à l'écran se réécrit ici, y compris les lignes DÉJÀ
   * écrites du journal — sans elles, on lisait un journal mi-français mi-anglais. Les textes flottants
   * déjà en l'air finissent dans l'ancienne langue : ils durent une seconde.
   */
  const stopLanguageWatch = onLanguageChange(() => {
    battleLog.relocalize();
    // L'orchestrateur D'ABORD : il reconstruit la liste d'attaques, dont il calcule les textes ; le
    // chrome rejoue ensuite la vue fraîche, et c'est lui qui sait quelle entrée avait le focus.
    orchestrator.relocalize();
    chrome.relocalize();
    relabelChromeButtons(fullscreenButton, combatMenuButton);
  });
  signal.addEventListener("abort", stopLanguageWatch, { once: true });
  /**
   * À l'ouverture d'une phase de plateau, le curseur repart du Pokemon actif (retour humain
   * 2026-08-21) : le reprendre là où on l'avait laissé au tour d'avant était déroutant — on visait
   * depuis un coin de la carte sans rapport avec le mon qui joue.
   *
   * Seulement au clavier / à la manette : au pointeur, le curseur suit la souris de toute façon, et
   * le repositionner sous elle serait un saut visuel gratuit.
   */
  orchestrator.onInputContextChanged = (context) => {
    // Avant le filtre ci-dessous : le grisage du bouton compte au DOIGT, précisément là où
    // `isFocusDriven()` est faux.
    inputContext = context;
    refreshCombatMenuButton();
    if (inputSystem?.tracker.isFocusDriven() !== true) {
      return;
    }
    // Tour de l'IA, tour d'un joueur distant, ou résolution d'une action : plus rien n'est pointable,
    // donc le curseur s'efface — le laisser sur le Pokemon du tour précédent affichait en plus sa
    // fiche en prévision, comme si on visait encore quelque chose (retour humain 2026-08-21).
    //
    // `watching` s'y joint (plan 201), mais pour la seule ENTRÉE dans le contexte : depuis le
    // 2026-09-15 la flèche et le D-pad y redéplacent le curseur, pour que le clavier et la manette
    // puissent inspecter le plateau pendant un tour distant comme la souris le fait déjà (voir
    // input-router.ts). C'est bien le curseur PÉRIMÉ que ce nettoyage vise — pas l'inspection.
    // `spectating` aussi (plan 241) — une seule fois, à l'entrée : le contexte n'en ressort plus.
    if (context === "locked" || context === "watching" || context === "spectating") {
      combat.pinCursor(null);
      chrome.updateCursorPanel(null);
      chrome.updateTileInfo(null);
      return;
    }
    if (context !== "board") {
      return;
    }
    const focus = combat.cameraFocusTile();
    if (focus) {
      combat.pinCursor(focus);
    }
  };

  // The source travels with the press: a finger aiming a directional pattern needs a preview tap
  // before it commits, a mouse has already hovered (plan 183).
  combat.onTileClick((pick, source) => orchestrator.onTileClick({ x: pick.x, y: pick.y }, source));
  combat.onTileHover((pick) => orchestrator.onTileHover(pick ? { x: pick.x, y: pick.y } : null));
  combat.onCameraRotated((azimuth) => chrome.updateCameraAzimuth(azimuth));

  // Keyboard / gamepad (plan 184). Replaces the `keydown` listener this used to be: the arrows now
  // drive a real board cursor, and the routing between the board and the DOM menu comes from the
  // orchestrator's phase instead of each listener guessing from `event.key`.
  const unregisterInput = inputSystem?.register({
    /*
     * Une modale ouverte présente le contexte `menu`, quelle que soit la phase (plan 210, passe
     * multi-entrée mesurée).
     *
     * 🔴 Sans ça, le dialogue « Vous êtes éliminé » était SOURD au clavier et à la manette. Il apparaît
     * pendant `waiting_remote`, donc en contexte `watching`, qui ne laisse passer que la vue (caméra,
     * zoom, journal) et s'arrête avant les flèches, A et Échap — et en `locked` dès qu'une action
     * distante s'anime, qui coupe tout. Mesuré : quatre pressions de flèche comme de D-pad, le focus
     * n'a jamais quitté « Continuer à regarder ». Au pad, sans `Tab`, le joueur ne pouvait JAMAIS
     * quitter, et le menu de combat refuse de s'ouvrir tant qu'une modale est là.
     *
     * La victoire n'a jamais eu ce défaut parce que `battle_over` est classé `menu` en dur
     * (`INPUT_CONTEXT_BY_PHASE`), pour la même raison. Le régler ici plutôt que phase par phase couvre
     * toute modale qui s'ouvrirait hors d'une phase `menu`. Les gestes de vue restent servis : le
     * routeur les traite avant la navigation, en `menu` comme en `watching` — le spectateur garde sa
     * caméra. Et `view-core` n'apprend rien du DOM : c'est l'écran qui sait qu'une modale est ouverte.
     */
    /*
     * Effet assumé, et à connaître : la modale lève aussi `locked`. Pendant qu'une action distante
     * s'anime derrière le dialogue, la caméra, le zoom et le journal répondent, et A peut activer
     * « Retour au menu ». Sans risque : le recentrage de la caméra n'a lieu qu'au début d'un tour, et
     * la souris pouvait déjà cliquer ce bouton pendant une animation.
     *
     * Et c'est ce qui rend `board.cancel` aveugle aux modales : il n'est plus jamais atteint pendant
     * qu'une modale est ouverte, d'où la disparition de son ancien garde `isModalOpen()`.
     */
    context: () => (isModalOpen() ? "menu" : orchestrator.inputContext()),
    board: {
      moveCursor: (direction) => {
        // Un spectateur garde la main pendant les animations (`spectating`) : le curseur, lui, s'y
        // fige comme le survol à la souris.
        if (orchestrator.isAnimating()) {
          return;
        }
        // Ordre explicite, du plus spécifique au plus général (retour humain 2026-08-21) :
        // 1. un sélecteur d'orientation ouvert (fin de tour) : la flèche le VISE ;
        if (combat.aimDirectionPicker(direction)) {
          return;
        }
        // 2. une visée de pattern directionnel (cône, ligne, fauche, charge) : le curseur reste sur
        //    le lanceur et seule l'empreinte tourne — on y choisit une direction, pas une case.
        const aimCenter = orchestrator.directionalAimCenter();
        if (aimCenter) {
          // Le curseur se pose SUR le lanceur : la rotation doit se lire comme tournant autour de
          // lui, et un curseur resté ailleurs (ou nulle part) rendait la phase illisible.
          combat.pinCursor(aimCenter);
          const grid = combat.gridDirectionFrom(aimCenter, direction);
          if (grid !== null) {
            orchestrator.aimDirectionalPattern(grid);
          }
          return;
        }
        // 3. sinon : le curseur de case marche.
        combat.moveCursor(direction);
      },
      confirmCursorTile: () => {
        // The facing picker answers Confirm itself: that phase has no `onTileClick` case at all, so
        // without this the keyboard could open the end-of-turn facing choice and never answer it.
        if (combat.confirmDirectionPicker()) {
          return true;
        }
        // C'est la PHASE qui décide de ce dont Confirm a besoin (case sous le curseur, direction
        // visée, ou rien du tout à l'étape de confirmation) — donc c'est l'orchestrateur qui tranche.
        return orchestrator.onBoardConfirm(combat.cursorTile());
      },
      cancel: () => {
        // The open facing picker gets first refusal, then the phase cancel — the explicit
        // arbitration that replaced `combat-scene.ts`'s `stopImmediatePropagation()`.
        if (combat.cancelDirectionPicker()) {
          return true;
        }
        // Rien à annuler (plateau au repos) → `Échap` ouvre le menu de combat (plan 187 décision 7).
        // C'est l'orchestrateur qui dit la vérité, pas une liste de phases écrite ici.
        return orchestrator.onEscape() || combatMenu.open();
      },
      cycleTarget: (delta) => orchestrator.onCycleTargetKey(delta),
      rotateCamera: (step) => combat.rotateCamera(step),
      panCamera: (deltaX, deltaY) => combat.panCameraByPixels(deltaX, deltaY),
      zoomCamera: (step) => combat.zoomCamera(step),
      setZoomLevel: (index) => combat.setZoomLevel(index),
      scrollLog: (delta) => battleLog.scrollByStep(delta),
      toggleLog: () => battleLog.toggleCollapsed(),
      scrollTimeline: (delta) => chrome.scrollTimeline(delta),
      openCombatMenu: () => combatMenu.open(),
    },
    ...(options.replayInput === undefined ? {} : { replay: options.replayInput }),
    // Plan 225 : le mode Inspecter vit dans le chrome, qui tient les panneaux qu'il parcourt. Il se
    // tait sous une modale (menu de combat, victoire, élimination), qui garde la croix pour elle,
    // et reprend là où il en était quand elle se ferme.
    inspect: {
      // Une animation n'empêche que d'OUVRIR : une inspection déjà ouverte doit pouvoir se refermer.
      toggle: () =>
        !isModalOpen() &&
        (chrome.isInspecting() || !orchestrator.isAnimating()) &&
        chrome.toggleInspect(),
      isActive: () => chrome.isInspecting() && !isModalOpen(),
      step: (delta) => chrome.stepInspect(delta),
      stop: () => chrome.stopInspect(),
    },
    menu: {
      focusMove: (direction) => {
        // Dialogue de victoire ouvert : c'est LUI le menu (Rejouer / Retour au menu). Le navigateur y
        // piège le focus, donc parcourir le menu d'actions derrière n'aurait aucun effet — et à la
        // manette, sans `Tab`, la modale était inatteignable (retour humain 2026-08-21).
        if (isModalOpen()) {
          const vertical = direction === "up" || direction === "down";
          if (!(vertical && chrome.scrollVictory(direction === "up" ? -1 : 1))) {
            focusInDirection(direction);
          }
          return;
        }
        // Le menu de combat est une colonne : seules les flèches verticales le parcourent.
        if (direction === "up") {
          chrome.focusMenuStep(-1);
        } else if (direction === "down") {
          chrome.focusMenuStep(1);
        }
      },
      confirm: () => {
        // À la MANETTE, aucune activation native ne suit : un appui de pad n'est pas un événement
        // clavier, donc si on ne clique pas nous-mêmes, A ne fait rien du tout sur un menu (retour
        // humain 2026-08-21). Au clavier, à l'inverse, le navigateur active le bouton focalisé et
        // réclamer la touche ici l'en empêcherait.
        const onGamepad = inputSystem?.tracker.current() === InputSource.Gamepad;
        if (isModalOpen()) {
          return onGamepad ? activateFocusedControl() : false;
        }
        if (onGamepad) {
          if (chrome.activateFocusedMenuItem()) {
            return true;
          }
        } else if (chrome.isMenuFocused()) {
          return false;
        }
        orchestrator.onConfirmKey();
        return true;
      },
      cancel: () => {
        // Le dialogue de victoire possède `Échap` : on AVALE la touche pour qu'il ne se ferme pas.
        //
        // Sans ce garde, la phase `battle_over` (contexte `menu`) laissait `cancel` renvoyer false —
        // rien à annuler, et `open()` refuse tant qu'un `dialog` est là (décision 15) — donc le
        // routeur ne faisait pas `preventDefault()` et la fermeture NATIVE d'`Échap` emportait
        // Rejouer / Retour au menu. `showVictory` n'étant appelé qu'une fois, l'écran de résultat
        // était perdu pour de bon. Avant le plan 187, le `return true` inconditionnel masquait ça.
        if (isModalOpen()) {
          return true;
        }
        // Menu d'actions RACINE : il n'y a plus rien à annuler, donc `Échap` y ouvre le menu de
        // combat (plan 187 décision 7) — le seul endroit du flux où la touche était sans effet.
        return orchestrator.onEscape() || combatMenu.open();
      },
    },
  });
  signal.addEventListener("abort", () => unregisterInput?.(), { once: true });

  orchestrator.start();
  return orchestrator;
}

/** The sides the AI plays in this battle. */
interface ScoredAi {
  /** Plays the active Pokemon's whole turn, `false` when it is not the AI's. */
  playTurn: (activePokemonId: string) => BattleEvent[] | false;
  /** To call after every accepted action: see `AiTeamController.observe`. */
  observe: () => void;
}

/**
 * IA par score (graine déterministe) pour les places tenues par l'ordinateur (chemin placement).
 *
 * Le PROFIL vient de chaque place (plan 214) : `aiDifficulty` porté par sa `TeamSelection`. Une place
 * sans niveau — sauvegarde d'avant le plan 214, place « libre » partie en IA — prend
 * `DEFAULT_AI_DIFFICULTY` via `resolveAiDifficulty`, et c'est le SEUL repli du chemin.
 *
 * Avant le plan 214, cette fonction imposait `EASY_PROFILE` à tout le monde, en dur : `MEDIUM_PROFILE`
 * et `HARD_PROFILE` existaient depuis le plan 029 et n'étaient atteignables que par le studio sandbox.
 *
 * @param aiRootSeed graine d'IA d'une partie en ligne (plan 199). Présente, chaque place en dérive
 * la sienne dans l'**ordre croissant des places**, ce qui rend l'IA identique sur les deux pairs sans
 * qu'un seul message ne s'échange (décision #901). Absente en local, où l'horloge suffit.
 */
function wireScoredAi(
  battle: BattleSetupResult,
  aiTeams: readonly PlacementTeam[],
  allPlayerIds: readonly PlayerId[],
  aiRootSeed: number | undefined,
  options: { profile?: AiProfile; memories?: ReadonlyMap<PlayerId, AiTeamMemory> } = {},
): ScoredAi | null {
  if (aiTeams.length === 0) {
    return null;
  }
  // Toutes les places sont dérivées, pas seulement celles tenues par l'IA : dériver à la demande
  // ferait dépendre les valeurs du nombre d'IA de la partie, donc deux pairs qui n'interrogent pas
  // les mêmes places obtiendraient des graines différentes pour la même place.
  const seedBySeat =
    aiRootSeed === undefined
      ? undefined
      : deriveAiSeedsBySeat(
          allPlayerIds.map((_, index) => index + 1),
          createPrng(aiRootSeed),
        );

  const aiControllers = new Map<string, AiTeamController>();
  for (const team of aiTeams) {
    const playerId = team.playerId;
    const seat = allPlayerIds.indexOf(playerId) + 1;
    const seed = seedBySeat?.get(seat);
    /*
     * 🔴 En ligne, une graine manquante est une ERREUR, pas un cas à rattraper.
     *
     * Retomber sur l'horloge donnerait à deux pairs deux IA différentes, **sans erreur et sans
     * trace** — la divergence la plus coûteuse à diagnostiquer du multijoueur, sur le seul chemin où
     * elle est invisible en jeu. Mieux vaut ne pas démarrer.
     *
     * Cela arriverait si l'ordre des places cessait de correspondre à l'ordre de `placementTeams`,
     * dont cette ligne re-dérive la place par `indexOf`. Cet invariant court sur trois fichiers
     * (`room.ts` trie par place → le setup mappe l'index sur `PLAYER_IDS` → le placement préserve
     * l'ordre) ; il tient aujourd'hui, et c'est ce `throw` qui le dira le jour où il cassera.
     */
    if (seedBySeat !== undefined && seed === undefined) {
      throw new Error(`Partie en ligne : aucune graine d'IA dérivée pour la place ${seat}`);
    }
    aiControllers.set(
      playerId,
      new AiTeamController(
        battle.engine,
        playerId,
        options.profile ?? profileForDifficulty(resolveAiDifficulty(team.aiDifficulty)),
        seed ?? Date.now(),
        battle.moveDefinitions,
        options.memories?.get(playerId),
      ),
    );
  }
  return {
    playTurn: (activePokemonId) => {
      const pokemon = battle.state.pokemon.get(activePokemonId);
      const ai = pokemon ? aiControllers.get(pokemon.playerId) : undefined;
      return ai ? ai.playTurn() : false;
    },
    observe: () => {
      for (const ai of aiControllers.values()) {
        ai.observe();
      }
    },
  };
}

/** Build the engine from the finished placement and run the loop (team-select path). */
function startBattleLoop(
  backend: RendererBackend,
  combat: CombatScene,
  stage: GameStage,
  insets: ChromeInsetProbe,
  map: MapDefinition,
  mapUrl: string,
  setup: CombatSetup,
  result: PlacementResult,
  navigate: Navigate,
  signal: AbortSignal,
  onReplay: () => void,
  adventureLayer: AdventureBattleLayer | null,
): BattleOrchestrator {
  if (setup.adventure !== undefined) {
    adventureLayer?.beginEncounter(setup.adventure.encounter);
  }
  const inputs: BattleInputs = {
    setup,
    placementTeams: result.placementTeams,
    placements: result.placements,
    /*
     * Le seed du placement, repris tel quel : une seule source d'entropie par partie, placement
     * compris. C'est ce que cette ligne prétendait déjà être — elle en tirait en fait un SECOND, et le
     * placement, lui, n'en avait aucun.
     *
     * En ligne, le combat a sa **propre** graine, distincte de celle du placement (plan 199) : les
     * deux voyagent dans le setup, et les rabattre l'une sur l'autre ferait dépendre les jets de
     * combat du nombre de tirages consommés par le placement.
     */
    seed: setup.seeds?.battle ?? result.seed,
  };
  const battle = buildBattle(inputs, map);
  // A held-item form (Orbe Platiné, Plaques) is fixed at setup: the billboard posed during placement
  // still shows the species named by the instance id.
  for (const pokemon of battle.state.pokemon.values()) {
    if (!pokemon.id.endsWith(`-${pokemon.definitionId}`)) {
      result.handles.get(pokemon.id)?.setSpecies(pokemon.definitionId);
    }
  }
  return runResolvedBattle({
    backend,
    combat,
    stage,
    insets,
    battle,
    handles: result.handles,
    map,
    mapUrl,
    inputs,
    navigate,
    signal,
    onReplay,
    adventureLayer,
  });
}

/**
 * Wire a built real battle (fresh or resumed) into the loop and keep its resume save up to date.
 *
 * Single point on purpose: the resumed path must not become a second combat path that drifts from the
 * live one. The only thing it does differently is arrive with a history (`initialLogEvents`) and with
 * billboards spawned from engine state rather than from the placement phase.
 */
function runResolvedBattle(options: {
  backend: RendererBackend;
  combat: CombatScene;
  stage: GameStage;
  /** See `runBattle`: the single chrome-inset probe, owned by `mountContent`. */
  insets: ChromeInsetProbe;
  battle: BattleSetupResult;
  handles: ReadonlyMap<string, CombatPokemonHandle>;
  /** La carte du combat : de quoi le rejouer à neuf pour l'empreinte du code de replay (plan 250). */
  map: MapDefinition;
  mapUrl: string;
  inputs: BattleInputs;
  navigate: Navigate;
  signal: AbortSignal;
  onReplay: () => void;
  initialLogEvents?: readonly BattleEvent[];
  /**
   * Temps de jeu déjà accumulé par les montages précédents de CETTE partie (plan 197). Zéro sur une
   * partie fraîche, la valeur sauvegardée sur une reprise. Ce montage y ajoutera sa propre tranche.
   */
  resumedElapsedMs?: number;
  /**
   * Ce combat est une **reprise** (plan 202, étape 5) : le câblage réseau réclamera les actions
   * jouées pendant l'absence. Absent au démarrage normal, où les deux pairs sont au même index.
   */
  resuming?: boolean;
  /** Ce que chaque IA a vu du combat repris ; absent d'un combat neuf. */
  aiMemories?: ReadonlyMap<PlayerId, AiTeamMemory>;
  /** Présent en Aventure seulement. */
  adventureLayer?: AdventureBattleLayer | null;
}): BattleOrchestrator {
  const {
    backend,
    combat,
    stage,
    insets,
    battle,
    handles,
    map,
    mapUrl,
    inputs,
    navigate,
    signal,
    onReplay,
  } = options;
  const store = battleResumeStore();
  const isMapTrial = inputs.setup.mapTrial === true;
  /*
   * Temps de jeu cumulé (plan 197) : ce que les montages précédents ont accumulé, plus la tranche en
   * cours. Un horodatage absolu compterait le temps passé la partie fermée — « 843 min » au
   * lendemain d'une reprise.
   */
  const previousElapsedMs = options.resumedElapsedMs ?? 0;
  const mountedAt = Date.now();
  const getElapsedMs = (): number => previousElapsedMs + (Date.now() - mountedAt);
  // Le combat tel que le moteur le rejouerait : ce que la sauvegarde de reprise ET le code de replay
  // (plan 242) enregistrent, lu au moment de l'appel pour avoir le journal complet.
  const currentReplayData = (): ReplayData => {
    const { seed, actions, forfeits } = battle.engine.exportReplay();
    return {
      mapUrl,
      setup: inputs.setup,
      placementTeams: inputs.placementTeams,
      placements: inputs.placements,
      seed,
      actions,
      ...(forfeits === undefined ? {} : { forfeits }),
    };
  };
  const persist = (): void => {
    // Un combat d'Aventure ne se reprend pas depuis le menu : son résultat s'écrit dans la sauvegarde
    // de l'Aventure dès qu'il finit, et une reprise l'y appliquerait une seconde fois.
    // L'essai d'une carte non plus : son adresse meurt avec l'onglet.
    if (inputs.setup.adventure !== undefined || isMapTrial) {
      return;
    }
    store.save({ ...currentReplayData(), elapsedMs: getElapsedMs() });
  };
  // Saved before the first action too: a reload right after placement should resume the battle that was
  // just set up, not send the player back through team-select.
  persist();
  const aiTeams = inputs.placementTeams.filter((team) => team.controller === PlayerController.Ai);
  const humanPlayerIds = inputs.placementTeams
    .filter((team) => team.controller === PlayerController.Human)
    .map((team) => team.playerId);
  const allPlayerIds = inputs.placementTeams.map((team) => team.playerId);
  /*
   * 🔴 « Qui suis-je » ne dépend PAS du salon, et c'est une correction de revue.
   *
   * `localSeat` vient du setup : il dit qui est cette machine, que le salon soit vivant ou non.
   * Le faire dériver du câblage réseau confondait deux choses différentes — « partie locale » et
   * « partie en ligne dont le salon est parti » — et la seconde retombait silencieusement en
   * hot-seat sur les deux camps.
   */
  const localPlayerIds =
    inputs.setup.localSeat === undefined
      ? undefined
      : allPlayerIds.slice(inputs.setup.localSeat - 1, inputs.setup.localSeat);
  /*
   * Le bandeau d'état du réseau (plan 202, étapes 3 et 6).
   *
   * Le chrome n'existe pas encore ici — il naît dans `runBattle` —, donc on passe par une référence
   * différée plutôt que de réordonner le montage. `seat` devient un numéro de camp par l'invariant
   * qui court sur trois fichiers : `room.ts` trie par place croissante, le setup mappe l'index sur
   * `PLAYER_IDS`, le placement préserve l'ordre — la place *n* est le joueur *n*.
   */
  let publishNotice: ((notice: ConnectionNotice | null) => void) | null = null;
  const online = wireOnlineBattle(
    {
      localSeat: inputs.setup.localSeat,
      allPlayerIds,
      humanPlayerIds,
      ...(options.resuming === undefined ? {} : { resuming: options.resuming }),
    },
    {
      onNotice: (notice) => publishNotice?.(notice),
    },
  );
  const adventure = inputs.setup.adventure;
  const adventureLayer = adventure === undefined ? null : (options.adventureLayer ?? null);
  const afterBattle =
    adventure === undefined || adventureLayer === null
      ? null
      : adventureLayer.mountAfterBattle({
          host: stage.screenLayer,
          signal,
          readOutcome: () => adventureLayer.readAdventureOutcome(battle.state, adventure),
          leave: (result) => navigate("world-map", result),
        });
  if (adventure !== undefined && adventureLayer !== null) {
    // La langue a pu changer dès le placement. Inscrit avant le plateau et le journal, qui relisent ces noms.
    const renameTrainers = (): void => adventureLayer.renameFoeTrainers(battle.state, adventure);
    renameTrainers();
    const stopRenaming = onLanguageChange(renameTrainers);
    signal.addEventListener("abort", stopRenaming, { once: true });
  }
  const adventureProfile =
    adventure === undefined ? undefined : adventureLayer?.foeAiProfile(adventure);
  const ai = wireScoredAi(battle, aiTeams, allPlayerIds, inputs.setup.seeds?.ai, {
    ...(adventureProfile === undefined ? {} : { profile: adventureProfile }),
    ...(options.aiMemories === undefined ? {} : { memories: options.aiMemories }),
  });
  const orchestrator = runBattle({
    backend,
    combat,
    stage,
    insets,
    battle,
    handles,
    signal,
    onReplay,
    initialLogEvents: options.initialLogEvents,
    ...(adventure === undefined || adventureLayer === null || afterBattle === null
      ? {}
      : {
          victoryMusicId: adventureLayer.victoryMusicOf(adventure),
          beforeVictoryPanel: (showPanel) => void afterBattle.end(showPanel),
          abandonLabels: adventureLayer.abandonLabels(adventure.encounter),
          winnerIfAbandoned: () =>
            adventureLayer.readAdventureOutcome(battle.state, adventure).won
              ? PlayerId.Player1
              : PlayerId.Player2,
        }),
    ...(isMapTrial
      ? {
          exitLabelKey: "mapEditor.trial.back",
          abandonLabels: {
            entry: "mapEditor.trial.back",
            confirm: "mapEditor.trial.confirmBack",
          },
        }
      : {}),
    onExit: () => {
      if (afterBattle === null) {
        navigate(exitScreenOf(inputs.setup), undefined);
        return;
      }
      void afterBattle.leave();
    },
    ...(adventure === undefined
      ? {}
      : { onBattleEvent: adventureSceneryOf(adventure, stage, battle.state, handles, signal) }),
    wireTurnReady: (built) => {
      if (online === null) {
        return ai?.playTurn ?? null;
      }
      /*
       * Composition, et l'ordre compte : l'IA d'abord (elle tourne des DEUX côtés, décision #901,
       * donc elle joue son tour localement sans qu'un message ne s'échange), le distant ensuite.
       * Une place tenue par l'IA n'attend jamais le réseau ; une place distante n'est jamais jouée
       * localement.
       */
      return (activePokemonId) => {
        const played = ai?.playTurn(activePokemonId);
        if (played !== undefined && played !== false) {
          return played;
        }
        const actor = built.state.pokemon.get(activePokemonId);
        if (actor && online.isRemotePlayer(actor.playerId)) {
          return "pending";
        }
        return false;
      };
    },
    // A real battle always withholds enemy information (plan 176) — no player-facing opt-out.
    enemyInfoHidden: true,
    // Gelée pour toute la partie (plan 198) : la reprise repasse par ici avec le setup sauvegardé,
    // donc un combat repris retrouve le choix fait à la sélection d'équipe.
    damagePreview: inputs.setup.damagePreview,
    humanPlayerIds,
    ...(localPlayerIds === undefined ? {} : { localPlayerIds }),
    /*
     * Chronomètre de tour (plan 202, décision #946) — gouverné par `localSeat`, PAS par `online`.
     *
     * Même piège que `localPlayerIds` juste au-dessus : `online` vaut `null` sur un combat en ligne
     * REPRIS, dont le salon n'existe pas encore. Le gouverner dessus aurait éteint le chrono
     * exactement sur le chemin que le Lot B3 ajoute. `localSeat` dit « cette partie est en ligne »
     * indépendamment de la vie du salon.
     *
     * Absent hors ligne, et c'est tout le mécanisme : le solo n'a rien à désactiver.
     */
    ...(inputs.setup.localSeat === undefined
      ? {}
      : {
          turnClock: {
            durationMs: ONLINE_TURN_DURATION_MS,
            now: () => Date.now(),
            schedule: (callback: () => void, delayMs: number) => {
              const handle = setTimeout(callback, delayMs);
              return () => clearTimeout(handle);
            },
          },
        }),
    ...(online === null
      ? {}
      : {
          onLocalAction: (action, actionIndex, timedOut) => {
            if (timedOut === true) {
              // La mesure qui dira si les 60 s du chrono suffisent à un tour tactique — la revue de
              // design la réclamait sans pouvoir la faire (plan 202).
              countAction(TelemetryAction.TurnTimedOut);
            }
            online.sendAction(actionIndex, action, timedOut);
          },
          onRemoteActionRejected: (rejection) => online.onRejection(rejection),
          // Arme et désarme le chien de garde du silence (plan 202, décision #951). L'orchestrateur
          // signale l'état, le module réseau décide.
          onWaitingRemote: (playerId) => online.onWaitingRemote(playerId),
          onRemoteActionGap: (expectedIndex) => online.onRemoteActionGap(expectedIndex),
          onResign: () => online.resign(),
          /*
           * Somme de contrôle d'état (plan 203, Lot B4). Accroché à `online` et non à `localSeat`
           * comme le chronomètre : un combat REPRIS a bien une place locale mais `online` vaut
           * `null` tant que le salon n'est pas rebranché, et il n'y a alors personne avec qui
           * comparer. Même distinction qu'`onLocalAction`.
           *
           * Cadence de 1 = chaque action. Le motif n'est pas l'anti-triche (rien ne lie une
           * empreinte à l'état réellement détenu) : c'est qu'une divergence qui laisse toutes les
           * actions légales n'est attrapée par rien d'autre, donc chaque action laissée passer est
           * une action de plus construite sur un état déjà faux.
           */
          stateChecksum: {
            everyNActions: 1,
            report: (actionIndex: number, digest: string) =>
              online.reportChecksum(actionIndex, digest),
          },
        }),
    /*
     * Le bandeau d'état du réseau : le module réseau décrit (`ConnectionNotice`), l'écran traduit en
     * modèle de vue. `seat` devient un numéro de camp par l'invariant qui court sur trois fichiers
     * (`room.ts` trie par place croissante → le setup mappe l'index sur `PLAYER_IDS` → le placement
     * préserve l'ordre) : la place *n* est le joueur *n*.
     */
    onChromeReady: (chrome) => {
      publishNotice = (notice) =>
        chrome.updateConnectionNotice(
          notice === null
            ? null
            : {
                kind: notice.kind,
                playerNumber: notice.seat,
                ...(notice.graceMs === undefined ? {} : { graceMs: notice.graceMs }),
                ...(notice.missedTurns === undefined ? {} : { missedTurns: notice.missedTurns }),
                ...(notice.limit === undefined ? {} : { limit: notice.limit }),
              },
        );
    },
    onActionCommitted: () => {
      ai?.observe();
      persist();
    },
    // Un essai de carte n'a rien enregistré : il ne doit pas effacer le combat qui attend au menu.
    ...(isMapTrial
      ? {}
      : {
          onBattleClosed: () => {
            store.clear();
            // Tous les chemins de sortie passent par là : partie finie, ou joueur qui s'en va.
            releaseOnlineRoom();
          },
        }),
    getElapsedMs,
    // En ligne aussi : les abandons (volontaire, absence, divergence à 3 camps et plus) sont
    // enregistrés à leur place dans le journal et se rejouent comme dans la partie (plan 243).
    ...(isMapTrial
      ? {}
      : {
          replayExport: replayExportOf(() => {
            const live = currentReplayData();
            // Rejoué à neuf depuis ce que le code emporte, comme le fera le lecteur : les deux empreintes
            // sortent du même calcul, sur le même setup filtré.
            const data = { ...live, setup: shareableSetup(live.setup) };
            return { data, fingerprint: replayFingerprint(replayInputs(data), data, map) };
          }),
        }),
  });
  online?.attach(orchestrator, signal);
  signal.addEventListener("abort", () => releaseOnlineRoom(), { once: true });
  return orchestrator;
}

/**
 * Les gestes du bouton « Copier le code du replay » (plan 242) : copier dans le presse-papiers, ou à
 * défaut télécharger le code en fichier — le presse-papiers est refusé dans certaines iframes, et un
 * code long ne tient pas toujours dans un message.
 *
 * Lit le journal AU MOMENT du clic, pas à la construction : le dialogue de victoire s'ouvre une fois
 * le dernier coup joué, et c'est alors que le journal décrit le combat complet.
 */
function replayExportOf(currentBattle: () => SharedReplay): {
  copy: () => Promise<boolean>;
  download: () => void;
} {
  // Asynchrone de bout en bout : le rejeu de l'empreinte peut lever, et l'erreur doit finir en promesse
  // rejetée, rattrapée ci-dessous, plutôt que remonter jusqu'au clic.
  const currentCode = async (): Promise<string> => encodeReplayCode(currentBattle());
  return {
    copy: async () => {
      try {
        await navigator.clipboard.writeText(await currentCode());
        return true;
      } catch {
        return false;
      }
    },
    download: () => {
      void currentCode()
        .then((code) => {
          downloadTextFile("pokemon-tactics-replay.txt", code, "text/plain");
        })
        .catch((error: unknown) => {
          // biome-ignore lint/suspicious/noConsole: seule trace d'un code qui n'a pas pu être produit
          console.warn("[replay] code impossible à produire :", error);
        });
    },
  };
}

/** What reacts to an Aventure battle besides the Pokémon: its trainers, and the tutorial's hints. */
function adventureSceneryOf(
  adventure: AdventureCombatContext,
  stage: GameStage,
  state: BattleState,
  handles: ReadonlyMap<string, CombatPokemonHandle>,
  signal: AbortSignal,
): (event: BattleEvent) => void {
  const trainersByPlayer = new Map<string, CombatPokemonHandle[]>();
  for (const pokemon of state.pokemon.values()) {
    const handle = handles.get(pokemon.id);
    if (pokemon.isTrainer === true && handle !== undefined) {
      const camp = trainersByPlayer.get(pokemon.playerId) ?? [];
      trainersByPlayer.set(pokemon.playerId, [...camp, handle]);
    }
  }
  const reactions = trainerReactions(state, trainersByPlayer, (pokemonId) =>
    handles.get(adventure.trainerOfPokemon?.[pokemonId] ?? ""),
  );
  signal.addEventListener("abort", () => reactions.dispose(), { once: true });
  const hint = adventure.tutorial ? mountTutorialHints(stage.screenLayer, state, signal) : null;
  return (event) => {
    reactions.observe(event);
    hint?.(event);
  };
}

/**
 * Spawn one billboard per Pokémon straight from engine state, for the two paths that have no placement
 * phase to walk (the sandbox studio and a resumed battle). Poses each mon where the engine says it
 * stands right now — mid-battle positions and K.O.s included; the initial `syncBoard` lays a fainted
 * one down, and a later revive re-shows it.
 *
 * The team number is read from the instance-id prefix, like the placement path does (`p3-` is team 3),
 * NOT from `playerId === Player1 ? 1 : 2`: formats go up to `12v1` (twelve teams of one — `formatKey`
 * is `{teamCount}v{maxPokemonPerTeam}`), and the number drives the team colour and the X-ray
 * silhouette. Hard-coding two teams silently repainted players 3+ in the enemy's colour.
 */
export function spawnBillboardsFromState(
  combat: CombatScene,
  state: BattleState,
): Map<string, CombatPokemonHandle> {
  const handles = new Map<string, CombatPokemonHandle>();
  for (const pokemon of state.pokemon.values()) {
    const handle = combat.addPokemon({
      pokemonId: pokemon.definitionId,
      // Mid-battle state: a morph, a visual form or a Clonage doll already up has no event left to
      // present it.
      appearanceId: pokemon.transformState?.definitionId ?? pokemon.formId,
      substituted: hasSubstitute(pokemon),
      spawn: pokemon.position,
      team: Number(pokemon.id.match(/^p(\d+)-/)?.[1] ?? 1),
    });
    handle.setFacing(pokemon.orientation);
    handles.set(pokemon.id, handle);
  }
  return handles;
}

/**
 * Resume path (plan 181): rebuild the battle from its saved action log, spawn the billboards from the
 * resulting engine state, and hand it to the same loop as a fresh battle.
 *
 * Throws if the log cannot be replayed; the caller drops the save and falls back to the menu.
 */
function startResumedBattle(
  backend: RendererBackend,
  combat: CombatScene,
  stage: GameStage,
  insets: ChromeInsetProbe,
  map: MapDefinition,
  save: BattleResumeSave,
  navigate: Navigate,
  signal: AbortSignal,
  onReplay: () => void,
): BattleOrchestrator {
  const inputs: BattleInputs = {
    setup: save.setup,
    placementTeams: save.placementTeams,
    placements: save.placements,
    seed: save.seed,
  };
  const aiMemories = new Map(
    save.placementTeams
      .filter((team) => team.controller === PlayerController.Ai)
      .map((team) => [team.playerId, new AiTeamMemory(team.playerId)]),
  );
  const { battle, logEvents } = resumeBattle(inputs, save, map, (state, actionCount) => {
    for (const memory of aiMemories.values()) {
      memory.observe(state, actionCount);
    }
  });
  return runResolvedBattle({
    backend,
    combat,
    stage,
    insets,
    battle,
    handles: spawnBillboardsFromState(combat, battle.state),
    map,
    mapUrl: save.mapUrl,
    inputs,
    navigate,
    signal,
    onReplay,
    initialLogEvents: logEvents,
    // Reprise : on repart du temps de jeu déjà accumulé avant le rechargement.
    resumedElapsedMs: save.elapsedMs,
    aiMemories,
    // Et, en ligne, on réclame au pair resté ce qui s'est joué pendant l'absence.
    resuming: true,
  });
}

/** Les crans de vitesse d'un replay : le bouton de la barre les fait défiler. */
const REPLAY_SPEEDS: readonly number[] = [0.5, 1, 2, 4];

/** La position de départ d'un replay : ses entrées, sans le journal. */
function replayInputs(data: ReplayData): BattleInputs {
  return {
    setup: data.setup,
    placementTeams: data.placementTeams,
    placements: data.placements,
    seed: data.seed,
  };
}

/**
 * Replay path (plan 242): rebuild a finished battle at a point of its log, then play the rest through
 * the SAME animated path a live battle uses.
 *
 * The orchestrator is told every turn belongs to someone else (`"pending"`), and the log's next action
 * is handed to it as a remote action — see `replay-driver.ts`. Nothing about presentation is
 * re-implemented here, which is why a replay cannot drift from what a real battle shows.
 *
 * Going back (step back, restart, « Rejouer ») rebuilds the battle IN PLACE: the scene, the map and
 * the music stay, only the billboards and the battle chrome are rebuilt (retour de recette — the
 * full remount flashed a loading screen at every step back). Each rebuilt battle is a « segment »
 * with its own abort signal, which is what tears down everything `runBattle` hangs on it.
 *
 * Throws if the log cannot be replayed (changed data); the caller goes back to the menu.
 */
function startReplayBattle(options: {
  backend: RendererBackend;
  combat: CombatScene;
  stage: GameStage;
  insets: ChromeInsetProbe;
  map: MapDefinition;
  data: ReplayData;
  navigate: Navigate;
  signal: AbortSignal;
}): { dispose(): void } {
  const { backend, combat, stage, insets, map, data, navigate, signal } = options;
  const total = data.actions.length;
  const forfeits = data.forfeits ?? [];
  const inputs = replayInputs(data);

  let speed = 1;
  combatClock.setSlowMotion(speed);

  interface Segment {
    battle: BattleSetupResult;
    driver: ReplayDriver;
    live: BattleOrchestrator | null;
    handles: ReadonlyMap<string, CombatPokemonHandle>;
    abort: AbortController;
  }
  let segment: Segment | null = null;
  let bar: ReplayBar | null = null;

  const refreshBar = (): void => {
    if (segment === null) {
      return;
    }
    bar?.update({
      position: segment.battle.engine.actionLogLength,
      total,
      playing: segment.driver.isPlaying(),
      speed,
    });
  };

  /** Tears the current battle down, leaving the scene (map, camera) and the replay bar standing. */
  const endSegment = (): void => {
    if (segment === null) {
      return;
    }
    segment.driver.pause();
    segment.abort.abort();
    segment.live?.dispose();
    for (const handle of segment.handles.values()) {
      combat.removePokemon(handle);
    }
    combat.clearHighlights();
    combat.clearMoveEffects();
    // Le chrome du combat (panneaux, journal, menus, victoire) vit dans le `screenLayer` ; la barre
    // de replay seule y survit.
    for (const child of [...stage.screenLayer.children]) {
      if (child !== bar?.element) {
        child.remove();
      }
    }
    insets.forgetChrome();
    segment = null;
  };

  const startSegment = (startAt: number, playing: boolean): void => {
    endSegment();
    const at = Math.max(0, Math.min(startAt, total - 1));
    // Les abandons suivent seuls : `runReplay` ne rejoue que ceux dont le rang est atteint.
    const { battle, logEvents } = fastForwardBattle(
      inputs,
      { ...data, actions: data.actions.slice(0, at) },
      map,
    );
    const abort = new AbortController();
    signal.addEventListener("abort", () => abort.abort(), { once: true, signal: abort.signal });
    const current: Segment = {
      battle,
      abort,
      live: null,
      handles: spawnBillboardsFromState(combat, battle.state),
      driver: createReplayDriver({
        actions: data.actions,
        engine: battle.engine,
        deliver: (envelope) => {
          if (current.live === null) {
            /*
             * Le premier tour est annoncé PENDANT `runBattle` (l'orchestrateur démarre avant de nous
             * être rendu) : `live` n'existe pas encore. On livre au tour de microtâche suivant, quand
             * l'orchestrateur attend déjà — sans quoi la lecture s'arrêterait avant d'avoir commencé.
             */
            queueMicrotask(() => {
              if (current.live?.submitRemoteAction(envelope) === "rejected") {
                current.driver.stop();
              }
            });
            return "kept";
          }
          return current.live.submitRemoteAction(envelope);
        },
        forfeits,
        deliverForfeit: (forfeit) => {
          // Annoncé pendant `onTurnReady` : on laisse l'orchestrateur finir son tour de boucle.
          queueMicrotask(() => {
            // Le segment a pu être reconstruit entre-temps (pas en arrière, sortie).
            if (abort.signal.aborted) {
              return;
            }
            if (current.live?.applyForfeit(forfeit.playerId, forfeit.reason) !== true) {
              current.driver.stop();
            }
          });
        },
        onChange: refreshBar,
        startPlaying: playing,
      }),
    };
    segment = current;
    current.live = runBattle({
      backend,
      combat,
      stage,
      insets,
      battle,
      handles: current.handles,
      signal: abort.signal,
      // Un replay rend au Stade de Combat, où vit « Revoir un combat » (plan 251) : on en enchaîne sans
      // repasser par le menu principal.
      onExit: () => navigate("battle-mode", undefined),
      // « Rejouer » du dialogue de victoire : le même replay, depuis le début, en lecture.
      onReplay: () => startSegment(0, true),
      wireTurnReady: (built) => (activePokemonId) => {
        const playerId = built.state.pokemon.get(activePokemonId)?.playerId;
        return playerId === undefined ? "pending" : current.driver.onTurnReady(playerId);
      },
      // Un replay montre tout : le brouillard protège une décision en cours, et il n'y en a plus.
      enemyInfoHidden: false,
      damagePreview: false,
      humanPlayerIds: [],
      initialLogEvents: logEvents,
      onActionCommitted: () => {
        // Dernière action (et dernier abandon) appliqués : la victoire s'ouvre et aucun tour ne sera
        // plus annoncé au pilote. Sans cet arrêt, la barre resterait sur « Pause » pour un replay fini.
        if (
          battle.engine.actionLogLength >= total &&
          battle.engine.forfeitLogLength >= forfeits.length
        ) {
          current.driver.stop();
        } else {
          refreshBar();
        }
      },
      replayInput: {
        // Sous une modale (victoire, menu de combat) `Valider` lui appartient : on ne l'avale pas.
        togglePlay: () => {
          if (isModalOpen()) {
            return false;
          }
          current.driver.togglePlay();
          return true;
        },
        step: (delta) => {
          if (isModalOpen()) {
            return false;
          }
          if (delta === 1) {
            current.driver.stepForward();
          } else {
            stepBack();
          }
          return true;
        },
      },
    });
    refreshBar();
  };

  const stepBack = (): void => {
    startSegment(Math.max(0, (segment?.battle.engine.actionLogLength ?? 1) - 1), false);
  };

  bar = mountReplayBar(
    stage.screenLayer,
    {
      onRestart: () => startSegment(0, false),
      onStepBack: stepBack,
      onTogglePlay: () => segment?.driver.togglePlay(),
      onStepForward: () => segment?.driver.stepForward(),
      onCycleSpeed: (delta) => {
        const count = REPLAY_SPEEDS.length;
        speed = REPLAY_SPEEDS[(REPLAY_SPEEDS.indexOf(speed) + delta + count) % count] ?? speed;
        combatClock.setSlowMotion(speed);
        refreshBar();
      },
      onQuit: () => navigate("battle-mode", undefined),
    },
    { position: 0, total, playing: true, speed },
  );
  startSegment(0, true);

  return {
    dispose: () => {
      segment?.driver.pause();
      segment?.live?.dispose();
      combatClock.setSlowMotion(1);
      bar?.dispose();
      bar = null;
    },
  };
}

export function randomSeed(): number {
  // Scénario de capture (plan 194) : `?seed=` fixe le combat pour que deux runs produisent les mêmes
  // images. Inerte hors DEV/E2E — voir `capture-seed.ts` pour la garde.
  const forced = forcedBattleSeed();
  if (forced !== null) {
    return forced;
  }
  return crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
}

/**
 * Bind the mouse/touch gestures of a freshly created scene (plan 184 étape E). Skipped when the
 * input system is absent (a boot path that never called `initInputSystem`), which leaves the scene
 * inert rather than half-wired.
 */
export function attachPointerSourceForScene(
  canvas: HTMLCanvasElement,
  scene: CombatScene,
): PointerSource | null {
  const system = getInputSystem();
  if (!system) {
    return null;
  }
  return attachPointerSource({ canvas, scene, tracker: system.tracker });
}

/** Essai TACHE-62, à comparer : `?rendu=light`, `strong`, `day`, `night`, `day-haze` ou `night-haze`. */
export function applyLensTrial(combat: CombatScene): void {
  void measureLooks(combat);
  const lens = new URLSearchParams(window.location.search).get("rendu");
  if (lens === "light" || lens === "strong") {
    combat.setLensLook(LENS_LOOKS[lens]);
  } else if (lens === "day") {
    combat.setDaylightLook(DAYLIGHT_LOOK);
  } else if (lens === "night") {
    combat.setDaylightLook(NIGHT_LOOK);
  } else if (lens === "day-haze") {
    combat.setDaylightLook(HAZY_DAY_LOOK);
  } else if (lens === "night-haze") {
    combat.setDaylightLook(HAZY_NIGHT_LOOK);
  }
}

export function createCombatScreen(navigate: Navigate, backend: RendererBackend): Screen<"combat"> {
  let stage: GameStage | null = null;
  let combat: CombatScene | null = null;
  let pointerSource: PointerSource | null = null;
  let placement: PlacementFlow | null = null;
  /** Chrome de la phase de placement (plan 189) : détruit au passage de relais à `runBattle`. */
  let placementChrome: PlacementChrome | null = null;
  let orchestrator: Pick<BattleOrchestrator, "dispose"> | null = null;
  let loading: LoadingOverlayHandle | null = null;
  /** Measures the left chrome column so the compass parks clear of it (plan 183). */
  let insetProbe: ChromeInsetProbe | null = null;
  // Recreated on every (re)mount so a "Replay" tears down the previous keyboard
  // listeners cleanly (plan 120 step 8 — disposal parity with an FSM transition).
  let abort = new AbortController();

  function teardown(): void {
    stopBattleMusic();
    abort.abort();
    loading?.cancel();
    loading = null;
    orchestrator?.dispose();
    orchestrator = null;
    placement?.dispose();
    placement = null;
    placementChrome?.dispose();
    placementChrome = null;
    pointerSource?.dispose();
    pointerSource = null;
    combat?.dispose();
    combat = null;
    insetProbe?.dispose();
    insetProbe = null;
    stage?.dispose();
    stage = null;
  }

  async function mountContent(
    host: HTMLElement,
    params: ScreenParamsById["combat"],
  ): Promise<void> {
    abort = new AbortController();
    const localAbort = abort;
    loading = showLoadingOverlay(host);
    const overlay = loading;
    const activeStage = mountGameStage(host);
    stage = activeStage;
    const setup = params.setup;
    const resume = params.resume;
    const sharedReplay = params.replay;
    const replayData = sharedReplay?.data;
    const battleSetup = setup ?? resume?.setup ?? replayData?.setup;
    const fighters = battleSetup?.teams.flatMap((team) => team.pokemonDefinitionIds) ?? [];
    startBattleMusic(battleSetup);
    // One wait for the three ways into a battle. The veil waits for the sprites as long as they take,
    // and for the sounds, asked for once the sprites are in, up to the cap of `battleAudioReady`.
    const spritesReady = preloadCombatSprites(fighters);
    const assetsReady = Promise.all([
      spritesReady,
      battleSetup &&
        battleAudioReady(
          battleSetup.musicId,
          fighters,
          spritesReady,
          battleSetup.adventure === undefined ? [] : ADVENTURE_SOUND_IDS,
        ),
    ]);
    // Awaited further down, where a failed download is handled: until then it is not a crash.
    assetsReady.catch(() => undefined);
    // A battle whose files do not come in goes back where the player chose it, which says why: the
    // Aventure map, or the menu. Under the veil, only a page reload would get the player out.
    const leaveUnloaded = (error: unknown): void => {
      if (localAbort.signal.aborted) {
        return;
      }
      // biome-ignore lint/suspicious/noConsole: seule trace de la cause — le joueur, lui, quitte le combat
      console.warn("[combat] chargement impossible, combat quitté :", error);
      teardown();
      navigate(setup?.adventure === undefined ? exitScreenOf(setup) : "world-map", {
        loadFailure: loadFailureOf(error),
      });
    };
    // A resumed battle carries the map it was played on; `params.mapUrl` and `resume.mapUrl` agree
    // today, but the saved one is the authority — the engine is rebuilt from it. Same for a replay.
    const mapUrl = replayData?.mapUrl ?? resume?.mapUrl ?? params.mapUrl;
    const demo = setup || resume || replayData ? [] : DEMO_POKEMON;
    // The demo board spawns its billboards with the scene: Kanto must be in memory first.
    await preloadCombatSprites(demo.map((entry) => entry.pokemonId));
    if (localAbort.signal.aborted) {
      overlay.cancel();
      return;
    }
    insetProbe?.dispose();
    insetProbe = createChromeInsetProbe(activeStage.stage);
    const probe = insetProbe;
    const activeCombat = backend.createCombatScene({
      canvas: activeStage.canvas,
      mapUrl,
      pokemon: demo,
      timelineFirstCell: () => probe.firstCell(),
    });
    activeCombat.setDaylightLook(battleSetup?.moment === "night" ? HAZY_NIGHT_LOOK : HAZY_DAY_LOOK);
    applyLensTrial(activeCombat);
    combat = activeCombat;
    // Mouse and touch gestures live in the app's input layer, next to the keyboard and the gamepad
    // (plan 184 étape E): the scene keeps picking, projection and the camera, not the rules.
    pointerSource?.dispose();
    pointerSource = attachPointerSourceForScene(activeStage.canvas, activeCombat);
    overlay.setProgress(0.2);

    if (sharedReplay && replayData) {
      // Même discipline que la reprise : tout ce qui peut échouer est dans le try, un échec rend au
      // Stade de Combat (où vit « Revoir un combat », plan 251) au lieu de laisser le joueur sous un
      // voile de chargement.
      const backToBattleStadium = (replayFailure: ReplayFailure, error: unknown): void => {
        // biome-ignore lint/suspicious/noConsole: seule trace de la cause — le joueur retombe au Stade de Combat
        console.warn("[replay] lecture impossible, retour au Stade de Combat :", error);
        overlay.cancel();
        navigate("battle-mode", { replayFailure });
      };
      try {
        const [loaded] = await Promise.all([loadTiledMap(mapUrl), activeCombat.ready]);
        if (localAbort.signal.aborted) {
          overlay.cancel();
          return;
        }
        /*
         * Le journal entier, une fois, sans rendu (plan 246) : le moteur est déterministe, donc s'il
         * passe ici la lecture animée passera aussi. Sans ce contrôle, une action refusée arrêtait la
         * lecture en plein combat sans rien dire.
         */
        let fingerprint: string;
        try {
          fingerprint = replayFingerprint(replayInputs(replayData), replayData, loaded.map);
        } catch (error) {
          backToBattleStadium(ReplayFailure.Rejected, error);
          return;
        }
        // Toutes les actions passent, mais le combat ne se déroule plus pareil (plan 250).
        if (fingerprint !== sharedReplay.fingerprint) {
          backToBattleStadium(ReplayFailure.Diverged, new Error("replay fingerprint mismatch"));
          return;
        }
        overlay.setProgress(0.6);
        await assetsReady;
        if (localAbort.signal.aborted) {
          overlay.cancel();
          return;
        }
        orchestrator = startReplayBattle({
          backend,
          combat: activeCombat,
          stage: activeStage,
          insets: probe,
          map: loaded.map,
          data: replayData,
          navigate,
          signal: abort.signal,
        });
      } catch (error) {
        backToBattleStadium(
          loadFailureOf(error) === LoadFailure.Outdated
            ? ReplayFailure.Outdated
            : ReplayFailure.LoadFailed,
          error,
        );
        return;
      }
      overlay.setProgress(1);
      await overlay.finish();
      return;
    }
    if (resume) {
      // A download that dies on a flaky mobile network — the very situation this feature serves — says
      // nothing against the save: it is kept for the next try.
      let loaded: Awaited<ReturnType<typeof loadTiledMap>>;
      try {
        [loaded] = await Promise.all([loadTiledMap(mapUrl), activeCombat.ready]);
        overlay.setProgress(0.6);
        // Only the sprite atlases and the sounds have to be warm before the billboards appear, exactly
        // as on the placement path — the battle itself already has its position.
        await assetsReady;
      } catch (error) {
        leaveUnloaded(error);
        return;
      }
      if (localAbort.signal.aborted) {
        overlay.cancel();
        return;
      }
      try {
        orchestrator = startResumedBattle(
          backend,
          activeCombat,
          activeStage,
          probe,
          loaded.map,
          resume,
          navigate,
          abort.signal,
          // "Replay" from a resumed battle restarts its setup from the top — same placement→battle flow
          // as a fresh battle, minus the stale log.
          () => {
            teardown();
            void mountContent(host, {
              mapUrl: resume.mapUrl,
              setup: setupForReplay(resume.setup),
            });
          },
        );
      } catch (error) {
        // Nothing restorable: a log the engine rejects (changed data), or a battle that turned out to
        // be already won. Drop the save and go back to the menu rather than leave the player in a
        // half-built battle or under an endless loading veil.
        // biome-ignore lint/suspicious/noConsole: diagnostic-only — a replay that fails is silent to the player (they land on the menu), and this is the only trace of why
        console.warn("[resume] battle replay failed, dropping the save:", error);
        battleResumeStore().clear();
        overlay.cancel();
        navigate("main-menu", undefined);
        return;
      }
      overlay.setProgress(1);
      await overlay.finish();
      return;
    }
    if (!setup) {
      mountDemoContent(activeCombat);
      await activeCombat.whenReady();
      if (localAbort.signal.aborted) {
        overlay.cancel();
        return;
      }
      overlay.setProgress(1);
      await overlay.finish();
      return;
    }
    // Placement is interactive, so the overlay fades once the map is paintable (not after the
    // player finishes placing) — but first warm the team sprite atlases so placed Pokémon appear
    // textured with no white-plane flash.
    let adventureLayer: AdventureBattleLayer | null = null;
    try {
      await activeCombat.ready;
      overlay.setProgress(0.6);
      if (setup.adventure !== undefined) {
        // Sans lui, le résultat ne s'écrirait pas.
        adventureLayer = await import("../adventure/story/after-battle-layer.js");
      }
      // The battle's sound loads behind the veil too (plan 240): heard late, it reads as a bug.
      await assetsReady;
    } catch (error) {
      leaveUnloaded(error);
      return;
    }
    if (localAbort.signal.aborted) {
      overlay.cancel();
      return;
    }
    overlay.setProgress(1);
    await overlay.finish();
    if (params.nextGame !== undefined) {
      void warmNextGame(fighters, params.nextGame);
    }
    // "Replay" re-runs the whole placement→battle flow with the same config — an
    // internal re-mount, NOT an FSM navigation (plan 120 victory contract).
    const replay = (): void => {
      teardown();
      void mountContent(host, {
        ...params,
        ...(params.setup === undefined ? {} : { setup: setupForReplay(params.setup) }),
      });
    };
    /*
     * Monté AVANT le placement, détruit dès que le combat prend la main (plan 189).
     *
     * « Quitter » rend la main au menu principal sans rien purger : aucune sauvegarde n'existe encore,
     * le combat n'a pas commencé. « Recommencer » repasse par `replay`, donc par cette même phase.
     */
    placementChrome = mountPlacementChrome({
      stage: activeStage,
      // Même garde qu'en combat, et elle vaut dès le placement : en ligne les deux camps posent
      // leurs Pokemon, donc `replay` y remonterait le setup en local sous le salon vivant.
      ...(setup.localSeat === undefined && setup.adventure === undefined
        ? { onRestart: replay }
        : {}),
      onQuit: () => {
        teardown();
        // En Aventure, rien ne s'est encore joué : retour sur la carte, sans résultat à appliquer.
        if (setup.adventure === undefined) {
          navigate(exitScreenOf(setup), undefined);
        } else {
          navigate("world-map", undefined);
        }
      },
      // Chronométré seulement en ligne ET en placement à la main : le placement automatique ne dure
      // pas, et hors ligne personne n'attend personne.
      showClock: setup.localSeat !== undefined && !setup.autoPlacement,
      // Une bascule de langue réécrit le roster sous la modale : « Terminer » et « Auto » sont
      // remplacés, et un joueur au clavier ou au pad qui en avait un en main doit l'y retrouver
      // (plan 221).
      onFocusOrphaned: (lost) => {
        if (lost.dataset.testid !== undefined) {
          placementFlow?.focusAction(lost.dataset.testid);
        }
      },
    });
    let placementFlow: PlacementFlow | undefined;
    try {
      placementFlow = await mountPlacement(
        activeCombat,
        activeStage,
        params.mapUrl,
        setup,
        (result, map) => {
          // Passage de relais : jamais deux menus vivants, sinon deux registrations se disputeraient
          // `Start` et le joueur en ouvrirait un au hasard.
          placementChrome?.dispose();
          placementChrome = null;
          orchestrator = startBattleLoop(
            backend,
            activeCombat,
            activeStage,
            probe,
            map,
            params.mapUrl,
            setup,
            result,
            navigate,
            abort.signal,
            replay,
            adventureLayer,
          );
        },
        // Le flux route `Start` et `Échap` vers le menu que le chrome ci-dessus possède. Lu à l'appel et
        // non capturé : `placementChrome` est remis à null au passage de relais, et l'ouverture doit
        // cesser avec lui plutôt que de rouvrir un menu détruit.
        () => placementChrome?.open() ?? false,
        // Même lecture différée, et pour la même raison : le chrome meurt au passage de relais, et
        // le compteur doit cesser avec lui plutôt que d'écrire dans une bannière détruite.
        (view) => placementChrome?.updateClock(view),
      );
    } catch (error) {
      /*
       * 🔴 Un échec VISIBLE, jamais un rejet muet (revue de code, 2026-09-15).
       *
       * `onlinePlacementFor` et `resolveLocalPlayerId` jettent plutôt que de dégrader — c'est le bon
       * geste, un repli silencieux rejouerait le défaut que le plan 211 répare. Mais le rejet
       * remontait jusqu'à `ScreenManager`, qui l'avale et laisse son écran courant à `null` : toute
       * navigation suivante devenait illégale, donc « Quitter » ne faisait plus rien et le joueur
       * n'avait que le rechargement de page pour sortir.
       *
       * Le chemin réel n'est pas théorique : verrouiller son téléphone pendant le voile de
       * chargement déclenche `pagehide`, donc `releaseOnlineRoom()`, donc un salon absent au moment
       * où le placement se monte.
       */
      // biome-ignore lint/suspicious/noConsole: seule trace de la cause — le joueur, lui, retourne au menu
      console.warn("[placement] montage impossible, combat quitté :", error);
      teardown();
      // En Aventure, le placement va chercher la carte du combat : même issue qu'un autre fichier absent.
      if (setup.adventure === undefined) {
        navigate(exitScreenOf(setup), undefined);
      } else {
        navigate("world-map", { loadFailure: loadFailureOf(error) });
      }
      return;
    }
    /*
     * ⚠️ Le seul `await` de cette fonction qui n'avait pas sa garde, et le seul dont la fenêtre soit
     * devenue ATTEIGNABLE avec ce plan (signalé en revue de code, 2026-08-26).
     *
     * Le voile de chargement est déjà retiré quand `mountPlacement` part chercher la carte, et le
     * chrome du placement — donc « Quitter » et « Recommencer » — est à l'écran pendant ce fetch. Sans
     * cette garde, quitter là déclenchait `teardown()` puis laissait la promesse résoudre par-dessus :
     * un flux de placement monté sur une scène déjà disposée, avec sa registration d'entrée jamais
     * dépilée.
     */
    if (localAbort.signal.aborted) {
      placementFlow.dispose();
      return;
    }
    placement = placementFlow;
  }

  return {
    mount(host, params) {
      return mountContent(host, params);
    },
    dispose() {
      teardown();
    },
  };
}
