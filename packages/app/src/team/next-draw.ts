import { createPrng } from "@pokemon-tactic/core";
import { deriveTeamSeedsBySeat } from "@pokemon-tactic/network";
import { readStored, writeStored } from "../app/game-storage";
import {
  findBattleTrack,
  isRandomMusicId,
  RANDOM_MUSIC_ID,
  resolveMusicId,
} from "../audio/music-tracks";

/**
 * What the next local game draws at random: the seed of its « Aléatoire » teams, and its track.
 *
 * Drawn as the previous game starts, so that its files come in during that game rather than behind
 * its own loading veil. Secret until the launch: no screen shows it. Kept across a reload, or what was
 * downloaded for it would be lost with the tab.
 *
 * Online, the draws belong to the host's `start`: nothing here is read.
 */
interface NextDraw {
  readonly teamSeed: number;
  readonly musicId: string;
}

const STORAGE_KEY = "pt:next-draw-v1";

let current: NextDraw | null = null;

function freshTeamSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
}

function storedDraw(): NextDraw | null {
  try {
    const parsed: unknown = JSON.parse(readStored(STORAGE_KEY) ?? "null");
    if (typeof parsed !== "object" || parsed === null) {
      return null;
    }
    const { teamSeed, musicId } = parsed as Record<string, unknown>;
    return typeof teamSeed === "number" &&
      Number.isInteger(teamSeed) &&
      typeof musicId === "string" &&
      findBattleTrack(musicId) !== undefined
      ? { teamSeed, musicId }
      : null;
  } catch {
    return null;
  }
}

function keep(draw: NextDraw): NextDraw {
  current = draw;
  // Refused by the browser, the draw lives as long as the page.
  writeStored(STORAGE_KEY, JSON.stringify(draw));
  return draw;
}

function nextDraw(): NextDraw {
  current ??= storedDraw();
  return current ?? keep({ teamSeed: freshTeamSeed(), musicId: resolveMusicId(RANDOM_MUSIC_ID) });
}

/** The seed of each of the `campCount` camps, by camp index. */
export function nextTeamSeeds(campCount: number): ReadonlyMap<number, number> {
  return deriveTeamSeedsBySeat([...Array(campCount).keys()], createPrng(nextDraw().teamSeed));
}

/** The teams just launched are spent: draw those of the game after. */
export function drawNextTeams(): void {
  keep({ ...nextDraw(), teamSeed: freshTeamSeed() });
}

/** The track the next game would play for this choice. */
export function nextMusicId(choiceId: string): string {
  return isRandomMusicId(choiceId) ? nextDraw().musicId : choiceId;
}

/** The track of the game starting now; « Aléatoire » is then drawn anew for the one after. */
export function takeMusicId(choiceId: string): string {
  const musicId = nextMusicId(choiceId);
  if (isRandomMusicId(choiceId)) {
    keep({ ...nextDraw(), musicId: resolveMusicId(choiceId) });
  }
  return musicId;
}
