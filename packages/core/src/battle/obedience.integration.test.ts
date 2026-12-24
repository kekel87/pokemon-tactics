import { describe, expect, it } from "vitest";
import { ActionError } from "../enums/action-error";
import { ActionKind } from "../enums/action-kind";
import { BattleEventType } from "../enums/battle-event-type";
import { PlayerId } from "../enums/player-id";
import { buildMoveTestEngine } from "../testing/build-move-test-engine";
import { MockPokemon } from "../testing/mock-pokemon";
import type { PokemonInstance } from "../types/pokemon-instance";

const FOE_TILE = { x: 2, y: 3 };
/** Le tirage le plus haut : tout Pokémon au-dessus de son plafond désobéit. */
const DISOBEY = 0.999;

function battle(options: {
  readonly cap?: number;
  readonly random?: number;
  readonly pokemon?: Partial<PokemonInstance>;
}) {
  const { cap, random = DISOBEY, pokemon = {} } = options;
  const attacker = MockPokemon.fresh(MockPokemon.base, {
    id: "attacker",
    playerId: PlayerId.Player1,
    level: 60,
    position: { x: 2, y: 2 },
    moveIds: ["tackle", "solar-beam", "outrage"],
    ...pokemon,
  });
  const foe = MockPokemon.fresh(MockPokemon.base, {
    id: "foe",
    playerId: PlayerId.Player2,
    position: FOE_TILE,
  });
  const { engine, state } = buildMoveTestEngine([attacker, foe], {
    random: () => random,
    prepareState: (prepared) => {
      prepared.adventure = {
        bags: {},
        wildPlayerIds: [],
        trainerKoCountdown: {},
        capturedIds: [],
        healedIds: [],
        ...(cap === undefined ? {} : { obedienceCaps: { attacker: cap } }),
      };
    },
  });
  const use = (moveId = "tackle") =>
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.UseMove,
      pokemonId: "attacker",
      moveId,
      targetPosition: FOE_TILE,
    });
  return { engine, state, use };
}

const typesOf = ({ events }: { events: readonly { type: string }[] }) =>
  events.map((event) => event.type);

describe("obedience (decision-1212)", () => {
  it("loses the attack, not the turn: nothing is hit and the Pokémon can still end its turn", () => {
    const { engine, state, use } = battle({ cap: 10 });

    const result = use();

    expect(result.success).toBe(true);
    expect(typesOf(result)).toEqual([BattleEventType.OrderIgnored]);
    expect(state.pokemon.get("foe")?.currentHp).toBe(state.pokemon.get("foe")?.maxHp);
    expect(use().error).toBe(ActionError.AlreadyActed);
    expect(engine.getLegalActions(PlayerId.Player1).map(({ kind }) => kind)).toContain(
      ActionKind.EndTurn,
    );
  });

  it("cannot take back the move made before the ignored order", () => {
    const { engine, use } = battle({ cap: 10 });
    engine.submitAction(PlayerId.Player1, {
      kind: ActionKind.Move,
      pokemonId: "attacker",
      path: [{ x: 1, y: 2 }],
    });

    expect(typesOf(use())).toContain(BattleEventType.OrderIgnored);

    expect(engine.getLegalActions(PlayerId.Player1).map(({ kind }) => kind)).not.toContain(
      ActionKind.UndoMove,
    );
  });

  it.each([
    ["a lucky draw", { cap: 10, random: 0 }],
    ["a level within the cap", { cap: 60 }],
    ["no cap: every other battle", {}],
  ])("obeys with %s", (_case, options) => {
    expect(typesOf(battle(options).use())).toContain(BattleEventType.MoveStarted);
  });

  it("follows through an attack already under way", () => {
    const charging = battle({
      cap: 10,
      pokemon: { chargingMove: { moveId: "solar-beam", targetPosition: FOE_TILE } },
    });
    const lockedIn = battle({ cap: 10, pokemon: { lockInMoveId: "outrage" } });

    expect(typesOf(charging.use("solar-beam"))).not.toContain(BattleEventType.OrderIgnored);
    expect(typesOf(lockedIn.use("outrage"))).not.toContain(BattleEventType.OrderIgnored);
  });
});
