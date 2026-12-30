import { readFileSync } from "node:fs";
import {
  type BattleEvent,
  BattleEventType,
  battleStateChecksum,
  createPrng,
  type MapDefinition,
  PlacementMode,
  PlacementPhase,
  type PlacementTeam,
  PlayerController,
  type PlayerId,
  profileForDifficulty,
  type RandomFn,
  resolveAiDifficulty,
} from "@pokemon-tactic/core";
import { pickRandomPlay } from "@pokemon-tactic/core/testing";
import {
  mapDefinitionOf,
  parseTiledMap,
  readCustomMap,
  type TiledMap,
  type TiledTileset,
} from "@pokemon-tactic/data";
import {
  type ChannelHealth,
  deriveAiSeedsBySeat,
  deriveTeamSeedsBySeat,
  isNetworkMessage,
  type NetworkChannel,
  NetworkErrorCode,
  type NetworkMessage,
  NetworkSeatOccupancy,
  type NetworkTransport,
  NetworkTransportError,
  ONLINE_TURN_DURATION_MS,
  peerIdForSeat,
  Room,
  type RoomRendezvousClient,
  type StartMessage,
} from "@pokemon-tactic/network";
import {
  type PresentationContext,
  SETTLED_MEGA_EVOLUTION,
  SETTLED_MOVE_EFFECT,
} from "@pokemon-tactic/render-ports";
import {
  AiTeamController,
  AiTeamMemory,
  type BattleChrome,
  BattleOrchestrator,
  type BoardView,
} from "@pokemon-tactic/view-core";
import {
  type BattleInputs,
  type BattleLog,
  buildBattle,
  resumeBattle,
} from "../babylon/battle-resume";
import { mapUrlFromId } from "../maps/map-identity";
import { createWiring, type OnlineBattleWiring } from "../network/online-battle";
import { generateRandomTeamSlots } from "../team/team-generator";
import { PLAYER_IDS, teamSelectionOf } from "../ui/team-select/slot-state";

/*
 * Whole online battles without a browser: real rooms, real wiring, real battle screens logic and
 * engines, one of each per player, over a network that is slow, uneven between two players, and that
 * can be cut. Runs on Vitest's fake timers.
 */

const wait = (delayMs: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, delayMs));

class SlowChannel implements NetworkChannel {
  /** Its other end. */
  peer: SlowChannel | null = null;
  private isOpen = true;
  private lastArrivalAt = 0;
  private messageListeners = new Set<(message: NetworkMessage) => void>();
  private closeListeners = new Set<() => void>();

  private constructor(
    readonly remotePeerId: string,
    private readonly latency: () => number,
  ) {}

  static pair(from: string, to: string, latency: () => number): [SlowChannel, SlowChannel] {
    const near = new SlowChannel(to, latency);
    const far = new SlowChannel(from, latency);
    near.peer = far;
    far.peer = near;
    return [near, far];
  }

  /** In order on one channel, as SCTP does; nothing orders two channels between them. */
  private deliverLater(task: () => void): void {
    this.lastArrivalAt = Math.max(this.lastArrivalAt, Date.now() + this.latency());
    setTimeout(task, this.lastArrivalAt - Date.now());
  }

  send(message: NetworkMessage): void {
    const { peer } = this;
    if (!this.isOpen || peer === null) {
      return;
    }
    const delivered: unknown = JSON.parse(JSON.stringify(message));
    this.deliverLater(() => {
      if (peer.isOpen && isNetworkMessage(delivered)) {
        for (const listener of [...peer.messageListeners]) {
          listener(delivered);
        }
      }
    });
  }

  onMessage(listener: (message: NetworkMessage) => void): () => void {
    this.messageListeners.add(listener);
    return () => this.messageListeners.delete(listener);
  }

  onClose(listener: () => void): () => void {
    this.closeListeners.add(listener);
    return () => this.closeListeners.delete(listener);
  }

  onHealthChange(_listener: (health: ChannelHealth) => void): () => void {
    return () => undefined;
  }

  /** A clean close: what was sent before it still arrives. */
  close(): void {
    if (!this.isOpen) {
      return;
    }
    const { peer } = this;
    this.isOpen = false;
    this.deliverLater(() => peer?.end());
    this.tellClosed();
  }

  /** The path is gone: everything in flight is lost, and both ends find out. */
  cut(): void {
    const { peer } = this;
    this.end();
    peer?.end();
  }

  private end(): void {
    if (this.isOpen) {
      this.isOpen = false;
      this.tellClosed();
    }
  }

  private tellClosed(): void {
    for (const listener of [...this.closeListeners]) {
      listener();
    }
  }
}

export class SlowNetwork implements RoomRendezvousClient {
  private readonly transports = new Map<string, SlowTransport>();
  private readonly unreachable = new Set<string>();
  private host = { seat: 1, epoch: 1 };

  constructor(readonly latency: () => number) {}

  createTransport(): NetworkTransport {
    return new SlowTransport(this);
  }

  claim(_code: string, seat: number) {
    this.host = { seat, epoch: 1 };
    return Promise.resolve({ ok: true, ...this.host });
  }

  lookup() {
    return Promise.resolve(this.host);
  }

  takeOver(_code: string, seat: number, epoch: number) {
    const ok = epoch === this.host.epoch;
    if (ok) {
      this.host = { seat, epoch: epoch + 1 };
    }
    return Promise.resolve({ ok, ...this.host });
  }

  /** @internal */
  register(peerId: string, transport: SlowTransport): boolean {
    if (this.transports.has(peerId)) {
      return false;
    }
    this.transports.set(peerId, transport);
    return true;
  }

  /** @internal */
  unregister(peerId: string): void {
    this.transports.delete(peerId);
  }

  /** @internal */
  reach(from: string, to: string): SlowTransport | undefined {
    return this.unreachable.has(from) || this.unreachable.has(to)
      ? undefined
      : this.transports.get(to);
  }

  /** Everything this player had open is lost, and nothing opens until `restore`. */
  isolate(peerId: string): void {
    this.unreachable.add(peerId);
    this.transports.get(peerId)?.cutAll();
  }

  restore(peerId: string): void {
    this.unreachable.delete(peerId);
  }
}

class SlowTransport implements NetworkTransport {
  private peerId = "";
  private readonly channels = new Set<SlowChannel>();
  private listener: ((channel: NetworkChannel) => void) | null = null;

  constructor(private readonly network: SlowNetwork) {}

  claim(peerId: string): Promise<void> {
    if (!this.network.register(peerId, this)) {
      return Promise.reject(new NetworkTransportError(NetworkErrorCode.SalonPlein));
    }
    this.peerId = peerId;
    return Promise.resolve();
  }

  async connect(peerId: string): Promise<NetworkChannel> {
    await wait(this.network.latency());
    const remote = this.network.reach(this.peerId, peerId);
    if (remote === undefined) {
      throw new NetworkTransportError(NetworkErrorCode.CodeIntrouvable);
    }
    const [near, far] = SlowChannel.pair(this.peerId, peerId, this.network.latency);
    this.channels.add(near);
    remote.channels.add(far);
    remote.listener?.(far);
    return near;
  }

  onIncoming(listener: (channel: NetworkChannel) => void): () => void {
    this.listener = listener;
    return () => {
      this.listener = null;
    };
  }

  cutAll(): void {
    for (const channel of this.channels) {
      channel.cut();
    }
    this.channels.clear();
  }

  destroy(): void {
    for (const channel of this.channels) {
      channel.close();
    }
    this.channels.clear();
    this.listener = null;
    this.network.unregister(this.peerId);
  }
}

function loadMap(name: string): MapDefinition {
  const folder = new URL("../../public/assets/maps/", import.meta.url);
  const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(path, folder), "utf-8"));
  const url = mapUrlFromId(name);
  if (url?.endsWith(".json") === true) {
    const reading = readCustomMap(
      JSON.parse(readFileSync(new URL(`../../${url}`, folder), "utf-8")),
    );
    if (!reading.ok) {
      throw new Error(`unreadable map ${name}: ${reading.error}`);
    }
    return mapDefinitionOf(reading.map);
  }
  const tiled = read<TiledMap>(`${name}.tmj`);
  const tilesets = tiled.tilesets.map((tileset) =>
    tileset.source === undefined
      ? tileset
      : { ...read<TiledTileset>(tileset.source), firstgid: tileset.firstgid },
  );
  const parsed = parseTiledMap({ ...tiled, tilesets });
  if (!parsed.ok) {
    throw new Error(`unreadable map ${name}: ${parsed.errors.join(", ")}`);
  }
  return parsed.map;
}

/** Everything the test does not look at: any method, doing nothing. */
function silent<T extends object>(methods: Partial<T>): T {
  return new Proxy(methods, {
    get: (target, name) => Reflect.get(target, name) ?? (() => undefined),
  }) as T;
}

export interface OnlinePlayer {
  readonly seat: number;
  readonly playerId: PlayerId;
  readonly room: Room;
  readonly orchestrator: BattleOrchestrator;
  readonly inputs: BattleInputs;
  /** The digest of the state after each number of actions, forfeits included. */
  readonly digests: Map<number, string>;
  readonly told: BattleEvent[];
  winnerId: string | null | undefined;
  wasInterrupted: boolean;
  /** Stops playing its turns, its screen staying open. */
  isIdle: boolean;
  /** The menu's « Abandonner », then the screen left. */
  resign(): void;
  /** The tab closed: the screen is gone, its saved log stays. */
  close(): BattleLog;
  playedActions(): number;
}

export interface OnlineTableOptions {
  seed: number;
  camps: number;
  /** The seats held by a human; the others are the AI's. */
  humans: readonly number[];
  map?: string;
  /** How long this seat's screen takes to show a turn, and its player to choose. */
  paceOf?: (seat: number) => { showMs: number; thinkMs: number };
}

const MAX_LATENCY_MS = 150;
const ROOM_CODE = "ABCDE";
/** Small teams: what is watched is the agreement between players, not the length of a battle. */
const POKEMON_PER_CAMP = 2;

export class OnlineTable {
  readonly network: SlowNetwork;
  readonly players = new Map<number, OnlinePlayer>();
  private readonly random: RandomFn;
  private readonly map: MapDefinition;

  private constructor(private readonly options: OnlineTableOptions) {
    this.random = createPrng(options.seed);
    this.network = new SlowNetwork(() => 5 + this.random() * MAX_LATENCY_MS);
    this.map = loadMap(options.map ?? "simple-arena");
  }

  /** Opens the room, seats everyone, launches, and starts every screen. */
  static async open(options: OnlineTableOptions): Promise<OnlineTable> {
    const table = new OnlineTable(options);
    const rooms = await table.seatEveryone();
    const starts = rooms.map(
      (room) =>
        new Promise<StartMessage>((resolve) => {
          room.onStart(resolve);
        }),
    );
    const draw = (): number => Math.floor(table.random() * 2 ** 31);
    const launch = rooms[0]?.launch(
      { battle: draw(), placement: draw(), ai: draw(), team: draw() },
      "table",
      table.format().key,
    );
    const messages = await Promise.all(starts);
    await launch;
    for (const [index, room] of rooms.entries()) {
      const start = messages[index];
      if (start !== undefined) {
        table.sit(room, table.inputsOf(start, room), null);
      }
    }
    return table;
  }

  private format() {
    const format = this.map.formats.find(({ teamCount }) => teamCount === this.options.camps);
    if (format === undefined) {
      throw new Error(`no format for ${this.options.camps} camps`);
    }
    return { format, key: `${format.teamCount}v${format.maxPokemonPerTeam}` };
  }

  private deps(code?: string) {
    return {
      transport: this.network.createTransport(),
      maxSeats: 12,
      rendezvous: this.network,
      ...(code === undefined ? {} : { generateCode: () => code }),
    };
  }

  private async seatEveryone(): Promise<Room[]> {
    const { camps, humans } = this.options;
    const host = await Room.create(this.deps(ROOM_CODE), {
      mapId: "table",
      musicId: "table",
      teamCount: camps,
      autoPlacement: true,
      damagePreview: true,
    });
    const rooms = [host];
    // A guest takes the first free seat: the ones left to the AI must be behind the humans.
    for (let guest = 1; guest < humans.length; guest++) {
      rooms.push(await Room.join(this.deps(), host.code));
    }
    for (const room of rooms) {
      room.setSeatSelection(room.seat, { pokemonDefinitionIds: [], random: true });
    }
    for (let seat = humans.length + 1; seat <= camps; seat++) {
      host.setSeatOccupancy(seat, NetworkSeatOccupancy.Ai);
      host.setSeatSelection(seat, { pokemonDefinitionIds: [], random: true });
    }
    for (const room of [...rooms].reverse()) {
      room.setReady(true);
    }
    await wait(1_000);
    return rooms;
  }

  private inputsOf(start: StartMessage, room: Room): BattleInputs {
    const { format, key } = this.format();
    const teamSeeds = deriveTeamSeedsBySeat(
      start.seats.map(({ seat }) => seat),
      createPrng(start.seeds.team),
    );
    const teams = start.seats.map((seat, index) => {
      const playerId = PLAYER_IDS[index];
      const seed = teamSeeds.get(seat.seat);
      if (playerId === undefined || seed === undefined) {
        throw new Error(`no player at seat ${seat.seat}`);
      }
      return teamSelectionOf(
        {
          controller: seat.controller,
          aiDifficulty: resolveAiDifficulty(seat.aiDifficulty),
        },
        playerId,
        generateRandomTeamSlots(createPrng(seed)).slice(
          0,
          Math.min(POKEMON_PER_CAMP, format.maxPokemonPerTeam),
        ),
      );
    });
    const placementTeams: PlacementTeam[] = teams.map((team, index) => ({
      playerId: team.playerId,
      controller: team.controller,
      ...(team.aiDifficulty === undefined ? {} : { aiDifficulty: team.aiDifficulty }),
      availablePokemonIds: team.pokemonDefinitionIds.map((id) => `p${index + 1}-${id}`),
    }));
    const placements = new PlacementPhase(
      this.map,
      placementTeams,
      format,
      PlacementMode.Random,
      start.seeds.placement,
    ).autoPlaceAll({ x: Math.floor(this.map.width / 2), y: Math.floor(this.map.height / 2) });
    return {
      setup: {
        teams,
        formatKey: key,
        autoPlacement: true,
        damagePreview: true,
        seeds: start.seeds,
        localSeat: room.seat,
        roomCode: room.code,
      },
      placementTeams,
      placements,
      seed: start.seeds.battle,
    };
  }

  /** The same steps as `runResolvedBattle`: a battle, fresh or taken up again, wired to its room. */
  private sit(room: Room, inputs: BattleInputs, log: BattleLog | null): OnlinePlayer {
    const { seat } = room;
    const pace = this.options.paceOf?.(seat) ?? { showMs: 0, thinkMs: 0 };
    const allPlayerIds = inputs.placementTeams.map(({ playerId }) => playerId);
    const playerId = allPlayerIds[seat - 1];
    if (playerId === undefined) {
      throw new Error(`no player at seat ${seat}`);
    }
    const aiTeams = inputs.placementTeams.filter(
      ({ controller }) => controller === PlayerController.Ai,
    );
    const humanPlayerIds = inputs.placementTeams
      .filter(({ controller }) => controller === PlayerController.Human)
      .map((team) => team.playerId);
    const memories = new Map(
      aiTeams.map((team) => [team.playerId, new AiTeamMemory(team.playerId)]),
    );
    const observe =
      log === null
        ? undefined
        : (state: Parameters<AiTeamMemory["observe"]>[0], actionCount: number): void => {
            for (const memory of memories.values()) {
              memory.observe(state, actionCount);
            }
          };
    const battle =
      log === null
        ? buildBattle(inputs, this.map)
        : resumeBattle(inputs, log, this.map, observe).battle;
    const aiSeeds = deriveAiSeedsBySeat(
      allPlayerIds.map((_, index) => index + 1),
      createPrng(inputs.setup.seeds?.ai ?? 0),
    );
    const ais = aiTeams.map(
      (team) =>
        new AiTeamController(
          battle.engine,
          team.playerId,
          profileForDifficulty(resolveAiDifficulty(team.aiDifficulty)),
          aiSeeds.get(allPlayerIds.indexOf(team.playerId) + 1) ?? 0,
          battle.moveDefinitions,
          memories.get(team.playerId),
        ),
    );
    const choose = createPrng(this.options.seed * 100 + seat + battle.engine.actionLogLength);
    const digests = new Map<number, string>();
    const told: BattleEvent[] = [];
    const leaving = new AbortController();
    const wiring: OnlineBattleWiring = createWiring(room, playerId, allPlayerIds, humanPlayerIds, {
      resuming: log !== null,
    });

    const player: OnlinePlayer = {
      seat,
      playerId,
      room,
      inputs,
      digests,
      told,
      winnerId: undefined,
      wasInterrupted: false,
      isIdle: false,
      get orchestrator() {
        return orchestrator;
      },
      resign: () => {
        wiring.resign();
        leave();
      },
      close: () => {
        const saved = battle.engine.exportReplay();
        leave();
        return saved;
      },
      playedActions: () => battle.engine.actionLogLength,
    };
    const leave = (): void => {
      leaving.abort();
      orchestrator.dispose();
      room.leave();
      this.players.delete(seat);
    };
    const playTurn = async (): Promise<void> => {
      const turn = battle.engine.actionLogLength;
      await wait(pace.thinkMs * choose());
      const active = battle.state.pokemon.get(battle.state.activePokemonId);
      if (
        player.isIdle ||
        leaving.signal.aborted ||
        orchestrator.isBattleOver() ||
        orchestrator.isAnimating() ||
        battle.engine.actionLogLength !== turn ||
        active?.playerId !== playerId
      ) {
        return;
      }
      const action = pickRandomPlay(battle.engine, battle.moveDefinitions, choose);
      // The click that ends every menu path; the paths themselves are the screen tests' business.
      Reflect.apply(Reflect.get(orchestrator, "executeAction"), orchestrator, [action]);
      if (battle.engine.actionLogLength === turn) {
        // Refused by the engine, a legal play of a confused mon for one: it picks another.
        await playTurn();
      }
    };

    const orchestrator: BattleOrchestrator = new BattleOrchestrator(
      battle.engine,
      battle.state,
      battle.moveDefinitions,
      silent<BoardView>({
        moveAlongPath: () => wait(pace.showMs),
        impactGlide: () => Promise.resolve(),
        impactShake: () => Promise.resolve(),
        koAnimationDurationMs: () => pace.showMs,
        hurtAnimationDurationMs: () => 0,
        playAttack: () => SETTLED_MOVE_EFFECT,
        playMoveEffect: () => SETTLED_MOVE_EFFECT,
        playMegaEvolution: () => SETTLED_MEGA_EVOLUTION,
      }),
      silent<BattleChrome>({
        showActionMenu: () => {
          void playTurn();
        },
        showVictory: (winnerId) => {
          player.winnerId = winnerId;
        },
      }),
      {
        report: (event) => {
          told.push(event);
          if (event.type === BattleEventType.BattleEnded) {
            room.leave();
          }
        },
      },
      {
        confirmAttack: false,
        getElapsedMs: () => 0,
        humanPlayerIds,
        localPlayerIds: [playerId],
        turnClock: {
          durationMs: ONLINE_TURN_DURATION_MS,
          now: () => Date.now(),
          schedule: (callback, delayMs) => {
            const handle = setTimeout(callback, delayMs);
            return () => clearTimeout(handle);
          },
        },
        onLocalAction: (action, actionIndex, timedOut) =>
          wiring.sendAction(actionIndex, action, timedOut),
        onRemoteActionRejected: (rejection) => wiring.onRejection(rejection),
        onWaitingRemote: (waited) => wiring.onWaitingRemote(waited),
        onRemoteActionGap: (expectedIndex) => wiring.onRemoteActionGap(expectedIndex),
        stateChecksum: {
          everyNActions: 1,
          report: (actionIndex, digest) => wiring.reportChecksum(actionIndex, digest),
        },
        onActionCommitted: () => {
          for (const ai of ais) {
            ai.observe();
          }
          digests.set(battle.engine.actionLogLength, battleStateChecksum(battle.state));
        },
        onBattleInterrupted: () => {
          player.wasInterrupted = true;
          room.leave();
        },
      },
      silent<PresentationContext>({
        translate: (text) => text,
        getLanguage: () => "en",
        getPokemonTypes: () => [],
      }),
    );
    orchestrator.onTurnReady = (activePokemonId) => {
      const active = battle.state.pokemon.get(activePokemonId);
      const ai = ais.find((candidate) => candidate.isAiTurn());
      if (ai !== undefined) {
        return ai.playTurn();
      }
      return active !== undefined && wiring.isRemotePlayer(active.playerId) ? "pending" : false;
    };
    this.players.set(seat, player);
    orchestrator.start();
    wiring.attach(orchestrator, leaving.signal);
    return player;
  }

  /** The player reloads its page and takes its seat back, the way the main menu does. */
  async comeBack(from: OnlinePlayer, log: BattleLog): Promise<OnlinePlayer> {
    const awaited = from.inputs.placementTeams.flatMap((team, index) =>
      team.controller === PlayerController.Human && index + 1 !== from.seat ? [index + 1] : [],
    );
    const room = await Room.rejoin(this.deps(), from.room.code, from.seat, awaited);
    return this.sit(room, from.inputs, log);
  }

  peerIdOf(seat: number): string {
    return peerIdForSeat(ROOM_CODE, seat);
  }

  /** The first number of actions after which two screens no longer show the same battle. */
  static firstDisagreementOf(players: Iterable<OnlinePlayer>): number | null {
    const seen = new Map<number, string>();
    let first: number | null = null;
    for (const { digests } of players) {
      for (const [actions, digest] of digests) {
        const other = seen.get(actions);
        if (other !== undefined && other !== digest) {
          first = Math.min(first ?? actions, actions);
        }
        seen.set(actions, digest);
      }
    }
    return first;
  }
}
