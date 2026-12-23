import { loadData } from "@pokemon-tactic/data";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { Direction } from "../enums/direction";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonGender } from "../enums/pokemon-gender";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { buildItemTestEngine, MockPokemon } from "../testing";
import type { BattleEvent } from "../types/battle-event";
import type { PokemonInstance } from "../types/pokemon-instance";
import { computeEffectiveAccuracy } from "./accuracy-check";
import { isEffectivelyGrounded } from "./field-global-system";

const FOE_POSITION = { x: 3, y: 2 };
const MAX_HP = 300;
const PINCH_HP = 80;
const BOOST = 1.2;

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
  roll = 0.5,
) {
  vi.spyOn(Math, "random").mockReturnValue(roll);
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
  return { events: result.events, state, engine };
}

function endTurn(engine: ReturnType<typeof buildItemTestEngine>["engine"]): BattleEvent[] {
  return engine.submitAction(PlayerId.Player1, {
    kind: ActionKind.EndTurn,
    pokemonId: "player",
    direction: Direction.East,
  }).events;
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

function itemActivated(events: BattleEvent[], itemId: string): boolean {
  return events.some(
    (event) => event.type === BattleEventType.HeldItemActivated && event.itemId === itemId,
  );
}

function isInfatuated(pokemon: PokemonInstance | undefined): boolean {
  return pokemon?.volatileStatuses.some((status) => status.type === StatusType.Infatuated) ?? false;
}

/** Damage of `moveId` with `attackerOverrides` against a foe of `foeType`, with a pinned roll. */
function damageWith(
  attackerOverrides: Partial<PokemonInstance>,
  moveId: string,
  foeType: PokemonType = PokemonType.Normal,
): number {
  const { events } = hit(attackerOverrides, { typeOverride: [foeType] }, moveId);
  vi.restoreAllMocks();
  return damageTo(events, "foe");
}

function expectBoosted(boosted: number, plain: number): void {
  expect(plain).toBeGreaterThan(0);
  expect(boosted).toBeGreaterThan(plain);
  expect(boosted).toBeGreaterThanOrEqual(Math.floor(plain * BOOST) - 1);
  expect(boosted).toBeLessThanOrEqual(Math.ceil(plain * BOOST) + 1);
}

function itemHandler(itemId: string) {
  return loadData().itemRegistry.get(itemId);
}

afterEach(() => {
  vi.restoreAllMocks();
});

/** One single-target move of each type, and a foe type that takes it for a non-zero amount. */
const MOVE_BY_TYPE: Record<string, { moveId: string; foeType: PokemonType }> = {
  [PokemonType.Psychic]: { moveId: "psychic", foeType: PokemonType.Normal },
  [PokemonType.Grass]: { moveId: "vine-whip", foeType: PokemonType.Normal },
  [PokemonType.Rock]: { moveId: "rock-throw", foeType: PokemonType.Normal },
  [PokemonType.Water]: { moveId: "water-gun", foeType: PokemonType.Normal },
  [PokemonType.Flying]: { moveId: "gust", foeType: PokemonType.Normal },
  [PokemonType.Dragon]: { moveId: "dragon-breath", foeType: PokemonType.Normal },
  [PokemonType.Ghost]: { moveId: "shadow-ball", foeType: PokemonType.Psychic },
  [PokemonType.Steel]: { moveId: "metal-claw", foeType: PokemonType.Normal },
  [PokemonType.Fire]: { moveId: "ember", foeType: PokemonType.Normal },
  [PokemonType.Ice]: { moveId: "powder-snow", foeType: PokemonType.Normal },
  [PokemonType.Bug]: { moveId: "bug-bite", foeType: PokemonType.Normal },
  [PokemonType.Dark]: { moveId: "bite", foeType: PokemonType.Normal },
  [PokemonType.Fighting]: { moveId: "karate-chop", foeType: PokemonType.Normal },
  [PokemonType.Ground]: { moveId: "mud-slap", foeType: PokemonType.Normal },
  [PokemonType.Poison]: { moveId: "poison-sting", foeType: PokemonType.Normal },
  [PokemonType.Electric]: { moveId: "thunder-shock", foeType: PokemonType.Normal },
};

const TYPE_BOOST_ITEMS: { item: HeldItemId; type: PokemonType }[] = [
  { item: HeldItemId.OddIncense, type: PokemonType.Psychic },
  { item: HeldItemId.RoseIncense, type: PokemonType.Grass },
  { item: HeldItemId.RockIncense, type: PokemonType.Rock },
  { item: HeldItemId.WaveIncense, type: PokemonType.Water },
  { item: HeldItemId.SkyPlate, type: PokemonType.Flying },
  { item: HeldItemId.DracoPlate, type: PokemonType.Dragon },
  { item: HeldItemId.MindPlate, type: PokemonType.Psychic },
  { item: HeldItemId.SpookyPlate, type: PokemonType.Ghost },
  { item: HeldItemId.IronPlate, type: PokemonType.Steel },
  { item: HeldItemId.FlamePlate, type: PokemonType.Fire },
  { item: HeldItemId.IciclePlate, type: PokemonType.Ice },
  { item: HeldItemId.MeadowPlate, type: PokemonType.Grass },
  { item: HeldItemId.SplashPlate, type: PokemonType.Water },
  { item: HeldItemId.InsectPlate, type: PokemonType.Bug },
  { item: HeldItemId.DreadPlate, type: PokemonType.Dark },
  { item: HeldItemId.FistPlate, type: PokemonType.Fighting },
  { item: HeldItemId.StonePlate, type: PokemonType.Rock },
  { item: HeldItemId.EarthPlate, type: PokemonType.Ground },
  { item: HeldItemId.ToxicPlate, type: PokemonType.Poison },
  { item: HeldItemId.ZapPlate, type: PokemonType.Electric },
];

describe("Encens Bizarre (odd-incense)", () => {
  it("boosts the holder's Psychic moves by 20%", () => {
    const { moveId, foeType } = MOVE_BY_TYPE[PokemonType.Psychic] ?? {
      moveId: "psychic",
      foeType: PokemonType.Normal,
    };

    expectBoosted(
      damageWith({ heldItemId: HeldItemId.OddIncense }, moveId, foeType),
      damageWith({}, moveId, foeType),
    );
  });

  it("does not boost a move of another type", () => {
    expect(damageWith({ heldItemId: HeldItemId.OddIncense }, "ember")).toBe(
      damageWith({}, "ember"),
    );
  });
});

describe("Plaque Flamme (flame-plate)", () => {
  it("boosts the holder's Fire moves by 20%", () => {
    expectBoosted(
      damageWith({ heldItemId: HeldItemId.FlamePlate }, "ember"),
      damageWith({}, "ember"),
    );
  });

  it("does not boost a move of another type", () => {
    expect(damageWith({ heldItemId: HeldItemId.FlamePlate }, "water-gun")).toBe(
      damageWith({}, "water-gun"),
    );
  });
});

describe("Encens et Plaques : toutes les paires objet/type", () => {
  it.each(TYPE_BOOST_ITEMS)("$item boosts $type moves by 20%", ({ item, type }) => {
    const entry = MOVE_BY_TYPE[type];
    expect(entry).toBeDefined();
    if (entry === undefined) {
      return;
    }

    expectBoosted(
      damageWith({ heldItemId: item }, entry.moveId, entry.foeType),
      damageWith({}, entry.moveId, entry.foeType),
    );
  });

  it.each(TYPE_BOOST_ITEMS)("$item leaves a Normal move untouched", ({ item }) => {
    expect(damageWith({ heldItemId: item }, "tackle")).toBe(damageWith({}, "tackle"));
  });
});

describe("Orbes Adamant, Perlé et Platiné", () => {
  const cases = [
    {
      item: HeldItemId.AdamantOrb,
      holder: "dialga",
      moves: [
        { moveId: "dragon-breath", foeType: PokemonType.Normal },
        { moveId: "metal-claw", foeType: PokemonType.Normal },
      ],
      other: "ember",
    },
    {
      item: HeldItemId.LustrousOrb,
      holder: "palkia",
      moves: [
        { moveId: "dragon-breath", foeType: PokemonType.Normal },
        { moveId: "water-gun", foeType: PokemonType.Normal },
      ],
      other: "ember",
    },
    {
      item: HeldItemId.GriseousOrb,
      holder: "giratina",
      moves: [
        { moveId: "dragon-breath", foeType: PokemonType.Normal },
        { moveId: "shadow-ball", foeType: PokemonType.Psychic },
      ],
      other: "ember",
    },
  ];

  for (const { item, holder, moves, other } of cases) {
    describe(item, () => {
      for (const { moveId, foeType } of moves) {
        it(`boosts ${moveId} by 20% for ${holder}`, () => {
          expectBoosted(
            damageWith({ definitionId: holder, heldItemId: item }, moveId, foeType),
            damageWith({ definitionId: holder }, moveId, foeType),
          );
        });

        it(`does nothing on ${moveId} for another holder`, () => {
          expect(damageWith({ heldItemId: item }, moveId, foeType)).toBe(
            damageWith({}, moveId, foeType),
          );
        });
      }

      it(`does not boost an unrelated move for ${holder}`, () => {
        expect(damageWith({ definitionId: holder, heldItemId: item }, other)).toBe(
          damageWith({ definitionId: holder }, other),
        );
      });
    });
  }
});

describe("Baies Jaboca (jaboca-berry) et Pommo (rowap-berry)", () => {
  const cases = [
    { item: HeldItemId.JabocaBerry, hitMove: "tackle", otherMove: "ember" },
    { item: HeldItemId.RowapBerry, hitMove: "ember", otherMove: "tackle" },
  ];

  for (const { item, hitMove, otherMove } of cases) {
    describe(item, () => {
      it("costs the attacker 1/8 of its max HP on the matching category and is consumed", () => {
        const { events, state } = hit({}, { heldItemId: item }, hitMove);

        const attacker = state.pokemon.get("player");
        expect(attacker?.currentHp).toBe(
          (attacker?.maxHp ?? 0) - Math.floor((attacker?.maxHp ?? 0) / 8),
        );
        expect(damageTo(events, "player")).toBe(Math.floor((attacker?.maxHp ?? 0) / 8));
        expect(state.pokemon.get("foe")?.heldItemId).toBeUndefined();
        expect(itemActivated(events, item)).toBe(true);
      });

      it("does nothing on the other category", () => {
        const { events, state } = hit({}, { heldItemId: item }, otherMove);

        expect(damageTo(events, "player")).toBe(0);
        expect(state.pokemon.get("foe")?.heldItemId).toBe(item);
      });
    });
  }
});

describe("Balle Fer (iron-ball)", () => {
  it("halves the holder's Charge Time gain", () => {
    const handler = itemHandler(HeldItemId.IronBall);

    expect(handler?.onCtGainModify?.({ pokemon: player({}) })).toBe(0.5);
  });

  it("grounds a Flying holder, which a Ground move then hits", () => {
    const flying = foe({ typeOverride: [PokemonType.Flying] });
    const withBall = foe({ typeOverride: [PokemonType.Flying], heldItemId: HeldItemId.IronBall });

    const plainHit = hit({}, { typeOverride: [PokemonType.Flying] }, "mud-slap");
    vi.restoreAllMocks();
    const ballHit = hit(
      {},
      { typeOverride: [PokemonType.Flying], heldItemId: HeldItemId.IronBall },
      "mud-slap",
    );

    expect(isEffectivelyGrounded(plainHit.state, flying)).toBe(false);
    expect(isEffectivelyGrounded(ballHit.state, withBall)).toBe(true);
    expect(damageTo(plainHit.events, "foe")).toBe(0);
    expect(damageTo(ballHit.events, "foe")).toBeGreaterThan(0);
  });
});

describe("Encens Plein (full-incense) et Ralentiqueue (lagging-tail)", () => {
  it.each([HeldItemId.FullIncense, HeldItemId.LaggingTail])(
    "%s slows the holder's Charge Time gain to 80%%",
    (item) => {
      expect(itemHandler(item)?.onCtGainModify?.({ pokemon: player({}) })).toBe(0.8);
    },
  );
});

describe("Herbe Pouvoir (power-herb)", () => {
  function useSolarBeam(engine: ReturnType<typeof buildItemTestEngine>["engine"]) {
    return engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "player",
      moveId: "solar-beam",
      targetPosition: FOE_POSITION,
    });
  }

  it("fires a two-turn move on the first turn and is consumed", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = buildItemTestEngine([
      player({ moveIds: ["solar-beam"], heldItemId: HeldItemId.PowerHerb }),
      foe({}),
    ]);
    const result = useSolarBeam(engine);

    expect(result.success).toBe(true);
    expect(damageTo(result.events, "foe")).toBeGreaterThan(0);
    expect(result.events.some((event) => event.type === BattleEventType.MoveCharging)).toBe(false);
    expect(itemActivated(result.events, HeldItemId.PowerHerb)).toBe(true);
    expect(state.pokemon.get("player")?.heldItemId).toBeUndefined();
    expect(state.pokemon.get("player")?.chargingMove).toBeUndefined();
  });

  it("is known to the screen before the move is played", () => {
    const isWindingUp = (heldItemId?: HeldItemId): boolean => {
      const { engine, state } = buildItemTestEngine([
        player({ moveIds: ["solar-beam"], heldItemId }),
        foe({}),
      ]);
      const holder = state.pokemon.get("player");
      const move = engine.getEffectiveMove("player", "solar-beam");
      if (!holder || !move) {
        throw new Error("nobody to charge");
      }
      return engine.isWindingUp(holder, move);
    };

    expect(isWindingUp(HeldItemId.PowerHerb)).toBe(false);
    expect(isWindingUp()).toBe(true);
  });

  it("also skips the charge of Sky Attack", () => {
    const { events } = hit({ heldItemId: HeldItemId.PowerHerb }, {}, "sky-attack");

    expect(events.some((event) => event.type === BattleEventType.MoveCharging)).toBe(false);
    expect(damageTo(events, "foe")).toBeGreaterThan(0);
  });

  it("charges for a turn again once the herb is spent", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = buildItemTestEngine([
      player({ moveIds: ["solar-beam"], heldItemId: HeldItemId.PowerHerb }),
      foe({}),
    ]);
    expect(useSolarBeam(engine).success).toBe(true);
    // The herb is spent: put the holder back at the start of a fresh turn and use the move again.
    const holder = state.pokemon.get("player");
    expect(holder?.heldItemId).toBeUndefined();
    endTurn(engine);
    engine.pinActiveForTest("player");

    const second = useSolarBeam(engine);

    expect(second.success).toBe(true);
    expect(second.events.some((event) => event.type === BattleEventType.MoveCharging)).toBe(true);
    expect(damageTo(second.events, "foe")).toBe(0);
    expect(state.pokemon.get("player")?.chargingMove?.moveId).toBe("solar-beam");
  });

  it("without the herb the move still charges", () => {
    const { events } = hit({}, {}, "solar-beam");

    expect(events.some((event) => event.type === BattleEventType.MoveCharging)).toBe(true);
    expect(damageTo(events, "foe")).toBe(0);
  });
});

describe("Nœud Destin (destiny-knot)", () => {
  function attract(holderItem: HeldItemId | undefined, holderGender: PokemonGender) {
    vi.spyOn(Math, "random").mockReturnValue(0);
    return hit(
      { gender: PokemonGender.Male },
      { gender: holderGender, heldItemId: holderItem },
      "attract",
    );
  }

  it("infatuates the caster too when the holder of the opposite sex is infatuated", () => {
    const { events, state } = attract(HeldItemId.DestinyKnot, PokemonGender.Female);

    expect(isInfatuated(state.pokemon.get("foe"))).toBe(true);
    expect(isInfatuated(state.pokemon.get("player"))).toBe(true);
    expect(
      state.pokemon.get("player")?.volatileStatuses.some((status) => status.sourceId === "foe"),
    ).toBe(true);
    expect(itemActivated(events, HeldItemId.DestinyKnot)).toBe(true);
    expect(state.pokemon.get("foe")?.heldItemId).toBe(HeldItemId.DestinyKnot);
  });

  it("leaves the caster alone without the item", () => {
    const { state } = attract(undefined, PokemonGender.Female);

    expect(isInfatuated(state.pokemon.get("foe"))).toBe(true);
    expect(isInfatuated(state.pokemon.get("player"))).toBe(false);
  });

  it("does nothing when the move fails on a same-sex holder", () => {
    const { state } = attract(HeldItemId.DestinyKnot, PokemonGender.Male);

    expect(isInfatuated(state.pokemon.get("foe"))).toBe(false);
    expect(isInfatuated(state.pokemon.get("player"))).toBe(false);
  });

  it("infatuates the Joli Sourire bearer too when the attacker holding the knot is charmed on contact", () => {
    const { events, state } = hit(
      { gender: PokemonGender.Male, heldItemId: HeldItemId.DestinyKnot },
      { gender: PokemonGender.Female, abilityId: "cute-charm" },
      "scratch",
      0,
    );

    expect(isInfatuated(state.pokemon.get("player"))).toBe(true);
    expect(isInfatuated(state.pokemon.get("foe"))).toBe(true);
    expect(itemActivated(events, HeldItemId.DestinyKnot)).toBe(true);
  });

  it("leaves the Joli Sourire bearer alone when the charmed attacker has no knot", () => {
    const { state } = hit(
      { gender: PokemonGender.Male },
      { gender: PokemonGender.Female, abilityId: "cute-charm" },
      "scratch",
      0,
    );

    expect(isInfatuated(state.pokemon.get("player"))).toBe(true);
    expect(isInfatuated(state.pokemon.get("foe"))).toBe(false);
  });
});

describe("Piquants (sticky-barb)", () => {
  it("costs the holder 1/8 of its max HP at the end of its turn", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = buildItemTestEngine([
      player({ heldItemId: HeldItemId.StickyBarb }),
      foe({ position: { x: 5, y: 5 } }),
    ]);

    const events = endTurn(engine);

    const holder = state.pokemon.get("player");
    expect(damageTo(events, "player")).toBe(Math.floor((holder?.maxHp ?? 0) / 8));
    expect(holder?.currentHp).toBe((holder?.maxHp ?? 0) - Math.floor((holder?.maxHp ?? 0) / 8));
    expect(itemActivated(events, HeldItemId.StickyBarb)).toBe(true);
  });

  it("passes to a contact attacker that holds nothing, and leaves the holder empty-handed", () => {
    const { events, state } = hit({}, { heldItemId: HeldItemId.StickyBarb }, "tackle");

    expect(state.pokemon.get("player")?.heldItemId).toBe(HeldItemId.StickyBarb);
    expect(state.pokemon.get("foe")?.heldItemId).toBeUndefined();
    expect(itemActivated(events, HeldItemId.StickyBarb)).toBe(true);
  });

  it("stays put when the attacker already holds an item", () => {
    const { state } = hit(
      { heldItemId: HeldItemId.Leftovers },
      { heldItemId: HeldItemId.StickyBarb },
      "tackle",
    );

    expect(state.pokemon.get("player")?.heldItemId).toBe(HeldItemId.Leftovers);
    expect(state.pokemon.get("foe")?.heldItemId).toBe(HeldItemId.StickyBarb);
  });

  it("stays put when the move does not make contact", () => {
    const { state } = hit({}, { heldItemId: HeldItemId.StickyBarb }, "ember");

    expect(state.pokemon.get("player")?.heldItemId).toBeUndefined();
    expect(state.pokemon.get("foe")?.heldItemId).toBe(HeldItemId.StickyBarb);
  });
});

describe("Baie Chérim (custap-berry)", () => {
  function endTurnAt(currentHp: number, heldItemId: HeldItemId | undefined) {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = buildItemTestEngine([
      player({ heldItemId, currentHp, maxHp: MAX_HP }),
      foe({ position: { x: 5, y: 5 } }),
    ]);
    const events = endTurn(engine);
    // Both mons share the same Speed: the CT gap measures what the holder paid for its turn.
    const snapshot = state.ctSnapshot ?? {};
    const result = { events, state, gap: (snapshot.player ?? 0) - (snapshot.foe ?? 0) };
    vi.restoreAllMocks();
    return result;
  }

  it("halves the CT cost of the turn at a quarter of max HP or less, and is eaten", () => {
    const pinch = endTurnAt(PINCH_HP - 10, HeldItemId.CustapBerry);
    const healthy = endTurnAt(MAX_HP, HeldItemId.CustapBerry);

    expect(pinch.gap - healthy.gap).toBe(350 / 2);
    expect(itemActivated(pinch.events, HeldItemId.CustapBerry)).toBe(true);
    expect(pinch.state.pokemon.get("player")?.heldItemId).toBeUndefined();
  });

  it("does nothing above a quarter of max HP", () => {
    const healthy = endTurnAt(MAX_HP, HeldItemId.CustapBerry);
    const withoutBerry = endTurnAt(MAX_HP, undefined);

    expect(healthy.gap).toBe(withoutBerry.gap);
    expect(itemActivated(healthy.events, HeldItemId.CustapBerry)).toBe(false);
    expect(healthy.state.pokemon.get("player")?.heldItemId).toBe(HeldItemId.CustapBerry);
  });
});

describe("Baie Micle (micle-berry)", () => {
  it("is eaten at the end of the holder's turn when it is already in the pinch", () => {
    const { engine, state } = buildItemTestEngine([
      player({ heldItemId: HeldItemId.MicleBerry, maxHp: MAX_HP, currentHp: MAX_HP / 5 }),
      foe({ position: { x: 5, y: 5 } }),
    ]);

    const events = endTurn(engine);

    expect(itemActivated(events, HeldItemId.MicleBerry)).toBe(true);
    expect(state.pokemon.get("player")?.heldItemId).toBeUndefined();
    expect(state.pokemon.get("player")?.micleBoost).toBe(true);
  });

  it("is eaten when a hit leaves the holder at a quarter of max HP or less, and sets the boost", () => {
    const { events, state } = hit(
      {},
      { heldItemId: HeldItemId.MicleBerry, currentHp: PINCH_HP },
      "tackle",
    );

    expect(itemActivated(events, HeldItemId.MicleBerry)).toBe(true);
    expect(state.pokemon.get("foe")?.heldItemId).toBeUndefined();
    expect(state.pokemon.get("foe")?.micleBoost).toBe(true);
  });

  it("stays on a holder above a quarter of max HP", () => {
    const { state } = hit({}, { heldItemId: HeldItemId.MicleBerry }, "tackle");

    expect(state.pokemon.get("foe")?.heldItemId).toBe(HeldItemId.MicleBerry);
    expect(state.pokemon.get("foe")?.micleBoost).toBeUndefined();
  });

  it("multiplies the holder's accuracy by 1.2 while the boost lasts", () => {
    const data = loadData();
    const thunder = data.moves.find((move) => move.id === "thunder");
    expect(thunder?.accuracy).toBeLessThan(100);
    if (thunder === undefined) {
      return;
    }
    const target = foe({});

    const plain = computeEffectiveAccuracy(thunder, player({}), target);
    const boosted = computeEffectiveAccuracy(thunder, player({ micleBoost: true }), target);

    expect(plain).not.toBeNull();
    expect(boosted).toBeCloseTo((plain ?? 0) * 1.2, 5);
  });

  it("clears the boost at the end of the holder's turn", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { engine, state } = buildItemTestEngine([
      player({ micleBoost: true }),
      foe({ position: { x: 5, y: 5 } }),
    ]);
    expect(state.pokemon.get("player")?.micleBoost).toBe(true);

    endTurn(engine);

    expect(state.pokemon.get("player")?.micleBoost).toBeUndefined();
  });
});
