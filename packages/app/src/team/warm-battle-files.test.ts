import { loadSprites } from "@pokemon-tactic/view-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchMusicAhead } from "../audio/music-player";
import { preloadSoundBundle } from "../audio/sound-bank";
import { type KnownTeams, warmBattleFiles } from "./warm-battle-files";

vi.hoisted(() => {
  vi.resetModules();
});

vi.mock("@pokemon-tactic/view-core", () => ({ loadSprites: vi.fn() }));
vi.mock("../audio/music-player", () => ({ fetchMusicAhead: vi.fn() }));
vi.mock("../audio/sound-bank", () => ({ preloadSoundBundle: vi.fn() }));

const MINE = ["pikachu", "garchomp"];
const THEIRS = ["gholdengo"];
const MUSIC_ID = "xy-gym";

describe("warmBattleFiles", () => {
  let teams: KnownTeams;
  let spritesIn: () => void;

  const warm = (): Promise<void> => warmBattleFiles(() => teams, MUSIC_ID);
  const musicRequests = (): unknown[] => vi.mocked(fetchMusicAhead).mock.calls;
  const soundRequests = (): unknown[] => vi.mocked(preloadSoundBundle).mock.calls;

  beforeEach(() => {
    vi.mocked(preloadSoundBundle).mockReset();
    vi.mocked(fetchMusicAhead).mockReset();
    vi.mocked(loadSprites)
      .mockReset()
      .mockImplementation(
        () =>
          new Promise((resolve) => {
            spritesIn = resolve;
          }),
      );
  });

  afterEach(() => vi.unstubAllGlobals());

  it("asks for the sounds of every team and the music once their sprites are in", async () => {
    teams = [MINE, THEIRS];
    const warming = warm();
    expect(loadSprites).toHaveBeenCalledWith([...MINE, ...THEIRS]);
    expect(soundRequests()).toEqual([]);
    expect(musicRequests()).toEqual([]);

    spritesIn();
    await warming;

    expect(soundRequests()).toEqual([[["cry:pikachu", "cry:garchomp", "cry:gholdengo"]]]);
    expect(musicRequests()).toEqual([[MUSIC_ID]]);
  });

  it("asks for the base alone against a team still unknown (random AI, online guest)", async () => {
    teams = [MINE, null];
    const warming = warm();
    spritesIn();
    await warming;

    expect(soundRequests()).toEqual([[[]]]);
  });

  it("leaves the sounds to the call of a team chosen while the sprites were downloading", async () => {
    teams = [MINE, null];
    const warming = warm();
    teams = [MINE, THEIRS];
    spritesIn();
    await warming;

    expect(soundRequests()).toEqual([]);
  });

  it("asks for nothing when the browser saves data", async () => {
    vi.stubGlobal("navigator", { connection: { saveData: true } });
    teams = [MINE, THEIRS];

    await warm();

    expect(loadSprites).not.toHaveBeenCalled();
    expect(soundRequests()).toEqual([]);
    expect(musicRequests()).toEqual([]);
  });

  it("asks for no sound when the sprites fail", async () => {
    teams = [MINE, THEIRS];
    vi.mocked(loadSprites).mockRejectedValue(new Error("offline"));

    await warm();

    expect(soundRequests()).toEqual([]);
  });
});
