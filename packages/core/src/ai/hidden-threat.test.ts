import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { CASTER_TILE, FOE_TILE, setupMove } from "../testing";
import type { AiProfile } from "../types/ai-profile";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { scoreAction } from "./action-scorer";
import { EASY_PROFILE, HARD_PROFILE, MEDIUM_PROFILE } from "./ai-profiles";
import { highestThreatEnemy, wouldKoUs } from "./threat-detection";

const MOVES = new Map(loadData().moves.map((move) => [move.id, move]));

type Mon = Partial<PokemonInstance>;

const HIDDEN_BOOSTS: [string, Mon, Mon][] = [
  ["Sans Limite", { abilityId: "sheer-force" }, { revealedAbility: true }],
  ["Protéen", { abilityId: "protean" }, { revealedAbility: true }],
  ["Orbe Vie", { heldItemId: HeldItemId.LifeOrb }, { revealedItem: true }],
];

/** A caster that only falls to `foeMoveId` with something to strengthen it. */
function onTheBrink(moveId: string, foeMoveId: string, foe: Mon, maxHpShare = 1) {
  const plain = setupMove(moveId, { foe: { moveIds: [foeMoveId] } });
  const usual = plain.engine.estimateDamage("foe", foeMoveId, "caster")?.max ?? 0;
  const currentHp = usual + 1;
  return setupMove(moveId, {
    caster: { currentHp, maxHp: currentHp * maxHpShare },
    foe: { moveIds: [foeMoveId], ...foe },
    // The last mon of a team never gives its life.
    ally: { position: { x: 0, y: 0 } },
  });
}

describe("what a foe hides of its strength", () => {
  const NOTES: [string, string, Position, string, number][] = [
    ["Cognobidon", "belly-drum", CASTER_TILE, "flamethrower", 1],
    ["Lien du Destin", "destiny-bond", CASTER_TILE, "flamethrower", 2],
    ["Souvenir", "memento", FOE_TILE, "flamethrower", 1],
    ["Tout ou Rien", "final-gambit", FOE_TILE, "flamethrower", 1],
    ["Bluff", "fake-out", FOE_TILE, "flamethrower", 1],
    ["Vol Magnétik", "magnet-rise", CASTER_TILE, "earth-power", 1],
  ];

  describe.each(HIDDEN_BOOSTS)("%s", (_boost, boost, seen) => {
    it.each(NOTES)(
      "weighs on %s once seen, on Difficile before",
      (_note, moveId, targetPosition, blow, share) => {
        const judge = (profile: AiProfile, foe: Mon) => {
          const { engine, state } = onTheBrink(moveId, blow, foe, share);
          const action = { kind: ActionKind.UseMove, pokemonId: "caster", moveId, targetPosition };
          return scoreAction(action, state, MOVES, engine, profile);
        };
        const plain = judge(MEDIUM_PROFILE, {});

        expect(judge(MEDIUM_PROFILE, boost)).toBe(plain);
        expect(judge(MEDIUM_PROFILE, { ...boost, ...seen })).not.toBe(plain);
        expect(judge(HARD_PROFILE, boost)).toBe(judge(HARD_PROFILE, { ...boost, ...seen }));
        expect(judge(HARD_PROFILE, boost)).not.toBe(judge(HARD_PROFILE, {}));
      },
    );

    it("counts in the danger and the ranking of the foes as far as the profile knows", () => {
      const read = ({ capabilities }: AiProfile, foe: Mon) => {
        const { engine, state } = onTheBrink("tackle", "flamethrower", foe);
        const self = state.pokemon.get("caster");
        const boosted = state.pokemon.get("foe");
        if (!self || !boosted) {
          throw new Error("missing mon");
        }
        const plain: PokemonInstance = {
          ...structuredClone(boosted),
          id: "plain",
          playerId: PlayerId.Player2,
          abilityId: undefined,
          heldItemId: undefined,
        };
        state.pokemon.set(plain.id, plain);
        const before = structuredClone([...state.pokemon]);
        const reading = [
          wouldKoUs([boosted], self, engine, capabilities),
          highestThreatEnemy([plain, boosted], self, engine, capabilities)?.id,
        ];
        expect([...state.pokemon]).toEqual(before);
        return reading;
      };

      for (const profile of [EASY_PROFILE, MEDIUM_PROFILE]) {
        expect(read(profile, boost)).toEqual([false, "plain"]);
        expect(read(profile, { ...boost, ...seen })).toEqual([true, "foe"]);
      }
      expect(read(HARD_PROFILE, boost)).toEqual([true, "foe"]);
    });
  });
});
