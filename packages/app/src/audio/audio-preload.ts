import { getSettings } from "../settings";
import { MusicBus, soundReady } from "./audio-player";
import { cryId } from "./cry-id";
import { INTERFACE_SOUNDS } from "./interface-sounds";
import { preloadMusic } from "./music-player";
import {
  battleSoundsReady,
  forgetFailedSounds,
  preloadSoundBundle,
  soundBundleReady,
} from "./sound-bank";

/**
 * What the loading bars wait on for the sound (plan 240, playtest on a phone): heard late, a sound
 * fetched on demand reads as a bug. The splash bar waits for what the menus play at once — the
 * interface sounds and the menus' theme — and a battle's loading veil for its sound files and its
 * music.
 *
 * Never longer than `AUDIO_LOAD_CAP_MS`, and never a failure: on a slow network the game opens
 * without its sound rather than stay behind a bar, and the sound comes when it comes.
 */
export const AUDIO_LOAD_CAP_MS = 8000;

function settledWithinCap(loads: readonly Promise<unknown>[]): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, AUDIO_LOAD_CAP_MS);
    void Promise.allSettled(loads).then(() => {
      clearTimeout(timer);
      resolve();
    });
  });
}

/** The interface sounds and the menus' theme, ready before the first menu shows. */
export function menuAudioReady(): Promise<void> {
  return settledWithinCap([
    ...INTERFACE_SOUNDS.map(soundReady),
    preloadMusic(MusicBus.Menu, getSettings().menuMusicId),
  ]);
}

/**
 * A battle's sounds, the cries of `pokemonIds` among them, and its music (none for a setup without a
 * music choice). The sounds are asked for once `spritesReady` settles: the battle cannot open without
 * its sprites, so on a slow line the sounds must not take their share of it. What an earlier download
 * failed to bring gets its new try here. The cap runs from the call, whatever the sprites take.
 */
export function battleAudioReady(
  musicId: string | undefined,
  pokemonIds: readonly string[],
  spritesReady: Promise<unknown> = Promise.resolve(),
  /** Played by this battle and no other kind: the Adventure's. */
  extraSoundIds: readonly string[] = [],
  /** Every move its Pokémon know; absent, the sounds of all the moves are waited for. */
  moveIds?: readonly string[],
): Promise<void> {
  const soundIds = [...pokemonIds.map(cryId), ...extraSoundIds];
  const loadSounds = (): Promise<void> => {
    forgetFailedSounds();
    return moveIds === undefined
      ? soundBundleReady(soundIds)
      : battleSoundsReady(soundIds, moveIds);
  };
  const loads = [
    spritesReady.then(loadSounds, loadSounds),
    musicId === undefined ? Promise.resolve() : preloadMusic(MusicBus.Battle, musicId),
  ];
  // The sounds of every other move, for Metronome and the next battles: once the line is free.
  void Promise.allSettled(loads).then(() => preloadSoundBundle());
  return settledWithinCap(loads);
}
