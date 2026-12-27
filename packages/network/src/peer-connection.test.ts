import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DIRECTORY_RECONNECT_DELAY_MS, PeerJsTransport } from "./peer-connection.js";
import { NetworkErrorCode, type NetworkMessage } from "./protocol.js";
import type { FakeDataConnection } from "./testing/fake-peerjs.js";
import { fakePeerjs } from "./testing/fake-peerjs.js";
import { ChannelHealth, type NetworkChannel } from "./transport.js";

vi.hoisted(() => {
  vi.resetModules();
});

/** Pourquoi la bibliothèque est remplacée plutôt qu'injectée : voir `testing/fake-peerjs.ts`. */
vi.mock("peerjs", async () => {
  const { FakePeer } = await import("./testing/fake-peerjs.js");
  return { default: FakePeer as unknown as typeof import("peerjs").default };
});

const OWN_PEER_ID = "pkmntac-A7K2M-2";
const HOST_PEER_ID = "pkmntac-A7K2M-1";

const BYE: NetworkMessage = { type: "bye", seat: 2 };
const START_ACK: NetworkMessage = { type: "start_ack", seat: 2 };

const SEND_FAILED = new Error("empaquetage binaire impossible");

/** Laisse partir la micro-tâche du `.catch` de `send` — il n'en planifie qu'une. */
async function settleSendOutcome(): Promise<void> {
  await Promise.resolve();
}

async function openOutgoingChannel(): Promise<{
  transport: PeerJsTransport;
  channel: NetworkChannel;
  connection: FakeDataConnection;
  closeNotifications: () => number;
}> {
  const transport = new PeerJsTransport();
  await transport.claim(OWN_PEER_ID);
  const channel = await transport.connect(HOST_PEER_ID);
  let notified = 0;
  channel.onClose(() => {
    notified += 1;
  });
  return {
    transport,
    channel,
    connection: fakePeerjs.lastConnection(),
    closeNotifications: () => notified,
  };
}

beforeEach(() => {
  fakePeerjs.reset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("PeerJsChannel.send", () => {
  it("prévient de la fermeture quand l'empaquetage de l'envoi rejette", async () => {
    const { channel, connection, closeNotifications } = await openOutgoingChannel();
    connection.sendResult = () => Promise.reject(SEND_FAILED);

    channel.send(BYE);

    expect(closeNotifications()).toBe(0);
    await vi.waitFor(() => expect(closeNotifications()).toBe(1));
  });

  it("ferme la connexion sous-jacente quand l'empaquetage de l'envoi rejette", async () => {
    const { channel, connection } = await openOutgoingChannel();
    connection.sendResult = () => Promise.reject(SEND_FAILED);

    channel.send(BYE);

    await vi.waitFor(() => expect(connection.closeCalls).toEqual([{ flush: true }]));
  });

  it.each<[string, () => void | Promise<void>]>([
    ["synchrone", () => undefined],
    ["asynchrone tenu", () => Promise.resolve()],
  ])("ne ferme rien sur un envoi %s", async (_label, sendResult) => {
    const { channel, connection, closeNotifications } = await openOutgoingChannel();
    connection.sendResult = sendResult;

    channel.send(BYE);
    await settleSendOutcome();

    expect(closeNotifications()).toBe(0);
    expect(connection.closeCalls).toEqual([]);
    expect(connection.sent).toEqual([BYE]);
  });

  it("n'écrit plus rien après un envoi qui a échoué", async () => {
    const { channel, connection } = await openOutgoingChannel();
    connection.sendResult = () => Promise.reject(SEND_FAILED);

    channel.send(BYE);
    await settleSendOutcome();
    connection.sendResult = () => undefined;
    channel.send(START_ACK);

    expect(connection.sent).toEqual([BYE]);
  });
});

describe("PeerJsChannel", () => {
  it("ne prévient qu'une fois quand un rejet d'envoi précède la fermeture de peerjs", async () => {
    const { channel, connection, closeNotifications } = await openOutgoingChannel();
    connection.sendResult = () => Promise.reject(SEND_FAILED);

    channel.send(BYE);
    await vi.waitFor(() => expect(closeNotifications()).toBe(1));
    connection.emitClose();

    expect(closeNotifications()).toBe(1);
  });

  it("ne ferme la connexion qu'une fois quand on referme un canal déjà fermé", async () => {
    const { channel, connection } = await openOutgoingChannel();

    channel.close();
    channel.close();

    expect(connection.closeCalls).toEqual([{ flush: true }]);
  });

  it("traite une erreur de connexion comme une fermeture", async () => {
    const { connection, closeNotifications } = await openOutgoingChannel();

    connection.emitError();

    expect(closeNotifications()).toBe(1);
  });

  it("expose l'adresse du pair joint", async () => {
    const { channel } = await openOutgoingChannel();

    expect(channel.remotePeerId).toBe(HOST_PEER_ID);
  });
});

describe("PeerJsTransport", () => {
  it("prend l'identifiant demandé", async () => {
    const transport = new PeerJsTransport();

    await transport.claim(OWN_PEER_ID);

    expect(fakePeerjs.lastPeer().id).toBe(OWN_PEER_ID);
  });

  it("demande un canal sortant ordonné et retransmis", async () => {
    const { connection } = await openOutgoingChannel();

    expect(connection.options).toEqual({ reliable: true });
  });

  it("ferme les canaux vivants quand il est détruit", async () => {
    const { transport, connection } = await openOutgoingChannel();

    transport.destroy();

    expect(connection.closeCalls).toEqual([{ flush: true }]);
  });

  it("ne détruit le pair qu'après la marge laissée aux derniers messages", async () => {
    const { transport } = await openOutgoingChannel();
    const peer = fakePeerjs.lastPeer();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

    transport.destroy();

    expect(peer.destroyed).toBe(false);
    vi.runAllTimers();
    expect(peer.destroyed).toBe(true);
  });
});

describe("PeerJsTransport — options d'annuaire", () => {
  beforeEach(() => {
    fakePeerjs.reset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("ne passe AUCUNE option quand aucune n'est renseignée", async () => {
    const transport = new PeerJsTransport();

    await transport.claim("pkmntac-A7K2M-1");

    expect(fakePeerjs.lastPeer().options).toEqual({});
  });

  it("ne pose pas une clé à `undefined` pour une option non renseignée", async () => {
    const transport = new PeerJsTransport({ port: 9000 });

    await transport.claim("pkmntac-A7K2M-1");

    const options = fakePeerjs.lastPeer().options;
    expect(options).toEqual({ port: 9000 });
    expect("host" in options).toBe(false);
    expect("path" in options).toBe(false);
    expect("secure" in options).toBe(false);
  });

  it("passe l'annuaire complet quand il est renseigné", async () => {
    const transport = new PeerJsTransport({
      host: "localhost",
      port: 9000,
      path: "/",
      secure: false,
    });

    await transport.claim("pkmntac-A7K2M-1");

    expect(fakePeerjs.lastPeer().options).toEqual({
      host: "localhost",
      port: 9000,
      path: "/",
      secure: false,
    });
  });

  it("traduit un constructeur qui jette en « connexion impossible »", async () => {
    const transport = new PeerJsTransport();
    const peerjs = await import("peerjs");
    vi.spyOn(peerjs, "default").mockImplementation(() => {
      throw new DOMException("URL invalide", "SyntaxError");
    });

    await expect(transport.claim("pkmntac-A7K2M-1")).rejects.toMatchObject({
      code: NetworkErrorCode.ConnexionImpossible,
    });
  });
});

describe("PeerJsChannel.onHealthChange", () => {
  it("rend le chemin incertain quand ICE perd la réponse", async () => {
    const { channel, connection } = await openOutgoingChannel();
    const observed: ChannelHealth[] = [];
    channel.onHealthChange((health) => observed.push(health));

    connection.peerConnection.transitionTo("disconnected");

    expect(observed).toEqual([ChannelHealth.Uncertain]);
  });

  it("rend le chemin perdu quand ICE renonce", async () => {
    const { channel, connection } = await openOutgoingChannel();
    const observed: ChannelHealth[] = [];
    channel.onHealthChange((health) => observed.push(health));

    connection.peerConnection.transitionTo("failed");

    expect(observed).toEqual([ChannelHealth.Failed]);
  });

  it("rend le chemin sain quand ICE se rétablit", async () => {
    const { channel, connection } = await openOutgoingChannel();
    const observed: ChannelHealth[] = [];
    channel.onHealthChange((health) => observed.push(health));

    connection.peerConnection.transitionTo("disconnected");
    connection.peerConnection.transitionTo("connected");

    expect(observed).toEqual([ChannelHealth.Uncertain, ChannelHealth.Healthy]);
  });

  it("ne signale rien pendant l'établissement normal du chemin", async () => {
    const { channel, connection } = await openOutgoingChannel();
    const observed: ChannelHealth[] = [];
    channel.onHealthChange((health) => observed.push(health));

    connection.peerConnection.transitionTo("connecting");

    expect(observed).toEqual([ChannelHealth.Healthy]);
  });

  it("compte une fermeture comme un chemin perdu, sans attendre ICE", async () => {
    const { channel, connection } = await openOutgoingChannel();
    const observed: ChannelHealth[] = [];
    channel.onHealthChange((health) => observed.push(health));

    connection.emitClose();

    expect(observed).toEqual([ChannelHealth.Failed]);
  });

  it("débranche son écoute d'ICE à la fermeture", async () => {
    const { connection } = await openOutgoingChannel();
    expect(connection.peerConnection.listenerCount).toBe(1);

    connection.emitClose();

    expect(connection.peerConnection.listenerCount).toBe(0);
  });

  it("cesse de notifier après désabonnement", async () => {
    const { channel, connection } = await openOutgoingChannel();
    const observed: ChannelHealth[] = [];
    const unsubscribe = channel.onHealthChange((health) => observed.push(health));

    unsubscribe();
    connection.peerConnection.transitionTo("disconnected");

    expect(observed).toEqual([]);
  });
});

/*
 * Plusieurs négociations en vol sur le MÊME pair — le défaut que rien ne pouvait voir.
 *
 * 🔴 Pourquoi ces cas-là n'existaient pas, et pourquoi ils comptent : `Room.connectToMesh` joignait
 * ses pairs un par un, donc une seule négociation était en vol à la fois et l'erreur du `Peer` ne
 * pouvait appartenir qu'à elle. En parallèle, chaque attente pose son écouteur sur le MÊME émetteur
 * (`peerjs` émet sur le pair, pas sur la connexion) : sans attribution, un seul pair absent
 * rejetait les onze autres négociations d'un salon à douze, en silence.
 *
 * Ni `testing/fake-transport.ts` — qui jette localement, pour le seul appel concerné — ni le banc
 * de mesure `e2e/tests/bench/` — qui tourne avec douze pairs tous joignables — ne peuvent atteindre
 * ce chemin. C'est ici, et nulle part ailleurs.
 */
describe("PeerJsTransport — plusieurs négociations en vol sur le même pair", () => {
  const ABSENT_PEER_ID = "salon-place-9";
  const JOIGNABLE_PEER_ID = "salon-place-4";

  /** Deux `connect()` laissés EN VOL, sur le même pair. */
  async function twoPendingConnects(): Promise<{
    absent: Promise<NetworkChannel>;
    joignable: Promise<NetworkChannel>;
  }> {
    const transport = new PeerJsTransport();
    await transport.claim(OWN_PEER_ID);
    fakePeerjs.holdOpen();
    const absent = transport.connect(ABSENT_PEER_ID);
    const joignable = transport.connect(JOIGNABLE_PEER_ID);
    // Laisse les écouteurs se poser avant qu'une erreur ne parte.
    await Promise.resolve();
    return { absent, joignable };
  }

  it("un pair absent ne fait tomber QUE sa propre négociation", async () => {
    const { absent, joignable } = await twoPendingConnects();

    fakePeerjs
      .lastPeer()
      .emitError("peer-unavailable", `Could not connect to peer ${ABSENT_PEER_ID}`);

    await expect(absent).rejects.toMatchObject({ code: NetworkErrorCode.CodeIntrouvable });

    const survivante = fakePeerjs.lastPeer().connections[1];
    survivante?.emitOpen();
    await expect(joignable).resolves.toBeDefined();
  });

  it("une cause globalement fatale les fait tomber toutes — c'est le comportement juste", async () => {
    const { absent, joignable } = await twoPendingConnects();

    fakePeerjs.lastPeer().emitError("network");

    await expect(absent).rejects.toBeDefined();
    await expect(joignable).rejects.toBeDefined();
  });

  it("une erreur `webrtc`, que peerjs n'attribue à personne, n'en fait tomber aucune", async () => {
    const { absent, joignable } = await twoPendingConnects();

    fakePeerjs.lastPeer().emitError("webrtc", "Negotiation of connection failed.");

    const peer = fakePeerjs.lastPeer();
    peer.connections[0]?.emitOpen();
    peer.connections[1]?.emitOpen();
    await expect(absent).resolves.toBeDefined();
    await expect(joignable).resolves.toBeDefined();
  });

  it("un `peer-unavailable` sans message ne condamne personne — le minuteur tranchera", async () => {
    const { absent, joignable } = await twoPendingConnects();

    fakePeerjs.lastPeer().emitError("peer-unavailable");

    const peer = fakePeerjs.lastPeer();
    peer.connections[0]?.emitOpen();
    peer.connections[1]?.emitOpen();
    await expect(absent).resolves.toBeDefined();
    await expect(joignable).resolves.toBeDefined();
  });
});

describe("PeerJsTransport, l'annuaire perdu en pleine partie", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("se réinscrit, et joint de nouveau les autres", async () => {
    const { transport } = await openOutgoingChannel();
    fakePeerjs.lastPeer().emitDisconnected();
    await expect(transport.connect(HOST_PEER_ID)).rejects.toMatchObject({
      code: NetworkErrorCode.ConnexionImpossible,
    });

    vi.advanceTimersByTime(DIRECTORY_RECONNECT_DELAY_MS);

    await expect(transport.connect(HOST_PEER_ID)).resolves.toBeDefined();
  });

  it("ne se réinscrit pas une fois parti", async () => {
    const { transport } = await openOutgoingChannel();
    transport.destroy();
    fakePeerjs.lastPeer().emitDisconnected();

    vi.advanceTimersByTime(DIRECTORY_RECONNECT_DELAY_MS);

    expect(fakePeerjs.lastPeer().reconnectCalls).toBe(0);
  });
});
