import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { postFieldTerrain } from "../battle/field-terrain-system";
import { ActionKind } from "../enums/action-kind";
import { DefensiveKind } from "../enums/defensive-kind";
import { Direction } from "../enums/direction";
import { FieldTerrain } from "../enums/field-terrain";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import { ALLY_TILE, CASTER_TILE, FOE_TILE, MockPokemon, setupMove, volatile } from "../testing";
import type { AiProfile } from "../types/ai-profile";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { FACING_THE_FOE } from "./above-passing";
import { scoreAction } from "./action-scorer";
import { EASY_PROFILE, HARD_PROFILE, MEDIUM_PROFILE } from "./ai-profiles";
import { highestThreatEnemy, wouldKoUs } from "./threat-detection";

const MOVES = new Map(loadData().moves.map((move) => [move.id, move]));

interface Case {
  caster?: Partial<PokemonInstance>;
  foe?: Partial<PokemonInstance>;
  ally?: Partial<PokemonInstance>;
  profile?: AiProfile;
}

function score(moveId: string, { profile = HARD_PROFILE, ...board }: Case = {}): number {
  const { engine, state } = setupMove(moveId, board);
  return scoreAction(
    { kind: ActionKind.UseMove, pokemonId: "caster", moveId, targetPosition: FOE_TILE },
    state,
    MOVES,
    engine,
    profile,
  );
}

describe("the AI and abilities that waste a move", () => {
  it.each([
    ["Herbivore", "razor-leaf", { abilityId: "sap-sipper" }],
    ["Absorbe-Eau", "water-gun", { abilityId: "water-absorb" }],
    ["Miroir Magik", "toxic", { abilityId: "magic-bounce" }],
    ["Garde Mystik", "tackle", { abilityId: "wonder-guard" }],
  ])("doesn't play into %s", (_label, moveId, foe) => {
    expect(score(moveId)).toBeGreaterThan(0);
    expect(score(moveId, { foe })).toBeLessThan(0);
  });

  it("still plays a super-effective hit into Garde Mystik", () => {
    const foe = { abilityId: "wonder-guard", typeOverride: [PokemonType.Ghost] };

    expect(score("shadow-ball", { foe })).toBeGreaterThan(0);
  });

  it("only knows an unrevealed ability on Difficile", () => {
    const hidden = { abilityId: "sap-sipper" };
    const revealed = { ...hidden, revealedAbility: true };

    expect(score("razor-leaf", { foe: hidden, profile: MEDIUM_PROFILE })).toBeGreaterThan(0);
    expect(score("razor-leaf", { foe: revealed, profile: MEDIUM_PROFILE })).toBeLessThan(0);
  });

  it("leaves the target untouched while it thinks", () => {
    const { engine, state } = setupMove("water-gun", {
      foe: { abilityId: "water-absorb", currentHp: 100 },
    });

    expect(engine.isMoveWastedOn("caster", "water-gun", "foe", true)).toBe(true);
    expect(state.pokemon.get("foe")?.currentHp).toBe(100);
  });
});

describe("the AI and moves that go through talents", () => {
  it("plays Choc Météore into Garde Mystik, and counts on the K.O. through Fermeté", () => {
    expect(score("sunsteel-strike", { foe: { abilityId: "wonder-guard" } })).toBe(
      score("sunsteel-strike"),
    );
    const frail = { currentHp: 5, maxHp: 5 };
    expect(score("sunsteel-strike", { foe: { ...frail, abilityId: "sturdy" } })).toBe(
      score("sunsteel-strike", { foe: frail }),
    );
  });
});

describe("the AI and what anyone can see", () => {
  it.each([
    [
      "Farceur against a Dark type",
      { abilityId: "prankster" },
      { typeOverride: [PokemonType.Dark] },
    ],
    ["Reflet Magik", {}, volatile(StatusType.MagicCoat)],
  ])("holds back on Moyenne too: %s", (_label, caster, foe) => {
    expect(score("toxic", { caster, foe, profile: MEDIUM_PROFILE })).toBeLessThan(0);
  });
});

describe("the AI and explosions", () => {
  const doomed = { currentHp: 1, typeOverride: [PokemonType.Normal] };

  it("doesn't blow itself up on Garde Mystik", () => {
    const foe = { ...doomed, abilityId: "wonder-guard" };

    expect(score("explosion", { foe })).toBeLessThan(score("explosion", { foe: doomed }));
    expect(score("explosion", { foe })).toBeLessThan(0);
  });

  it("isn't held back by a Télépathe ally", () => {
    const ally = { currentHp: 1, abilityId: "telepathy" };

    expect(score("explosion", { foe: doomed, ally })).toBe(
      score("explosion", { foe: doomed, ally: { ...ally, position: { x: 0, y: 0 } } }),
    );
  });
});

describe("the AI and an ally in its zone", () => {
  it("doesn't mind hitting a Télépathe ally", () => {
    const ally = { position: ALLY_TILE };

    expect(score("earthquake", { ally: { ...ally, abilityId: "telepathy" } })).toBeGreaterThan(
      score("earthquake", { ally }),
    );
  });
});

describe("the AI and the cost of contact", () => {
  it.each([
    ["Peau Dure", { abilityId: "rough-skin" }],
    ["Casque Brut", { heldItemId: HeldItemId.RockyHelmet }],
  ])("values a contact move less against %s", (_label, foe) => {
    expect(score("tackle", { foe })).toBeLessThan(score("tackle"));
    expect(score("tackle", { foe, caster: { abilityId: "magic-guard" } })).toBe(
      score("tackle", { caster: { abilityId: "magic-guard" } }),
    );
    expect(score("water-gun", { foe })).toBe(score("water-gun"));
  });
});

describe("the AI about to faint from the recoil", () => {
  const helmet = { heldItemId: HeldItemId.RockyHelmet };

  it("still trades one for one, but not for nothing", () => {
    const caster = { currentHp: 1 };

    expect(score("tackle", { caster, foe: { ...helmet, currentHp: 1 } })).toBeGreaterThan(0);
    expect(score("tackle", { caster, foe: helmet })).toBeLessThan(0);
  });

  it.each([HARD_PROFILE, MEDIUM_PROFILE])("doesn't faint for nothing with Martobois", (profile) => {
    const caster = { currentHp: 5 };
    const play = (board: Case) => score("wood-hammer", { profile, ...board });

    expect(play({ caster })).toBeLessThan(0);
    expect(play({ caster, foe: { currentHp: 20 }, ally: {} })).toBeGreaterThan(0);
    expect(play({ caster: { ...caster, abilityId: "rock-head" } })).toBeGreaterThan(0);
    expect(play({ caster: { ...caster, abilityId: "magic-guard" } })).toBeGreaterThan(0);
  });

  it("knows Tête de Roc spares it the recoil of Herblast, not the price of Métalaser", () => {
    const caster = { currentHp: 5, abilityId: "rock-head" };

    expect(score("chloroblast", { caster })).toBeGreaterThan(0);
    expect(score("steel-beam", { caster })).toBeLessThan(0);
  });

  it("fears the worst roll of its own recoil", () => {
    const { engine } = setupMove("wood-hammer");
    const { min = 0, max = 0 } = engine.estimateDamage("caster", "wood-hammer", "foe") ?? {};
    const [mildest, worst] = [min, max].map((damage) => Math.floor(damage / 3));

    expect(worst).toBeGreaterThan(mildest ?? 0);
    expect(score("wood-hammer", { caster: { currentHp: worst } })).toBeLessThan(0);
    expect(score("wood-hammer", { caster: { currentHp: (worst ?? 0) + 1 } })).toBeGreaterThan(0);
  });

  it("values Métalaser more when it sweeps two foes", () => {
    const attack = (secondFoe: boolean) => {
      const { engine, state } = setupMove("steel-beam", { ally: {} });
      const ally = state.pokemon.get("ally");
      if (!ally) {
        throw new Error("no ally");
      }
      engine.getGrid().setOccupant(ally.position, null);
      ally.position = { x: FOE_TILE.x * 2 - CASTER_TILE.x, y: FOE_TILE.y * 2 - CASTER_TILE.y };
      engine.getGrid().setOccupant(ally.position, ally.id);
      ally.playerId = secondFoe ? PlayerId.Player2 : PlayerId.Player1;
      ally.currentHp = secondFoe ? ally.currentHp : 0;
      return scoreAction(
        {
          kind: ActionKind.UseMove,
          pokemonId: "caster",
          moveId: "steel-beam",
          targetPosition: FOE_TILE,
        },
        state,
        MOVES,
        engine,
        HARD_PROFILE,
      );
    };

    expect(attack(true)).toBeGreaterThan(attack(false));
  });

  it("loses no battle by trading its last Pokémon", () => {
    const board = { caster: { currentHp: 5 }, foe: { currentHp: 20 }, ally: {} };
    const { engine, state } = setupMove("wood-hammer", board);
    const play = () =>
      scoreAction(
        {
          kind: ActionKind.UseMove,
          pokemonId: "caster",
          moveId: "wood-hammer",
          targetPosition: FOE_TILE,
        },
        state,
        MOVES,
        engine,
        HARD_PROFILE,
      );
    const withAlly = play();
    const ally = state.pokemon.get("ally");
    if (!ally) {
      throw new Error("no ally");
    }
    ally.playerId = PlayerId.Player2;

    expect(withAlly).toBeGreaterThan(0);
    expect(play()).toBeLessThan(0);
  });

  it("counts on a Clone no more than the HP it has left", () => {
    const against = (substituteHp: number) => score("body-slam", { foe: { substituteHp } });

    expect(against(1)).toBeLessThan(against(20));
    expect(against(1)).toBeLessThan(score("body-slam", {}));
  });

  describe("a Clone", () => {
    it("is worth to Guillotine only what it can lose", () => {
      const onClone = score("guillotine", { foe: { substituteHp: 100 } });
      expect(onClone).toBeGreaterThan(0);
      expect(onClone).toBeLessThan(score("body-slam", { foe: { substituteHp: 100 } }) + 1);
      expect(onClone).toBeLessThan(score("guillotine", {}) / 4);
    });

    it.each(["body-slam", "double-kick", "guillotine", "endeavor", "final-gambit", "super-fang"])(
      "keeps how worn it is from the Medium level: %s",
      (moveId) => {
        const against = (substituteHp: number, profile: AiProfile) =>
          score(moveId, { caster: { currentHp: 90 }, foe: { substituteHp }, ally: {}, profile });
        expect(against(1, MEDIUM_PROFILE)).toBe(against(100, MEDIUM_PROFILE));
        expect(against(1, HARD_PROFILE)).toBeLessThan(against(100, HARD_PROFILE));
      },
    );

    it("does not save its holder from the hit that surely follows", () => {
      const against = (substituteHp: number) =>
        score("double-kick", { foe: { currentHp: 5, substituteHp } });
      expect(against(1)).toBeCloseTo(score("double-kick", { foe: { currentHp: 5 } }));
      expect(against(100)).toBeLessThan(against(1) / 2);
    });

    it("shelters the AI's own mon from the threat, not from its ranking", () => {
      const threat = (substituteHp?: number) => {
        const { engine, state } = setupMove("tackle", {
          caster: { currentHp: 5, substituteHp },
          foe: { moveIds: ["tackle"] },
        });
        const self = state.pokemon.get("caster");
        const foe = state.pokemon.get("foe");
        if (!self || !foe) {
          throw new Error("missing mon");
        }
        const others = ["foe2", "foe3"].map((id) => ({ ...structuredClone(foe), id }));
        for (const other of others) {
          state.pokemon.set(other.id, other);
        }
        expect(wouldKoUs([foe, ...others], self, engine, HARD_PROFILE.capabilities)).toBe(true);
        return [
          wouldKoUs([foe], self, engine, HARD_PROFILE.capabilities),
          highestThreatEnemy([foe], self, engine, HARD_PROFILE.capabilities)?.id,
        ];
      };
      expect(threat()).toEqual([true, "foe"]);
      expect(threat(10)).toEqual([false, "foe"]);
    });

    it("doesn't send the AI's own mon between three foes", () => {
      const walk = (substituteHp?: number) => {
        const { engine, state } = setupMove("tackle", {
          caster: { currentHp: 40, substituteHp, position: { x: 0, y: 2 } },
          foe: { moveIds: ["double-edge"], position: { x: 3, y: 2 } },
        });
        const foe = state.pokemon.get("foe");
        for (const y of [1, 3]) {
          state.pokemon.set(`foe${y}`, {
            ...MockPokemon.fresh(foe ?? MockPokemon.base, { id: `foe${y}` }),
            position: { x: 3, y },
          });
        }
        const action = engine
          .getLegalActions(PlayerId.Player1)
          .find(
            (legal) =>
              legal.kind === ActionKind.Move &&
              legal.path.at(-1)?.x === 2 &&
              legal.path.at(-1)?.y === 2,
          );
        if (!action) {
          throw new Error("tile out of reach");
        }
        return scoreAction(action, state, MOVES, engine, HARD_PROFILE);
      };
      expect(walk(1)).toBe(walk());
    });

    it("doesn't lessen the worth of Souvenir", () => {
      const caster = { currentHp: 200, moveIds: ["memento"] };
      const foe = { moveIds: ["double-edge"] };
      expect(score("memento", { caster: { ...caster, substituteHp: 100 }, foe, ally: {} })).toBe(
        score("memento", { caster, foe, ally: {} }),
      );
    });

    it("is never a better target than its holder for the Medium level", () => {
      const profile = MEDIUM_PROFILE;
      for (const moveId of ["arm-thrust", "fury-attack", "water-shuriken", "double-slap"]) {
        expect(score(moveId, { foe: { substituteHp: 60 }, profile })).toBeLessThanOrEqual(
          score(moveId, { profile }),
        );
      }
    });
  });

  it("sees no K.O. through a Clone", () => {
    const foe = { currentHp: 1, substituteHp: 100 };

    expect(score("wood-hammer", { foe })).toBeLessThan(
      score("wood-hammer", { foe: { currentHp: 1 } }),
    );
    expect(score("wood-hammer", { caster: { currentHp: 5 }, foe })).toBeLessThan(0);
  });

  it.each([
    ["Orbe Vie", "body-slam", { heldItemId: HeldItemId.LifeOrb }],
    ["a missed Pied Voltige", "high-jump-kick", {}],
  ])("counts %s", (_label, moveId, item) => {
    const dying = { ...item, currentHp: 5 };

    expect(score(moveId, { caster: item, ally: {} })).toBeGreaterThan(0);
    expect(score(moveId, { caster: dying, ally: {} })).toBeLessThan(
      score(moveId, { caster: item, ally: {} }),
    );
  });

  it("pays Orbe Vie on a Clone too", () => {
    const dying = { currentHp: 30 };
    const foe = { substituteHp: 100 };

    expect(
      score("aerial-ace", { caster: { ...dying, heldItemId: HeldItemId.LifeOrb }, foe, ally: {} }),
    ).toBeLessThan(0);
  });

  it("fears no fall with Garde Magik", () => {
    const caster = { currentHp: 100 };

    expect(
      score("high-jump-kick", { caster: { ...caster, abilityId: "magic-guard" }, ally: {} }),
    ).toBeGreaterThan(score("high-jump-kick", { caster, ally: {} }));
  });

  it("counts every hit of a multi-hit move", () => {
    const cost = (moveId: string) => score(moveId) - score(moveId, { foe: helmet });

    expect(cost("double-kick")).toBeGreaterThan(cost("tackle"));
  });
});

describe("the AI and Farceur", () => {
  it("counts the cheaper status move", () => {
    expect(score("toxic", { caster: { abilityId: "prankster" } })).toBeGreaterThan(score("toxic"));
  });
});

describe("the AI and accuracy", () => {
  const dodgyFoe = { statStages: { ...MockPokemon.base.statStages, evasion: 6 } };

  it.each(["caster", "foe"])("knows nothing misses when the %s has Annule Garde", (holder) => {
    const guard = { [holder]: { abilityId: "no-guard" } };

    expect(score("dynamic-punch", guard)).toBeGreaterThan(score("dynamic-punch"));
  });

  it.each(["super-fang", "final-gambit"])("counts the dodging of %s", (moveId) => {
    const board = { ally: {}, caster: { currentHp: 100 }, foe: { currentHp: 90 } };

    expect(score(moveId, board)).toBeGreaterThan(0);
    expect(score(moveId, { ...board, foe: { ...board.foe, ...dodgyFoe } })).toBeLessThan(
      score(moveId, board),
    );
  });

  it("keeps boosting when its only K.O. would likely miss", () => {
    const boost = (foe: Partial<PokemonInstance>) =>
      score("swords-dance", { caster: { moveIds: ["swords-dance", "tackle"] }, foe });

    expect(boost({ currentHp: 5, ...dodgyFoe })).toBeGreaterThan(boost({ currentHp: 5 }));
  });

  it.each([HARD_PROFILE, MEDIUM_PROFILE])("trusts a shaky hit less", (profile) => {
    const dodgy = { statStages: { ...MockPokemon.base.statStages, evasion: 6 } };

    expect(score("tackle", { profile, foe: dodgy })).toBeLessThan(score("tackle", { profile }));
    expect(score("aerial-ace", { profile, foe: dodgy })).toBe(score("aerial-ace", { profile }));
  });

  it("stays blind to it on Facile", () => {
    const dodgy = { statStages: { ...MockPokemon.base.statStages, evasion: 6 } };

    expect(score("tackle", { profile: EASY_PROFILE, foe: dodgy })).toBe(
      score("tackle", { profile: EASY_PROFILE }),
    );
  });
});

describe("the AI and unlikely effects", () => {
  const dodgyFoe = { statStages: { ...MockPokemon.base.statStages, evasion: 6 } };

  it.each(["hypnosis", "growl"])("counts the dodging of %s", (moveId) => {
    expect(score(moveId)).toBeGreaterThan(0);
    expect(score(moveId, { foe: dodgyFoe })).toBeLessThan(score(moveId));
  });

  it("prefers Spore to Hypnose", () => {
    expect(score("spore")).toBeGreaterThan(score("hypnosis"));
  });

  it("values the burn of Lance-Flammes by its chance", () => {
    const burnt = { statusEffects: [{ type: StatusType.Burned, remainingTurns: null }] };
    const worth = (caster: Partial<PokemonInstance>) =>
      score("flamethrower", { caster }) - score("flamethrower", { caster, foe: burnt });

    expect(worth({})).toBeGreaterThan(0);
    expect(worth({ abilityId: "serene-grace" })).toBeCloseTo(worth({}) * 2);
    expect(worth({ abilityId: "sheer-force" })).toBeCloseTo(0);
  });

  it("doesn't inflict a status that cannot take hold", () => {
    const burnt = { statusEffects: [{ type: StatusType.Burned, remainingTurns: null }] };
    const fire = { typeOverride: [PokemonType.Fire] };

    expect(score("will-o-wisp", { foe: burnt })).toBe(-1);
    expect(score("will-o-wisp", { foe: burnt, profile: EASY_PROFILE })).toBe(-1);
    expect(score("will-o-wisp", { foe: fire })).toBe(-1);
    expect(score("will-o-wisp", { foe: fire, profile: EASY_PROFILE })).toBeGreaterThan(0);
  });

  it("only knows an unrevealed immunity to sleep on Difficile", () => {
    const foe = { abilityId: "insomnia" };

    expect(score("spore", { foe })).toBe(-1);
    expect(score("spore", { foe, profile: MEDIUM_PROFILE })).toBeGreaterThan(0);
    expect(
      score("spore", { foe: { ...foe, revealedAbility: true }, profile: MEDIUM_PROFILE }),
    ).toBe(-1);
  });

  it("prefers Lance-Flammes to Envieflamme while the target has no fresh boost", () => {
    const boosted = { hasFreshStatBoost: true };

    expect(score("flamethrower", { profile: MEDIUM_PROFILE })).toBeGreaterThan(
      score("burning-jealousy", { profile: MEDIUM_PROFILE }),
    );
    expect(score("burning-jealousy", { foe: boosted })).toBeGreaterThan(score("burning-jealousy"));
  });

  it.each([
    ["Spore", "spore", { typeOverride: [PokemonType.Grass] }],
    ["Rugissement", "growl", { abilityId: "clear-body" }],
    [
      "Rugissement at the floor",
      "growl",
      { statStages: { ...MockPokemon.base.statStages, attack: -6 } },
    ],
    ["Toile Toxique", "toxic-thread", { substituteHp: 50 }],
  ])("doesn't play %s for nothing", (_label, moveId, foe) => {
    expect(score(moveId, { foe })).toBe(-1);
  });

  it("ignores the added effects of attacks on Écran Poudre", () => {
    const burnt = { statusEffects: [{ type: StatusType.Burned, remainingTurns: null }] };
    const dusty = { abilityId: "shield-dust" };

    expect(score("flamethrower", { foe: dusty })).toBe(
      score("flamethrower", { foe: { ...dusty, ...burnt } }),
    );
  });

  it("keeps the odds of Poudre Dodo with Sérénité", () => {
    expect(score("sleep-powder", { caster: { abilityId: "serene-grace" } })).toBe(
      score("sleep-powder"),
    );
  });

  it("doesn't guess a hidden Balle Fer on Champ Électrifié", () => {
    const play = (revealedItem: boolean) => {
      const { engine, state } = setupMove("spore", {
        foe: { typeOverride: [PokemonType.Flying], heldItemId: HeldItemId.IronBall, revealedItem },
      });
      const foe = state.pokemon.get("foe");
      if (!foe) {
        throw new Error("no foe");
      }
      postFieldTerrain(state, foe, FieldTerrain.Electric);
      return scoreAction(
        {
          kind: ActionKind.UseMove,
          pokemonId: "caster",
          moveId: "spore",
          targetPosition: FOE_TILE,
        },
        state,
        MOVES,
        engine,
        MEDIUM_PROFILE,
      );
    };

    expect(play(false)).toBeGreaterThan(0);
    expect(play(true)).toBe(-1);
  });
});

describe("the AI and its last Pokémon", () => {
  const dying = { currentHp: 1 };

  it.each(["explosion", "final-gambit"])(
    "still trades it with %s when another one remains",
    (moveId) => {
      const currentHp = 60;

      expect(
        score(moveId, { caster: { currentHp }, foe: dying, ally: { position: { x: 0, y: 0 } } }),
      ).toBeGreaterThan(0);
    },
  );

  it("refuses Explosion when one of two foes survives", () => {
    const play = (secondFoe: boolean) => {
      const { engine, state } = setupMove("explosion", {
        caster: { currentHp: 60 },
        foe: dying,
        ally: { position: { x: 0, y: 0 } },
      });
      const ally = state.pokemon.get("ally");
      if (!ally) {
        throw new Error("no ally");
      }
      ally.playerId = secondFoe ? PlayerId.Player2 : PlayerId.Player1;
      return scoreAction(
        {
          kind: ActionKind.UseMove,
          pokemonId: "caster",
          moveId: "explosion",
          targetPosition: CASTER_TILE,
        },
        state,
        MOVES,
        engine,
        HARD_PROFILE,
      );
    };

    expect(play(false)).toBeGreaterThan(0);
    expect(play(true)).toBeLessThan(0);
  });

  it.each([
    ["dodges", { statStages: { ...MockPokemon.base.statStages, evasion: 6 } }],
    ["is protected", { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } }],
  ] satisfies [string, Partial<PokemonInstance>][])(
    "refuses Explosion against a foe that %s",
    (_label, foe) => {
      const caster = { currentHp: 5 };

      expect(score("explosion", { caster, foe: { ...dying, ...foe } })).toBeLessThan(0);
    },
  );

  it.each(["explosion", "final-gambit"])("prefers a win to the draw of %s", (moveId) => {
    const board = { caster: { currentHp: 5 }, foe: { ...dying, moveIds: ["earthquake"] } };

    expect(score(moveId, board)).toBeGreaterThan(0);
    expect(score(moveId, board)).toBeLessThan(score("tackle", board));
  });

  it("doesn't waste Explosion on Moiteur", () => {
    expect(
      score("explosion", {
        caster: { currentHp: 5 },
        foe: { ...dying, abilityId: "damp" },
        ally: {},
      }),
    ).toBe(-1);
  });
});

describe("the AI and Vole-Force", () => {
  it("still heals with it when the Attack drop is blocked", () => {
    const foe = { abilityId: "clear-body" };

    expect(score("strength-sap", { caster: { currentHp: 50 }, foe })).toBeGreaterThan(0.4);
    expect(score("strength-sap", { foe })).toBe(-1);
  });
});

describe("the AI and a foe on its guard", () => {
  const on = (kind: DefensiveKind, orientation: Direction = Direction.West) => ({
    activeDefense: { kind, appliedAtAction: 0 },
    orientation,
  });

  it.each([HARD_PROFILE, MEDIUM_PROFILE])("only strikes Abri from behind", (profile) => {
    const play = (orientation: Direction) =>
      score("tackle", { profile, foe: on(DefensiveKind.Protect, orientation) });

    expect(play(Direction.West)).toBeLessThan(0);
    expect(play(Direction.North)).toBeLessThan(0);
    expect(play(Direction.East)).toBe(
      score("tackle", { profile, foe: { orientation: Direction.East } }),
    );
  });

  it("still falls for Abri on Facile", () => {
    const foe = on(DefensiveKind.Protect);

    expect(score("tackle", { profile: EASY_PROFILE, foe })).toBeGreaterThan(0);
  });

  it.each([
    ["Ruse", "feint", DefensiveKind.Protect],
    ["Charge into Garde Large", "tackle", DefensiveKind.WideGuard],
    ["Prescience", "future-sight", DefensiveKind.Protect],
  ])("goes on with %s", (_label, moveId, kind) => {
    expect(score(moveId, { foe: on(kind) })).toBeGreaterThan(0);
  });

  it("fears Riposte for a physical hit only", () => {
    const caster = { currentHp: 5 };
    const foe = on(DefensiveKind.Counter);

    expect(score("tackle", { caster, foe, ally: {} })).toBeLessThan(0);
    expect(score("tackle", { caster, foe: { ...foe, currentHp: 1 }, ally: {} })).toBeGreaterThan(0);
    expect(score("water-gun", { caster, foe, ally: {} })).toBeGreaterThan(0);
  });

  it("sees no K.O. through Ténacité", () => {
    expect(score("tackle", { foe: { ...on(DefensiveKind.Endure), currentHp: 5 } })).toBeLessThan(
      score("tackle", { foe: { currentHp: 5 } }),
    );
  });

  it("walks around Abri to strike its back", () => {
    const { engine, state } = setupMove("tackle", { foe: on(DefensiveKind.Protect) });
    const go = (destination: Position) =>
      scoreAction(
        { kind: ActionKind.Move, pokemonId: "caster", path: [destination] },
        state,
        MOVES,
        engine,
        HARD_PROFILE,
      );
    const beyond = { x: 2 * FOE_TILE.x - CASTER_TILE.x, y: 2 * FOE_TILE.y - CASTER_TILE.y };

    expect(go(beyond)).toBeGreaterThan(0);
    expect(go({ x: FOE_TILE.x, y: FOE_TILE.y + 1 })).toBeLessThanOrEqual(0);
  });

  it("fears Moiteur even under Abri", () => {
    const foe = { ...on(DefensiveKind.Protect), abilityId: "damp" };

    expect(score("explosion", { caster: { currentHp: 5 }, foe, ally: {} })).toBe(-1);
  });

  it("fears Riposte at the end of a rush", () => {
    const { engine, state } = setupMove("quick-attack", { foe: on(DefensiveKind.Counter) });
    const caster = state.pokemon.get("caster");
    const foe = state.pokemon.get("foe");
    const move = MOVES.get("quick-attack");
    if (!caster || !foe || !move) {
      throw new Error("incomplete board");
    }
    const far = { ...caster, position: { x: FOE_TILE.x + 2, y: FOE_TILE.y } };

    expect(engine.reflectedDamage(far, foe, move, 10)).toBe(20);
  });

  it("doesn't fear Riposte behind a Clone", () => {
    const caster = { currentHp: 5 };
    const clone = { substituteHp: 50 };

    expect(score("tackle", { caster, foe: { ...on(DefensiveKind.Counter), ...clone } })).toBe(
      score("tackle", { caster, foe: { orientation: Direction.West, ...clone } }),
    );
  });

  it("counts what Riposte sends back only when its holder is left standing", () => {
    const { engine } = setupMove("tackle");
    const range = engine.estimateDamage("caster", "tackle", "foe");
    if (!range) {
      throw new Error("no estimate");
    }
    const foe = { ...on(DefensiveKind.Counter), currentHp: range.max };
    const caster = { currentHp: 2 * range.max - 1 };

    expect(range.min).toBeLessThan(range.max);
    expect(score("tackle", { caster, foe })).toBeGreaterThan(0);
  });

  it.each([DefensiveKind.Protect, DefensiveKind.Endure])("keeps Abîme for later: %s", (kind) => {
    expect(score("fissure", { foe: on(kind) })).toBe(-1);
    expect(score("fissure")).toBeGreaterThan(0);
  });

  it("wears Prévention out with Double Pied only", () => {
    const foe = { ...on(DefensiveKind.QuickGuard), currentHp: 5 };

    expect(score("double-kick", { foe })).toBeGreaterThan(0);
    expect(score("tackle", { foe })).toBe(-1);
  });

  it("fears Riposte through a Clone with Infiltration", () => {
    const foe = { ...on(DefensiveKind.Counter), substituteHp: 50 };
    const caster = { currentHp: 5, abilityId: "infiltrator" };

    expect(score("tackle", { caster, foe, ally: {} })).toBeLessThan(0);
  });

  it("knows Baston strikes only once when alone", () => {
    const foe = on(DefensiveKind.QuickGuard);

    expect(score("beat-up", { foe })).toBe(-1);
    expect(score("beat-up", { foe, ally: {} })).toBeGreaterThan(0);
  });

  it("doesn't blow itself up beside an ally with Moiteur", () => {
    const foe = { currentHp: 1 };

    const board = { caster: { currentHp: 5, abilityId: "mold-breaker" }, foe };

    expect(score("explosion", { foe, ally: { abilityId: "damp" } })).toBe(-1);
    expect(score("explosion", { ...board, foe: { ...foe, abilityId: "damp" } })).not.toBe(-1);
  });

  it.each([
    ["Abri struck from behind", on(DefensiveKind.Protect, Direction.East)],
    ["Riposte", on(DefensiveKind.Counter)],
  ])("still blows up on %s", (_label, guard) => {
    const board = { caster: { currentHp: 5 }, ally: {} };

    expect(score("explosion", { ...board, foe: { currentHp: 1, ...guard } })).toBeGreaterThan(0);
  });
});

describe("the AI and Caboche-Kaboum", () => {
  const play = (situation: Parameters<typeof score>[1]) => score("mind-blown", situation);

  it("plays it for a K.O., or on a foe its HP can afford", () => {
    expect(play({ foe: { currentHp: 5 }, ally: { position: { x: 0, y: 5 } } })).toBeGreaterThan(0);
  });

  it("doesn't faint for a mere wound", () => {
    const ally = { position: { x: 0, y: 5 } };
    expect(play({ caster: { currentHp: 200 }, ally })).toBeLessThan(0);
    expect(play({ caster: { currentHp: 200, abilityId: "magic-guard" }, ally })).toBeGreaterThan(0);
  });

  it("doesn't throw it at Moiteur", () => {
    expect(play({ foe: { currentHp: 5, abilityId: "damp" } })).toBe(-1);
  });
});

describe("the AI and moves that serve once", () => {
  it("values Bluff by the blow it denies", () => {
    const foe = { moveIds: ["double-edge"] };
    const weak = { moveIds: ["splash"] };
    for (const profile of [MEDIUM_PROFILE, HARD_PROFILE]) {
      const caster = { currentHp: 60 };
      expect(score("fake-out", { caster, foe, profile })).toBeGreaterThan(
        score("fake-out", { caster, foe: weak, profile }) + 1,
      );
    }
  });

  it("reads the item and the ability behind the blow only once it may know them", () => {
    const foe = { moveIds: ["double-edge"] };
    const armed = [{ heldItemId: HeldItemId.ChoiceBand }, { abilityId: "huge-power" }];
    const bluff = (profile: AiProfile, hidden: Partial<PokemonInstance> = {}) =>
      score("fake-out", { caster: { currentHp: 200 }, foe: { ...foe, ...hidden }, profile });
    for (const hidden of armed) {
      expect(bluff(EASY_PROFILE, hidden)).toBe(bluff(EASY_PROFILE));
      expect(bluff(MEDIUM_PROFILE, hidden)).toBe(bluff(MEDIUM_PROFILE));
      expect(bluff(HARD_PROFILE, hidden)).toBeGreaterThan(bluff(HARD_PROFILE));
    }
  });

  it.each([
    ["recharges", { recharging: true }],
    ["falls to the hit", { currentHp: 1 }],
  ])("counts no turn denied by Bluff to a foe that %s", (_label, foe) => {
    for (const profile of [EASY_PROFILE, MEDIUM_PROFILE, HARD_PROFILE]) {
      const against = (moveId: string) =>
        score("fake-out", {
          caster: { currentHp: 60 },
          foe: { ...foe, moveIds: [moveId] },
          profile,
        });
      expect(against("double-edge")).toBeCloseTo(against("splash"));
    }
  });

  it.each(["inner-focus", "shield-dust"])(
    "denies no turn to a holder of %s, once it knows of it",
    (abilityId) => {
      const foe = { moveIds: ["double-edge"], abilityId };
      const bluff = (against: Partial<PokemonInstance>, profile: AiProfile) =>
        score("fake-out", { caster: { currentHp: 60 }, foe: against, profile });
      const scared = { ...foe, abilityId: undefined };

      expect(bluff(foe, MEDIUM_PROFILE)).toBe(bluff(scared, MEDIUM_PROFILE));
      expect(bluff({ ...foe, revealedAbility: true }, MEDIUM_PROFILE)).toBeLessThan(
        bluff(scared, MEDIUM_PROFILE),
      );
      expect(bluff(foe, HARD_PROFILE)).toBeLessThan(bluff(scared, HARD_PROFILE));
    },
  );

  it("cries for a Dragon rather than pass, at every level, until its crit is sure", () => {
    const cheer = (
      critStageBoost: number,
      profile: AiProfile,
      type: PokemonType = PokemonType.Dragon,
      foe: Partial<PokemonInstance> = { position: { x: 5, y: 5 } },
    ) => {
      const { engine, state } = setupMove("dragon-cheer", {
        caster: { moveIds: ["dragon-cheer", "tackle"] },
        ally: { critStageBoost, typeOverride: [type] },
        foe,
      });
      return scoreAction(
        {
          kind: ActionKind.UseMove,
          pokemonId: "caster",
          moveId: "dragon-cheer",
          targetPosition: ALLY_TILE,
        },
        state,
        MOVES,
        engine,
        profile,
      );
    };
    for (const profile of [EASY_PROFILE, MEDIUM_PROFILE, HARD_PROFILE]) {
      expect(cheer(0, profile)).toBeGreaterThan(FACING_THE_FOE);
      expect(cheer(3, profile)).toBeLessThan(0);
      for (const foe of [{ position: { x: 5, y: 5 } }, { position: FOE_TILE }]) {
        const first = cheer(0, profile, PokemonType.Normal, foe);
        expect(first).toBeLessThan(cheer(0, profile, PokemonType.Dragon, foe));
        expect(first).toBeLessThanOrEqual(cheer(1, profile, PokemonType.Normal, foe));
      }
    }
  });
});
