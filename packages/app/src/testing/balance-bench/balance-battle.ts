import {
  ActionKind,
  AiDifficulty,
  type BattleEvent,
  BattleEventType,
  createPrng,
  DEFAULT_BATTLE_LEVEL,
  type MapDefinition,
  PlacementMode,
  PlacementPhase,
  type PlacementTeam,
  PlayerController,
  PlayerId,
  profileForDifficulty,
  type TeamSelection,
} from "@pokemon-tactic/core";
import { scoreAction } from "@pokemon-tactic/core/testing";
import { AiTeamController, createBattleFromPlacements } from "@pokemon-tactic/view-core";
import { buildTeamOverrides } from "../../team/build-overrides";
import type { Card, Pairing } from "./balance-teams";

/** Far beyond the longest battle seen to end: the players would have given up. */
const MAX_ACTIONS = 3000;
const SIDES = [PlayerId.Player1, PlayerId.Player2] as const;

export interface MoveRecord {
  /** Turns the move was on the menu. */
  offered: number;
  /** Turns where the AI saw some good in it, wherever it could aim. */
  liked: number;
  used: number;
  /** HP taken from foes and from allies, in shares of the target's full HP. */
  damage: number;
  allyDamage: number;
  kos: number;
  failed: number;
  /** Statuses, stat stages and other lasting changes that followed. */
  effects: number;
  healed: number;
}

export interface MonRecord {
  pokemonId: string;
  buildId: string;
  variation?: string;
  ability: string;
  item: string | null;
  team: 0 | 1;
  turns: number;
  /** Actions played when it last fell. */
  fellAt?: number;
  /** HP taken from foes, in shares of the target's full HP, whatever the way. */
  damage: number;
  taken: number;
  kos: number;
  abilityShown: number;
  itemShown: number;
  hasMegaEvolved: boolean;
  moves: Record<string, MoveRecord>;
}

export interface BattleRecord {
  key: string;
  mapId: string;
  seed: number;
  /** The team that sits on the first side. */
  firstTeam: 0 | 1;
  /** Against a rival AI, the team this repository's AI played. */
  ownTeam?: 0 | 1;
  /** Team that won, null for a draw, absent for a battle that never ended. */
  winner?: 0 | 1 | null;
  actions: number;
  turns: number;
  standing: [number, number];
  firstToPlay: 0 | 1;
  refused: string[];
  error?: string;
  mons: MonRecord[];
}

/** The AI of one side, from this repository or from an older copy of it. */
export type AiModule = Pick<typeof import("@pokemon-tactic/view-core"), "AiTeamController"> &
  Pick<typeof import("@pokemon-tactic/core"), "profileForDifficulty">;

export interface BattleOptions {
  onPlay?: (line: string) => void;
  difficulty?: AiDifficulty;
  /** Who plays each team of the pairing: this repository's AI unless told otherwise. */
  ais?: readonly [AiModule, AiModule];
}

const round = (value: number): number => Math.round(value * 1000) / 1000;

function newMon({ slot, buildId, variation }: Card, team: 0 | 1): MonRecord {
  return {
    pokemonId: slot.pokemonId,
    buildId,
    ...(variation === undefined ? {} : { variation }),
    ability: slot.ability,
    item: slot.heldItemId ?? null,
    team,
    turns: 0,
    damage: 0,
    taken: 0,
    kos: 0,
    abilityShown: 0,
    itemShown: 0,
    hasMegaEvolved: false,
    moves: Object.fromEntries(
      slot.moveIds.map((id) => [
        id,
        {
          offered: 0,
          liked: 0,
          used: 0,
          damage: 0,
          allyDamage: 0,
          kos: 0,
          failed: 0,
          effects: 0,
          healed: 0,
        },
      ]),
    ),
  };
}

const EFFECT_EVENTS: ReadonlySet<string> = new Set([
  BattleEventType.StatusApplied,
  BattleEventType.StatChanged,
  BattleEventType.Drowsy,
  BattleEventType.Cursed,
  BattleEventType.AuraPosted,
  BattleEventType.SubstitutePosted,
  BattleEventType.WeatherSet,
  BattleEventType.FieldTerrainPosted,
  BattleEventType.FieldGlobalPosted,
  BattleEventType.DistortionPosted,
  BattleEventType.EntryHazardPosted,
  BattleEventType.TailwindSet,
  BattleEventType.MoveDisabled,
  BattleEventType.MoveEncored,
  BattleEventType.DefenseActivated,
  BattleEventType.TypeChanged,
  BattleEventType.AbilityChanged,
  BattleEventType.ItemKnockedOff,
  BattleEventType.ItemStolen,
  BattleEventType.ItemsSwapped,
  BattleEventType.KnockbackApplied,
  BattleEventType.PerishAuraPosted,
  BattleEventType.WishPosted,
  BattleEventType.PokemonRevived,
]);

const FAILURE_EVENTS: ReadonlySet<string> = new Set([
  BattleEventType.MoveMissed,
  BattleEventType.MoveFailed,
  BattleEventType.StatusImmune,
  BattleEventType.ItemMoveFailed,
]);

/**
 * Plays one battle between two AIs, Difficile by default, through the very path the Combat mode
 * takes: placement, level 50, `AiTeamController`. `firstTeam` sits on the first side.
 */
export function playBattle(
  pairing: Pairing,
  firstTeam: 0 | 1,
  map: MapDefinition,
  { onPlay, difficulty = AiDifficulty.Hard, ais }: BattleOptions = {},
): BattleRecord {
  const { key, mapId, seed } = pairing;
  const seats = firstTeam === 0 ? ([0, 1] as const) : ([1, 0] as const);
  const selections: TeamSelection[] = seats.map((team, side) => ({
    playerId: SIDES[side] ?? PlayerId.Player1,
    pokemonDefinitionIds: pairing.teams[team].map(({ slot }) => slot.pokemonId),
    controller: PlayerController.Ai,
    slots: pairing.teams[team].map(({ slot }) => slot),
  }));
  const teams: PlacementTeam[] = selections.map(
    ({ playerId, pokemonDefinitionIds, controller }, side) => ({
      playerId,
      controller,
      availablePokemonIds: pokemonDefinitionIds.map((id) => `p${side + 1}-${id}`),
    }),
  );
  const mons = new Map<string, MonRecord>(
    seats.flatMap((team, side) =>
      pairing.teams[team].map(
        (card) => [`p${side + 1}-${card.slot.pokemonId}`, newMon(card, team)] as const,
      ),
    ),
  );
  const record: BattleRecord = {
    key,
    mapId,
    seed,
    firstTeam,
    actions: 0,
    turns: 0,
    standing: [0, 0],
    firstToPlay: 0,
    refused: [],
    mons: [...mons.values()],
  };
  const format = map.formats.find(({ teamCount }) => teamCount === SIDES.length);
  if (format === undefined) {
    throw new Error(`No duel on ${mapId}`);
  }
  const placements = new PlacementPhase(
    map,
    teams,
    format,
    PlacementMode.Alternating,
    seed,
  ).autoPlaceAll({ x: Math.floor(map.width / 2), y: Math.floor(map.height / 2) });
  const { engine, moveDefinitions } = createBattleFromPlacements({
    map,
    teams,
    placements,
    seed,
    creationRng: createPrng(seed),
    ...buildTeamOverrides({ teams: selections }),
    formatRules: { adjustLevel: DEFAULT_BATTLE_LEVEL },
  });
  const profile = profileForDifficulty(difficulty);
  const maxHpOf = (id: string): number => engine.getGameState("").pokemon.get(id)?.maxHp ?? 1;
  /** HP before the play being read: an amount tells the whole blow, even beyond what was left. */
  const hpLeft = new Map<string, number>();
  const readHp = (): void => {
    for (const { id, currentHp } of engine.getGameState("").pokemon.values()) {
      hpLeft.set(id, currentHp);
    }
  };

  const read = (events: readonly BattleEvent[], actorId?: string, moveId?: string): void => {
    const actor = actorId === undefined ? undefined : mons.get(actorId);
    const move = moveId === undefined ? undefined : actor?.moves[moveId];
    let hasFailed = false;
    for (const event of events) {
      if (EFFECT_EVENTS.has(event.type) && move) {
        move.effects += 1;
      }
      if (FAILURE_EVENTS.has(event.type)) {
        hasFailed = true;
      }
      switch (event.type) {
        case BattleEventType.DamageDealt: {
          const target = mons.get(event.targetId);
          const before = hpLeft.get(event.targetId) ?? 0;
          const lost = Math.min(event.amount, before);
          hpLeft.set(event.targetId, before - lost);
          const share = lost / maxHpOf(event.targetId);
          if (!target || event.isPaid || event.recoil) {
            break;
          }
          target.taken += share;
          if (actor && target.team !== actor.team) {
            actor.damage += share;
          }
          if (move && target !== actor) {
            move[target.team === actor?.team ? "allyDamage" : "damage"] += share;
          }
          break;
        }
        case BattleEventType.HpRestored:
          hpLeft.set(event.pokemonId, (hpLeft.get(event.pokemonId) ?? 0) + event.amount);
          if (move) {
            move.healed += event.amount / maxHpOf(event.pokemonId);
          }
          break;
        case BattleEventType.PokemonKo: {
          const fallen = mons.get(event.pokemonId);
          if (fallen) {
            fallen.fellAt = record.actions;
            if (actor && fallen.team !== actor.team) {
              actor.kos += 1;
              if (move) {
                move.kos += 1;
              }
            }
          }
          break;
        }
        case BattleEventType.AbilityActivated: {
          const holder = mons.get(event.pokemonId);
          if (holder?.ability === event.abilityId) {
            holder.abilityShown += 1;
          }
          break;
        }
        case BattleEventType.HeldItemActivated:
        case BattleEventType.HeldItemConsumed: {
          const holder = mons.get(event.pokemonId);
          if (holder?.item === event.itemId) {
            holder.itemShown += 1;
          }
          break;
        }
        case BattleEventType.MegaEvolved: {
          const holder = mons.get(event.pokemonId);
          if (holder) {
            holder.hasMegaEvolved = true;
          }
          break;
        }
        case BattleEventType.BattleEnded: {
          const isFirstSide = event.winnerId === SIDES[0];
          record.winner = event.winnerId === null ? null : seats[isFirstSide ? 0 : 1];
          break;
        }
      }
    }
    if (move && hasFailed) {
      move.failed += 1;
    }
  };

  const { insistence } = pairing;
  if (insistence !== undefined) {
    const holderId = `p${firstTeam + 1}-${insistence.pokemonId}`;
    const legalActions = engine.getLegalActions.bind(engine);
    // The scorer asks for the legal actions too: it must get them all.
    let isScoring = false;
    engine.getLegalActions = (playerId) => {
      const legal = legalActions(playerId);
      const state = engine.getGameState(playerId);
      const { activePokemonId, pokemon } = state;
      if (isScoring || activePokemonId !== holderId) {
        return legal;
      }
      isScoring = true;
      const healthyFoes = [...pokemon.values()].filter(
        (mon) => mon.playerId !== playerId && mon.currentHp > 0 && mon.statusEffects.length === 0,
      );
      const wanted = legal.filter(
        (action) =>
          action.kind === ActionKind.UseMove &&
          action.moveId === insistence.moveId &&
          engine
            .tilesHitBy(holderId, action.moveId, action.targetPosition)
            .some((tile) =>
              healthyFoes.some(({ position }) => position.x === tile.x && position.y === tile.y),
            ) &&
          scoreAction(action, state, moveDefinitions, engine, profile) > 0,
      );
      isScoring = false;
      return wanted.length > 0 ? wanted : legal;
    };
  }

  const offered = new Set<string>();
  const liked = new Set<string>();
  const submit = engine.submitAction.bind(engine);
  // The controller submits each choice once, on the very state it judged: the place to see what else it had.
  engine.submitAction = (playerId, action) => {
    const state = engine.getGameState(playerId);
    const actorId = state.activePokemonId;
    // What a move seemed worth is asked of this repository's AI: it says nothing of a duel.
    for (const legal of ais === undefined ? engine.getLegalActions(playerId) : []) {
      if (legal.kind === ActionKind.UseMove) {
        offered.add(legal.moveId);
        if (
          !liked.has(legal.moveId) &&
          scoreAction(legal, state, moveDefinitions, engine, profile) > 0
        ) {
          liked.add(legal.moveId);
        }
      }
    }
    const moveId = action.kind === ActionKind.UseMove ? action.moveId : undefined;
    readHp();
    const result = submit(playerId, action);
    record.actions += 1;
    if (result.success) {
      const move = moveId === undefined ? undefined : mons.get(actorId)?.moves[moveId];
      if (move) {
        move.used += 1;
      }
      read(result.events, actorId, moveId);
    } else {
      record.refused.push(`${result.error}: ${JSON.stringify(action)}`);
    }
    onPlay?.(
      `${record.actions} ${actorId} ${JSON.stringify(action)} ${result.events
        .map((event) => JSON.stringify(event))
        .join(" ")}`,
    );
    return result;
  };

  try {
    readHp();
    read(engine.consumeStartupEvents());
    const controllers = new Map(
      SIDES.map((id, side) => {
        const ai = ais?.[seats[side] ?? 0] ?? { AiTeamController, profileForDifficulty };
        return [
          id as string,
          new ai.AiTeamController(
            engine,
            id,
            ai.profileForDifficulty(difficulty),
            createPrng(seed * 7 + side * 13 + 1),
            moveDefinitions,
          ),
        ];
      }),
    );
    const activeMon = () => {
      const state = engine.getGameState("");
      return state.pokemon.get(state.activePokemonId);
    };
    record.firstToPlay = activeMon()?.playerId === SIDES[0] ? 0 : 1;
    while (record.winner === undefined && record.actions < MAX_ACTIONS) {
      const active = activeMon();
      const controller = active && controllers.get(active.playerId);
      if (!active || !controller) {
        throw new Error("Nobody's turn");
      }
      const before = record.actions;
      offered.clear();
      liked.clear();
      controller.playTurn();
      if (record.actions === before) {
        throw new Error(`${active.id} has nothing to play`);
      }
      record.turns += 1;
      const mon = mons.get(active.id);
      if (mon) {
        mon.turns += 1;
        for (const [moveId, move] of Object.entries(mon.moves)) {
          move.offered += offered.has(moveId) ? 1 : 0;
          move.liked += liked.has(moveId) ? 1 : 0;
        }
      }
    }
  } catch (error) {
    record.error = error instanceof Error ? (error.stack ?? error.message) : String(error);
  }
  for (const [id, mon] of mons) {
    if ((engine.getGameState("").pokemon.get(id)?.currentHp ?? 0) > 0) {
      record.standing[mon.team] += 1;
    }
    mon.damage = round(mon.damage);
    mon.taken = round(mon.taken);
    for (const move of Object.values(mon.moves)) {
      move.damage = round(move.damage);
      move.allyDamage = round(move.allyDamage);
      move.healed = round(move.healed);
    }
  }
  return record;
}
