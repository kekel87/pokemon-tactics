import {
  createPrng,
  type HeldItemId,
  type MoveDefinition,
  type RandomFn,
  type TeamSlot,
  validateTeamSet,
} from "@pokemon-tactic/core";
import {
  getLegalMoves,
  getPokemonAbilities,
  isFinalEvolutionStage,
  loadData,
  type OpSet,
} from "@pokemon-tactic/data";
import { MAPS_REGISTRY } from "../../maps/maps-registry";
import {
  getOpSetsByPokemonId,
  getPlayablePokemon,
  getTeamBuilderRegistry,
} from "../../team/team-builder-data";
import { slotFromOpSet } from "../../team/team-helpers";
import { sensibleItemsFor } from "./item-choices";

const TEAM_SIZE = 6;

/** What was changed in a build, one thing at most, to compare it with the same Pokémon left alone. */
export const Variation = { Ability: "ability", Item: "item", Move: "move" } as const;
export type Variation = (typeof Variation)[keyof typeof Variation];

export interface Card {
  slot: TeamSlot;
  buildId: string;
  variation?: Variation;
}

/** Two teams, a map and a seed: played twice, each team on each side. */
export interface Pairing {
  key: string;
  mapId: string;
  seed: number;
  teams: readonly [readonly Card[], readonly Card[]];
  /** See `Trial.insistsOn`: the first team's Pokémon that plays it. */
  insistence?: { pokemonId: string; moveId: string };
}

/** One thing to try on one Pokémon: the same teams are played with and without it. */
export interface Trial {
  id: string;
  buildId: string;
  change: Partial<Pick<TeamSlot, "ability" | "heldItemId" | "moveIds">>;
  /**
   * Status move the AI must play as soon as it reaches a foe without any major status: tells a move the
   * AI misjudges from one that is seldom worth its turn.
   */
  insistsOn?: string;
}

const { validator } = getTeamBuilderRegistry();
const gameData = loadData();
const moveById = new Map(gameData.moves.map((move) => [move.id, move]));
const pokemonById = new Map(gameData.pokemon.map((pokemon) => [pokemon.id, pokemon]));

/** Same pool as the game's own random teams: a build, and the last stage of its evolution. */
const POOL: readonly (readonly OpSet[])[] = getPlayablePokemon().flatMap(({ id }) => {
  const builds = getOpSetsByPokemonId(id);
  return isFinalEvolutionStage(id) && builds.length > 0 ? [builds] : [];
});

function shuffled<T>(items: readonly T[], random: RandomFn): T[] {
  const result = [...items];
  for (let last = result.length - 1; last > 0; last--) {
    const other = Math.floor(random() * (last + 1));
    [result[last], result[other]] = [result[other] as T, result[last] as T];
  }
  return result;
}

const pick = <T>(items: readonly T[], random: RandomFn): T | undefined =>
  items[Math.floor(random() * items.length)];

function fits(team: readonly Card[], { slot }: Card): boolean {
  const dexNumber = validator.getDexNumber(slot.pokemonId);
  return (
    team.length < TEAM_SIZE &&
    !team.some(
      ({ slot: other }) =>
        validator.getDexNumber(other.pokemonId) === dexNumber ||
        (slot.heldItemId !== undefined && other.heldItemId === slot.heldItemId),
    )
  );
}

function assertLegal(team: readonly Card[]): void {
  const slots = team.map(({ slot }) => slot);
  const { errors } = validateTeamSet(
    { id: "bench", name: "bench", slots, createdAt: 0, updatedAt: 0 },
    { registry: validator },
  );
  if (errors.length > 0 || team.length !== TEAM_SIZE) {
    throw new Error(`Illegal team: ${JSON.stringify({ errors, slots })}`);
  }
}

/** Puts each card in the first team that takes it. The last cards may stay without a full team. */
function dealTeams(random: RandomFn): Card[][] {
  const teams: Card[][] = [];
  for (const builds of shuffled(POOL, random)) {
    const cards = shuffled(builds, random).map((build) => ({
      slot: slotFromOpSet(build, undefined, random),
      buildId: build.id,
    }));
    const [first] = cards;
    if (first === undefined) {
      continue;
    }
    const home = teams.find((team) => cards.some((card) => fits(team, card)));
    if (home === undefined) {
      teams.push([first]);
    } else {
      home.push(cards.find((card) => fits(home, card)) ?? first);
    }
  }
  return teams.filter((team) => team.length === TEAM_SIZE);
}

function movesOf(slot: TeamSlot): MoveDefinition[] {
  return slot.moveIds.flatMap((id) => moveById.get(id) ?? []);
}

function vary(card: Card, team: readonly Card[], random: RandomFn): Card {
  const { slot } = card;
  const pokemon = pokemonById.get(slot.pokemonId);
  const draw = random();
  if (pokemon === undefined) {
    throw new Error(`Unknown Pokémon: ${slot.pokemonId}`);
  }
  if (draw < 0.3) {
    const abilities = getPokemonAbilities(slot.pokemonId).all.filter((id) =>
      validator.abilityIds.has(id),
    );
    const ability = pick([...new Set(abilities)], random);
    return ability === undefined
      ? card
      : { ...card, slot: { ...slot, ability }, variation: Variation.Ability };
  }
  if (draw < 0.6) {
    const taken = new Set(team.map(({ slot: other }) => other.heldItemId));
    const items = [
      ...new Set<HeldItemId | undefined>([
        slot.heldItemId,
        ...sensibleItemsFor(pokemon, movesOf(slot)).filter((id) => !taken.has(id)),
      ]),
    ];
    const heldItemId = pick(items, random);
    return heldItemId === undefined
      ? card
      : { ...card, slot: { ...slot, heldItemId }, variation: Variation.Item };
  }
  const known = new Set(slot.moveIds);
  const learnable = [...getLegalMoves(slot.pokemonId)].filter(
    (id) => validator.moveIds.has(id) && !known.has(id),
  );
  const moveId = pick(learnable, random);
  const place = Math.floor(random() * slot.moveIds.length);
  return moveId === undefined
    ? card
    : {
        ...card,
        slot: {
          ...slot,
          moveIds: slot.moveIds.map((id, index) => (index === place ? moveId : id)),
        },
        variation: Variation.Move,
      };
}

const mapOf = (index: number): string => MAPS_REGISTRY[index % MAPS_REGISTRY.length]?.id ?? "";

/** Every species of the pool once: about fifty pairings. `isVaried` changes one thing in each build. */
export function dealDeck(deck: number, isVaried: boolean): Pairing[] {
  const random = createPrng(deck * 1_000_003 + (isVaried ? 500_009 : 0));
  const teams = dealTeams(random);
  if (isVaried) {
    for (const team of teams) {
      for (const [index, card] of team.entries()) {
        team[index] = vary(card, team, random);
      }
    }
  }
  teams.forEach(assertLegal);
  const series = isVaried ? "varied" : "roster";
  return Array.from({ length: Math.floor(teams.length / 2) }, (_, index) => ({
    key: `${series}-${deck}-${index}`,
    mapId: mapOf(deck + index),
    seed: Math.floor(random() * 0x7fffffff),
    teams: [teams[index * 2] ?? [], teams[index * 2 + 1] ?? []] as const,
  }));
}

/** The same teams with the build left alone, then with the change. */
export function dealTrial(trial: Trial, round: number): Pairing[] {
  let hash = 0;
  for (const letter of trial.buildId) {
    hash = (hash * 31 + letter.charCodeAt(0)) % 1_000_003;
  }
  const random = createPrng(round * 7_000_003 + hash);
  const build = POOL.flat().find(({ id }) => id === trial.buildId);
  if (build === undefined) {
    throw new Error(`Unknown build: ${trial.buildId}`);
  }
  const builtSlot = slotFromOpSet(build, undefined, random);
  const changed: Card = { slot: { ...builtSlot, ...trial.change }, buildId: build.id };
  // An insistence compares two ways to play the same build.
  const plain: Card =
    trial.insistsOn === undefined ? { slot: builtSlot, buildId: build.id } : changed;
  const seed = Math.floor(random() * 0x7fffffff);
  // Nobody else holds either item, so both teams differ by that one card only.
  const mates = dealTeams(random)
    .flat()
    .filter(({ slot }) => slot.heldItemId !== changed.slot.heldItemId);
  const own: Card[] = [plain];
  const foes: Card[] = [];
  for (const card of mates) {
    if (fits(own, card)) {
      own.push(card);
    } else if (fits(foes, card)) {
      foes.push(card);
    }
  }
  const place = round % TEAM_SIZE;
  return [plain, changed].map((card, index) => {
    const mine = [...own.slice(1, place + 1), card, ...own.slice(place + 1)];
    assertLegal(mine);
    assertLegal(foes);
    return {
      key: `${trial.id}-${round}-${index === 0 ? "without" : "with"}`,
      mapId: mapOf(round),
      seed,
      teams: [mine, foes] as const,
      ...(index === 0 || trial.insistsOn === undefined
        ? {}
        : { insistence: { pokemonId: card.slot.pokemonId, moveId: trial.insistsOn } }),
    };
  });
}
