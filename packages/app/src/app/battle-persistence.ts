/*
 * Persists a battle in progress so a reload can resume it (plan 181, lot 180-c).
 *
 * Why this exists: on a phone the browser discards the tab under memory pressure. Lot 180-b made the
 * MENU survive that; a battle — the long session, the one worth saving — still died. No web API
 * prevents the discard, so the answer is to survive it.
 *
 * What is stored, and what deliberately is NOT: the battle's INPUTS only — the map, the teams, the
 * resolved placements, the RNG seed, and the ordered list of validated actions. Never derived state
 * (HP, positions, Charge Time gauges, revealed items…). Replaying the action log on a freshly built
 * engine reproduces all of it exactly, because it is the very code that produced it the first time.
 * A hand-written state serialiser would instead have to enumerate every field of `PokemonInstance`
 * and every engine-private counter, and would silently rot the day one is added.
 *
 * That choice also decides the multiplayer story (Phase 7): an authoritative server holds the same
 * seed + action log, and a client that lost its connection resumes through this very path with the
 * log fetched from the server instead of from here. Hence the port shape below — swapping the store
 * must not touch the combat screen.
 */

import type { Action, PlacementEntry, PlacementTeam, ReplayForfeit } from "@pokemon-tactic/core";
import { isReplayData } from "./replay-code";
import type { CombatSetup } from "./screens";
import { readStored } from "./unreadable-copies";

const STORAGE_KEY = "pt-battle-resume";

/**
 * Bumped whenever the shape below changes in a way an older entry cannot satisfy. A save from another
 * schema is dropped, never migrated: a battle is cheap to lose, a wrongly restored one is not.
 */
const SAVE_VERSION = 2;

export interface BattleResumeSave {
  version: number;
  /**
   * `__APP_VERSION__` at save time. A game update can change a move's power or a formula, which would
   * make the replay diverge from what the player actually played — silently. Different build → drop.
   */
  buildVersion: string;
  mapUrl: string;
  setup: CombatSetup;
  placementTeams: PlacementTeam[];
  placements: PlacementEntry[];
  seed: number;
  actions: Action[];
  /** Les camps partis en cours de route, à leur place dans le journal (plan 243). */
  forfeits?: ReplayForfeit[];
  /**
   * Temps de jeu **cumulé** au moment de l'écriture, pour la durée du récapitulatif de victoire
   * (plan 197).
   *
   * Un temps cumulé et non un horodatage de départ : une partie commencée le soir et reprise le
   * lendemain doit afficher les minutes jouées, pas les heures écoulées. Chaque montage repart de
   * cette valeur et y ajoute sa propre tranche.
   *
   * Facultatif parce que le type le permet sans coût, pas pour compatibilité ascendante : le
   * contrôle de `buildVersion` ci-dessus jette déjà toute sauvegarde d'un autre build.
   */
  elapsedMs?: number;
}

/**
 * Storage port. The combat screen depends on this, not on `localStorage`, so the multiplayer
 * implementation (log fetched from an authoritative server) drops in without touching the screen.
 *
 * Note there is no time-based expiry, unlike `screen-persistence` (1 h). A battle in progress is a
 * commitment, not a screen left behind: it disappears when it ends, when the player walks back to the
 * menu, or when it can no longer be trusted (schema/build mismatch, replay failure) — never merely
 * because time passed.
 */
/**
 * La sauvegarde vient-elle d'une partie EN LIGNE ? (plan 201, décision D4)
 *
 * 🔴 Une telle sauvegarde **ne se reprend pas seul**, et il faut le dire quelque part : les places
 * distantes sont rabattues sur `human` dans le setup, donc la reprise ordinaire rendrait la main sur
 * **les deux camps** — un hot-seat déguisé où l'on jouerait aussi son adversaire.
 *
 * Elle est pourtant **conservée**, et ce n'est pas une hésitation : c'est le journal sur lequel le
 * Lot B3 reconnectera, comme l'en-tête de ce fichier l'avait prévu. On refuse l'offre de reprise,
 * pas la sauvegarde.
 */
export function isOnlineSave(save: BattleResumeSave): boolean {
  return save.setup.localSeat !== undefined;
}

/**
 * Une sauvegarde en ligne qu'on peut réellement **reprendre** (plan 202, étape 5).
 *
 * Plus exigeant qu'`isOnlineSave` : reprendre demande de rappeler le salon, donc il faut le code
 * **et** la place. Une sauvegarde en ligne d'avant le Lot B3 n'a pas de code — elle ne peut être que
 * jetée, ce que le contrôle de `SAVE_VERSION` fait déjà, mais le dire ici évite de promettre une
 * reprise impossible si un autre chemin l'oublie.
 */
export function isResumableOnlineSave(
  save: BattleResumeSave,
): save is BattleResumeSave & { setup: { localSeat: number; roomCode: string } } {
  return save.setup.localSeat !== undefined && save.setup.roomCode !== undefined;
}

export interface BattleResumeStore {
  load(): BattleResumeSave | null;
  save(entry: Omit<BattleResumeSave, "version" | "buildVersion">): void;
  clear(): void;
  /**
   * Y avait-il un combat que ce build ne sait pas reprendre ? Il est alors retiré : l'appelant le dit
   * au joueur, une seule fois.
   */
  takeLost(): boolean;
}

/** Narrows arbitrary stored text to a save this build can actually replay. */
function isValidSave(parsed: unknown, buildVersion: string): parsed is BattleResumeSave {
  if (typeof parsed !== "object" || parsed === null) {
    return false;
  }
  const entry = parsed as Record<string, unknown>;
  return (
    entry.version === SAVE_VERSION && entry.buildVersion === buildVersion && isReplayData(entry)
  );
}

export function createBattleResumeStore(buildVersion: string): BattleResumeStore {
  const store: BattleResumeStore = {
    load() {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) {
          return null;
        }
        const parsed: unknown = JSON.parse(stored);
        if (!isValidSave(parsed, buildVersion)) {
          return null;
        }
        /*
         * Un temps cumulé non numérique (stockage trafiqué ou corrompu) est NEUTRALISÉ, pas fatal :
         * il donnerait une durée `NaN` à l'écran de fin, alors que jeter la sauvegarde coûterait la
         * partie entière. Le principe est celui du commentaire du port ci-dessus — une partie est
         * précieuse, un champ d'affichage ne l'est pas.
         */
        if (typeof parsed.elapsedMs !== "number" || !Number.isFinite(parsed.elapsedMs)) {
          const { elapsedMs: _discarded, ...withoutElapsedMs } = parsed;
          return withoutElapsedMs;
        }
        return parsed;
      } catch {
        // Corrupt JSON, or storage blocked (private mode). Treated as "no save".
        return null;
      }
    },
    save(entry) {
      try {
        const full: BattleResumeSave = { ...entry, version: SAVE_VERSION, buildVersion };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(full));
      } catch {
        // Quota exceeded or storage blocked. Losing the resume point is harmless — the battle in
        // front of the player is unaffected, so this must never surface as an error.
      }
    },
    clear() {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Same reasoning as `save`.
      }
    },
    takeLost() {
      const isLost = readStored(STORAGE_KEY) !== null && store.load() === null;
      if (isLost) {
        store.clear();
      }
      return isLost;
    },
  };
  return store;
}

let sharedStore: BattleResumeStore | null = null;

/**
 * The app-wide store, stamped with the running build.
 *
 * Resolved on first call rather than at import time: `__APP_VERSION__` is a Vite `define`, absent
 * under Vitest, so a module-level constant would make this file unimportable from a test.
 */
export function battleResumeStore(): BattleResumeStore {
  sharedStore ??= createBattleResumeStore(__APP_VERSION__);
  return sharedStore;
}
