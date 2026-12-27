import { loadSprites } from "@pokemon-tactic/view-core";
import { cryId } from "../audio/cry-id";
import { fetchMusicAhead } from "../audio/music-player";
import { preloadSoundBundle } from "../audio/sound-bank";

/** The species of each team, null while it is not known: not chosen yet, or drawn at launch only. */
export type KnownTeams = readonly (readonly string[] | null)[];

/** The browser's data saver is on (`navigator.connection`, unknown to Safari and Firefox). */
function isSavingData(): boolean {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return connection?.saveData === true;
}

/**
 * Fetches a battle's files while the player still chooses the teams. The sprites of the known teams
 * go first; the sounds any battle plays follow, whatever the teams still unknown. The cries wait for
 * every team: they would slow down the sprites of a team picked last. The music comes with the sounds.
 *
 * To call each time the teams may have changed. `readTeams` is read again once the sprites are in: a
 * team chosen meanwhile has its own call under way, and the sounds are left to it.
 *
 * Nothing goes ahead for a browser asked to save data: the battle fetches what it needs, no more.
 */
export async function warmBattleFiles(readTeams: () => KnownTeams, musicId: string): Promise<void> {
  if (isSavingData()) {
    return;
  }
  const requested = readTeams().flatMap((team) => team ?? []);
  try {
    await loadSprites(requested);
  } catch {
    // Only a head start: the battle asks again, and reports a download that fails.
    return;
  }
  const teams = readTeams();
  const chosen = teams.flatMap((team) => team ?? []);
  if (chosen.some((id) => !requested.includes(id))) {
    return;
  }
  preloadSoundBundle(teams.includes(null) ? [] : chosen.map(cryId));
  fetchMusicAhead(musicId);
}
