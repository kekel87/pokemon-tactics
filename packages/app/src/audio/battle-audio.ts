import type { PresentationCue } from "@pokemon-tactic/render-ports";
import { MoveEffectForm, PresentationCueKind } from "@pokemon-tactic/render-ports";
import { combatClock, isInstantCombat } from "@pokemon-tactic/view-core";
import { getSettings, TurnCries } from "../settings";
import { isAudioSilent, prepareSound } from "./audio-player";
import { createCombatVoices } from "./combat-voices";
import { cryId } from "./cry-id";
import { duckMusic } from "./music-player";
import {
  effectSoundEvents,
  isSoundLoaded,
  moveSoundEvents,
  preloadSoundBundle,
  soundDurationMs,
} from "./sound-bank";

/**
 * The combat's sound (plan 238): a receiver of the presentation cues (plan 233). It plays each
 * move's timed sounds from the attack's start, a hit sound per blow, a cry on a K.O. and, by
 * setting, a cry when a Pokémon's turn begins — every cry heard whole. Local only — cues never
 * cross the network.
 *
 * The combat waits on it (`settled`): an attack's end waits for its sounds, a K.O. fall for its
 * cry, both within a ceiling — the playtest found the battle running over its own sounds.
 * A sound still on its way over the network is skipped, never waited for.
 * Instant keeps only the hit sounds: the effectiveness is the information worth hearing there.
 */

/** Tuning from the game-designer review and the playtest of plan 238. */
export const TURN_CRY_VOLUME = 0.7;
/** A vocal move with no sound of its own (Rugissement…) borrows its user's cry, a little lower. */
export const BORROWED_CRY_VOLUME = 0.7;
/**
 * The longest an attack's sounds last, from the attack's start: its end waits for them, and a sound
 * running past it fades out there — Surf's wave lasts three seconds, Hypnose's eight.
 */
export const ATTACK_SOUND_MAX_MS = 2000;
export const ATTACK_SOUND_FADE_MS = 250;
/**
 * How far the music comes down while a cry plays (plan 239) — the officials lower it for a cry and
 * for nothing else: an attack's sounds leave it alone. A turn's cry, itself quieter and heard every
 * turn, takes less than a K.O.'s.
 */
export const CRY_MUSIC_LEVEL = 0.5;
export const TURN_CRY_MUSIC_LEVEL = 0.7;
/** The longest an AI's turn waits for its Pokémon's cry before acting. */
const TURN_CRY_WAIT_MAX_MS = 2500;
/** The beat the camera gets to reach the Pokémon whose turn begins, before its cry. */
export const TURN_CRY_DELAY_MS = 350;
/** The longest a K.O. fall waits for its cry. */
export const FAINT_CRY_WAIT_MAX_MS = 2500;
/** The longest the battle waits for the cry that ends a Mega Evolution. */
export const MEGA_CRY_WAIT_MAX_MS = 2500;
/**
 * Blows landing on the same beat (an area attack's targets) are spread out a little: one blow per
 * target, not one loud smear.
 */
export const HIT_STAGGER_MS = 40;
/** At most this many copies of one hit sound at once; past two, each is quieter. */
const MAX_HIT_VOICES = 3;
export const CROWDED_HIT_VOLUME = 0.7;
const HIT_VOICE_WINDOW_MS = 120;
export const HIT_RATE_JITTER = 0.03;

const HIT_SOUND_IDS = ["hit:normal", "hit:strong", "hit:weak"] as const;

export interface HitSound {
  soundId: string;
  rate: number;
  volume: number;
}

/**
 * The sound of one blow (plan 238): the officials' three — neutral, strong (super effective or
 * critical), weak — with ×4 a little higher and ×¼ lower and quieter. An immune target hears
 * nothing: the silence is the information.
 */
export function hitSound(effectiveness: number, critical: boolean): HitSound | null {
  if (effectiveness === 0) {
    return null;
  }
  if (effectiveness >= 4) {
    return { soundId: "hit:strong", rate: 1.12, volume: 1 };
  }
  if (effectiveness > 1 || critical) {
    return { soundId: "hit:strong", rate: 1, volume: 1 };
  }
  if (effectiveness <= 0.25) {
    return { soundId: "hit:weak", rate: 0.85, volume: 0.7 };
  }
  if (effectiveness < 1) {
    return { soundId: "hit:weak", rate: 1, volume: 1 };
  }
  return { soundId: "hit:normal", rate: 1, volume: 1 };
}

/** The effects that have a sound of their own, played with the effect — our visuals, our timing. */
export const EFFECT_SOUND_KEYS: Partial<Record<MoveEffectForm, string>> = {
  [MoveEffectForm.Heal]: "heal",
  [MoveEffectForm.Drain]: "drain",
  [MoveEffectForm.Shield]: "shield",
  [MoveEffectForm.StatUp]: "stat-up",
  [MoveEffectForm.StatDown]: "stat-down",
  [MoveEffectForm.MegaGather]: "mega-gather",
  [MoveEffectForm.MegaBurst]: "mega-burst",
};

export interface BattleAudioDeps {
  /** The Pokémon and forms on the field as the battle starts: their cries load with it. */
  species: readonly string[];
  /** The species whose cry a Pokémon pushes. */
  speciesOf(pokemonId: string): string | undefined;
  /** A sound-based move (`flags.sound`): one without a sound of its own borrows the user's cry. */
  isSoundMove(moveId: string): boolean;
  /** False where a turn's cry has no place: the move workshop replays one attack. */
  turnCries: boolean;
}

export interface BattleAudio {
  onCue(cue: PresentationCue): void;
  /** Resolves once the attack's sounds or the K.O. cry in flight have played out (capped). */
  settled(): Promise<void>;
  /** The battle is gone: its sounds stop with it. */
  dispose(): void;
}

export function createBattleAudio(deps: BattleAudioDeps): BattleAudio {
  preloadSoundBundle(deps.species.map(cryId));
  for (const soundId of HIT_SOUND_IDS) {
    prepareSound(soundId);
  }
  // Every sound goes through the voices: they pause, resume and slow down with the combat clock.
  const voices = createCombatVoices();
  /** False while a sound is on its way over the network — asked for here if nothing did before. */
  const isAvailable = (soundId: string): boolean => {
    if (isSoundLoaded(soundId)) {
      return true;
    }
    preloadSoundBundle([soundId]);
    return false;
  };
  const playSound: typeof voices.play = (soundId, options) => {
    if (isAvailable(soundId)) {
      voices.play(soundId, options);
    }
  };
  /** Combat-clock time until which the combat should let the sounds in flight play. */
  let busyUntil = 0;
  /** The hold being worked out (it needs the bundle's durations). */
  let pendingHold: Promise<void> = Promise.resolve();
  let recentHits: { soundId: string; at: number }[] = [];
  /** An attack is playing: its own sounds already cover the drain it shows. */
  let attackInFlight = false;
  /** The battle is gone: a cry still scheduled must neither sound nor lower the next music. */
  let disposed = false;

  const cryOf = (pokemonId: string): string | null => {
    const species = deps.speciesOf(pokemonId);
    return species === undefined ? null : cryId(species);
  };

  const holdUntil = (at: number): void => {
    busyUntil = Math.max(busyUntil, at);
  };

  /**
   * Play a cry, the music lowered to `musicLevel` while it lasts; the combat holds for it (from
   * now, within `waitMaxMs`) when `waitMaxMs` is given.
   */
  const playCry = (
    soundId: string,
    volume: number,
    musicLevel: number,
    waitMaxMs?: number,
  ): void => {
    if (disposed || !isAvailable(soundId)) {
      return;
    }
    const startedAt = combatClock.now();
    playSound(soundId, { volume });
    const duration = soundDurationMs(soundId);
    void duration.then((durationMs) => {
      if (!disposed) {
        duckMusic(musicLevel, durationMs);
      }
    });
    if (waitMaxMs !== undefined) {
      pendingHold = duration.then((durationMs) =>
        holdUntil(startedAt + Math.min(durationMs, waitMaxMs)),
      );
    }
  };

  const playMoveSounds = (attackerId: string, moveId: string): void => {
    // The hits share the moves' file: without them, neither the moves' timings nor their sounds.
    if (!HIT_SOUND_IDS.every(isAvailable)) {
      return;
    }
    const startedAt = combatClock.now();
    pendingHold = (async () => {
      const events = await moveSoundEvents(moveId);
      if (events.length === 0) {
        const cry = cryOf(attackerId);
        if (cry !== null && deps.isSoundMove(moveId) && isAvailable(cry)) {
          playCry(cry, BORROWED_CRY_VOLUME, CRY_MUSIC_LEVEL);
          holdUntil(startedAt + Math.min(await soundDurationMs(cry), ATTACK_SOUND_MAX_MS));
        }
        return;
      }
      // Chant Flamboyant's source stays silent past the ceiling: its sounds start with the attack.
      const firstMs = Math.min(...events.map(([atMs]) => atMs));
      const leadMs = firstMs >= ATTACK_SOUND_MAX_MS ? firstMs : 0;
      let lastEndMs = 0;
      for (const [sourceMs, soundId, volume, rate] of events) {
        const atMs = sourceMs - leadMs;
        if (atMs >= ATTACK_SOUND_MAX_MS) {
          continue;
        }
        prepareSound(soundId);
        void combatClock.wait(atMs).then(() =>
          playSound(soundId, {
            volume,
            rate,
            maxDurationMs: ATTACK_SOUND_MAX_MS - atMs,
            fadeOutMs: ATTACK_SOUND_FADE_MS,
          }),
        );
        lastEndMs = Math.max(lastEndMs, atMs + (await soundDurationMs(soundId)) / rate);
      }
      holdUntil(startedAt + Math.min(lastEndMs, ATTACK_SOUND_MAX_MS));
    })();
  };

  const playEffectSounds = async (effect: string): Promise<void> => {
    for (const [atMs, soundId, volume, rate] of await effectSoundEvents(effect)) {
      void combatClock.wait(atMs).then(() => playSound(soundId, { volume, rate }));
    }
  };

  const playHit = (effectiveness: number, critical: boolean, rankOnBeat: number): void => {
    const sound = hitSound(effectiveness, critical);
    if (sound === null) {
      return;
    }
    void combatClock.wait(rankOnBeat * HIT_STAGGER_MS).then(() => {
      const now = combatClock.now();
      recentHits = recentHits.filter((hit) => now - hit.at <= HIT_VOICE_WINDOW_MS);
      const voices = recentHits.filter((hit) => hit.soundId === sound.soundId).length;
      if (voices >= MAX_HIT_VOICES) {
        return;
      }
      recentHits.push({ soundId: sound.soundId, at: now });
      const jitter = 1 + (Math.random() * 2 - 1) * HIT_RATE_JITTER;
      playSound(sound.soundId, {
        rate: sound.rate * jitter,
        volume: sound.volume * (voices >= 2 ? CROWDED_HIT_VOLUME : 1),
      });
    });
  };

  const playTurnCry = (pokemonId: string, local: boolean): void => {
    const mode = getSettings().turnCries;
    if (!deps.turnCries || mode === TurnCries.None || (mode === TurnCries.Mine && !local)) {
      return;
    }
    const cry = cryOf(pokemonId);
    if (cry === null || !isAvailable(cry)) {
      return;
    }
    // The cry comes once the camera has reached the newcomer.
    const cryAt = combatClock.now() + TURN_CRY_DELAY_MS;
    void combatClock
      .wait(TURN_CRY_DELAY_MS)
      .then(() => playCry(cry, TURN_CRY_VOLUME, TURN_CRY_MUSIC_LEVEL));
    // The player is never held back by their own Pokémon's cry; an AI's action waits for it.
    if (!local) {
      pendingHold = soundDurationMs(cry).then((durationMs) =>
        holdUntil(cryAt + Math.min(durationMs, TURN_CRY_WAIT_MAX_MS)),
      );
    }
  };

  const onCue = (cue: PresentationCue): void => {
    // Kept even while silent: a mute lifted mid-attack must not find the attack still « in flight ».
    if (cue.kind === PresentationCueKind.AttackStart) {
      attackInFlight = true;
    } else if (cue.kind === PresentationCueKind.AttackEnd) {
      attackInFlight = false;
    }
    if (isAudioSilent()) {
      return;
    }
    if (cue.kind === PresentationCueKind.Hit) {
      playHit(cue.effectiveness, cue.critical, cue.rankOnBeat);
      return;
    }
    if (isInstantCombat()) {
      return;
    }
    switch (cue.kind) {
      case PresentationCueKind.TurnStart:
        playTurnCry(cue.pokemonId, cue.local);
        break;
      case PresentationCueKind.AttackStart:
        playMoveSounds(cue.attackerId, cue.moveId);
        break;
      case PresentationCueKind.Effect: {
        const effect =
          cue.form === MoveEffectForm.Status && cue.status !== undefined
            ? `status:${cue.status}`
            : EFFECT_SOUND_KEYS[cue.form];
        if (effect !== undefined && !(attackInFlight && cue.form === MoveEffectForm.Drain)) {
          void playEffectSounds(effect);
        }
        break;
      }
      case PresentationCueKind.Ball:
        playSound(`ball:${cue.moment}`);
        break;
      case PresentationCueKind.MegaCry:
        playCry(cryId(cue.megaId), 1, CRY_MUSIC_LEVEL, MEGA_CRY_WAIT_MAX_MS);
        break;
      case PresentationCueKind.Faint: {
        const cry = cue.megaId === undefined ? cryOf(cue.pokemonId) : cryId(cue.megaId);
        if (cry !== null) {
          playCry(cry, 1, CRY_MUSIC_LEVEL, FAINT_CRY_WAIT_MAX_MS);
        }
        break;
      }
      default:
        break;
    }
  };

  const settled = async (): Promise<void> => {
    await pendingHold;
    const remainingMs = busyUntil - combatClock.now();
    if (remainingMs > 0) {
      await combatClock.wait(remainingMs);
    }
  };

  return {
    onCue,
    settled,
    dispose: () => {
      disposed = true;
      voices.dispose();
    },
  };
}
