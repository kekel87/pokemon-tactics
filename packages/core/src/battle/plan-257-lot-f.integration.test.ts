import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { HeldItemId } from "../enums/held-item-id";
import { Nature } from "../enums/nature";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { buildItemTestEngine, MockPokemon } from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";

const FOE_POSITION = { x: 3, y: 2 };
const MAX_HP = 300;
const PINCH_HP = 80;

function player(overrides: Partial<PokemonInstance>): PokemonInstance {
  return MockPokemon.fresh(MockPokemon.base, {
    id: "player",
    playerId: PlayerId.Player1,
    position: { x: 2, y: 2 },
    orientation: Direction.East,
    derivedStats: { movement: 4, jump: 1, initiative: 100 },
    typeOverride: [PokemonType.Normal],
    ...overrides,
  });
}

function foe(overrides: Partial<PokemonInstance>): PokemonInstance {
  return MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: FOE_POSITION,
    currentHp: MAX_HP,
    maxHp: MAX_HP,
    derivedStats: { movement: 4, jump: 1, initiative: 10 },
    typeOverride: [PokemonType.Normal],
    ...overrides,
  });
}

function hit(
  playerOverrides: Partial<PokemonInstance>,
  foeOverrides: Partial<PokemonInstance>,
  moveId: string,
) {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  const { engine, state } = buildItemTestEngine([
    player({ moveIds: [moveId], ...playerOverrides }),
    foe(foeOverrides),
  ]);
  const result = engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.UseMove,
    pokemonId: "player",
    moveId,
    targetPosition: FOE_POSITION,
  });
  expect(result.success).toBe(true);
  return { events: result.events, state };
}

function damageTo(events: BattleEvent[], targetId: string): number {
  let total = 0;
  for (const event of events) {
    if (event.type === BattleEventType.DamageDealt && event.targetId === targetId) {
      total += event.amount;
    }
  }
  return total;
}

function restoredAmount(events: BattleEvent[]): number {
  let total = 0;
  for (const event of events) {
    if (event.type === BattleEventType.HpRestored && event.pokemonId === "foe") {
      total += event.amount;
    }
  }
  return total;
}

function isConfused(pokemon: PokemonInstance | undefined): boolean {
  return pokemon?.volatileStatuses.some((status) => status.type === StatusType.Confused) ?? false;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Flavor berries (Figuy, Wiki, Mago, Gowav, Papaya)", () => {
  const cases = [
    { item: HeldItemId.FigyBerry, hated: Nature.Modest, neutral: Nature.Adamant },
    { item: HeldItemId.WikiBerry, hated: Nature.Adamant, neutral: Nature.Modest },
    { item: HeldItemId.MagoBerry, hated: Nature.Brave, neutral: Nature.Adamant },
    { item: HeldItemId.AguavBerry, hated: Nature.Naughty, neutral: Nature.Adamant },
    { item: HeldItemId.IapapaBerry, hated: Nature.Lonely, neutral: Nature.Adamant },
  ];

  for (const { item, hated, neutral } of cases) {
    describe(item, () => {
      it("restores a third of max HP at a quarter or less, confuses a holder whose nature lowers the stat, and is consumed", () => {
        const { events, state } = hit(
          {},
          { currentHp: PINCH_HP, heldItemId: item, nature: hated },
          "tackle",
        );

        expect(restoredAmount(events)).toBe(MAX_HP / 3);
        expect(state.pokemon.get("foe")?.heldItemId).toBeUndefined();
        expect(isConfused(state.pokemon.get("foe"))).toBe(true);
        expect(
          events.some(
            (event) =>
              event.type === BattleEventType.StatusApplied &&
              event.targetId === "foe" &&
              event.status === StatusType.Confused,
          ),
        ).toBe(true);
      });

      it("does not confuse a holder whose nature does not lower the stat", () => {
        const { events, state } = hit(
          {},
          { currentHp: PINCH_HP, heldItemId: item, nature: neutral },
          "tackle",
        );

        expect(restoredAmount(events)).toBe(MAX_HP / 3);
        expect(state.pokemon.get("foe")?.heldItemId).toBeUndefined();
        expect(isConfused(state.pokemon.get("foe"))).toBe(false);
      });

      it("does not confuse a holder with a neutral nature", () => {
        const { state } = hit(
          {},
          { currentHp: PINCH_HP, heldItemId: item, nature: Nature.Hardy },
          "tackle",
        );

        expect(isConfused(state.pokemon.get("foe"))).toBe(false);
      });

      it("stays on a holder above a quarter of max HP", () => {
        const { events, state } = hit(
          {},
          { currentHp: 200, heldItemId: item, nature: hated },
          "tackle",
        );

        expect(restoredAmount(events)).toBe(0);
        expect(state.pokemon.get("foe")?.heldItemId).toBe(item);
        expect(isConfused(state.pokemon.get("foe"))).toBe(false);
      });
    });
  }

  it("is eaten at half HP with Gloutonnerie, but not at half HP without it", () => {
    const greedy = hit(
      {},
      { currentHp: 160, heldItemId: HeldItemId.FigyBerry, abilityId: "gluttony" },
      "tackle",
    );
    vi.restoreAllMocks();
    const plain = hit({}, { currentHp: 160, heldItemId: HeldItemId.FigyBerry }, "tackle");

    expect(greedy.state.pokemon.get("foe")?.heldItemId).toBeUndefined();
    expect(restoredAmount(greedy.events)).toBe(MAX_HP / 3);
    expect(plain.state.pokemon.get("foe")?.heldItemId).toBe(HeldItemId.FigyBerry);
  });
});

describe("Baie Mepo (leppa-berry)", () => {
  // Same Speed for both mons: the gap between their CT after the turn measures what the holder paid.
  function ctGapAfter(moveId: string, heldItemId?: HeldItemId, abilityId?: string) {
    const { engine, state } = buildItemTestEngine([
      player({
        moveIds: [moveId],
        heldItemId,
        abilityId,
        derivedStats: { movement: 4, jump: 1, initiative: 10 },
      }),
      foe({}),
    ]);
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const used = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "player",
      moveId,
      targetPosition: FOE_POSITION,
    });
    expect(used.success).toBe(true);
    const events = engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.EndTurn,
      pokemonId: "player",
      direction: Direction.East,
    }).events;
    const snapshot = state.ctSnapshot ?? {};
    return {
      events,
      gap: (snapshot.player ?? 0) - (snapshot.foe ?? 0),
      held: state.pokemon.get("player")?.heldItemId,
    };
  }

  it("is eaten after a turn costing 700 CT or more, which then costs 250 CT less", () => {
    const plain = ctGapAfter("close-combat");
    vi.restoreAllMocks();
    const leppa = ctGapAfter("close-combat", HeldItemId.LeppaBerry);

    expect(leppa.gap - plain.gap).toBe(250);
    expect(leppa.held).toBeUndefined();
    expect(
      leppa.events.some(
        (event) =>
          event.type === BattleEventType.HeldItemConsumed && event.itemId === HeldItemId.LeppaBerry,
      ),
    ).toBe(true);
  });

  it("gives back twice as much to a Mûrissement holder", () => {
    const plain = ctGapAfter("close-combat", undefined, "ripen");
    expect(ctGapAfter("close-combat", HeldItemId.LeppaBerry, "ripen").gap - plain.gap).toBe(500);
  });

  it("stays held after a cheap turn", () => {
    const leppa = ctGapAfter("tackle", HeldItemId.LeppaBerry);

    expect(leppa.held).toBe(HeldItemId.LeppaBerry);
  });
});

describe("Baie Enigma (enigma-berry)", () => {
  it("restores a quarter of max HP after a super effective hit and is consumed", () => {
    const { events, state } = hit(
      {},
      { currentHp: 150, heldItemId: HeldItemId.EnigmaBerry, typeOverride: [PokemonType.Fire] },
      "water-gun",
    );

    expect(restoredAmount(events)).toBe(MAX_HP / 4);
    expect(state.pokemon.get("foe")?.heldItemId).toBeUndefined();
    expect(
      events.some(
        (event) =>
          event.type === BattleEventType.HeldItemActivated &&
          event.itemId === HeldItemId.EnigmaBerry,
      ),
    ).toBe(true);
  });

  it("stays on a holder hit by a neutral move", () => {
    const { events, state } = hit({}, { heldItemId: HeldItemId.EnigmaBerry }, "tackle");

    expect(restoredAmount(events)).toBe(0);
    expect(state.pokemon.get("foe")?.heldItemId).toBe(HeldItemId.EnigmaBerry);
  });

  it("stays on a holder hit by a resisted move", () => {
    const { state } = hit(
      {},
      { heldItemId: HeldItemId.EnigmaBerry, typeOverride: [PokemonType.Water] },
      "water-gun",
    );

    expect(state.pokemon.get("foe")?.heldItemId).toBe(HeldItemId.EnigmaBerry);
  });
});

describe("Dent Océan (deep-sea-tooth)", () => {
  it("doubles the special damage dealt by Coquiperl", () => {
    const boosted = damageTo(
      hit({ definitionId: "clamperl", heldItemId: HeldItemId.DeepSeaTooth }, {}, "ember").events,
      "foe",
    );
    vi.restoreAllMocks();
    const plain = damageTo(hit({ definitionId: "clamperl" }, {}, "ember").events, "foe");

    expect(boosted).toBeGreaterThanOrEqual(plain * 2 - 1);
    expect(boosted).toBeLessThanOrEqual(plain * 2 + 1);
  });

  it("does not boost a physical move from Coquiperl", () => {
    const withItem = damageTo(
      hit({ definitionId: "clamperl", heldItemId: HeldItemId.DeepSeaTooth }, {}, "tackle").events,
      "foe",
    );
    vi.restoreAllMocks();
    const plain = damageTo(hit({ definitionId: "clamperl" }, {}, "tackle").events, "foe");

    expect(withItem).toBe(plain);
  });

  it("does nothing on another Pokémon", () => {
    const withItem = damageTo(
      hit({ heldItemId: HeldItemId.DeepSeaTooth }, {}, "ember").events,
      "foe",
    );
    vi.restoreAllMocks();
    const plain = damageTo(hit({}, {}, "ember").events, "foe");

    expect(withItem).toBe(plain);
  });
});

describe("Écaille Océan (deep-sea-scale)", () => {
  it("halves the special damage taken by Coquiperl", () => {
    const halved = damageTo(
      hit({}, { definitionId: "clamperl", heldItemId: HeldItemId.DeepSeaScale }, "ember").events,
      "foe",
    );
    vi.restoreAllMocks();
    const plain = damageTo(hit({}, { definitionId: "clamperl" }, "ember").events, "foe");

    expect(halved).toBeGreaterThanOrEqual(Math.floor(plain / 2) - 1);
    expect(halved).toBeLessThanOrEqual(Math.ceil(plain / 2) + 1);
    expect(halved).toBeLessThan(plain);
  });

  it("does not reduce a physical move aimed at Coquiperl", () => {
    const withItem = damageTo(
      hit({}, { definitionId: "clamperl", heldItemId: HeldItemId.DeepSeaScale }, "tackle").events,
      "foe",
    );
    vi.restoreAllMocks();
    const plain = damageTo(hit({}, { definitionId: "clamperl" }, "tackle").events, "foe");

    expect(withItem).toBe(plain);
  });

  it("does nothing on another Pokémon", () => {
    const withItem = damageTo(
      hit({}, { heldItemId: HeldItemId.DeepSeaScale }, "ember").events,
      "foe",
    );
    vi.restoreAllMocks();
    const plain = damageTo(hit({}, {}, "ember").events, "foe");

    expect(withItem).toBe(plain);
  });
});

describe("Encens Mer (sea-incense)", () => {
  it("boosts the holder's Water moves by 20%", () => {
    const boosted = damageTo(
      hit({ heldItemId: HeldItemId.SeaIncense }, {}, "water-gun").events,
      "foe",
    );
    vi.restoreAllMocks();
    const plain = damageTo(hit({}, {}, "water-gun").events, "foe");

    expect(boosted).toBeGreaterThan(plain);
    expect(boosted).toBeGreaterThanOrEqual(Math.floor(plain * 1.2) - 1);
    expect(boosted).toBeLessThanOrEqual(Math.ceil(plain * 1.2) + 1);
  });

  it("does not boost a non-Water move", () => {
    const withItem = damageTo(
      hit({ heldItemId: HeldItemId.SeaIncense }, {}, "ember").events,
      "foe",
    );
    vi.restoreAllMocks();
    const plain = damageTo(hit({}, {}, "ember").events, "foe");

    expect(withItem).toBe(plain);
  });
});

describe("Rosée Âme (soul-dew)", () => {
  for (const definitionId of ["latias", "latios"]) {
    for (const moveId of ["dragon-breath", "psychic"]) {
      it(`boosts ${moveId} by 20% for ${definitionId}`, () => {
        const boosted = damageTo(
          hit({ definitionId, heldItemId: HeldItemId.SoulDew }, {}, moveId).events,
          "foe",
        );
        vi.restoreAllMocks();
        const plain = damageTo(hit({ definitionId }, {}, moveId).events, "foe");

        expect(boosted).toBeGreaterThan(plain);
        expect(boosted).toBeGreaterThanOrEqual(Math.floor(plain * 1.2) - 1);
        expect(boosted).toBeLessThanOrEqual(Math.ceil(plain * 1.2) + 1);
      });
    }
  }

  it("does not boost a Water move from Latias", () => {
    const withItem = damageTo(
      hit({ definitionId: "latias", heldItemId: HeldItemId.SoulDew }, {}, "water-gun").events,
      "foe",
    );
    vi.restoreAllMocks();
    const plain = damageTo(hit({ definitionId: "latias" }, {}, "water-gun").events, "foe");

    expect(withItem).toBe(plain);
  });

  it("does nothing on another Pokémon", () => {
    const withItem = damageTo(
      hit({ heldItemId: HeldItemId.SoulDew }, {}, "dragon-breath").events,
      "foe",
    );
    vi.restoreAllMocks();
    const plain = damageTo(hit({}, {}, "dragon-breath").events, "foe");

    expect(withItem).toBe(plain);
  });
});
