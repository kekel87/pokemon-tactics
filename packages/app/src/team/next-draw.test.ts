import { RANDOM_MUSIC_ID } from "@pokemon-tactic/network";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BATTLE_MUSIC_TRACKS } from "../audio/music-track-table";
import { MEDLEY_MUSIC_ID } from "../audio/music-tracks";

const STORAGE_KEY = "pt:next-draw-v1";
const TRACK_IDS = BATTLE_MUSIC_TRACKS.map(({ id }) => id);
const CAMPS = 3;

describe("next draw", () => {
  let store: Map<string, string>;

  /** A page freshly opened on the same browser. */
  const openPage = async (): Promise<typeof import("./next-draw")> => {
    vi.resetModules();
    return await import("./next-draw");
  };

  beforeEach(() => {
    store = new Map();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("holds the same draw until the launch, each camp with a seed of its own", async () => {
    const draw = await openPage();
    const seeds = draw.nextTeamSeeds(CAMPS);

    expect([...seeds.keys()]).toEqual([0, 1, 2]);
    expect(new Set(seeds.values()).size).toBe(CAMPS);
    expect(draw.nextTeamSeeds(CAMPS)).toEqual(seeds);
    expect(draw.nextMusicId(RANDOM_MUSIC_ID)).toBe(draw.nextMusicId(RANDOM_MUSIC_ID));
  });

  it("gives a camp the same seed whatever the number of camps", async () => {
    const draw = await openPage();

    expect(draw.nextTeamSeeds(2).get(1)).toBe(draw.nextTeamSeeds(CAMPS).get(1));
  });

  it("draws other teams once these are launched, and leaves the track alone", async () => {
    const draw = await openPage();
    const seeds = draw.nextTeamSeeds(CAMPS);
    const musicId = draw.nextMusicId(RANDOM_MUSIC_ID);

    draw.drawNextTeams();

    expect(draw.nextTeamSeeds(CAMPS)).not.toEqual(seeds);
    expect(draw.nextMusicId(RANDOM_MUSIC_ID)).toBe(musicId);
  });

  it("launches the track announced, then draws a new one", async () => {
    vi.spyOn(Math, "random").mockReturnValueOnce(0).mockReturnValueOnce(0.999);
    const draw = await openPage();
    const announced = draw.nextMusicId(RANDOM_MUSIC_ID);

    expect(draw.takeMusicId(RANDOM_MUSIC_ID)).toBe(announced);
    expect(announced).toBe(TRACK_IDS[0]);
    expect(draw.nextMusicId(RANDOM_MUSIC_ID)).toBe(TRACK_IDS.at(-1));
  });

  it.each([TRACK_IDS[3] ?? "", MEDLEY_MUSIC_ID])(
    "leaves the choice « %s » as it is, without spending the draw",
    async (choiceId) => {
      const draw = await openPage();
      const drawn = draw.nextMusicId(RANDOM_MUSIC_ID);

      expect(draw.takeMusicId(choiceId)).toBe(choiceId);
      expect(draw.nextMusicId(RANDOM_MUSIC_ID)).toBe(drawn);
    },
  );

  it("survives a reload: what was downloaded for it still serves", async () => {
    const before = await openPage();
    before.drawNextTeams();
    const seeds = before.nextTeamSeeds(CAMPS);
    const musicId = before.nextMusicId(RANDOM_MUSIC_ID);

    const after = await openPage();

    expect(after.nextTeamSeeds(CAMPS)).toEqual(seeds);
    expect(after.nextMusicId(RANDOM_MUSIC_ID)).toBe(musicId);
  });

  it.each([
    "not json",
    "null",
    JSON.stringify({ teamSeed: "7", musicId: TRACK_IDS[0] }),
    JSON.stringify({ teamSeed: 7, musicId: "retired-track" }),
  ])("draws anew over an unreadable save: %s", async (saved) => {
    store.set(STORAGE_KEY, saved);
    const draw = await openPage();

    expect(TRACK_IDS).toContain(draw.nextMusicId(RANDOM_MUSIC_ID));
    expect(store.get(STORAGE_KEY)).not.toBe(saved);
  });

  it("holds the draw for the page when the browser refuses storage", async () => {
    const refuse = (): never => {
      throw new Error("denied");
    };
    vi.stubGlobal("localStorage", { getItem: refuse, setItem: refuse });
    const draw = await openPage();
    const seeds = draw.nextTeamSeeds(CAMPS);

    expect(draw.nextTeamSeeds(CAMPS)).toEqual(seeds);
    draw.drawNextTeams();
    expect(draw.nextTeamSeeds(CAMPS)).not.toEqual(seeds);
  });
});
