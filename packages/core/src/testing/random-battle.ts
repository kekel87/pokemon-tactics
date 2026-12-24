import {
  abilityHandlers,
  BATTLE_FORMS,
  loadAllPokemonTypes,
  loadData,
  MEGA_STONES,
  typeChart,
} from "@pokemon-tactic/data";
import { HARD_PROFILE } from "../ai/ai-profiles";
import { pickScoredAction } from "../ai/scored-ai";
import { BattleEngine } from "../battle/BattleEngine";
import { ActionKind } from "../enums/action-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PlayerId } from "../enums/player-id";
import { PokemonGender } from "../enums/pokemon-gender";
import { TerrainType } from "../enums/terrain-type";
import type { Action } from "../types/action";
import type { MoveDefinition } from "../types/move-definition";
import { createPrng, type RandomFn } from "../utils/prng";
import { battleFormTraits } from "./battle-form-mon";
import { MockBattle } from "./mock-battle";
import { MockPokemon } from "./mock-pokemon";

const GRID_SIZE = 7;
const MON_COUNT = 6;
/** Keeps the dice of the battle apart from the ones that drew its teams. */
const ENGINE_SEED_OFFSET = 1_000_000;

/** Species that change form in battle, and the moves that make them do it, for `buildRandomBattle`. */
export const FORM_SPECIES: readonly string[] = Object.keys(BATTLE_FORMS);
export const FORM_MOVES: readonly string[] = [
  "iron-head",
  "kings-shield",
  "relic-song",
  "flip-turn",
  "surf",
  "dive",
  "aura-wheel",
  "snowscape",
  "recover",
  "transform",
  "skill-swap",
];

/** A Mega Stone means something in the hands of its own species only: drawn at random, it is a blank. */
const ORDINARY_ITEMS = Object.values(HeldItemId).filter((itemId) => !MEGA_STONES.has(itemId));

const data = loadData();
const pokemonTypes = loadAllPokemonTypes();

function pickFrom<T>(list: readonly T[], random: RandomFn): T {
  const picked = list[Math.floor(random() * list.length)];
  if (picked === undefined) {
    throw new Error("empty list");
  }
  return picked;
}

/** Its only talent, unless the one that changes its form is a hidden or special one. */
function formTalent(definitionId: string): { abilityId?: string } {
  if (definitionId.startsWith("darmanitan")) {
    return { abilityId: "zen-mode" };
  }
  return definitionId.startsWith("zygarde") ? { abilityId: "power-construct" } : {};
}

/**
 * Six mons split evenly between `camps` (three against three by default), everything drawn from
 * `seed`: species, talents, items, moves and reliefs. The same seed always builds the same battle.
 * `signatureMoves`: one of them goes to every mon. `species`: who may be drawn, the whole roster by
 * default; the ones that change form keep their forms, stats and talent.
 */
export function buildRandomBattle(
  seed: number,
  signatureMoves: readonly string[] = [],
  camps: 2 | 3 | 6 = 2,
  species: readonly string[] = data.pokemon.map(({ id }) => id),
) {
  const random = createPrng(seed);
  const pick = <T>(list: readonly T[]): T => pickFrom(list, random);
  const team = Array.from({ length: MON_COUNT }, (_, index) => {
    const maxHp = 60 + Math.floor(random() * 300);
    const camp = Math.floor((index * camps) / MON_COUNT);
    const moveIds = Array.from({ length: 4 }, () => pick(data.moves).id);
    const definitionId = pick(species);
    const abilityId = pick(abilityHandlers).id;
    return MockPokemon.fresh(MockPokemon.base, {
      id: `mon-${index}`,
      playerId: Object.values(PlayerId)[camp],
      ...(definitionId in BATTLE_FORMS
        ? battleFormTraits(definitionId, formTalent(definitionId))
        : { definitionId, abilityId }),
      heldItemId: pick(ORDINARY_ITEMS),
      gender: pick(Object.values(PokemonGender)),
      position: { x: 1 + (index % 3) * 2, y: index < 3 ? 2 : 4 },
      currentHp: maxHp,
      maxHp,
      moveIds: signatureMoves.length === 0 ? moveIds : [pick(signatureMoves), ...moveIds.slice(1)],
    });
  });
  const state = MockBattle.stateFrom(team, GRID_SIZE, GRID_SIZE);
  for (const tile of state.grid.flat()) {
    if (random() < 0.15) {
      tile.terrain = pick(Object.values(TerrainType));
    }
    if (random() < 0.15) {
      tile.height = pick([0.5, 1, 2]);
    }
  }
  const moveRegistry = new Map(data.moves.map((move) => [move.id, move]));
  const engine = new BattleEngine(
    state,
    moveRegistry,
    typeChart,
    pokemonTypes,
    undefined,
    createPrng(seed + ENGINE_SEED_OFFSET),
    seed,
    undefined,
    data.abilityRegistry,
    data.itemRegistry,
  );
  return { engine, state, moveRegistry };
}

/** A legal action of the active mon: the hard AI's four times out of ten, any other one otherwise. */
export function pickRandomPlay(
  engine: BattleEngine,
  moveRegistry: Map<string, MoveDefinition>,
  random: RandomFn,
): Action {
  const state = engine.getGameState("");
  const active = state.pokemon.get(state.activePokemonId);
  if (!active) {
    throw new Error("nobody's turn");
  }
  const legal = engine.getLegalActions(active.playerId);
  if (random() < 0.4) {
    return pickScoredAction(legal, state, moveRegistry, engine, HARD_PROFILE, random);
  }
  const kind = pickFrom([...new Set(legal.map((action) => action.kind))], random);
  return pickFrom(
    legal.filter((action) => action.kind === kind),
    random,
  );
}

/** Métronome, Assistance, Blabla Dodo, Mimique, Photocopie: a move that plays another one. */
export function isCallMove(
  action: Action,
  moveRegistry: ReadonlyMap<string, MoveDefinition>,
): action is Extract<Action, { kind: typeof ActionKind.UseMove }> {
  return (
    action.kind === ActionKind.UseMove && moveRegistry.get(action.moveId)?.callMove !== undefined
  );
}
