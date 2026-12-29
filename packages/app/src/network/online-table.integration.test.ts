import { BattleEventType } from "@pokemon-tactic/core";
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from "vitest";
import { type OnlinePlayer, OnlineTable } from "../testing/online-table";

/** Enough for the longest battle of these seeds, one turn in two played by a slow hand. */
const BATTLE_MS = 60 * 60_000;
const STEP_MS = 5_000;
/** No two screens show a turn at the same pace, and no two players think as long. */
const SHOW_MS = [0, 200, 900, 50, 1_500, 400];

async function openTable(seed: number, camps: number, humans = camps): Promise<OnlineTable> {
  let table: OnlineTable | null = null;
  void OnlineTable.open({
    seed,
    camps,
    humans: Array.from({ length: humans }, (_, index) => index + 1),
    paceOf: (seat) => ({ showMs: SHOW_MS[(seat + seed) % SHOW_MS.length] ?? 0, thinkMs: 4_000 }),
  }).then((opened) => {
    table = opened;
  });
  await vi.advanceTimersByTimeAsync(STEP_MS);
  if (table === null) {
    throw new Error("the battle never started");
  }
  return table;
}

const isOver = (player: OnlinePlayer): boolean =>
  player.winnerId !== undefined || player.wasInterrupted;

/** A test that ran out of time goes on in the background: it must leave the clock of the next one alone. */
let testsDone = 0;

async function playToTheEnd(players: readonly OnlinePlayer[]): Promise<void> {
  const own = testsDone;
  for (let elapsed = 0; elapsed < BATTLE_MS && !players.every(isOver); elapsed += STEP_MS) {
    if (testsDone !== own) {
      throw new Error("this test is over: it ran out of time");
    }
    await vi.advanceTimersByTimeAsync(STEP_MS);
  }
}

/** Everyone saw the same battle, state by state, up to one same winner. */
function expectSameBattle(players: readonly OnlinePlayer[]): void {
  expect(players.map(({ wasInterrupted }) => wasInterrupted)).toEqual(players.map(() => false));
  expect(OnlineTable.firstDisagreementOf(players)).toBeNull();
  const [first] = players;
  expect(first?.winnerId).not.toBeUndefined();
  expect(players.map(({ winnerId }) => winnerId)).toEqual(players.map(() => first?.winnerId));
}

const forfeitsSeenBy = ({ told }: OnlinePlayer): string[] =>
  told.flatMap((event) => (event.type === BattleEventType.PlayerForfeited ? [event.playerId] : []));

function playerAt(table: OnlineTable, seat: number): OnlinePlayer {
  const player = table.players.get(seat);
  if (player === undefined) {
    throw new Error(`nobody at seat ${seat}`);
  }
  return player;
}

/** Every refused action is told there. */
let warnings: MockInstance<typeof console.warn>;

beforeEach(() => {
  vi.useFakeTimers();
  warnings = vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  testsDone++;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("an online battle of three camps and more", () => {
  it.each([
    [3, 3, 3],
    [4, 2, 1],
    [6, 3, 1],
  ])("is the same on every screen (%i camps, %i players)", async (camps, humans, seed) => {
    const table = await openTable(seed, camps, humans);
    const players = [...table.players.values()];

    await playToTheEnd(players);

    expectSameBattle(players);
  });

  it.each([24, 27, 28])("goes on with a player who reloaded its page (seed %i)", async (seed) => {
    const table = await openTable(seed, 4);
    await vi.advanceTimersByTimeAsync(30_000);
    const leaving = playerAt(table, 3);
    const saved = leaving.close();
    await vi.advanceTimersByTimeAsync(15_000);
    void table.comeBack(leaving, saved);
    await vi.advanceTimersByTimeAsync(STEP_MS);
    const players = [...table.players.values()];
    expect(players).toHaveLength(4);

    await playToTheEnd(players);

    expectSameBattle(players);
    expect(players.flatMap(forfeitsSeenBy)).toEqual([]);
    expect(warnings).not.toHaveBeenCalled();
  });

  it.each([2, 5])("stays the same for those left when a player resigns (seed %i)", async (seed) => {
    const table = await openTable(seed, 4);
    await vi.advanceTimersByTimeAsync(20_000);
    playerAt(table, 2).resign();
    const players = [...table.players.values()];
    expect(players).toHaveLength(3);

    await playToTheEnd(players);

    expectSameBattle(players);
    expect(players.map(forfeitsSeenBy)).toEqual(players.map(() => ["player-2"]));
  });

  it("goes on without a player who stopped playing, who watches the same battle", async () => {
    const table = await openTable(1, 3);
    playerAt(table, 2).isIdle = true;
    const players = [...table.players.values()];

    await playToTheEnd(players);

    expectSameBattle(players);
    expect(players.map(forfeitsSeenBy)).toEqual(players.map(() => ["player-2"]));
    expect(warnings).not.toHaveBeenCalled();
  });

  it("tells a player back from a reload who left meanwhile", async () => {
    const table = await openTable(3, 4);
    await vi.advanceTimersByTimeAsync(20_000);
    const away = playerAt(table, 3);
    const saved = away.close();
    await vi.advanceTimersByTimeAsync(1_000);
    playerAt(table, 2).resign();
    await vi.advanceTimersByTimeAsync(20_000);
    void table.comeBack(away, saved);
    await vi.advanceTimersByTimeAsync(STEP_MS);
    const players = [...table.players.values()];
    expect(players).toHaveLength(3);

    await playToTheEnd(players);

    expectSameBattle(players);
    expect(players.map(forfeitsSeenBy)).toEqual(players.map(() => ["player-2"]));
  });

  it.each([
    [1, 2],
    [2, 3],
    [3, 1],
  ])("survives a passing network cut (seed %i, seat %i)", async (seed, cutSeat) => {
    const table = await openTable(seed, 3);
    await vi.advanceTimersByTimeAsync(20_000);
    table.network.isolate(table.peerIdOf(cutSeat));
    await vi.advanceTimersByTimeAsync(9_000);
    table.network.restore(table.peerIdOf(cutSeat));
    const players = [...table.players.values()];

    await playToTheEnd(players);

    expectSameBattle(players);
    expect(players.flatMap(forfeitsSeenBy)).toEqual([]);
  });
});
