import { type Action, ActionKind, Direction, ForfeitReason } from "@pokemon-tactic/core";
import {
  type ActionMessage,
  BATTLE_GRACE_AFTER_SILENCE_MS,
  ChannelHealth,
  type ChecksumMessage,
  type ForfeitMessage,
  NetworkForfeitReason,
  type ResyncForfeit,
  type ResyncMessage,
  type ResyncRequestMessage,
  type Room,
  type RoomTimers,
} from "@pokemon-tactic/network";
import type { RemoteActionRejection } from "@pokemon-tactic/view-core";
import { describe, expect, it } from "vitest";
import {
  type ConnectionNotice,
  createWiring,
  type OnlineBattleOrchestrator,
} from "./online-battle";

const PLAYERS = ["player-1", "player-2", "player-3"];
/** Un duel : deux camps, donc le barème d'absence le plus indulgent (trois tours). */
const DUO = ["player-1", "player-2"];

const action: Action = {
  kind: ActionKind.EndTurn,
  pokemonId: "p2-crobat",
  direction: Direction.North,
};

type FakeRoomSurface = Pick<
  Room,
  | "sendAction"
  | "sendForfeit"
  | "onAction"
  | "onForfeit"
  | "onPeerAbsent"
  | "onPeerAwaited"
  | "onPeerReturned"
  | "onPeerHealth"
  | "onResyncRequest"
  | "onResync"
  | "sendResyncRequest"
  | "sendResync"
  | "sendChecksum"
  | "onChecksum"
>;

function fakeRoom(): {
  room: FakeRoomSurface;
  sentActions: { actionIndex: number; action: Action; timedOut?: true }[];
  sentForfeits: { forfeitedSeat: number; reason: string; actionIndex: number }[];
  emitAction: (message: ActionMessage) => void;
  emitForfeit: (message: ForfeitMessage) => void;
  emitPeerAbsent: (seat: number) => void;
  emitPeerAwaited: (seat: number, graceMs: number) => void;
  emitPeerReturned: (seat: number) => void;
  emitPeerHealth: (seat: number, health: ChannelHealth) => void;
  emitResyncRequest: (seat: number, actionIndex: number) => void;
  emitResync: (
    seat: number,
    fromIndex: number,
    actions: readonly Action[],
    forfeits?: readonly ResyncForfeit[],
  ) => void;
  sentResyncRequests: number[];
  sentResyncs: {
    toSeat: number;
    fromIndex: number;
    actions: readonly Action[];
    forfeits: readonly ResyncForfeit[];
  }[];
  emitChecksum: (seat: number, actionIndex: number, digest: string) => void;
  sentChecksums: { actionIndex: number; digest: string }[];
} {
  const sentActions: { actionIndex: number; action: Action; timedOut?: true }[] = [];
  const sentForfeits: { forfeitedSeat: number; reason: string; actionIndex: number }[] = [];
  const actionListeners = new Set<(message: ActionMessage) => void>();
  const forfeitListeners = new Set<(message: ForfeitMessage) => void>();
  const absentListeners = new Set<(seat: number) => void>();
  const awaitedListeners = new Set<(seat: number, graceMs: number) => void>();
  const returnedListeners = new Set<(seat: number) => void>();
  const healthListeners = new Set<(seat: number, health: ChannelHealth) => void>();
  const resyncRequestListeners = new Set<(message: ResyncRequestMessage) => void>();
  const resyncListeners = new Set<(message: ResyncMessage) => void>();
  const checksumListeners = new Set<(message: ChecksumMessage) => void>();
  const sentChecksums: { actionIndex: number; digest: string }[] = [];
  const sentResyncRequests: number[] = [];
  const sentResyncs: {
    toSeat: number;
    fromIndex: number;
    actions: readonly Action[];
    forfeits: readonly ResyncForfeit[];
  }[] = [];
  return {
    room: {
      sendAction: (actionIndex, sent, timedOut) =>
        sentActions.push({
          actionIndex,
          action: sent,
          ...(timedOut === undefined ? {} : { timedOut }),
        }),
      sendForfeit: (forfeitedSeat, reason, actionIndex) =>
        sentForfeits.push({ forfeitedSeat, reason, actionIndex }),
      onAction: (listener) => {
        actionListeners.add(listener);
        return () => actionListeners.delete(listener);
      },
      onForfeit: (listener) => {
        forfeitListeners.add(listener);
        return () => forfeitListeners.delete(listener);
      },
      onPeerAbsent: (listener) => {
        absentListeners.add(listener);
        return () => absentListeners.delete(listener);
      },
      onPeerAwaited: (listener) => {
        awaitedListeners.add(listener);
        return () => awaitedListeners.delete(listener);
      },
      onPeerReturned: (listener) => {
        returnedListeners.add(listener);
        return () => returnedListeners.delete(listener);
      },
      onPeerHealth: (listener) => {
        healthListeners.add(listener);
        return () => healthListeners.delete(listener);
      },
      onResyncRequest: (listener) => {
        resyncRequestListeners.add(listener);
        return () => resyncRequestListeners.delete(listener);
      },
      onResync: (listener) => {
        resyncListeners.add(listener);
        return () => resyncListeners.delete(listener);
      },
      sendResyncRequest: (actionIndex) => sentResyncRequests.push(actionIndex),
      sendResync: (toSeat, fromIndex, actions, forfeits) =>
        sentResyncs.push({ toSeat, fromIndex, actions, forfeits }),
      onChecksum: (listener) => {
        checksumListeners.add(listener);
        return () => checksumListeners.delete(listener);
      },
      sendChecksum: (actionIndex, digest) => sentChecksums.push({ actionIndex, digest }),
    },
    sentChecksums,
    emitChecksum: (seat, actionIndex, digest) => {
      for (const listener of checksumListeners) {
        listener({ type: "checksum", seat, actionIndex, digest });
      }
    },
    sentResyncRequests,
    sentResyncs,
    sentActions,
    sentForfeits,
    emitAction: (message) => {
      for (const listener of actionListeners) {
        listener(message);
      }
    },
    emitForfeit: (message) => {
      for (const listener of forfeitListeners) {
        listener(message);
      }
    },
    emitPeerAbsent: (seat) => {
      for (const listener of absentListeners) {
        listener(seat);
      }
    },
    emitPeerAwaited: (seat, graceMs) => {
      for (const listener of awaitedListeners) {
        listener(seat, graceMs);
      }
    },
    emitPeerReturned: (seat) => {
      for (const listener of returnedListeners) {
        listener(seat);
      }
    },
    emitPeerHealth: (seat, health) => {
      for (const listener of healthListeners) {
        listener(seat, health);
      }
    },
    emitResyncRequest: (seat, actionIndex) => {
      for (const listener of resyncRequestListeners) {
        listener({ type: "resync_request", seat, actionIndex });
      }
    },
    emitResync: (seat, fromIndex, actions, forfeits = []) => {
      for (const listener of resyncListeners) {
        listener({ type: "resync", seat, fromIndex, actions, forfeits });
      }
    },
  };
}

function fakeTimers(): {
  timers: RoomTimers;
  run: () => void;
  pendingDelays: () => number[];
  armedCount: () => number;
} {
  let pending: { callback: () => void; delayMs: number }[] = [];
  let armed = 0;
  return {
    timers: {
      setTimeout: (callback, delayMs) => {
        const entry = { callback, delayMs };
        pending.push(entry);
        armed += 1;
        return entry;
      },
      clearTimeout: (handle) => {
        pending = pending.filter((entry) => entry !== handle);
      },
    },
    run: () => {
      const due = pending;
      pending = [];
      for (const entry of due) {
        entry.callback();
      }
    },
    pendingDelays: () => pending.map((entry) => entry.delayMs),
    armedCount: () => armed,
  };
}

type OrchestratorSurface = OnlineBattleOrchestrator;

function fakeOrchestrator(): {
  orchestrator: OrchestratorSurface;
  received: { seat: number; playerId: string; actionIndex: number }[];
  forfeited: string[];
  emitted: number;
  /** Combien de fois la partie a été ARRÊTÉE sans résultat (divergence en duel). */
  interrupted: number;
} {
  const received: { seat: number; playerId: string; actionIndex: number }[] = [];
  const forfeited: string[] = [];
  const counters = { emitted: 0, interrupted: 0 };
  return {
    orchestrator: {
      submitRemoteAction: (envelope) => {
        received.push({
          seat: envelope.seat,
          playerId: envelope.playerId,
          actionIndex: envelope.actionIndex,
        });
        return "applied";
      },
      withdraw: (playerId) => {
        forfeited.push(playerId);
      },
      interruptBattle: () => {
        counters.interrupted += 1;
        return true;
      },
      isBattleOver: () => false,
      actionsSince: () => [],
      ownerOf: (pokemonId) => `player-${pokemonId[1]}`,
      appliedActionCount: 0,
      emitStateChecksum: () => {
        counters.emitted += 1;
      },
    },
    received,
    forfeited,
    get emitted() {
      return counters.emitted;
    },
    get interrupted() {
      return counters.interrupted;
    },
  };
}

function rejection(seat: number, strike: number): RemoteActionRejection {
  return { seat, strike, limit: 3, cause: { kind: "not_legal" } };
}

describe("createWiring — places locales et distantes", () => {
  it("tient pour distant tout humain qui n'est pas nous", () => {
    const wiring = createWiring(fakeRoom().room, "player-2", PLAYERS, ["player-1", "player-2"]);

    expect(wiring.isRemotePlayer("player-1")).toBe(true);
    expect(wiring.isRemotePlayer("player-2")).toBe(false);
  });

  it("ne tient jamais une place IA pour distante — son tour se joue des deux côtés", () => {
    const wiring = createWiring(fakeRoom().room, "player-1", PLAYERS, ["player-1"]);

    expect(wiring.isRemotePlayer("player-2")).toBe(false);
    expect(wiring.isRemotePlayer("player-3")).toBe(false);
  });
});

describe("createWiring — échange des actions", () => {
  it("diffuse une action locale avec son index", () => {
    const room = fakeRoom();
    const wiring = createWiring(room.room, "player-1", PLAYERS, ["player-1", "player-2"]);

    wiring.sendAction(4, action);

    expect(room.sentActions).toEqual([{ actionIndex: 4, action }]);
  });

  it("traduit la place reçue en joueur avant de la remettre à l'orchestrateur", () => {
    const room = fakeRoom();
    const orchestrator = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-1", PLAYERS, ["player-1", "player-2"]);
    wiring.attach(orchestrator.orchestrator, new AbortController().signal);

    room.emitAction({ type: "action", seat: 2, actionIndex: 3, action });

    expect(orchestrator.received).toEqual([{ seat: 2, playerId: "player-2", actionIndex: 3 }]);
  });

  it("ignore une action venue d'une place hors du format de la partie", () => {
    const room = fakeRoom();
    const orchestrator = fakeOrchestrator();
    const wiring = createWiring(
      room.room,
      "player-1",
      ["player-1", "player-2"],
      ["player-1", "player-2"],
    );
    wiring.attach(orchestrator.orchestrator, new AbortController().signal);

    room.emitAction({ type: "action", seat: 9, actionIndex: 0, action });

    expect(orchestrator.received).toEqual([]);
  });
});

describe("createWiring — élimination", () => {
  const wired = (allPlayerIds: readonly string[] = PLAYERS) => {
    const room = fakeRoom();
    const orchestrator = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-1", allPlayerIds, ["player-1", "player-2"]);
    wiring.attach(orchestrator.orchestrator, new AbortController().signal);
    return { room, orchestrator, wiring };
  };

  it("ne fait rien aux deux premiers refus", () => {
    const { room, orchestrator, wiring } = wired();

    wiring.onRejection(rejection(2, 1));
    wiring.onRejection(rejection(2, 2));

    expect(room.sentForfeits).toEqual([]);
    expect(orchestrator.forfeited).toEqual([]);
  });

  it("constate la divergence au troisième, et l'annonce avant de l'appliquer", () => {
    const { room, orchestrator, wiring } = wired();

    wiring.onRejection(rejection(2, 3));

    expect(room.sentForfeits).toMatchObject([
      { forfeitedSeat: 2, reason: NetworkForfeitReason.EtatDivergent },
    ]);
    expect(orchestrator.forfeited).toEqual(["player-2"]);
  });

  it("passe par l'orchestrateur, jamais par le moteur — sinon rien ne s'affiche", () => {
    const { orchestrator, wiring } = wired();

    wiring.onRejection(rejection(2, 3));

    expect(orchestrator.forfeited).toEqual(["player-2"]);
  });

  it("applique un constat reçu d'un pair", () => {
    const { room, orchestrator } = wired();

    room.emitForfeit({
      type: "forfeit",
      seat: 2,
      forfeitedSeat: 3,
      reason: NetworkForfeitReason.EtatDivergent,
      actionIndex: 0,
    });

    expect(orchestrator.forfeited).toEqual(["player-3"]);
  });

  it("applique un constat qui NOUS désigne — c'est ainsi qu'on apprend qu'on est éliminé", () => {
    const { room, orchestrator } = wired();

    /*
     * Cause `absent`, et le choix compte depuis le 2026-09-15 : `diverged` visant une place humaine
     * d'un DUEL a désormais un sens à part — il interrompt la partie au lieu d'éliminer (voir le
     * test dédié plus bas). Ce test-ci porte sur le chemin GÉNÉRIQUE de la décision D5, il lui faut
     * donc une cause qui reste générique.
     */
    room.emitForfeit({
      type: "forfeit",
      seat: 2,
      forfeitedSeat: 1,
      reason: NetworkForfeitReason.Absent,
      actionIndex: 0,
    });

    expect(orchestrator.forfeited).toEqual(["player-1"]);
  });

  it("ARRÊTE le duel sans résultat quand le constat de divergence vient du pair", () => {
    const { room, orchestrator } = wired();

    /*
     * 🔴 La moitié RÉCEPTION du correctif du 2026-09-15, et sans elle il n'aurait fait que changer
     * de camp le joueur qui gagne à tort : si on appliquait ce forfait, notre moteur conclurait
     * « l'adversaire abandonne », donc « j'ai gagné ». Le duel divergent doit s'arrêter sans
     * résultat des deux côtés, quel que soit celui qui a vu la divergence le premier.
     */
    room.emitForfeit({
      type: "forfeit",
      seat: 2,
      forfeitedSeat: 2,
      reason: NetworkForfeitReason.EtatDivergent,
      actionIndex: 0,
    });

    expect(orchestrator.interrupted).toBe(1);
    expect(orchestrator.forfeited).toEqual([]);
  });

  it("élimine normalement une place IA, même sur une cause de divergence", () => {
    const { room, orchestrator } = wired();

    // L'interruption ne vaut que pour la sortie d'un des deux TÉMOINS : une place IA qui tombe est
    // un événement de jeu ordinaire, la partie continue.
    room.emitForfeit({
      type: "forfeit",
      seat: 2,
      forfeitedSeat: 3,
      reason: NetworkForfeitReason.EtatDivergent,
      actionIndex: 0,
    });

    expect(orchestrator.forfeited).toEqual(["player-3"]);
    expect(orchestrator.interrupted).toBe(0);
  });

  it("ignore un constat désignant une place hors du format", () => {
    const { room, orchestrator } = wired(["player-1", "player-2"]);

    room.emitForfeit({
      type: "forfeit",
      seat: 2,
      forfeitedSeat: 9,
      reason: NetworkForfeitReason.EtatDivergent,
      actionIndex: 0,
    });

    expect(orchestrator.forfeited).toEqual([]);
  });

  it("se désabonne à la sortie du combat", () => {
    const room = fakeRoom();
    const orchestrator = fakeOrchestrator();
    const controller = new AbortController();
    const wiring = createWiring(room.room, "player-1", PLAYERS, ["player-1", "player-2"]);
    wiring.attach(orchestrator.orchestrator, controller.signal);

    controller.abort();
    room.emitAction({ type: "action", seat: 2, actionIndex: 0, action });
    room.emitForfeit({
      type: "forfeit",
      seat: 2,
      forfeitedSeat: 2,
      reason: NetworkForfeitReason.EtatDivergent,
      actionIndex: 0,
    });

    expect(orchestrator.received).toEqual([]);
    expect(orchestrator.forfeited).toEqual([]);
  });
});

describe("createWiring — chien de garde du silence (plan 202)", () => {
  it("arme le délai long à l'entrée dans l'attente d'un tour distant", () => {
    const room = fakeRoom();
    const clock = fakeTimers();
    const wiring = createWiring(room.room, "player-1", PLAYERS, ["player-1", "player-2"], {
      timers: clock.timers,
    });
    wiring.attach(fakeOrchestrator().orchestrator, new AbortController().signal);

    wiring.onWaitingRemote("player-2");

    expect(clock.pendingDelays()).toEqual([BATTLE_GRACE_AFTER_SILENCE_MS]);
  });

  it("élimine la place restée muette une fois le délai écoulé", () => {
    const room = fakeRoom();
    const clock = fakeTimers();
    const orchestrator = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-1", PLAYERS, ["player-1", "player-2"], {
      timers: clock.timers,
    });
    wiring.attach(orchestrator.orchestrator, new AbortController().signal);

    wiring.onWaitingRemote("player-2");
    clock.run();

    expect(room.sentForfeits).toMatchObject([
      { forfeitedSeat: 2, reason: NetworkForfeitReason.Absent },
    ]);
    expect(orchestrator.forfeited).toEqual(["player-2"]);
  });

  it("désarme le chien de garde dès qu'on sort de l'attente", () => {
    const room = fakeRoom();
    const clock = fakeTimers();
    const orchestrator = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-1", PLAYERS, ["player-1", "player-2"], {
      timers: clock.timers,
    });
    wiring.attach(orchestrator.orchestrator, new AbortController().signal);

    wiring.onWaitingRemote("player-2");
    wiring.onWaitingRemote(null);
    clock.run();

    expect(room.sentForfeits).toEqual([]);
    expect(orchestrator.forfeited).toEqual([]);
  });

  it("n'arme rien pour un joueur hors du format de la partie", () => {
    const room = fakeRoom();
    const clock = fakeTimers();
    const wiring = createWiring(room.room, "player-1", PLAYERS, ["player-1", "player-2"], {
      timers: clock.timers,
    });
    wiring.attach(fakeOrchestrator().orchestrator, new AbortController().signal);

    wiring.onWaitingRemote("player-9");

    expect(clock.pendingDelays()).toEqual([]);
  });

  it("coupe le minuteur au démontage de l'écran", () => {
    const room = fakeRoom();
    const clock = fakeTimers();
    const controller = new AbortController();
    const wiring = createWiring(room.room, "player-1", PLAYERS, ["player-1", "player-2"], {
      timers: clock.timers,
    });
    wiring.attach(fakeOrchestrator().orchestrator, controller.signal);

    wiring.onWaitingRemote("player-2");
    controller.abort();
    clock.run();

    expect(room.sentForfeits).toEqual([]);
  });

  it("élimine la place que le salon déclare absente", () => {
    const room = fakeRoom();
    const orchestrator = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-1", PLAYERS, ["player-1", "player-2"]);
    wiring.attach(orchestrator.orchestrator, new AbortController().signal);

    room.emitPeerAbsent(2);

    expect(room.sentForfeits).toMatchObject([
      { forfeitedSeat: 2, reason: NetworkForfeitReason.Absent },
    ]);
    expect(orchestrator.forfeited).toEqual(["player-2"]);
  });
});

describe("createWiring — tours manqués consécutifs (plan 202)", () => {
  function timedOutAction(seat: number, actionIndex: number): ActionMessage {
    return { type: "action", seat, actionIndex, action, timedOut: true };
  }

  it("porte le drapeau de dépassement sur l'action diffusée", () => {
    const room = fakeRoom();
    const wiring = createWiring(room.room, "player-1", DUO, ["player-1", "player-2"]);

    wiring.sendAction(2, action, true);

    expect(room.sentActions).toEqual([{ actionIndex: 2, action, timedOut: true }]);
  });

  it("avertit au deuxième tour manqué sans éliminer", () => {
    const room = fakeRoom();
    const notices: (ConnectionNotice | null)[] = [];
    const orchestrator = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-1", DUO, ["player-1", "player-2"], {
      onNotice: (notice) => notices.push(notice),
    });
    wiring.attach(orchestrator.orchestrator, new AbortController().signal);

    room.emitAction(timedOutAction(2, 0));
    room.emitAction(timedOutAction(2, 1));

    expect(notices.at(-1)).toEqual({
      kind: "missed-turns",
      seat: 2,
      missedTurns: 2,
      limit: 3,
    });
    expect(orchestrator.forfeited).toEqual([]);
  });

  it("élimine au troisième tour manqué d'affilée", () => {
    const room = fakeRoom();
    const orchestrator = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-1", DUO, ["player-1", "player-2"]);
    wiring.attach(orchestrator.orchestrator, new AbortController().signal);

    room.emitAction(timedOutAction(2, 0));
    room.emitAction(timedOutAction(2, 1));
    room.emitAction(timedOutAction(2, 2));

    expect(room.sentForfeits).toMatchObject([
      { forfeitedSeat: 2, reason: NetworkForfeitReason.Absent },
    ]);
    expect(orchestrator.forfeited).toEqual(["player-2"]);
  });

  it("remet le compteur à zéro dès qu'un tour est vraiment joué", () => {
    const room = fakeRoom();
    const orchestrator = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-1", DUO, ["player-1", "player-2"]);
    wiring.attach(orchestrator.orchestrator, new AbortController().signal);

    room.emitAction(timedOutAction(2, 0));
    room.emitAction(timedOutAction(2, 1));
    room.emitAction({ type: "action", seat: 2, actionIndex: 2, action });
    room.emitAction(timedOutAction(2, 3));
    room.emitAction(timedOutAction(2, 4));

    expect(orchestrator.forfeited).toEqual([]);
  });

  it("ne mélange pas les compteurs de deux places", () => {
    const room = fakeRoom();
    const orchestrator = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-1", DUO, ["player-1", "player-2"]);
    wiring.attach(orchestrator.orchestrator, new AbortController().signal);

    room.emitAction(timedOutAction(2, 0));
    room.emitAction(timedOutAction(3, 1));
    room.emitAction(timedOutAction(2, 2));
    room.emitAction(timedOutAction(3, 3));

    expect(orchestrator.forfeited).toEqual([]);
  });

  it("resserre le barème dès qu'il y a plus de deux camps (plan 209, Lot C3)", () => {
    const room = fakeRoom();
    const orchestrator = fakeOrchestrator();
    // Trois camps : le tour d'une place ne revient plus toutes les deux actions mais toutes les
    // trois, donc trois tours manqués tiendraient la place bien trop longtemps.
    const wiring = createWiring(room.room, "player-1", PLAYERS, [
      "player-1",
      "player-2",
      "player-3",
    ]);
    wiring.attach(orchestrator.orchestrator, new AbortController().signal);

    room.emitAction(timedOutAction(2, 0));
    room.emitAction(timedOutAction(2, 1));

    expect(orchestrator.forfeited).toEqual(["player-2"]);
  });

  it("n'élimine jamais sur un seul tour manqué, quel que soit le nombre de camps", () => {
    const room = fakeRoom();
    const orchestrator = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-1", PLAYERS, [
      "player-1",
      "player-2",
      "player-3",
    ]);
    wiring.attach(orchestrator.orchestrator, new AbortController().signal);

    room.emitAction(timedOutAction(2, 0));

    // Un tour manqué reste un accident banal — c'est tout l'objet du mécanisme.
    expect(orchestrator.forfeited).toEqual([]);
  });
});

describe("createWiring — bandeau d'état du réseau (plan 202)", () => {
  function noticeHarness() {
    const room = fakeRoom();
    const notices: (ConnectionNotice | null)[] = [];
    const orchestrator = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-1", PLAYERS, ["player-1", "player-2"], {
      onNotice: (notice) => notices.push(notice),
    });
    wiring.attach(orchestrator.orchestrator, new AbortController().signal);
    return { room, notices, orchestrator, wiring };
  }

  it("annonce une connexion incertaine dès que ICE perd la réponse", () => {
    const { room, notices } = noticeHarness();

    room.emitPeerHealth(2, ChannelHealth.Uncertain);

    expect(notices.at(-1)).toEqual({ kind: "connection-uncertain", seat: 2 });
  });

  it("efface le bandeau quand le chemin se rétablit", () => {
    const { room, notices } = noticeHarness();

    room.emitPeerHealth(2, ChannelHealth.Uncertain);
    room.emitPeerHealth(2, ChannelHealth.Healthy);

    expect(notices.at(-1)).toBeNull();
  });

  it("porte le budget de grâce que le salon a réellement accordé", () => {
    const { room, notices } = noticeHarness();

    room.emitPeerAwaited(2, 10_000);

    expect(notices.at(-1)).toEqual({ kind: "awaiting-reconnect", seat: 2, graceMs: 10_000 });
  });

  it("préfère l'attente de reconnexion à la connexion incertaine", () => {
    const { room, notices } = noticeHarness();

    room.emitPeerHealth(2, ChannelHealth.Uncertain);
    room.emitPeerAwaited(2, BATTLE_GRACE_AFTER_SILENCE_MS);

    expect(notices.at(-1)).toEqual({
      kind: "awaiting-reconnect",
      seat: 2,
      graceMs: BATTLE_GRACE_AFTER_SILENCE_MS,
    });
  });

  it("préfère l'attente de reconnexion à l'avertissement de tours manqués", () => {
    const { room, notices } = noticeHarness();

    // Un seul tour manqué : à trois camps, le second élimine déjà.
    room.emitAction({ type: "action", seat: 2, actionIndex: 0, action, timedOut: true });
    expect(notices.at(-1)?.kind).toBe("missed-turns");
    room.emitPeerAwaited(2, BATTLE_GRACE_AFTER_SILENCE_MS);

    expect(notices.at(-1)?.kind).toBe("awaiting-reconnect");
  });

  // Ses K.O. s'animent plusieurs secondes : le combat n'est pas fini à l'écran quand son canal tombe.
  it("n'attend pas le retour d'un joueur qui vient d'abandonner", () => {
    const { room, notices } = noticeHarness();

    room.emitPeerHealth(2, ChannelHealth.Uncertain);
    room.emitForfeit({
      type: "forfeit",
      seat: 2,
      forfeitedSeat: 2,
      reason: NetworkForfeitReason.Abandon,
      actionIndex: 0,
    });
    expect(notices.at(-1)).toBeNull();

    const published = notices.length;
    room.emitPeerHealth(2, ChannelHealth.Uncertain);
    room.emitPeerAwaited(2, 30_000);
    expect(notices.slice(published)).toEqual([]);
  });

  it("efface le bandeau au retour du revenant", () => {
    const { room, notices } = noticeHarness();

    room.emitPeerHealth(2, ChannelHealth.Uncertain);
    room.emitPeerAwaited(2, BATTLE_GRACE_AFTER_SILENCE_MS);
    room.emitPeerReturned(2);

    expect(notices.at(-1)).toBeNull();
  });

  it("retire l'avertissement dès qu'un tour est vraiment joué", () => {
    const { room, notices } = noticeHarness();

    room.emitAction({ type: "action", seat: 2, actionIndex: 0, action, timedOut: true });
    room.emitAction({ type: "action", seat: 2, actionIndex: 1, action, timedOut: true });
    room.emitAction({ type: "action", seat: 2, actionIndex: 2, action });

    expect(notices.at(-1)).toBeNull();
  });

  it("ne republie pas un bandeau identique", () => {
    const { room, notices } = noticeHarness();

    room.emitPeerHealth(2, ChannelHealth.Uncertain);
    room.emitPeerHealth(2, ChannelHealth.Uncertain);

    expect(notices).toHaveLength(1);
  });

  it("efface le bandeau quand un forfait tombe", () => {
    const { room, notices } = noticeHarness();

    room.emitPeerAwaited(2, BATTLE_GRACE_AFTER_SILENCE_MS);
    room.emitPeerAbsent(2);

    expect(notices.at(-1)).toBeNull();
  });
});

describe("createWiring — rattrapage du revenant (plan 202)", () => {
  function resyncHarness(options?: { resuming?: boolean; appliedActionCount?: number }) {
    const room = fakeRoom();
    const base = fakeOrchestrator();
    const journal: Action[] = [
      { kind: ActionKind.EndTurn, pokemonId: "p1-venusaur", direction: Direction.North },
      { kind: ActionKind.EndTurn, pokemonId: "p2-crobat", direction: Direction.South },
    ];
    const orchestrator = {
      ...base.orchestrator,
      appliedActionCount: options?.appliedActionCount ?? 0,
      actionsSince: (index: number) => journal.slice(index),
    };
    const wiring = createWiring(room.room, "player-2", PLAYERS, ["player-1", "player-2"], {
      ...(options?.resuming === undefined ? {} : { resuming: options.resuming }),
    });
    wiring.attach(orchestrator, new AbortController().signal);
    return { room, wiring, received: base.received, forfeited: base.forfeited };
  }

  it("réclame la suite depuis son propre index quand il reprend", () => {
    const { room } = resyncHarness({ resuming: true, appliedActionCount: 5 });

    expect(room.sentResyncRequests).toEqual([5]);
  });

  it("ne réclame rien au démarrage normal d'une partie", () => {
    const { room } = resyncHarness();

    expect(room.sentResyncRequests).toEqual([]);
  });

  it("rend la queue de son journal au pair qui la réclame", () => {
    const { room } = resyncHarness();

    room.emitResyncRequest(1, 1);

    expect(room.sentResyncs).toHaveLength(1);
    expect(room.sentResyncs[0]?.toSeat).toBe(1);
    expect(room.sentResyncs[0]?.fromIndex).toBe(1);
    expect(room.sentResyncs[0]?.actions).toHaveLength(1);
  });

  it("dit au revenant quels camps sont partis sans lui, et l'apprend de même", () => {
    const { room, forfeited } = resyncHarness({ resuming: true });
    const departure = { seat: 1, reason: NetworkForfeitReason.Abandon, actionIndex: 4 };

    room.emitResync(1, 0, [], [departure]);
    room.emitResyncRequest(1, 0);

    expect(forfeited).toEqual(["player-1"]);
    expect(room.sentResyncs[0]?.forfeits).toEqual([departure]);
  });

  it("rend une liste vide quand le demandeur n'a rien manqué", () => {
    const { room } = resyncHarness();

    room.emitResyncRequest(1, 2);

    expect(room.sentResyncs[0]?.actions).toEqual([]);
  });

  it("applique les actions rattrapées dans l'ordre, en indexant depuis fromIndex", () => {
    const { room, received } = resyncHarness({ resuming: true, appliedActionCount: 3 });

    room.emitResync(1, 3, [
      { kind: ActionKind.EndTurn, pokemonId: "p1-venusaur", direction: Direction.North },
      { kind: ActionKind.EndTurn, pokemonId: "p2-crobat", direction: Direction.South },
    ]);

    expect(received.map((entry) => entry.actionIndex)).toEqual([3, 4]);
  });

  it("saute ce qu'un autre pair a déjà fait rattraper", () => {
    const { room, received } = resyncHarness({ resuming: true, appliedActionCount: 4 });

    room.emitResync(1, 3, [
      { kind: ActionKind.EndTurn, pokemonId: "p1-venusaur", direction: Direction.North },
      { kind: ActionKind.EndTurn, pokemonId: "p2-crobat", direction: Direction.South },
    ]);

    expect(received.map((entry) => entry.actionIndex)).toEqual([4]);
  });

  it("rend chaque action rattrapée au camp du Pokemon qui agit", () => {
    const { room, received } = resyncHarness({ resuming: true, appliedActionCount: 0 });

    room.emitResync(1, 0, [
      { kind: ActionKind.EndTurn, pokemonId: "p2-crobat", direction: Direction.South },
      { kind: ActionKind.EndTurn, pokemonId: "p1-venusaur", direction: Direction.North },
    ]);

    expect(received.map((entry) => entry.playerId)).toEqual(["player-2", "player-1"]);
    expect(received.map((entry) => entry.seat)).toEqual([2, 1]);
  });
});

describe("createWiring — le bandeau se tait sur une partie finie (plan 202)", () => {
  it("n'annonce pas une attente de reconnexion quand le combat est terminé", () => {
    const room = fakeRoom();
    const notices: (ConnectionNotice | null)[] = [];
    const base = fakeOrchestrator();
    const orchestrator = { ...base.orchestrator, isBattleOver: () => true };
    const wiring = createWiring(room.room, "player-1", PLAYERS, ["player-1", "player-2"], {
      onNotice: (notice) => notices.push(notice),
    });
    wiring.attach(orchestrator, new AbortController().signal);

    room.emitPeerAwaited(2, BATTLE_GRACE_AFTER_SILENCE_MS);
    room.emitPeerHealth(2, ChannelHealth.Uncertain);

    expect(notices).toEqual([]);
  });

  it("traduit la cause de protocole en raison de moteur", () => {
    const room = fakeRoom();
    const forfeitedWith: (string | undefined)[] = [];
    const base = fakeOrchestrator();
    const orchestrator = {
      ...base.orchestrator,
      withdraw: (_playerId: string, { reason }: { reason: ForfeitReason }) => {
        forfeitedWith.push(reason);
      },
    };
    const wiring = createWiring(room.room, "player-1", PLAYERS, ["player-1", "player-2"]);
    wiring.attach(orchestrator, new AbortController().signal);

    room.emitForfeit({
      type: "forfeit",
      seat: 2,
      forfeitedSeat: 2,
      reason: NetworkForfeitReason.Abandon,
      actionIndex: 0,
    });
    room.emitForfeit({
      type: "forfeit",
      seat: 2,
      forfeitedSeat: 2,
      reason: NetworkForfeitReason.Absent,
      actionIndex: 0,
    });

    expect(forfeitedWith).toEqual([ForfeitReason.Resigned, ForfeitReason.Disconnected]);
  });
});

describe("createWiring — l'hôte revenu réclame la suite quand son canal arrive (plan 202)", () => {
  function returningHostHarness() {
    const room = fakeRoom();
    const base = fakeOrchestrator();
    const orchestrator = { ...base.orchestrator, appliedActionCount: 3 };
    const wiring = createWiring(room.room, "player-1", PLAYERS, ["player-1", "player-2"], {
      resuming: true,
    });
    wiring.attach(orchestrator, new AbortController().signal);
    return { room };
  }

  it("réémet la demande au retour du pair, le premier envoi étant parti sans canal", () => {
    const { room } = returningHostHarness();

    room.emitPeerReturned(2);

    expect(room.sentResyncRequests).toEqual([3, 3]);
  });

  it("🔴 ne jette pas la queue du lot quand une action est mise en attente", () => {
    const room = fakeRoom();
    const received: number[] = [];
    /*
     * Le moteur réel n'applique qu'une action avant de passer en animation : les suivantes du même
     * lot sont GARDÉES. C'est le cas ordinaire d'un rattrapage, pas une anomalie.
     */
    const orchestrator = {
      submitRemoteAction: (envelope: { actionIndex: number }) => {
        received.push(envelope.actionIndex);
        return envelope.actionIndex === 0 ? "applied" : "kept";
      },
      withdraw: () => undefined,
      isBattleOver: () => false,
      actionsSince: () => [],
      ownerOf: () => "player-1",
      appliedActionCount: 0,
      emitStateChecksum: () => undefined,
    } as unknown as Parameters<ReturnType<typeof createWiring>["attach"]>[0];
    const wiring = createWiring(room.room, "player-2", PLAYERS, ["player-1", "player-2"], {
      resuming: true,
    });
    wiring.attach(orchestrator, new AbortController().signal);

    room.emitResync(1, 0, [action, action, action, action]);

    // Les quatre sont passées par l'orchestrateur. Avant la correction, la boucle sortait au premier
    // « kept » et les deux dernières étaient perdues — ni appliquées, ni gardées, ni redemandées.
    expect(received).toEqual([0, 1, 2, 3]);
  });

  it("réclame aussi la suite après une coupure sans rechargement", () => {
    const room = fakeRoom();
    const wiring = createWiring(room.room, "player-1", PLAYERS, ["player-1", "player-2"]);
    wiring.attach(fakeOrchestrator().orchestrator, new AbortController().signal);

    room.emitPeerReturned(2);

    expect(room.sentResyncRequests).toEqual([0]);
  });
});

describe("createWiring — le chien de garde du silence recommence au retour (plan 202)", () => {
  it("réarme le délai complet quand le pair attendu revient", () => {
    const room = fakeRoom();
    const clock = fakeTimers();
    const orchestrator = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-1", PLAYERS, ["player-1", "player-2"], {
      timers: clock.timers,
    });
    wiring.attach(orchestrator.orchestrator, new AbortController().signal);

    wiring.onWaitingRemote("player-2");
    expect(clock.armedCount()).toBe(1);

    room.emitPeerReturned(2);

    /*
     * Un minuteur NEUF, et non l'ancien laissé en place : c'est tout l'enjeu. Le compteur d'armements
     * est le seul moyen de le voir — un double qui ne retient que les délais restants ne distingue
     * pas « réarmé » de « jamais touché », et un test qui ne regarderait que `pendingDelays` aurait
     * passé sur le code bogué.
     */
    expect(clock.armedCount()).toBe(2);
    expect(clock.pendingDelays()).toEqual([BATTLE_GRACE_AFTER_SILENCE_MS]);
    clock.run();
    expect(orchestrator.forfeited).toEqual(["player-2"]);
  });

  it("ne réarme rien pour une place qu'on n'attendait pas", () => {
    const room = fakeRoom();
    const clock = fakeTimers();
    const wiring = createWiring(room.room, "player-1", PLAYERS, ["player-1", "player-2"], {
      timers: clock.timers,
    });
    wiring.attach(fakeOrchestrator().orchestrator, new AbortController().signal);

    room.emitPeerReturned(3);

    expect(clock.armedCount()).toBe(0);
  });
});

describe("createWiring — somme de contrôle d'état (plan 203, Lot B4)", () => {
  const DIGEST_MINE = "aaaaaaaaaaaaaaaa";
  const DIGEST_THEIRS = "bbbbbbbbbbbbbbbb";

  function attachedWiring(): {
    wiring: ReturnType<typeof createWiring>;
    room: ReturnType<typeof fakeRoom>;
    forfeited: string[];
    interruptions: () => number;
  } {
    const room = fakeRoom();
    const fake = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-2", PLAYERS, ["player-1", "player-2"]);
    wiring.attach(fake.orchestrator, new AbortController().signal);
    return {
      wiring,
      room,
      forfeited: fake.forfeited,
      interruptions: () => fake.interrupted,
    };
  }

  /** Trois camps humains : places 1, 2 et 3 — nous sommes la 2. */
  function trioWiring(): {
    wiring: ReturnType<typeof createWiring>;
    room: ReturnType<typeof fakeRoom>;
    forfeited: string[];
    interruptions: () => number;
    orchestrator: ReturnType<typeof fakeOrchestrator>;
  } {
    const room = fakeRoom();
    const fake = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-2", PLAYERS, [
      "player-1",
      "player-2",
      "player-3",
    ]);
    wiring.attach(fake.orchestrator, new AbortController().signal);
    return {
      wiring,
      room,
      forfeited: fake.forfeited,
      interruptions: () => fake.interrupted,
      orchestrator: fake,
    };
  }

  /*
   * 🔴 RÉGRESSION RELEVÉE EN REVUE DE CODE (Major 2), et aucun harnais ne la couvrait : `attachedWiring`
   * a deux humains, `trioWiring` en a trois dont AUCUN n'est éliminé. Le trou est entre les deux.
   *
   * Les deux moitiés du correctif doivent parler du même duel. L'émission compte `votingSeats()` —
   * les humains encore EN LICE — ; la réception comptait `humanPlayerIds`, les humains DU FORMAT,
   * forfaits compris. À trois humains dont un déjà éliminé, l'émetteur voyait donc deux témoins et
   * interrompait, quand le receveur en voyait trois et appliquait le forfait : son moteur concluait,
   * et s'il ne restait que lui, IL GAGNAIT. Un pair lisait « Partie interrompue », l'autre « gagne ».
   */
  it("🔴 un trio dont une place est DÉJÀ sortie est un duel — des deux côtés", () => {
    const { room, orchestrator } = trioWiring();

    // La place 3 s'en va pour de bon : il ne reste que deux témoins, donc un duel.
    room.emitForfeit({
      type: "forfeit",
      seat: 1,
      forfeitedSeat: 3,
      reason: NetworkForfeitReason.Absent,
      actionIndex: 0,
    });
    expect(orchestrator.forfeited).toEqual(["player-3"]);

    // Le pair restant constate la divergence et nous l'annonce : on doit S'ARRÊTER, pas gagner.
    room.emitForfeit({
      type: "forfeit",
      seat: 1,
      forfeitedSeat: 1,
      reason: NetworkForfeitReason.EtatDivergent,
      actionIndex: 0,
    });

    expect(orchestrator.interrupted).toBe(1);
    expect(orchestrator.forfeited).toEqual(["player-3"]);
  });

  it("à trois camps TOUS en lice, un constat de divergence reçu élimine bien la place visée", () => {
    const { room, orchestrator } = trioWiring();

    // Le pendant du test précédent : tant qu'il reste trois témoins, une majorité est possible, le
    // minoritaire est identifiable, et son élimination est légitime (#1026). Pas d'interruption.
    room.emitForfeit({
      type: "forfeit",
      seat: 1,
      forfeitedSeat: 3,
      reason: NetworkForfeitReason.EtatDivergent,
      actionIndex: 0,
    });

    expect(orchestrator.forfeited).toEqual(["player-3"]);
    expect(orchestrator.interrupted).toBe(0);
  });

  it("à trois camps, accuse le minoritaire et pas celui qui n'est pas d'accord avec nous", () => {
    const { wiring, room, forfeited } = trioWiring();

    wiring.reportChecksum(4, DIGEST_MINE);
    room.emitChecksum(1, 4, DIGEST_MINE);
    room.emitChecksum(3, 4, DIGEST_THEIRS);

    // La place 3 est seule contre deux : c'est elle qui sort, et elle seule.
    expect(forfeited).toEqual(["player-3"]);
    expect(room.sentForfeits).toMatchObject([{ forfeitedSeat: 3, reason: "diverged" }]);
  });

  it("se reconnaît minoritaire — et s'élimine soi-même plutôt que les deux autres", () => {
    const { wiring, room, forfeited } = trioWiring();

    wiring.reportChecksum(4, DIGEST_MINE);
    room.emitChecksum(1, 4, DIGEST_THEIRS);
    room.emitChecksum(3, 4, DIGEST_THEIRS);

    // 🔴 Le cœur du Lot C2 : l'ancienne version aurait forfaité les places 1 ET 3, honnêtes.
    expect(forfeited).toEqual(["player-2"]);
    expect(room.sentForfeits).toMatchObject([{ forfeitedSeat: 2, reason: "diverged" }]);
  });

  it("attend que tout le monde ait parlé avant de trancher", () => {
    const { wiring, room, forfeited } = trioWiring();

    wiring.reportChecksum(4, DIGEST_MINE);
    room.emitChecksum(1, 4, DIGEST_THEIRS);

    // La place 3 n'a rien dit : une empreinte encore en vol peut renverser la majorité.
    expect(forfeited).toEqual([]);
    expect(room.sentForfeits).toEqual([]);
  });

  it("n'accuse personne quand les voix se partagent également", () => {
    const room = fakeRoom();
    const { orchestrator, forfeited } = fakeOrchestrator();
    const wiring = createWiring(
      room.room,
      "player-2",
      [...PLAYERS, "player-4"],
      ["player-1", "player-2", "player-3", "player-4"],
    );
    wiring.attach(orchestrator, new AbortController().signal);

    wiring.reportChecksum(4, DIGEST_MINE);
    room.emitChecksum(1, 4, DIGEST_MINE);
    room.emitChecksum(3, 4, DIGEST_THEIRS);
    room.emitChecksum(4, 4, DIGEST_THEIRS);

    // Deux contre deux : aucun groupe ne domine. Éliminer ici serait tirer à pile ou face.
    expect(forfeited).toEqual([]);
    expect(room.sentForfeits).toEqual([]);
  });

  it("sort du quorum une place déjà forfaitée, dont l'empreinte est figée", () => {
    const { wiring, room, forfeited } = trioWiring();

    // La place 3 quitte le combat : son empreinte ne bougera plus.
    room.emitForfeit({
      type: "forfeit",
      seat: 1,
      forfeitedSeat: 3,
      reason: "resigned",
      actionIndex: 0,
    });
    room.emitChecksum(3, 4, DIGEST_THEIRS);

    wiring.reportChecksum(4, DIGEST_MINE);
    room.emitChecksum(1, 4, DIGEST_MINE);

    // Les deux survivants sont d'accord : l'empreinte figée du partant n'accuse personne.
    expect(forfeited).toEqual(["player-3"]);
    expect(room.sentForfeits).toEqual([]);
  });

  it("broadcasts our own digest at its anchor", () => {
    const { wiring, room } = attachedWiring();

    wiring.reportChecksum(4, DIGEST_MINE);

    expect(room.sentChecksums).toEqual([{ actionIndex: 4, digest: DIGEST_MINE }]);
  });

  it("says nothing when both peers agree", () => {
    const { wiring, room, forfeited } = attachedWiring();

    wiring.reportChecksum(4, DIGEST_MINE);
    room.emitChecksum(1, 4, DIGEST_MINE);

    expect(forfeited).toEqual([]);
    expect(room.sentForfeits).toEqual([]);
  });

  it("ARRÊTE le duel sans résultat quand les empreintes diffèrent au même point", () => {
    const { wiring, room, forfeited, interruptions } = attachedWiring();

    wiring.reportChecksum(4, DIGEST_MINE);
    room.emitChecksum(1, 4, DIGEST_THEIRS);

    /*
     * 🔴 Régression 2026-09-15 : ce constat éliminait la place de l'AUTRE, symétriquement des deux
     * côtés — donc chaque pair se déclarait VAINQUEUR de la même partie. Sur une désync accidentelle
     * personne n'a tort (#943), donc personne ne gagne : la partie s'arrête sans résultat.
     */
    expect(interruptions()).toBe(1);
    expect(forfeited).toEqual([]);
    // On prévient quand même le pair, au cas où il n'ait pas encore vu la divergence — en annonçant
    // NOTRE place, pas la sienne : on cesse de jouer, on n'accuse personne.
    expect(room.sentForfeits).toMatchObject([{ forfeitedSeat: 2, reason: "diverged" }]);
  });

  it("catches a divergence whichever side arrives first", () => {
    // Un pair peut être une action en avance : son empreinte arrive AVANT qu'on atteigne l'index.
    const { wiring, room, forfeited, interruptions } = attachedWiring();

    room.emitChecksum(1, 4, DIGEST_THEIRS);
    wiring.reportChecksum(4, DIGEST_MINE);

    expect(interruptions()).toBe(1);
    expect(forfeited).toEqual([]);
  });

  it("never compares two different anchors — that would be a guaranteed false positive", () => {
    const { wiring, room, forfeited } = attachedWiring();

    wiring.reportChecksum(4, DIGEST_MINE);
    room.emitChecksum(1, 5, DIGEST_THEIRS);
    room.emitChecksum(1, 3, DIGEST_THEIRS);

    expect(forfeited).toEqual([]);
    expect(room.sentForfeits).toEqual([]);
  });

  it("stops once the battle is over", () => {
    const room = fakeRoom();
    const { orchestrator, forfeited } = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-2", PLAYERS, ["player-1", "player-2"]);
    wiring.attach({ ...orchestrator, isBattleOver: () => true }, new AbortController().signal);

    wiring.reportChecksum(4, DIGEST_MINE);
    room.emitChecksum(1, 4, DIGEST_THEIRS);

    // Comparer deux états d'après-match n'apprend rien, et un forfait prononcé sur un combat
    // terminé serait du bruit.
    expect(room.sentChecksums).toEqual([]);
    expect(forfeited).toEqual([]);
  });

  it("forgets its digests when the screen unmounts", () => {
    const room = fakeRoom();
    const { orchestrator, forfeited } = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-2", PLAYERS, ["player-1", "player-2"]);
    const controller = new AbortController();
    wiring.attach(orchestrator, controller.signal);

    wiring.reportChecksum(4, DIGEST_MINE);
    controller.abort();
    // Sans la purge, l'empreinte d'une partie se comparerait à celle de la suivante.
    room.emitChecksum(1, 4, DIGEST_THEIRS);

    expect(forfeited).toEqual([]);
  });
});

describe("createWiring — les correctifs de la revue du Lot B4", () => {
  const DIGEST_MINE = "aaaaaaaaaaaaaaaa";
  const DIGEST_THEIRS = "bbbbbbbbbbbbbbbb";

  it("re-emits the current digest once the room is listening", () => {
    const room = fakeRoom();
    const orchestrator = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-2", PLAYERS, ["player-1", "player-2"]);

    expect(orchestrator.emitted).toBe(0);
    wiring.attach(orchestrator.orchestrator, new AbortController().signal);
    expect(orchestrator.emitted).toBe(1);
  });

  it("drops a digest reported before the room is listening, without wedging the anchor", () => {
    const room = fakeRoom();
    const orchestrator = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-2", PLAYERS, ["player-1", "player-2"]);

    wiring.reportChecksum(0, DIGEST_MINE);
    expect(room.sentChecksums).toEqual([]);

    wiring.attach(orchestrator.orchestrator, new AbortController().signal);
    wiring.reportChecksum(0, DIGEST_MINE);
    expect(room.sentChecksums).toEqual([{ actionIndex: 0, digest: DIGEST_MINE }]);
  });

  it("pronounces the divergence only once, whatever arrives afterwards", () => {
    const room = fakeRoom();
    const orchestrator = fakeOrchestrator();
    const wiring = createWiring(room.room, "player-2", PLAYERS, ["player-1", "player-2"]);
    wiring.attach(orchestrator.orchestrator, new AbortController().signal);

    wiring.reportChecksum(4, DIGEST_MINE);
    room.emitChecksum(1, 4, DIGEST_THEIRS);
    room.emitChecksum(1, 4, DIGEST_THEIRS);

    expect(room.sentForfeits).toMatchObject([{ forfeitedSeat: 2, reason: "diverged" }]);
    expect(orchestrator.interrupted).toBe(1);
    expect(orchestrator.forfeited).toEqual([]);
  });
});
