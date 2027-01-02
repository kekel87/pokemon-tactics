import {
  Direction,
  type MapFormat,
  type PlacementEntry,
  PlayerId,
  type Position,
  type TeamSelection,
  WorldMapGraph,
} from "@pokemon-tactic/core";
import { loadKantoWorldMap, pocArena } from "@pokemon-tactic/data";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  type AdventureEncounter,
  applyAdventureOutcome,
  buildAdventureCombat,
  readAdventureOutcome,
} from "../adventure/campaign/adventure-combat";
import { createOwnedPokemon, newAdventureSave } from "../adventure/campaign/adventure-save";
import { assistedPlacementFor } from "../adventure/campaign/assisted-placement";
import { battleFormat } from "../adventure/campaign/close-spawn-zones";
import { placeTrainersAtRear } from "../adventure/campaign/trainer-rear-spot";
import { MockBattleResume } from "../testing/mock-battle-resume";
import { createPlacementSceneDouble, PlacementRosterDouble } from "../testing/placement-doubles";
import { buildBattle } from "./battle-resume";
import { type PlacementResult, startPlacementFlow } from "./placement-flow";

vi.mock("@pokemon-tactic/ui-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@pokemon-tactic/ui-dom")>()),
  PlacementRoster: (await import("../testing/placement-doubles")).PlacementRosterDouble,
}));

const SEED = 4242;
const HOST = { appendChild: () => undefined } as unknown as HTMLElement;
const TEAM = ["bulbasaur", "pidgey", "rattata", "pikachu", "geodude", "zubat"];
const BROCK: AdventureEncounter = {
  kind: "trainer",
  nodeId: "pewter-city",
  trainerIds: ["leader-brock"],
};
const FIVE_WILD: AdventureEncounter = {
  kind: "wild",
  nodeId: "route-1-1",
  foes: Array.from({ length: 5 }, () => ({ species: "pidgey", level: 3 })),
};

/** Le format du combat, agrandi comme le jeu l'agrandit. */
function formatOf({ formatKey, teams }: { formatKey: string; teams: TeamSelection[] }): MapFormat {
  const format = battleFormat(pocArena, formatKey, teams);
  if (format === undefined) {
    throw new Error("pocArena has no format");
  }
  return format;
}

const key = (position: Position) => `${position.x},${position.y}`;
const spotOf = (placements: readonly PlacementEntry[], pokemonId: string) =>
  placements.find((entry) => entry.pokemonId === pokemonId)?.position;

async function openPlacement(
  teamSize: number,
  encounter: AdventureEncounter,
  hitPoints: readonly number[] = [],
) {
  const graph = new WorldMapGraph(await loadKantoWorldMap());
  const save = newAdventureSave("Red");
  for (const species of TEAM.slice(0, teamSize)) {
    save.team.push(createOwnedPokemon(save, species, 12, () => 0));
  }
  for (const [index, currentHp] of hitPoints.entries()) {
    const pokemon = save.team[index];
    if (pokemon !== undefined) {
      pokemon.currentHp = currentHp;
    }
  }
  const { setup } = buildAdventureCombat(save, encounter, graph.node(encounter.nodeId), () => 0);
  const adventure = setup.adventure;
  if (adventure === undefined) {
    throw new Error("no Adventure context");
  }
  const format = formatOf(setup);
  const start = (autoPlacement: boolean) => {
    const double = createPlacementSceneDouble();
    const results: PlacementResult[] = [];
    startPlacementFlow({
      combat: double.scene,
      map: pocArena,
      format,
      teams: setup.teams,
      autoPlacement,
      assisted: assistedPlacementFor(adventure.trainerIds, format, pocArena),
      randomSeed: SEED,
      host: HOST,
      onComplete: (result) => results.push(result),
    });
    return { ...double, results };
  };
  const formerAuto = placeTrainersAtRear(
    start(true).results[0]?.placements ?? [],
    adventure.trainerIds,
    format,
    pocArena,
    (id) => (id.startsWith("p1-") ? 0 : 1),
  );
  const flow = start(setup.autoPlacement);
  const battleFrom = (result: PlacementResult) =>
    buildBattle(
      {
        setup,
        placementTeams: result.placementTeams,
        placements: result.placements,
        seed: result.seed,
      },
      pocArena,
    );
  const taken = new Set(formerAuto.map((entry) => key(entry.position)));
  const freeTiles = (format.spawnZones[0]?.positions ?? []).filter((tile) => !taken.has(key(tile)));
  return { ...flow, save, adventure, format, formerAuto, battleFrom, freeTiles };
}

type OpenedPlacement = Awaited<ReturnType<typeof openPlacement>>;

function rosterIds(): string[] {
  return PlacementRosterDouble.state?.roster.map((entry) => entry.pokemonId) ?? [];
}

function placeAll(flow: OpenedPlacement): Map<string, Position> {
  const chosen = new Map<string, Position>();
  for (const [index, id] of rosterIds().entries()) {
    const tile = flow.freeTiles[index];
    if (tile === undefined) {
      throw new Error("not enough free tiles");
    }
    expect(flow.clickTile(tile)).toBe(true);
    flow.confirmFacing(Direction.West);
    chosen.set(id, tile);
  }
  return chosen;
}

describe("startPlacementFlow in Adventure", () => {
  beforeEach(() => {
    PlacementRosterDouble.state = null;
    PlacementRosterDouble.callbacks = null;
  });

  it("waits for the player, foes and trainers already standing on their automatic spots", async () => {
    const flow = await openPlacement(3, BROCK);
    const playerIds = rosterIds();
    const standing = flow.formerAuto.filter((entry) => !playerIds.includes(entry.pokemonId));

    expect(flow.results).toHaveLength(0);
    expect(playerIds).toEqual(["p1-bulbasaur", "p1-pidgey", "p1-rattata"]);
    expect(standing.map((entry) => entry.pokemonId)).toEqual(
      expect.arrayContaining(flow.adventure.trainerIds),
    );
    expect(flow.billboards().map((entry) => entry.position)).toEqual(
      standing.map((entry) => entry.position),
    );
  });

  it("starts the battle with the chosen tiles and facings, the rest untouched", async () => {
    const flow = await openPlacement(3, BROCK);
    const chosen = placeAll(flow);
    PlacementRosterDouble.callbacks?.onFinish?.();
    const [result] = flow.results;
    if (result === undefined) {
      throw new Error("placement not finished");
    }
    const { state } = flow.battleFrom(result);

    expect(state.pokemon.size).toBe(flow.formerAuto.length);
    for (const entry of flow.formerAuto) {
      const instance = state.pokemon.get(entry.pokemonId);
      const tile = chosen.get(entry.pokemonId);
      expect(instance?.position).toEqual(tile ?? entry.position);
      expect(instance?.orientation).toBe(tile === undefined ? entry.direction : Direction.West);
    }
    expect(result.handles.size).toBe(flow.formerAuto.length);
  });

  it("gives back the former automatic placement with Auto, even after manual placements", async () => {
    const flow = await openPlacement(3, BROCK);
    flow.clickTile(flow.freeTiles[0] ?? { x: 0, y: 0 });
    flow.confirmFacing();
    flow.clickTile(flow.freeTiles[1] ?? { x: 0, y: 0 });
    PlacementRosterDouble.callbacks?.onAuto?.();

    expect(flow.results).toHaveLength(1);
    expect(flow.results[0]?.placements).toEqual(flow.formerAuto);
    expect(
      flow
        .billboards()
        .map((entry) => key(entry.position))
        .sort(),
    ).toEqual(flow.formerAuto.map((entry) => key(entry.position)).sort());
  });

  it("places a lone Pokemon, and does not start without it", async () => {
    const flow = await openPlacement(1, {
      kind: "wild",
      nodeId: "route-1-1",
      foes: [{ species: "pidgey", level: 3 }],
    });

    expect(rosterIds()).toEqual(["p1-bulbasaur"]);
    expect(PlacementRosterDouble.callbacks?.onFinish).toBeUndefined();

    const chosen = placeAll(flow);
    PlacementRosterDouble.callbacks?.onFinish?.();

    expect(spotOf(flow.results[0]?.placements ?? [], "p1-bulbasaur")).toEqual(
      chosen.get("p1-bulbasaur"),
    );
    expect(flow.results[0]?.placements).toHaveLength(flow.formerAuto.length);
  });

  it("places the whole team next to the trainer against a horde", async () => {
    const flow = await openPlacement(6, FIVE_WILD);

    expect(rosterIds()).toHaveLength(6);

    const chosen = placeAll(flow);
    PlacementRosterDouble.callbacks?.onFinish?.();
    const placements = flow.results[0]?.placements ?? [];

    expect(placements.filter((entry) => entry.pokemonId.startsWith("p1-"))).toHaveLength(7);
    for (const [id, tile] of chosen) {
      expect(spotOf(placements, id)).toEqual(tile);
    }
  });

  it("refuses the trainer's tile and any tile out of the zone", async () => {
    const flow = await openPlacement(3, BROCK);
    const trainerSpot = spotOf(flow.formerAuto, "p1-trainer-red");
    const foeSpot = flow.format.spawnZones[1]?.positions[0];

    expect(trainerSpot).toBeDefined();
    expect(flow.clickTile(trainerSpot ?? { x: 0, y: 0 })).toBe(false);
    expect(flow.clickTile(foeSpot ?? { x: 0, y: 0 })).toBe(false);
  });

  describe("with Pokemon the player did not place", () => {
    async function placeOnlyTheFirst(encounter: AdventureEncounter) {
      const flow = await openPlacement(3, encounter, [30, 7, 5]);
      flow.clickTile(flow.freeTiles[0] ?? { x: 0, y: 0 });
      flow.confirmFacing();
      flow.clickTile(flow.freeTiles[1] ?? { x: 0, y: 0 });
      PlacementRosterDouble.callbacks?.onFinish?.();
      const [result] = flow.results;
      if (result === undefined) {
        throw new Error("placement not finished");
      }
      const { state } = flow.battleFrom(result);
      const placed = state.pokemon.get("p1-bulbasaur");
      if (placed === undefined) {
        throw new Error("the placed Pokemon is not in the battle");
      }
      return { ...flow, state, placed };
    }

    it("leaves them out of the battle, and their HP as they were once the outcome is applied", async () => {
      const { save, state, placed, adventure, billboards } = await placeOnlyTheFirst(FIVE_WILD);
      placed.currentHp = 3;
      const outcome = readAdventureOutcome(state, adventure);
      applyAdventureOutcome(save, outcome);

      expect(
        [...state.pokemon.values()]
          .filter((pokemon) => pokemon.playerId === PlayerId.Player1)
          .map((pokemon) => pokemon.id),
      ).toEqual(["p1-bulbasaur", "p1-trainer-red"]);
      expect(billboards()).toHaveLength(state.pokemon.size);
      expect(outcome.fled).toBe(true);
      expect(save.team.map((pokemon) => pokemon.currentHp)).toEqual([3, 7, 5]);
    });

    it("loses the battle when the placed ones faint, the others still standing", async () => {
      const { save, state, placed, adventure } = await placeOnlyTheFirst(BROCK);
      const { money } = save;
      placed.currentHp = 0;
      const outcome = readAdventureOutcome(state, adventure);
      const lines = applyAdventureOutcome(save, outcome);

      expect(outcome).toMatchObject({ won: false, fled: false, quit: false });
      expect(lines).toContainEqual({ kind: "defeat", lost: Math.floor(money / 2) });
    });
  });
});

describe("startPlacementFlow in Combat mode", () => {
  it("offers neither Auto nor another instruction, and lets the AI answer the player's turn", () => {
    const format = formatOf(MockBattleResume.setup);
    const double = createPlacementSceneDouble();
    const results: PlacementResult[] = [];
    startPlacementFlow({
      combat: double.scene,
      map: pocArena,
      format,
      teams: MockBattleResume.setup.teams,
      autoPlacement: false,
      randomSeed: SEED,
      host: HOST,
      onComplete: (result) => results.push(result),
    });
    const tile = format.spawnZones[0]?.positions[0] ?? { x: 0, y: 0 };

    expect(PlacementRosterDouble.callbacks?.onAuto).toBeUndefined();
    expect(PlacementRosterDouble.state?.instruction).toBeUndefined();
    expect(double.billboards()).toHaveLength(0);

    double.clickTile(tile);
    double.confirmFacing();
    PlacementRosterDouble.callbacks?.onFinish?.();

    expect(results[0]?.placements.map((entry) => entry.pokemonId)).toEqual([
      "p1-pikachu",
      "p2-bulbasaur",
    ]);
    expect(spotOf(results[0]?.placements ?? [], "p1-pikachu")).toEqual(tile);
  });
});
