import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { StatName } from "../enums/stat-name";
import { FOE_TILE, MockPokemon, setupMove } from "../testing";
import { HARD_PROFILE } from "./ai-profiles";
import { pickScoredAction } from "./scored-ai";

const moveRegistry = new Map(loadData().moves.map((move) => [move.id, move]));

function choiceOf(isGoingNowhere: boolean) {
  const { engine, state } = setupMove("outrage", {
    caster: { definitionId: "girafarig" },
    foe: {
      definitionId: "archaludon",
      maxHp: 4000,
      currentHp: 4000,
      moveIds: ["reflect"],
      statStages: { ...MockPokemon.base.statStages, [StatName.Defense]: 6 },
    },
  });
  return pickScoredAction(
    engine.getLegalActions(PlayerId.Player1),
    state,
    moveRegistry,
    engine,
    { ...HARD_PROFILE, randomWeight: 0 },
    () => 0,
    0,
    isGoingNowhere,
  );
}

/** Suicune ne peut rien contre Munja (Garde Mystik) : ses Restes repaient chaque Clonage. */
function choiceOfHarmless(isGoingNowhere: boolean) {
  const { engine, state } = setupMove("substitute", {
    caster: { definitionId: "suicune", moveIds: ["substitute", "ice-beam"] },
    foe: { definitionId: "shedinja", abilityId: "wonder-guard", moveIds: ["shadow-sneak"] },
  });
  return pickScoredAction(
    engine.getLegalActions(PlayerId.Player1),
    state,
    moveRegistry,
    engine,
    { ...HARD_PROFILE, randomWeight: 0 },
    () => 0,
    0,
    isGoingNowhere,
  );
}

/** Mastouffe, presque K.O., mourrait sur le Casque Brut de Concombaffe, qui n'a aucune attaque. */
function choiceOfDoomed(isGoingNowhere: boolean) {
  const { engine, state } = setupMove("play-rough", {
    caster: { definitionId: "stoutland", maxHp: 160, currentHp: 15, moveIds: ["play-rough"] },
    foe: {
      definitionId: "pyukumuku",
      heldItemId: HeldItemId.RockyHelmet,
      moveIds: ["counter"],
    },
  });
  return pickScoredAction(
    engine.getLegalActions(PlayerId.Player1),
    state,
    moveRegistry,
    engine,
    { ...HARD_PROFILE, randomWeight: 0 },
    () => 0,
    0,
    isGoingNowhere,
  );
}

/** Hypnomade ne sait que Dévorêve, et sa cible est éveillée. */
function choiceOfDreamEater() {
  const { engine, state } = setupMove("dream-eater", {
    caster: { definitionId: "hypno", moveIds: ["dream-eater"] },
    foe: { definitionId: "snorlax", moveIds: ["tackle"] },
  });
  return pickScoredAction(
    engine.getLegalActions(PlayerId.Player1),
    state,
    moveRegistry,
    engine,
    { ...HARD_PROFILE, randomWeight: 0 },
    () => 0,
    0,
    true,
  );
}

describe("un combat qui n'avance plus", () => {
  it("ne fait pas jouer une attaque qui échouera à coup sûr", () => {
    expect(choiceOfDreamEater()).not.toMatchObject({ kind: ActionKind.UseMove });
  });

  it("fait frapper l'IA même si le coup doit lui coûter son dernier Pokémon", () => {
    expect(choiceOfDoomed(false)).not.toMatchObject({ kind: ActionKind.UseMove });
    expect(choiceOfDoomed(true)).toMatchObject({
      kind: ActionKind.UseMove,
      moveId: "play-rough",
      targetPosition: FOE_TILE,
    });
  });

  it("fait renoncer l'IA au Clonage, qui le ferait durer sans fin", () => {
    expect(choiceOfHarmless(false)).toMatchObject({ moveId: "substitute" });
    expect(choiceOfHarmless(true)).not.toMatchObject({ moveId: "substitute" });
  });

  it("pousse l'IA à frapper avec Colère, qu'elle juge d'ordinaire trop coûteuse", () => {
    expect(choiceOf(false)).not.toMatchObject({ kind: ActionKind.UseMove });
    expect(choiceOf(true)).toMatchObject({
      kind: ActionKind.UseMove,
      moveId: "outrage",
      targetPosition: FOE_TILE,
    });
  });
});
