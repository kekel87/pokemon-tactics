import Peer, { type DataConnection } from "peerjs";
import { Listeners } from "./listeners.js";
import { isNetworkMessage, NetworkErrorCode, type NetworkMessage } from "./protocol.js";
import {
  ChannelHealth,
  CONNECT_TIMEOUT_MS,
  type NetworkChannel,
  type NetworkTransport,
  NetworkTransportError,
  networkErrorCodeFromPeerError,
} from "./transport.js";

/**
 * Transport réel, par-dessus `peerjs@1.5.5` (plan 199, étape 2). L'API et les causes d'erreur ont
 * été confirmées le 2026-09-04 ; la branche `2.0.0-beta` existe et n'est **pas** retenue.
 *
 * Deux traits de la bibliothèque commandent la forme de ce fichier :
 *
 * 1. **La plupart des erreurs détruisent le `Peer`.** `unavailable-id` en fait partie : un
 *    identifiant refusé ne laisse pas un objet réutilisable. Chaque tentative de prise construit
 *    donc son propre `Peer`, et un échec le détruit avant de rendre la main.
 * 2. **L'échec d'un appel sortant arrive sur le `Peer`, pas sur la connexion.** Joindre une adresse
 *    inexistante émet `peer-unavailable` sur le pair local — donc attendre l'ouverture d'un canal
 *    veut dire écouter les deux objets à la fois, plus un délai de garde.
 */

/**
 * La forme d'un serveur STUN/TURN, redéclarée plutôt qu'empruntée à `lib.dom`. Ce paquet ne tire pas
 * la bibliothèque DOM — il n'a rien à faire d'un `document` — et ces valeurs ne sont que transmises
 * à `peerjs` sans être lues.
 */
export interface IceServerConfig {
  urls: string | readonly string[];
  username?: string;
  credential?: string;
}

/**
 * Marge laissée aux derniers messages pour sortir avant que la `RTCPeerConnection` ne soit coupée.
 * Voir `destroy()` pour pourquoi elle est nécessaire, et pourquoi ce n'est qu'une marge.
 */
const TEARDOWN_DRAIN_MS = 500;

/** Entre la perte de l'annuaire et l'essai suivant pour s'y réinscrire. */
export const DIRECTORY_RECONNECT_DELAY_MS = 2_000;

export interface PeerJsTransportOptions {
  /** Annuaire à joindre. Absent = le service public de PeerJS. Renseigné par l'e2e, qui lance le sien. */
  host?: string;
  port?: number;
  path?: string;
  secure?: boolean;
  /** Serveurs STUN/TURN. Absent = ceux de la bibliothèque. */
  iceServers?: readonly IceServerConfig[];
}

export class PeerJsTransport implements NetworkTransport {
  private peer: Peer | undefined;
  private destroyed = false;
  private readonly incomingListeners = new Listeners<[channel: NetworkChannel]>();
  private readonly channels = new Set<PeerJsChannel>();

  constructor(private readonly options: PeerJsTransportOptions = {}) {}

  async claim(peerId: string): Promise<void> {
    if (this.destroyed) {
      throw new NetworkTransportError(NetworkErrorCode.ConnexionImpossible, "transport détruit");
    }
    if (this.peer !== undefined) {
      throw new NetworkTransportError(
        NetworkErrorCode.ConnexionImpossible,
        "identifiant déjà pris par ce transport",
      );
    }

    /*
     * 🔴 **Chaque option n'est passée que si elle est RENSEIGNÉE**, et ce n'est pas une coquetterie.
     *
     * `peerjs` fusionne ses défauts par `{ ...defaults, ...options }` : une clé présente à
     * `undefined` **écrase le défaut** au lieu de le laisser. Ce bloc s'écrivait
     * `host: this.options.host, port: …, path: …, secure: …` — donc un salon SANS surcharge
     * d'annuaire (le cas de tout joueur réel : `signallingOverride()` ne rend quelque chose que
     * pour l'e2e) partait avec `host: undefined, port: undefined, path: undefined`. `peerjs`
     * construisait alors `wss://undefined:undefined…`, et `new WebSocket` jetait un `SyntaxError`.
     *
     * Conséquence, trouvée à la recette du plan 201 : **le service public de PeerJS n'était pas
     * joignable, donc le jeu en ligne ne marchait que sur l'annuaire local de l'e2e.** La recette du
     * Lot B1 était passée par `?peerPort`, qui renseigne les quatre options — le chemin par défaut
     * n'avait donc jamais été emprunté.
     */
    let peer: Peer;
    try {
      peer = new Peer(peerId, {
        ...(this.options.host === undefined ? {} : { host: this.options.host }),
        ...(this.options.port === undefined ? {} : { port: this.options.port }),
        ...(this.options.path === undefined ? {} : { path: this.options.path }),
        ...(this.options.secure === undefined ? {} : { secure: this.options.secure }),
        ...(this.options.iceServers === undefined
          ? {}
          : { config: { iceServers: [...this.options.iceServers] } }),
      });
    } catch (error) {
      /*
       * `new Peer` peut jeter **en synchrone** : il ouvre sa socket dans le constructeur, donc une
       * URL d'annuaire invalide sort ici, en `DOMException`, et non par l'événement `error`.
       *
       * Ce `try` manquait, et c'est ce qui a rendu le bug ci-dessus illisible : l'exception passait
       * à travers la traduction vers l'énumération fermée et remontait brute jusqu'à l'écran, où son
       * `code` numérique (12, `SYNTAX_ERR`) s'est affiché en clé de traduction — « room.error.12 ».
       */
      throw new NetworkTransportError(
        NetworkErrorCode.ConnexionImpossible,
        `annuaire injoignable : ${String(error)}`,
      );
    }

    try {
      await waitForPeerOpen(peer);
    } catch (error) {
      peer.destroy();
      throw error;
    }

    if (this.destroyed) {
      // `destroy()` a été appelé pendant l'attente — on ne garde pas un pair que personne n'écoute.
      peer.destroy();
      throw new NetworkTransportError(NetworkErrorCode.ConnexionImpossible, "transport détruit");
    }

    this.peer = peer;
    peer.on("connection", (connection) => this.acceptIncoming(connection));
    /*
     * `peerjs` ne se réinscrit jamais seul : sans annuaire, `connect` ne rend plus rien et personne ne
     * peut nous joindre. Une coupure de réseau l'emporte avec les canaux, donc aucun rappel n'aboutirait.
     * Un essai manqué repasse par `disconnected`, d'où l'attente avant le suivant.
     */
    peer.on("disconnected", () => {
      setTimeout(() => {
        if (!this.destroyed) {
          peer.reconnect();
        }
      }, DIRECTORY_RECONNECT_DELAY_MS);
    });
  }

  async connect(peerId: string, options?: { timeoutMs?: number }): Promise<NetworkChannel> {
    const peer = this.peer;
    if (this.destroyed || peer === undefined) {
      throw new NetworkTransportError(
        NetworkErrorCode.ConnexionImpossible,
        "joindre un pair avant d'avoir pris son propre identifiant",
      );
    }

    // `reliable: true` demande un canal ordonné et retransmis : le protocole suppose qu'un
    // `room_state` arrive après le `welcome` qui le précède, et qu'un `start` n'est jamais perdu.
    // Sans annuaire, `peerjs` ne rend rien, malgré son type.
    const connection: DataConnection | undefined = peer.connect(peerId, { reliable: true });
    if (connection === undefined) {
      throw new NetworkTransportError(NetworkErrorCode.ConnexionImpossible, "annuaire perdu");
    }
    await waitForConnectionOpen(peer, connection, options?.timeoutMs);

    const channel = new PeerJsChannel(connection, () => this.channels.delete(channel));
    this.channels.add(channel);
    return channel;
  }

  onIncoming(listener: (channel: NetworkChannel) => void): () => void {
    return this.incomingListeners.subscribe(listener);
  }

  /**
   * 🔴 **Détruit le pair APRÈS avoir laissé partir ce qui est en file**, et non dans la même boucle
   * synchrone.
   *
   * Ce que fait vraiment `peerjs@1.5.5`, lu dans sa source :
   *
   * - `close({ flush: true })` **ne ferme rien** : il envoie une sentinelle `__peerData` puis rend
   *   la main. C'est au pair distant de refermer en la recevant.
   * - `close()` **jette** la file : `BufferedConnection.close()` fait `this._buffer = []`.
   * - `Peer.destroy()` passe par la seconde branche pour chaque canal, puis coupe la
   *   `RTCPeerConnection`.
   *
   * Enchaîner les deux en synchrone annulait donc le `flush` de la ligne précédente, et le dernier
   * message écrit — le `bye` d'un départ propre, jadis l'accusé de lancement — pouvait ne jamais
   * sortir. Un `bye` perdu fait appliquer aux autres 45 s d'attente au lieu de 10.
   *
   * Le délai n'est pas une garantie, c'est une marge : quelques dizaines d'octets déjà remis à SCTP
   * partent en bien moins que ça, y compris sur un réseau mobile. La vraie garantie serait un accusé
   * applicatif du départ, ce qui n'en vaut pas le prix pour un message dont la perte coûte 35 s
   * d'attente à un joueur qui est parti.
   */
  destroy(options?: { abandon?: boolean }): void {
    if (this.destroyed) {
      return;
    }
    this.destroyed = true;
    for (const channel of [...this.channels]) {
      channel.close();
    }
    this.channels.clear();
    this.incomingListeners.clear();

    const peer = this.peer;
    this.peer = undefined;
    /*
     * 🔴 UNE MISE EN RELATION RATÉE REND SON ADRESSE TOUT DE SUITE (2026-09-15, trouvé en recette).
     *
     * La vidange ci-dessus existe pour laisser sortir un dernier message — le `bye` d'un départ
     * propre. Une tentative qui n'a jamais abouti n'en a aucun : attendre ne fait que garder NOTRE
     * adresse occupée une demi-seconde de plus, et c'est nous-mêmes que ça gêne ensuite.
     *
     * Mesuré : un joueur qui saisit un code inexistant lit « Ce code ne correspond à aucune partie »
     * en ~200 ms, appuie sur « Réessayer », et la seconde tentative trouve sa propre place encore
     * prise. Elle se rabat sur la suivante, la demande vers l'hôte se perd dans le remue-ménage de
     * sockets, l'annuaire n'envoie plus son `EXPIRE` — et le minuteur de 15 s tranche à sa place, en
     * annonçant « Plus de réponse » là où la vérité était « ce code n'existe pas ». Une fois sur
     * deux, avec 350 ms entre deux essais ; jamais avec 3 s.
     */
    if (options?.abandon === true) {
      peer?.destroy();
      return;
    }
    setTimeout(() => peer?.destroy(), TEARDOWN_DRAIN_MS);
  }

  private acceptIncoming(connection: DataConnection): void {
    // Un canal entrant n'est exposé qu'**ouvert** : avant, `send` serait perdu en silence, et le
    // salon répondrait un `welcome` que personne ne recevrait.
    const expose = () => {
      if (this.destroyed) {
        connection.close();
        return;
      }
      const channel = new PeerJsChannel(connection, () => this.channels.delete(channel));
      this.channels.add(channel);
      this.incomingListeners.emit(channel);
    };

    if (connection.open) {
      expose();
      return;
    }
    connection.once("open", expose);
  }
}

/**
 * Attend l'ouverture du pair local. Le délai de garde couvre le cas où l'annuaire accepte la
 * connexion TCP puis ne répond plus : sans lui, l'attente serait éternelle et l'interface resterait
 * sur « connexion… » sans jamais rien dire au joueur.
 */
function waitForPeerOpen(peer: Peer): Promise<void> {
  return new Promise((resolve, reject) => {
    const settle = withGuard(resolve, reject, () => {
      peer.off("open", onOpen);
      peer.off("error", onError);
    });

    const onOpen = () => settle.resolve(undefined);
    const onError = (error: { type: string; message?: string }) =>
      settle.reject(
        new NetworkTransportError(networkErrorCodeFromPeerError(error.type), error.message),
      );

    peer.on("open", onOpen);
    peer.on("error", onError);
  });
}

/**
 * Les causes qui condamnent **toute** négociation en vol, et pas seulement la nôtre.
 *
 * Elles disent que le pair lui-même, ou son lien à l'annuaire, ne va plus : aucune connexion
 * sortante n'aboutira. Les rejeter toutes est alors le comportement JUSTE, pas une approximation.
 *
 * Ce qui n'est pas dans cette liste : `peer-unavailable`, qui vise UN pair nommé dans son message,
 * et `webrtc`, que `peerjs` émet sur le pair sans jamais dire de quelle connexion il parle.
 */
const FATAL_PEER_ERRORS: ReadonlySet<string> = new Set([
  "network",
  "disconnected",
  "server-error",
  "socket-error",
  "socket-closed",
  "browser-incompatible",
  "ssl-unavailable",
  "invalid-id",
  "invalid-key",
  "unavailable-id",
]);

/**
 * Cette erreur du pair concerne-t-elle CETTE connexion ?
 *
 * 🔴 **Sans cette question, plusieurs négociations en vol tombent ensemble.** `peerjs` émet ses
 * erreurs sur le `Peer` — `emitError` fait `this.emit("error", …)` (`peerjs@1.5.5`,
 * `bundler.mjs:951`) — donc chaque attente en vol pose son écouteur sur le **même** émetteur. Tant
 * qu'une seule négociation était en vol à la fois, l'erreur ne pouvait appartenir qu'à elle et la
 * question ne se posait pas. Elle se pose dès qu'on en lance plusieurs, et la réponse naïve — « elle
 * est pour moi » — fait tomber onze liens pour un seul pair absent.
 *
 * Trois cas, et le dernier est le plus important :
 *
 * 1. une cause **globalement fatale** vaut pour tout le monde, on rejette ;
 * 2. `peer-unavailable` **nomme sa cible**, mais seulement dans le texte du message
 *    (`Could not connect to peer <id>`, `bundler.mjs:1575`). C'est fragile, et c'est tout ce que la
 *    bibliothèque offre ; à défaut de message, on ne rejette pas et le minuteur tranchera ;
 * 3. 🔴 **tout le reste, `webrtc` en tête, n'est attribuable à PERSONNE.** On ne rejette pas : le
 *    minuteur de {@link withGuard}, lui, est **par promesse**. Une négociation réellement perdue
 *    attendra donc son délai au lieu d'échouer tout de suite — c'est le prix, et il est payé UNE
 *    fois pour toutes les négociations en vol, puisqu'elles courent ensemble.
 */
function peerErrorConcerns(
  error: { type: string; message?: string },
  remotePeerId: string,
): boolean {
  if (FATAL_PEER_ERRORS.has(error.type)) {
    return true;
  }
  if (error.type === "peer-unavailable") {
    return error.message?.includes(remotePeerId) === true;
  }
  return false;
}

/**
 * Attend l'ouverture d'un canal sortant. Écoute les **deux** objets : la connexion pour son
 * ouverture, le pair pour l'échec, que la bibliothèque y émet et non sur la connexion — mais en
 * ne retenant que les échecs qui la concernent, voir {@link peerErrorConcerns}.
 */
function waitForConnectionOpen(
  peer: Peer,
  connection: DataConnection,
  timeoutMs?: number,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const settle = withGuard(
      resolve,
      reject,
      () => {
        connection.off("open", onOpen);
        connection.off("close", onClose);
        peer.off("error", onPeerError);
      },
      timeoutMs,
    );

    const onOpen = () => settle.resolve(undefined);
    const onClose = () =>
      settle.reject(
        new NetworkTransportError(NetworkErrorCode.ConnexionImpossible, "canal refermé"),
      );
    const onPeerError = (error: { type: string; message?: string }) => {
      if (!peerErrorConcerns(error, connection.peer)) {
        return;
      }
      settle.reject(
        new NetworkTransportError(networkErrorCodeFromPeerError(error.type), error.message),
      );
    };

    connection.on("open", onOpen);
    connection.on("close", onClose);
    peer.on("error", onPeerError);
  });
}

/**
 * Une promesse qui ne se règle qu'une fois, se désabonne toujours, et abandonne au bout du délai.
 * Facteur commun des deux attentes ci-dessus, où oublier l'un des trois laisse fuir un écouteur ou
 * bloque l'interface.
 */
function withGuard(
  resolve: (value: undefined) => void,
  reject: (reason: unknown) => void,
  cleanup: () => void,
  timeoutMs: number = CONNECT_TIMEOUT_MS,
): { resolve: (value: undefined) => void; reject: (reason: unknown) => void } {
  let settled = false;

  const finish = (action: () => void) => {
    if (settled) {
      return;
    }
    settled = true;
    clearTimeout(timer);
    cleanup();
    action();
  };

  const timer = setTimeout(() => {
    finish(() => reject(new NetworkTransportError(NetworkErrorCode.DelaiDepasse)));
  }, timeoutMs);

  return {
    resolve: (value) => finish(() => resolve(value)),
    reject: (reason) => finish(() => reject(reason)),
  };
}

/**
 * Le strict nécessaire d'une `RTCPeerConnection`, décrit ici plutôt qu'emprunté au DOM.
 *
 * 🔴 Motif : ce paquet **n'a pas** la bibliothèque `DOM` dans son `tsconfig`, et c'est délibéré — il
 * ne doit pas connaître le navigateur (même choix que `view-core`, cf. le commentaire de
 * `packages/network/tsconfig.json`). Nommer `RTCPeerConnection` obligerait à tirer tout le DOM pour
 * trois membres. La forme ci-dessous est celle que `peerjs` expose, et la seule qu'on lise.
 */
interface IceConnectionLike {
  readonly connectionState: string;
  addEventListener(type: "connectionstatechange", listener: () => void): void;
  removeEventListener(type: "connectionstatechange", listener: () => void): void;
}

/**
 * Traduit l'état ICE du navigateur vers notre énumération fermée (plan 202, décision #956).
 *
 * `new` et `connecting` valent `Healthy` : un canal ne nous est remis qu'une fois ouvert, donc s'y
 * trouver n'est pas un symptôme — et annoncer « connexion instable » pendant l'établissement normal
 * ferait clignoter le bandeau à chaque début de partie. Un état inconnu d'une version future y tombe
 * aussi : le défaut d'un signal purement informatif doit être « rien à signaler ».
 */
function healthFromConnectionState(state: string): ChannelHealth {
  switch (state) {
    case "disconnected":
      return ChannelHealth.Uncertain;
    case "failed":
    case "closed":
      return ChannelHealth.Failed;
    default:
      return ChannelHealth.Healthy;
  }
}

class PeerJsChannel implements NetworkChannel {
  private closed = false;
  private readonly messageListeners = new Listeners<[message: NetworkMessage]>();
  private readonly closeListeners = new Listeners();
  private readonly healthListeners = new Listeners<[health: ChannelHealth]>();
  /** Ce qui défait l'écoute de l'état ICE. `null` quand il n'y avait rien à écouter. */
  private detachHealthWatch: (() => void) | null = null;

  constructor(
    private readonly connection: DataConnection,
    private readonly onDetached: () => void,
  ) {
    connection.on("data", (data) => this.deliver(data));
    connection.on("close", () => this.handleClose());
    // Une erreur sur un canal ouvert le rend inutilisable : la traiter comme une fermeture évite
    // qu'un pair reste « connecté » dans l'état du salon alors que rien ne passe plus.
    connection.on("error", () => this.handleClose());
    this.watchConnectionState();
  }

  /**
   * Branche l'écoute de l'état ICE, s'il y a une `RTCPeerConnection` à écouter.
   *
   * Défensif à dessein : `peerConnection` est renseignée pendant la négociation, donc elle existe
   * pour tout canal qui nous parvient ouvert — mais c'est un champ d'une bibliothèque tierce, et un
   * bandeau d'information ne vaut pas de faire tomber un canal par ailleurs sain.
   */
  private watchConnectionState(): void {
    const peerConnection: IceConnectionLike | undefined = this.connection.peerConnection;
    if (peerConnection === undefined) {
      return;
    }
    const onStateChange = (): void => {
      this.emitHealth(healthFromConnectionState(peerConnection.connectionState));
    };
    peerConnection.addEventListener("connectionstatechange", onStateChange);
    this.detachHealthWatch = () =>
      peerConnection.removeEventListener("connectionstatechange", onStateChange);
  }

  private emitHealth(health: ChannelHealth): void {
    this.healthListeners.emit(health);
  }

  get remotePeerId(): string {
    return this.connection.peer;
  }

  send(message: NetworkMessage): void {
    if (this.closed) {
      return;
    }
    // Garde de frontière, et rien de plus : `DataConnection.send` rend `void | Promise<void>`, mais
    // pour NOS charges utiles elle rend toujours `void`. `pack()` ne devient asynchrone que sur un
    // `Blob` (`peerjs-js-binarypack`), et les huit variantes de `NetworkMessage` sont des objets
    // plats de scalaires. La branche ci-dessous n'est donc pas prise aujourd'hui.
    //
    // Elle est là parce que la frontière d'une bibliothèque tierce est le mauvais endroit pour
    // parier sur une valeur de retour : le Lot B4 doit faire voyager une somme de contrôle d'état, et
    // le jour où une charge utile part en binaire, un rejet non rattrapé serait un message évaporé
    // sans trace — un rejet de promesse n'émet pas d'`error` sur la connexion.
    //
    // ⚠️ La vraie mort d'un canal ne passe PAS par ici : peerjs l'attrape en synchrone
    // (`_trySend` → `close()`) et elle nous revient par le `connection.on("close")` du constructeur.
    // Le seul rejet possible ici est un échec d'empaquetage, donc une faute de charge utile sur un
    // canal encore vivant. On ferme quand même, faute de pouvoir distinguer mieux : un canal dont on
    // ne sait plus ce qui est parti est inutilisable pour un protocole qui compte sur l'ordre.
    //
    // `close()` et non `handleClose()` : il faut aussi fermer la connexion sous-jacente, sinon le
    // pair distant continue de nous croire connecté. Les deux sont idempotents, donc un rejet suivi
    // d'un vrai `close` ne compte qu'une fois.
    const sent = this.connection.send(message);
    if (sent instanceof Promise) {
      sent.catch(() => this.close());
    }
  }

  onMessage(listener: (message: NetworkMessage) => void): () => void {
    return this.messageListeners.subscribe(listener);
  }

  onClose(listener: () => void): () => void {
    return this.closeListeners.subscribe(listener);
  }

  onHealthChange(listener: (health: ChannelHealth) => void): () => void {
    return this.healthListeners.subscribe(listener);
  }

  close(): void {
    if (this.closed) {
      return;
    }
    // `flush` pour que le `bye` qui précède un départ propre parte avant la fermeture — c'est lui qui
    // fait la différence entre le délai court et le délai long chez les autres pairs.
    this.connection.close({ flush: true });
    this.handleClose();
  }

  private handleClose(): void {
    if (this.closed) {
      return;
    }
    this.closed = true;
    // Avant de vider les écouteurs : un canal qui se referme est un chemin perdu, et l'interface
    // doit pouvoir le refléter sans attendre un événement ICE qui ne viendra plus.
    this.emitHealth(ChannelHealth.Failed);
    this.detachHealthWatch?.();
    this.detachHealthWatch = null;
    this.closeListeners.emit();
    this.closeListeners.clear();
    this.messageListeners.clear();
    this.healthListeners.clear();
    this.onDetached();
  }

  private deliver(data: unknown): void {
    // Un pair peut envoyer n'importe quoi — client modifié, version future, autre application qui a
    // pris une adresse voisine. Ce qui n'est pas reconnaissable est **ignoré**, jamais remonté comme
    // une erreur : ce n'est pas au joueur d'entendre parler d'un paquet mal formé.
    if (!isNetworkMessage(data)) {
      return;
    }
    this.messageListeners.emit(data);
  }
}
