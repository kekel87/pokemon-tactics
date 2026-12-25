import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageStub, type LocalStorageStub } from "../testing/local-storage-stub";
import oldTeams from "../testing/old-saves/teams-v2026.12.1.json";
import { listTeamSummaries, loadTeam, saveTeam, unreadableTeams } from "./team-storage";

const STORAGE_KEY = "pokemon-tactics:teams";
const OLD_TEXT = JSON.stringify(oldTeams);
const IDS = Object.keys(oldTeams.teams).sort();

/** Les équipes telles que la version v2026.12.1 les a rangées. */
describe("teams saved by v2026.12.1", () => {
  let stub: LocalStorageStub;

  beforeEach(() => {
    stub = createLocalStorageStub();
    vi.stubGlobal("localStorage", stub.storage);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const openAndSaveOne = (text: string) => {
    stub.entries.set(STORAGE_KEY, text);
    const ids = listTeamSummaries()
      .map(({ id }) => id)
      .sort();
    saveTeam({ id: "new", name: "Nouvelle", slots: [], createdAt: 1, updatedAt: 1 });
    return ids;
  };

  it("open and save again without changing the other teams", () => {
    expect(openAndSaveOne(OLD_TEXT)).toEqual(IDS);
    for (const [id, team] of Object.entries(oldTeams.teams)) {
      expect(loadTeam(id)).toEqual(team);
    }
    expect(unreadableTeams.list()).toEqual([]);
  });

  it.each([
    ["cut short", OLD_TEXT.slice(0, OLD_TEXT.length / 2)],
    ["from another schema", JSON.stringify({ ...oldTeams, version: 2 })],
    ["without teams", '{"version":1}'],
  ])("keep a copy before being overwritten when %s", (_label, text) => {
    expect(openAndSaveOne(text)).toEqual([]);
    expect(unreadableTeams.list()).toEqual([text]);
    expect(loadTeam("new")?.name).toBe("Nouvelle");
  });

  it("are not hidden by a damaged one, which is kept aside", () => {
    const text = JSON.stringify({
      ...oldTeams,
      teams: { ...oldTeams.teams, broken: { id: "broken", name: "Abîmée" } },
    });

    expect(openAndSaveOne(text)).toEqual(IDS);
    expect(unreadableTeams.list()).toEqual([text]);
  });
});
