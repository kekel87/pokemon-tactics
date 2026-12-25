import {
  type Action,
  ActionKind,
  ADVENTURE_ITEMS,
  AdventureItemEffectKind,
  AdventureItemId,
  BALL_RANGE,
  BattleEventType,
  type BattleState,
  ballCaptureChance,
  countsForSide,
  createPrng,
  HARD_PROFILE,
  ITEM_RANGE,
  isAdventureItemId,
  manhattanDistance,
  PlayerId,
  type PokemonInstance,
} from "@pokemon-tactic/core";
import { AiTeamController, type BattleSetupResult } from "@pokemon-tactic/view-core";
import {
  type AdventureCombatContext,
  beginEncounter,
  foeAiProfile,
} from "../../adventure/campaign/adventure-combat";
import { assistedPlacementFor } from "../../adventure/campaign/assisted-placement";
import { battleFormat } from "../../adventure/campaign/close-spawn-zones";
import type { CombatSetup } from "../../app/screens";
import { buildBattle } from "../../babylon/battle-resume";
import { drawAssistedPlacements, placementTeamsOf } from "../../babylon/placement-flow";
import { loadTiledMap } from "../../maps/load-tiled-map";

/** Au-delà, le combat ne finira pas : le joueur simulé le quitte et le rapport le dit. */
const MAX_TURNS = 1000;
/** Tours où l'équipe retient ses coups pour laisser le dresseur lancer ses balls. */
const MAX_HELD_TURNS = 30;
const BALL_WORTH_THROWING = 0.3;
const HP_RATIO_WORTH_THROWING = 0.5;
const HP_RATIO_TO_HEAL = 0.45;

export interface RobotBattle {
  readonly state: BattleState;
  readonly context: AdventureCombatContext;
  readonly turns: number;
  /** Arrêté par la borne de tours, ou par un tour où plus rien ne se joue. */
  readonly stalled: boolean;
  /** Le moteur a annoncé la fin : sans elle, l'écran de combat attendrait toujours. */
  readonly ended: boolean;
  /** Actions que le moteur a refusées à l'IA. */
  readonly refused: readonly string[];
  /** Attaques perdues parce qu'un Pokémon venu d'ailleurs n'a pas obéi. */
  readonly ignoredOrders: number;
  /** Les Méga-Évolutions du combat, des deux camps (`lucario-mega`). */
  readonly megas: readonly string[];
}

interface RobotBattleOptions {
  readonly mapUrl: string;
  readonly setup: CombatSetup;
  readonly seed: number;
  /** Une espèce sauvage que le joueur veut capturer. */
  readonly wants: (species: string) => boolean;
  /** Dépenser ses soins dans ce combat. */
  readonly heals: boolean;
}

/** Un combat d'Aventure sans écran : placement « Auto », vrai moteur, une IA par camp. */
export async function playRobotBattle(options: RobotBattleOptions): Promise<RobotBattle> {
  const { setup, seed } = options;
  const context = setup.adventure;
  if (context === undefined) {
    throw new Error("not an Adventure battle");
  }
  const { map } = await loadTiledMap(options.mapUrl);
  const format = battleFormat(map, setup.formatKey, setup.teams);
  if (format === undefined) {
    throw new Error(`Map "${options.mapUrl}" has no formats`);
  }
  const placementTeams = placementTeamsOf(setup.teams);
  const placements = drawAssistedPlacements({
    map,
    format,
    placementTeams,
    assisted: assistedPlacementFor(context.trainerIds, format, map),
    randomSeed: seed,
  });
  beginEncounter(context.encounter);
  const battle = buildBattle({ setup, placementTeams, placements, seed }, map);
  battle.engine.consumeStartupEvents();

  const refused = watchRefusals(battle);
  let ended = false;
  battle.engine.on(BattleEventType.BattleEnded, () => {
    ended = true;
  });
  let ignoredOrders = 0;
  battle.engine.on(BattleEventType.OrderIgnored, () => {
    ignoredOrders++;
  });
  const megas: string[] = [];
  battle.engine.on(BattleEventType.MegaEvolved, (event) => {
    if (event.type === BattleEventType.MegaEvolved) {
      megas.push(event.definitionId);
    }
  });
  const player = new RobotSide(battle, options, createPrng(seed + 1));
  const foe = new AiTeamController(
    battle.engine,
    PlayerId.Player2,
    foeAiProfile(context),
    createPrng(seed + 2),
    battle.moveDefinitions,
  );

  const { state } = battle;
  let turns = 0;
  let idleTurns = 0;
  while (bothStanding(state) && turns < MAX_TURNS && idleTurns < 3) {
    const active = state.activePokemonId;
    const isPlayer = state.pokemon.get(active ?? "")?.playerId === PlayerId.Player1;
    const played = isPlayer ? player.playTurn() : foe.playTurn().length > 0;
    idleTurns = played || state.activePokemonId !== active ? 0 : idleTurns + 1;
    turns++;
  }
  const stalled = bothStanding(state);
  return { state, context, turns, stalled, ended, refused, ignoredOrders, megas };
}

function bothStanding(state: BattleState): boolean {
  const standing = (playerId: string) =>
    [...state.pokemon.values()].some(
      (pokemon) => pokemon.playerId === playerId && countsForSide(pokemon),
    );
  return standing(PlayerId.Player1) && standing(PlayerId.Player2);
}

/** L'IA avale un refus du moteur sans un mot : il est noté au passage. */
function watchRefusals({ engine }: BattleSetupResult): string[] {
  const refused: string[] = [];
  const submit = engine.submitAction.bind(engine);
  engine.submitAction = (playerId, action) => {
    const result = submit(playerId, action);
    if (!result.success) {
      const what = action.kind === ActionKind.UseMove ? action.moveId : action.kind;
      refused.push(`${what} (${result.error ?? "?"})`);
    }
    return result;
  };
  return refused;
}

/** Le camp du joueur : l'IA joue ses Pokémon, le dresseur soigne et capture. */
class RobotSide {
  private readonly controller: AiTeamController;
  private readonly battle: BattleSetupResult;
  private readonly options: RobotBattleOptions;
  private heldTurns = 0;

  constructor(battle: BattleSetupResult, options: RobotBattleOptions, random: () => number) {
    this.battle = battle;
    this.options = options;
    this.controller = new AiTeamController(
      battle.engine,
      PlayerId.Player1,
      HARD_PROFILE,
      random,
      battle.moveDefinitions,
    );
  }

  playTurn(): boolean {
    const { state } = this.battle;
    const active = state.pokemon.get(state.activePokemonId ?? "");
    if (active?.isTrainer === true) {
      return this.playTrainer(active) || this.controller.playTurn().length > 0;
    }
    if (this.holdsFire()) {
      this.heldTurns++;
      const end = this.legal().find((action) => action.kind === ActionKind.EndTurn);
      if (end !== undefined && this.submit(end)) {
        return true;
      }
    }
    return this.controller.playTurn().length > 0;
  }

  /** Un seul sauvage reste, bon à capturer : le frapper encore le perdrait. */
  private holdsFire(): boolean {
    const target = this.captureTarget();
    const foes = [...this.battle.state.pokemon.values()].filter(
      (pokemon) => pokemon.playerId === PlayerId.Player2 && countsForSide(pokemon),
    );
    return target !== null && foes.length === 1 && this.heldTurns < MAX_HELD_TURNS;
  }

  private ball(): string | null {
    return this.bagItem(AdventureItemEffectKind.Ball);
  }

  /** L'objet de ce genre le plus cher du sac ; la Master Ball attend un légendaire. */
  private bagItem(kind: AdventureItemEffectKind): string | null {
    const encounter = this.options.setup.adventure?.encounter;
    const unique = encounter?.kind === "wild" && encounter.onceFlag !== undefined;
    const bag = this.battle.state.adventure?.bags[PlayerId.Player1] ?? {};
    const owned = Object.keys(bag)
      .filter(isAdventureItemId)
      .filter((id) => (bag[id] ?? 0) > 0 && ADVENTURE_ITEMS[id].effect.kind === kind);
    const masterBall = owned.find((id) => id === AdventureItemId.MasterBall);
    if (masterBall !== undefined && unique) {
      return masterBall;
    }
    return (
      owned
        .filter((id) => id !== AdventureItemId.MasterBall)
        .sort((a, b) => ADVENTURE_ITEMS[b].price - ADVENTURE_ITEMS[a].price)[0] ?? null
    );
  }

  /** Le sauvage voulu, assez affaibli pour qu'une ball ait sa chance. */
  private captureTarget(): PokemonInstance | null {
    const ball = this.ball();
    const { state } = this.battle;
    if (ball === null || state.adventure?.wildPlayerIds.includes(PlayerId.Player2) !== true) {
      return null;
    }
    return (
      [...state.pokemon.values()].find(
        (pokemon) =>
          pokemon.playerId === PlayerId.Player2 &&
          countsForSide(pokemon) &&
          this.options.wants(pokemon.definitionId) &&
          (pokemon.currentHp / pokemon.maxHp <= HP_RATIO_WORTH_THROWING ||
            ballCaptureChance(pokemon, ball) >= BALL_WORTH_THROWING),
      ) ?? null
    );
  }

  /** Lance une ball ou soigne, en s'approchant d'abord s'il le faut ; faux s'il n'a rien fait. */
  private playTrainer(trainer: PokemonInstance): boolean {
    const target = this.captureTarget();
    const ball = this.ball();
    if (target !== null && ball !== null) {
      return this.useOn(trainer, ActionKind.ThrowBall, ball, target, BALL_RANGE);
    }
    const potion = this.options.heals ? this.bagItem(AdventureItemEffectKind.Heal) : null;
    const hurt = [...this.battle.state.pokemon.values()]
      .filter(
        (pokemon) =>
          pokemon.playerId === PlayerId.Player1 &&
          countsForSide(pokemon) &&
          pokemon.currentHp / pokemon.maxHp < HP_RATIO_TO_HEAL,
      )
      .sort((a, b) => a.currentHp / a.maxHp - b.currentHp / b.maxHp)[0];
    if (potion !== null && hurt !== undefined) {
      return this.useOn(trainer, ActionKind.UseItem, potion, hurt, ITEM_RANGE);
    }
    return false;
  }

  private useOn(
    trainer: PokemonInstance,
    kind: typeof ActionKind.ThrowBall | typeof ActionKind.UseItem,
    itemId: string,
    target: PokemonInstance,
    range: number,
  ): boolean {
    const distanceFrom = (position: { x: number; y: number }) =>
      manhattanDistance(position, target.position);
    let acted = false;
    if (distanceFrom(trainer.position) > range) {
      const steps = this.legal().flatMap((action) => {
        const end = action.kind === ActionKind.Move ? action.path.at(-1) : undefined;
        return end === undefined ? [] : [{ action, gap: Math.max(range, distanceFrom(end)) }];
      });
      const nearest = steps.sort((a, b) => a.gap - b.gap)[0];
      acted = nearest !== undefined && this.submit(nearest.action);
    }
    const use = this.legal().find(
      (action) =>
        action.kind === kind &&
        action.itemId === itemId &&
        action.targetPosition.x === target.position.x &&
        action.targetPosition.y === target.position.y,
    );
    acted = (use !== undefined && this.submit(use)) || acted;
    const end = this.legal().find((action) => action.kind === ActionKind.EndTurn);
    if (acted && end !== undefined && this.isActive(trainer)) {
      this.submit(end);
    }
    return acted;
  }

  private isActive(pokemon: PokemonInstance): boolean {
    return this.battle.state.activePokemonId === pokemon.id;
  }

  private legal(): Action[] {
    return this.battle.engine.getLegalActions(PlayerId.Player1);
  }

  private submit(action: Action): boolean {
    return this.battle.engine.submitAction(PlayerId.Player1, action).success;
  }
}
