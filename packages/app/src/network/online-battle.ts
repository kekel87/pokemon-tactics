import { type Action, ForfeitReason } from "@pokemon-tactic/core";
import type { RoomTimers } from "@pokemon-tactic/network";
import {
  BATTLE_GRACE_AFTER_SILENCE_MS,
  ChannelHealth,
  NetworkForfeitReason,
  RESYNC_GAP_DELAY_MS,
  type ResyncForfeit,
  type Room,
} from "@pokemon-tactic/network";
import {
  type BattleOrchestrator,
  ConnectionNoticeKind,
  type RemoteActionRejection,
} from "@pokemon-tactic/view-core";
import { countAction, TelemetryAction } from "../analytics/telemetry";
import { getOnlineRoom } from "./online-room";

/**
 * Tours manqués **consécutifs** au bout desquels une place est éliminée (plan 202, décision #952 ;
 * rendu proportionnel au plan 209, Lot C3, décision #1028).
 *
 * Trois en duel, comme le barème de divergence du Lot B2, et pour la même raison : un tour manqué
 * est un accident banal (un appel, un écran qui se verrouille), trois d'affilée ne le sont plus. Le
 * deuxième affiche un avertissement, exactement comme le « 2/3 » des refus.
 *
 * 🔴 **Pourquoi il ne peut pas rester à trois au-delà de deux camps.** Le seuil compte des tours,
 * pas des minutes, et l'intervalle entre deux tours d'un même camp croît avec le nombre de camps :
 * le Charge Time fait toujours agir douze combattants par round quel que soit le format
 * (`MAX_POKEMON_PER_BATTLE`), donc un camp rejoue toutes les ~N actions. À 60 s par tour, trois tours
 * manqués valent ~6 min en duel mais ~36 min à douze : un joueur parti garderait sa place plus d'une
 * demi-heure, et son inaction déciderait du sort des autres.
 *
 * ⚠️ Ce que ce n'est PAS : les autres ne sont pas bloqués pendant ce temps, ils jouent — ils ne
 * subissent que les 60 s de chacun de ses tours perdus. Le problème est l'occupation de la place, et
 * c'est pourquoi la correction réduit le NOMBRE de tours tolérés au lieu d'inventer un plafond en
 * minutes que rien ne saurait observer entre deux tours.
 *
 * ⚠️ **Ce n'est PAS une proportion, c'est une marche, et l'écart reste grand.** Une vraie
 * proportionnalité (« ~6 min quel que soit le format ») donnerait 1 seul tour toléré dès six camps —
 * or éliminer au premier tour manqué ferait sortir un joueur pour un accident isolé, précisément ce
 * que ce mécanisme existe pour éviter. Le plancher de deux est donc un compromis assumé : ~6 min en
 * duel, ~24 min à douze. C'est deux fois mieux qu'avant, pas le même ordre de grandeur.
 *
 * La forme définitive est laissée ouverte par le plan 209 (questions restées ouvertes) et attend la
 * mesure de cadence réelle : la télémétrie n'a jamais observé que du 1v1, donc on ne sait pas ce
 * qu'un joueur consomme vraiment de ses 60 s. Trancher plus finement maintenant serait deviner.
 */
function missedTurnLimitFor(teamCount: number): number {
  return teamCount <= 2 ? 3 : 2;
}

/**
 * Cause de protocole → raison de moteur (plan 202, retour de recette 2026-09-09).
 *
 * Deux énumérations fermées et **un seul endroit** qui les traduit. `NetworkForfeitReason` est un
 * vocabulaire de fil (`diverged`, `absent`, `resigned`) et n'a rien à faire dans le moteur ;
 * `ForfeitReason` est ce que le journal de combat sait raconter. Sans cette table, le journal
 * annonçait « les parties ne concordent plus » à un joueur qui venait d'appuyer sur « Abandonner ».
 */
const ENGINE_FORFEIT_REASON: Record<NetworkForfeitReason, ForfeitReason> = {
  [NetworkForfeitReason.EtatDivergent]: ForfeitReason.StateConflict,
  [NetworkForfeitReason.Absent]: ForfeitReason.Disconnected,
  [NetworkForfeitReason.Abandon]: ForfeitReason.Resigned,
};

/**
 * Le combat en réseau, vu de l'application (plan 201, Lot B2).
 *
 * Ce module ne connaît ni le rendu ni le moteur de jeu : il **traduit** entre le salon
 * (`packages/network`, qui parle en places) et l'orchestrateur (`packages/view-core`, qui parle en
 * joueurs). C'est ce qui garde l'écran de combat lisible et cette traduction testable seule.
 *
 * 🔴 Il ne touche **jamais** le moteur directement. Une correction de revue : appeler
 * `engine.forfeit()` d'ici rendait ses événements invisibles — rien n'écoute le moteur, tout passe
 * par la file d'animation de l'orchestrateur. Le forfait sort donc par `orchestrator.withdraw`.
 *
 * 🔴 **La correspondance place ↔ joueur est un invariant qui court sur trois fichiers** : `room.ts`
 * trie par place croissante → le setup mappe l'index sur `PLAYER_IDS` → le placement préserve
 * l'ordre. Le même invariant que la dérivation des graines d'IA (`wireScoredAi`), et il se lit ici de
 * la même façon : la place *n* est le joueur d'index *n - 1*.
 */

/**
 * La part de l'orchestrateur que ce module emprunte — et rien de plus (correctif de revue).
 *
 * Un `Pick` plutôt que `BattleOrchestrator` entier, pour la même raison que `RoomSurface` ci-dessous
 * existe côté salon : les faux orchestrateurs des tests devaient sinon passer par un
 * `as unknown as BattleOrchestrator`, donc un élargissement futur de cette surface ne ferait plus
 * échouer la compilation — il jetterait au runtime, ou passerait en silence sur un chemin non
 * exercé. Le lot vient justement d'y ajouter trois membres.
 */
export type OnlineBattleOrchestrator = Pick<
  BattleOrchestrator,
  | "submitRemoteAction"
  | "withdraw"
  | "interruptBattle"
  | "isBattleOver"
  | "actionsSince"
  | "ownerOf"
  | "appliedActionCount"
  | "emitStateChecksum"
>;

/** Un camp sorti de la partie, et combien d'actions sont jouées avant. */
type Departure = Omit<ResyncForfeit, "seat">;

/** Ce que l'écran de combat branche quand la partie est en ligne. `null` en local. */
export interface OnlineBattleWiring {
  /** Vrai pour un joueur humain tenu par un pair distant — celui dont il faut attendre le message. */
  isRemotePlayer(playerId: string): boolean;
  /**
   * Diffuse une action que notre moteur vient d'accepter. `timedOut` quand elle vient du
   * chronomètre et non d'un choix (plan 202, décision #952).
   */
  sendAction(actionIndex: number, action: Action, timedOut?: true): void;
  /**
   * On entre ou on sort de l'attente d'un tour distant (plan 202). C'est ce qui arme et désarme le
   * chien de garde du **silence** — celui que la fermeture de canal ne signale jamais, parce que
   * l'onglet du pair est gelé et sa connexion techniquement ouverte.
   */
  onWaitingRemote(playerId: string | null): void;
  /**
   * Il manque une action avant celle qu'on vient de recevoir (plan 209, Lot C1).
   *
   * Arme le filet : si l'absente n'est pas arrivée d'elle-même au bout de `RESYNC_GAP_DELAY_MS`, on
   * réclame la queue du journal. Le tampon de l'orchestrateur règle le **désordre**, ce minuteur
   * règle la **perte** — l'un n'absorbe pas l'autre.
   */
  onRemoteActionGap(expectedIndex: number): void;
  /**
   * Branche la réception. Séparé de la construction : l'orchestrateur n'existe pas encore avant.
   *
   * `signal` défait les abonnements à la sortie du combat. Sans lui, le salon leur survivant, un
   * message reçu après démontage muterait un combat qui n'existe plus — l'erreur que le `unmount` de
   * l'écran de sélection d'équipe documente déjà pour ses propres écouteurs.
   */
  attach(orchestrator: OnlineBattleOrchestrator, signal: AbortSignal): void;
  /** Applique le barème (décision D1) : au troisième refus, la place est éliminée. */
  onRejection(rejection: RemoteActionRejection): void;
  /**
   * Notre empreinte d'état, à son point d'ancrage (plan 203, Lot B4). Diffusée puis comparée à
   * celles des pairs. L'orchestrateur calcule et annonce ; il ne compare pas — comparer demande les
   * empreintes des autres, donc le salon, que la vue ne connaît pas.
   */
  reportChecksum(actionIndex: number, digest: string): void;
  /**
   * Le joueur abandonne volontairement (plan 202, étape 6).
   *
   * 🔴 **Répare un bug, n'ajoute pas une fonctionnalité.** L'entrée « Abandonner » du menu de combat
   * existe depuis le plan 187 avec sa confirmation ; en ligne elle rendait la main au menu principal
   * **sans prévenir l'adversaire**, qui restait devant un tour qui ne viendrait jamais jusqu'à ce que
   * le chien de garde tombe. À appeler **avant** de libérer le salon : après, il n'y a plus de canal
   * pour le dire.
   */
  resign(): void;
}

/**
 * Ce que l'écran de combat doit AFFICHER de l'état du réseau (plan 202, Lot B3).
 *
 * Trois sources, un seul bandeau : le pair dont on attend le retour, l'avertissement de tours
 * manqués, et — à l'étape 3 du plan — la connexion que WebRTC juge incertaine. Le module réseau ne
 * connaît pas le DOM : il décrit, l'écran rend.
 */
export interface ConnectionNotice {
  /**
   * Par ordre de gravité croissante, qui est **aussi** l'ordre de priorité d'affichage :
   * - `missed-turns` : le pair répond, mais il laisse expirer ses tours ;
   * - `connection-uncertain` : ICE ne reçoit plus de réponse, souvent passager (~5 s) ;
   * - `awaiting-reconnect` : le canal est tombé, le délai de grâce court.
   */
  kind: ConnectionNoticeKind;
  /** La place concernée, pour que le texte puisse dire de qui il parle. */
  seat: number;
  /**
   * Budget de grâce réellement accordé par le salon, en ms — jamais une constante redevinée ici : il
   * vaut 10 s après un départ propre et bien plus après un silence. `awaiting-reconnect` seulement.
   */
  graceMs?: number;
  /** Tours manqués d'affilée, pour le « 2/3 ». `missed-turns` seulement. */
  missedTurns?: number;
  /** Total du barème, pour ne pas coder « 3 » deux fois. */
  limit?: number;
}

function playerIdForSeat(allPlayerIds: readonly string[], seat: number): string | undefined {
  return allPlayerIds[seat - 1];
}

/**
 * Monte l'échange d'actions si la partie est en ligne, et rend `null` sinon — donc l'écran de combat
 * monte les deux sortes de partie avec le même code.
 *
 * `localSeat` absent **ou** salon fermé ⇒ rien à brancher. Le second cas n'est pas théorique : un
 * combat **repris** (plan 181) rejoue un setup en ligne sans salon derrière.
 *
 * ⚠️ Rendre `null` ne dit **pas** « partie locale ». Qui est cette machine se lit dans
 * `setup.localSeat`, indépendamment d'ici — confondre les deux faisait retomber une partie en ligne
 * sans salon en hot-seat sur les deux camps (revue de code).
 */
export function wireOnlineBattle(
  input: {
    localSeat: number | undefined;
    allPlayerIds: readonly string[];
    humanPlayerIds: readonly string[];
    /**
     * Vrai quand ce combat est une **reprise** (plan 202, étape 5) : le câblage réclamera alors les
     * actions jouées pendant l'absence. Faux au démarrage normal, où les deux pairs sont à l'index 0
     * et où une demande de rattrapage ne serait que du bruit.
     */
    resuming?: boolean;
  },
  deps: OnlineBattleDeps = {},
): OnlineBattleWiring | null {
  const { localSeat, allPlayerIds, humanPlayerIds } = input;
  if (localSeat === undefined) {
    return null;
  }
  const room = getOnlineRoom();
  if (room === null) {
    return null;
  }
  const localPlayerId = playerIdForSeat(allPlayerIds, localSeat);
  if (localPlayerId === undefined) {
    return null;
  }
  return createWiring(room, localPlayerId, allPlayerIds, humanPlayerIds, {
    ...deps,
    ...(input.resuming === undefined ? {} : { resuming: input.resuming }),
  });
}

type RoomSurface = Pick<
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

/** Ce que le câblage a besoin d'emprunter au monde extérieur. Injecté par les tests. */
export interface OnlineBattleDeps {
  timers?: RoomTimers;
  /** Ce qu'il faut afficher de l'état du réseau. `null` efface le bandeau. */
  onNotice?: (notice: ConnectionNotice | null) => void;
  /** Ce combat est une reprise : réclamer les actions manquées au branchement (plan 202). */
  resuming?: boolean;
}

const defaultTimers: RoomTimers = {
  setTimeout: (callback, delayMs) => setTimeout(callback, delayMs),
  clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

/** @internal Exposé pour les tests : le même câblage, sans passer par le salon de la session. */
export function createWiring(
  room: RoomSurface,
  localPlayerId: string,
  allPlayerIds: readonly string[],
  humanPlayerIds: readonly string[],
  deps: OnlineBattleDeps = {},
): OnlineBattleWiring {
  /*
   * Un joueur distant est un HUMAIN qui n'est pas nous. Les places tenues par l'IA sont exclues à
   * dessein : l'IA est déterministe et tourne des deux côtés (décision #901), donc son tour se joue
   * localement — l'attendre par le réseau bloquerait la partie pour toujours.
   */
  const remotePlayerIds = new Set(humanPlayerIds.filter((playerId) => playerId !== localPlayerId));
  let attached: OnlineBattleOrchestrator | null = null;

  /**
   * Les empreintes reçues, **par place puis par index d'ancrage** (plan 203, Lot B4).
   *
   * Pourquoi pas un simple booléen « on concorde » : un pair peut être une action en avance, donc son
   * empreinte d'un index arrive avant qu'on atteigne cet index. Il faut la garder pour la comparer
   * plus tard, et ne comparer que des empreintes de **même index** — comparer deux ancrages
   * différents serait un faux positif garanti.
   *
   * Et pourquoi par PLACE alors que le réseau est verrouillé en 1v1 (#944) : c'est gratuit et ça
   * garde la porte ouverte. À plus de deux pairs, la somme de contrôle devient **meilleure** qu'en
   * 1v1 parce que la majorité devient possible — onze pairs d'accord, un qui diffère, l'isolé a tort
   * et on l'exclut au lieu de terminer la partie. C'est la réponse au « qui a raison ? » que le 1v1
   * ne peut structurellement pas avoir (#943).
   *
   * 🔴 La règle de majorité est LIVRÉE depuis le plan 209, Lot C2 (`evaluateDigests`), et elle s'est
   * greffée ici sans toucher au protocole — c'est exactement ce que « par place » avait prévu.
   */
  const remoteDigests = new Map<number, Map<number, string>>();
  /** Nos propres empreintes, gardées le temps qu'une empreinte distante du même index arrive. */
  const localDigests = new Map<number, string>();
  /**
   * A-t-on confronté au moins deux empreintes dans ce combat ? (plan 203, relevé en revue de code.)
   *
   * Sans ce dénominateur, `checksum-mismatch = 0` est **indiscernable** de « aucune comparaison n'a
   * jamais eu lieu » — donc le seul compteur censé répondre « le déterminisme tient-il ? » ne
   * prouverait rien. Compté une fois par combat, pas par action : c'est la bonne granularité pour la
   * question posée, et ça n'inonde pas le relevé.
   */
  let comparisonCounted = false;
  /**
   * Le constat a-t-il déjà été prononcé ? Le moteur, lui, est idempotent (`engine.forfeit` refuse le
   * second), mais sans cette garde une seconde empreinte divergente au même ancrage rejouerait le
   * compteur et rediffuserait le constat — le compteur qui mesure le déterminisme se polluerait
   * lui-même. Relevé en revue de code.
   */
  let divergencePronounced = false;

  /**
   * Les places sorties du combat — forfait, abandon, élimination (plan 209, Lot C2).
   *
   * 🔴 Elles doivent quitter le QUORUM, pas seulement la partie. Leur empreinte fige à leur dernier
   * index pendant que les survivants avancent : comptée, elle fabrique un désaccord à chaque action.
   * C'est la limite exacte que #975 avait relevée sans pouvoir la corriger en 1v1, où un forfait
   * termine le combat et où la question ne se posait donc jamais.
   */
  const forfeitedSeats = new Map<number, Departure>();

  /**
   * Combien d'index on garde derrière soi avant de purger.
   *
   * Deux suffiraient (un pair a au plus une action d'avance), mais la marge est gratuite et une purge
   * trop serrée ferait silencieusement rater une comparaison au lieu de la faire échouer.
   */
  const CHECKSUM_HISTORY = 8;

  const pruneDigests = (upTo: number): void => {
    for (const index of localDigests.keys()) {
      if (index < upTo - CHECKSUM_HISTORY) {
        localDigests.delete(index);
      }
    }
    for (const bySeat of remoteDigests.values()) {
      for (const index of bySeat.keys()) {
        if (index < upTo - CHECKSUM_HISTORY) {
          bySeat.delete(index);
        }
      }
    }
  };

  const timers = deps.timers ?? defaultTimers;

  /*
   * Les trois sources du bandeau, tenues à part et recomposées à chaque changement (plan 202).
   *
   * Un seul `notify` impératif par source ne suffisait pas : les états se chevauchent — un pair peut
   * avoir manqué deux tours PUIS perdre sa connexion — et le dernier appelé gagnerait au lieu du plus
   * grave. `refreshNotice` tranche par gravité, une fois, au même endroit.
   */
  let awaitedPeer: { seat: number; graceMs: number } | null = null;
  let uncertainSeat: number | null = null;
  let missedWarning: { seat: number; missedTurns: number } | null = null;
  let lastNoticeKey = "";

  const refreshNotice = (): void => {
    /*
     * 🔴 Rien à dire sur une partie FINIE (retour de recette 2026-09-09).
     *
     * Un abandon fait partir le pair : son canal se referme, donc un délai de grâce s'ouvre chez
     * celui qui reste, donc le bandeau « en attente de reconnexion » s'affichait **par-dessus
     * l'écran de victoire** — à attendre le retour de quelqu'un dont la partie est terminée. Le même
     * chemin vaut pour un forfait de divergence ou d'absence : l'issue est prononcée, l'attente n'a
     * plus d'objet.
     */
    if (attached?.isBattleOver() === true) {
      if (lastNoticeKey !== "") {
        lastNoticeKey = "";
        deps.onNotice?.(null);
      }
      return;
    }
    // Une place sortie du combat ne revient pas : la fermeture de son canal n'annonce plus rien,
    // même si les K.O. de son abandon s'animent encore.
    const isOut = (seat: number): boolean => forfeitedSeats.has(seat);
    const notice: ConnectionNotice | null =
      awaitedPeer === null || isOut(awaitedPeer.seat)
        ? uncertainSeat === null || isOut(uncertainSeat)
          ? missedWarning === null || isOut(missedWarning.seat)
            ? null
            : {
                kind: ConnectionNoticeKind.MissedTurns,
                seat: missedWarning.seat,
                missedTurns: missedWarning.missedTurns,
                limit: missedTurnLimit,
              }
          : { kind: ConnectionNoticeKind.ConnectionUncertain, seat: uncertainSeat }
        : {
            kind: ConnectionNoticeKind.AwaitingReconnect,
            seat: awaitedPeer.seat,
            graceMs: awaitedPeer.graceMs,
          };
    // Un bandeau identique ne se republie pas : côté DOM il porte un décompte qui repart de son
    // budget à chaque mise à jour, donc le renvoyer inchangé le ferait redémarrer sans raison.
    const key = notice === null ? "" : JSON.stringify(notice);
    if (key === lastNoticeKey) {
      return;
    }
    lastNoticeKey = key;
    deps.onNotice?.(notice);
  };

  const clearAllNotices = (): void => {
    awaitedPeer = null;
    uncertainSeat = null;
    missedWarning = null;
    refreshNotice();
  };
  /** Tours manqués d'affilée, par place. Une action sans `timedOut` remet le compteur à zéro. */
  const missedTurnsBySeat = new Map<number, number>();
  /** Le barème d'absence de CETTE partie : il dépend du nombre de camps (plan 209, Lot C3). */
  const missedTurnLimit = missedTurnLimitFor(allPlayerIds.length);
  /*
   * Le minuteur du silence, et la place qu'il surveille. **Un seul à la fois**, et ça reste vrai à
   * douze camps (plan 209) : le combat est tour par tour à acteur unique, donc on n'attend jamais
   * qu'une seule place — celle qui a la main. Le motif n'est plus « le réseau est en 1v1 » mais
   * « il n'y a qu'un joueur à attendre », ce qui ne dépend pas du nombre de camps.
   */
  let silenceTimer: { seat: number; handle: unknown } | null = null;

  const clearSilenceWatchdog = (): void => {
    if (silenceTimer === null) {
      return;
    }
    timers.clearTimeout(silenceTimer.handle);
    silenceTimer = null;
  };

  /**
   * Le filet du rattrapage (plan 209, Lot C1) : l'index qu'on attend, et le minuteur qui dira
   * qu'il ne viendra pas tout seul. Un seul à la fois — c'est toujours la PLUS ANCIENNE action
   * manquante qui bloque la file, les suivantes attendront derrière elle de toute façon.
   */
  let gapTimer: { expected: number; handle: unknown } | null = null;

  const clearGapWatchdog = (): void => {
    if (gapTimer === null) {
      return;
    }
    timers.clearTimeout(gapTimer.handle);
    gapTimer = null;
  };

  const seatForPlayer = (playerId: string): number | undefined => {
    const index = allPlayerIds.indexOf(playerId);
    return index === -1 ? undefined : index + 1;
  };

  /**
   * Un DUEL divergent : deux témoins encore en lice, et c'est l'un d'eux qui sort.
   *
   * Les deux moitiés comptent. « Deux témoins » parce que la question « qui s'est écarté ? » n'a de
   * réponse qu'à partir de trois (#943, #1026) — le format complet peut compter des places IA, elles
   * ne votent pas et ne changent rien. « Un des deux » parce qu'une place IA éliminée est un
   * événement de jeu ordinaire, à appliquer comme tel : l'interruption ne vaut que pour la sortie
   * d'un témoin.
   *
   * 🔴 ELLE SE DÉRIVE DE `votingSeats()`, EXACTEMENT COMME LE CONSTAT QUI L'ÉMET, et c'est la seule
   * façon que les deux moitiés parlent du même duel. Relevé en revue de code : la première version
   * comptait `humanPlayerIds`, c'est-à-dire les humains DU FORMAT, forfaits compris, là où
   * `evaluateDigests` compte les humains encore EN LICE. À trois humains dont un déjà éliminé par le
   * chien de garde du silence, l'émetteur voyait deux témoins et interrompait, le receveur en voyait
   * trois et appliquait le forfait — donc son moteur concluait, et s'il ne restait que lui, IL
   * GAGNAIT. Un pair lisait « Partie interrompue », l'autre « gagne » : le défaut même que ce lot
   * éteint, déplacé d'un cran.
   */
  const isDivergentDuelSeat = (seat: number): boolean => {
    const temoins = votingSeats();
    return temoins.length === 2 && temoins.includes(seat);
  };

  const withdrawSeat = (seat: number, departure: Departure): void => {
    const playerId = playerIdForSeat(allPlayerIds, seat);
    if (playerId === undefined || attached === null) {
      return;
    }
    // Le premier constat reste : c'est lui qui a sorti la place.
    if (!forfeitedSeats.has(seat)) {
      forfeitedSeats.set(seat, departure);
    }
    refreshNotice();
    attached.withdraw(playerId, {
      reason: ENGINE_FORFEIT_REASON[departure.reason],
      actionIndex: departure.actionIndex,
    });
  };

  /**
   * Éliminer une place, par le seul chemin qui existe (plan 201, réutilisé par le Lot B3).
   *
   * 🔴 **On le DIT avant de l'appliquer.** Un pair absent peut revenir, et un pair divergent peut ne
   * pas nous écouter : dans les deux cas, notre propre moteur doit trancher, mais les autres doivent
   * savoir pourquoi un camp disparaît.
   */
  const forfeitSeat = (
    seat: number,
    reason: NetworkForfeitReason,
    /**
     * Le compteur à incrémenter. Séparé de `reason` **exprès** : le chien de garde et les trois
     * tours manqués partagent la cause `absent` — l'un est un joueur parti, l'autre un joueur
     * présent qui ne joue plus — et les confondre en télémétrie masquerait lequel des deux
     * mécanismes tranche vraiment (plan 202).
     */
    counted: TelemetryAction,
    actionIndex: number = attached?.appliedActionCount ?? 0,
  ): void => {
    const playerId = allPlayerIds[seat - 1];
    if (playerId === undefined || attached === null) {
      return;
    }
    clearSilenceWatchdog();
    clearAllNotices();
    const localSeat = seatForPlayer(localPlayerId);
    if (localSeat !== undefined && forfeitedSeats.has(localSeat)) {
      // Éliminé, on regarde : notre écran a pu s'écarter du leur, et ce n'est plus à nous de trancher.
      if (reason === NetworkForfeitReason.EtatDivergent) {
        attached.interruptBattle();
        return;
      }
    } else {
      countAction(counted);
      room.sendForfeit(seat, reason, actionIndex);
    }
    withdrawSeat(seat, { reason, actionIndex });
  };

  /*
   * Une action est arrivée en avance : il en manque une devant elle (plan 209, Lot C1).
   *
   * 🔴 On ne réclame RIEN tout de suite. À trois camps et plus, le désordre de livraison est le
   * cas ordinaire — deux canaux que rien n'ordonne entre eux — et le tampon de l'orchestrateur le
   * résout sans un octet de réseau. Ce minuteur ne sert qu'au cas où l'absente est vraiment
   * perdue ; il se désarme tout seul si le journal avance entre-temps.
   */
  const awaitMissingAction = (expectedIndex: number): void => {
    if (attached === null || attached.isBattleOver()) {
      return;
    }
    if (gapTimer !== null && gapTimer.expected === expectedIndex) {
      // Déjà armé sur ce trou-là : les actions suivantes qui s'empilent derrière ne le relancent
      // pas, sinon un pair bavard repousserait indéfiniment le rattrapage qu'il rend nécessaire.
      return;
    }
    clearGapWatchdog();
    const handle = timers.setTimeout(() => {
      gapTimer = null;
      if (attached === null || attached.isBattleOver()) {
        return;
      }
      if (attached.appliedActionCount !== expectedIndex) {
        // Le journal a avancé : l'absente est arrivée toute seule, il n'y a rien à réclamer.
        return;
      }
      room.sendResyncRequest(attached.appliedActionCount);
    }, RESYNC_GAP_DELAY_MS);
    gapTimer = { expected: expectedIndex, handle };
  };

  /** Les places encore dans le quorum : humaines, et pas déjà sorties du combat. */
  const votingSeats = (): number[] => {
    const seats: number[] = [];
    for (const playerId of humanPlayerIds) {
      const seat = seatForPlayer(playerId);
      if (seat !== undefined && !forfeitedSeats.has(seat)) {
        seats.push(seat);
      }
    }
    return seats;
  };

  /**
   * Tranche le désaccord d'état à N témoins, par vote de MINORITÉ (plan 209, Lot C2).
   *
   * 🔴 **Ce qui change par rapport au Lot B4, et pourquoi c'était urgent.** L'ancienne version
   * confrontait mon empreinte à celle d'UN pair et prononçait le forfait de CE pair. À deux, c'est
   * symétrique et juste. À trois, si c'est **moi** qui diverge, j'éliminais les deux autres —
   * honnêtes — l'un après l'autre pendant qu'ils m'éliminaient : le seul fautif restait le seul
   * debout dans sa propre partie. Le désaccord n'accuse donc plus « l'autre », il accuse le
   * **minoritaire**, moi compris. Se reconnaître divergent est un cas normal de ce code.
   *
   * 🔴 **Ce n'est toujours PAS un anti-triche**, et le rester est délibéré (#943, #975). Le seuil
   * byzantin est de 3f+1 : tolérer un seul pair menteur demanderait quatre pairs, donc à trois camps
   * un vote 2 contre 1 ne **prouve** rien. C'est un outil de diagnostic contre la divergence
   * accidentelle, et le joueur lit « les parties ne concordent plus », jamais « vous avez triché ».
   */
  const evaluateDigests = (actionIndex: number): void => {
    if (divergencePronounced) {
      return;
    }
    const mine = localDigests.get(actionIndex);
    const localSeat = seatForPlayer(localPlayerId);
    if (mine === undefined || localSeat === undefined || forfeitedSeats.has(localSeat)) {
      return;
    }
    const seats = votingSeats();
    /*
     * On attend que TOUT LE MONDE ait parlé à cet index. Trancher sur un quorum partiel ferait
     * désigner un minoritaire qu'une empreinte encore en vol aurait mis en majorité. Un pair qui ne
     * parle jamais n'est pas le problème de ce mécanisme — c'est celui du chien de garde du silence.
     */
    const byDigest = new Map<string, number[]>();
    for (const seat of seats) {
      const digest = seat === localSeat ? mine : remoteDigests.get(seat)?.get(actionIndex);
      if (digest === undefined) {
        return;
      }
      const group = byDigest.get(digest);
      if (group === undefined) {
        byDigest.set(digest, [seat]);
      } else {
        group.push(seat);
      }
    }
    if (seats.length < 2) {
      // Seul survivant : il n'y a plus personne avec qui être d'accord ou non.
      return;
    }
    if (!comparisonCounted) {
      comparisonCounted = true;
      countAction(TelemetryAction.ChecksumCompared);
    }
    if (byDigest.size === 1) {
      // Tout le monde d'accord : le déterminisme tient.
      return;
    }
    const groups = [...byDigest.values()].sort((left, right) => right.length - left.length);
    const largest = groups[0];
    const runnerUp = groups[1];
    if (seats.length === 2) {
      /*
       * 🔴 LE 1v1 GARDE SON CONSTAT SYMÉTRIQUE (#943), et ce n'est pas une exception paresseuse.
       * À deux témoins, tout désaccord est une égalité 1-1 : appliquer la règle de majorité
       * supprimerait purement et simplement la détection de divergence du duel, livrée au Lot B4.
       * La règle d'égalité (#1026) ne vaut que là où une majorité est POSSIBLE — à trois camps et
       * plus. Ici personne ne peut dire qui s'est écarté, donc chacun prononce le même constat au
       * même instant et la partie s'arrête des deux côtés.
       *
       * 🔴 CE QUE LE CONSTAT PRONONCE A CHANGÉ LE 2026-09-15, arbitrage humain à l'inventaire
       * d'avant-release. Il faisait forfaire la place de l'AUTRE, symétriquement des deux côtés :
       * rien ne cassait (le moteur refuse le second forfait), mais le résultat OBSERVABLE était que
       * chaque pair se déclarait VAINQUEUR. Deux joueurs gagnaient la même partie. Sur une désync
       * accidentelle personne n'a tort (#943) — donc personne ne gagne non plus : la partie
       * s'arrête sans résultat, par `interruptBattle`, et les deux voient « Partie interrompue ».
       *
       * Conséquence à connaître en lisant la télémétrie, et c'est un MIEUX : `forfeit-diverged` ne
       * monte plus ici. Un incident de duel gonflait ce compteur de DEUX unités, une par pair, pour
       * des forfaits qui n'éliminaient personne. Seul `checksum-mismatch` compte désormais le duel
       * divergent.
       *
       * ⚠️ Et il le compte **une fois par pair qui a DÉTECTÉ**, pas une fois par incident — corrigé
       * en revue de code, où le commentaire promettait « toujours deux ». Quand les deux pairs voient
       * la divergence, l'incident vaut 2 ; quand un seul la voit et que l'autre apprend la nouvelle
       * par le fil, il vaut 1 — la branche de réception ne compte rien. À savoir avant d'en tirer un
       * taux.
       */
      if (attached === null) {
        // Fail-fast AVANT de muter quoi que ce soit, comme `forfeitSeat` : poser le constat et
        // envoyer le forfait sans pouvoir arrêter NOTRE partie arrêterait celle du pair, pas la
        // nôtre. Relevé en revue de code.
        return;
      }
      divergencePronounced = true;
      countAction(TelemetryAction.ChecksumMismatch);
      clearSilenceWatchdog();
      clearAllNotices();
      /*
       * On prévient quand même le pair : notre moteur tranche pour nous, mais si l'autre n'a pas
       * encore vu la divergence (il lui manque notre somme de contrôle), il doit savoir pourquoi la
       * partie cesse. Le message reste un forfait sur le FIL — le protocole n'a pas d'autre verbe et
       * `NETWORK_VERSION` ne bouge pas pour ça —, c'est sa TRADUCTION à l'écran qui change.
       */
      room.sendForfeit(localSeat, NetworkForfeitReason.EtatDivergent, attached.appliedActionCount);
      attached.interruptBattle();
      return;
    }
    if (largest === undefined || runnerUp === undefined || largest.length === runnerUp.length) {
      /*
       * 🔴 ÉGALITÉ : personne n'est accusé (plan 209, décision #1026). Aucun précédent ne tranche —
       * Age of Empires et Factorio constatent la divergence et ne réconcilient jamais. Prononcer un
       * forfait sur une égalité, ce serait éliminer un joueur à pile ou face. On compte, et on
       * laisse jouer.
       */
      divergencePronounced = true;
      countAction(TelemetryAction.ChecksumMismatch);
      return;
    }
    divergencePronounced = true;
    /*
     * Deux compteurs montent ensemble, et c'est voulu : `forfeit-diverged` compte les forfaits pour
     * divergence toutes causes, `checksum-mismatch` ceux que la somme de contrôle a trouvés. Leur
     * ÉCART dit combien viennent d'actions refusées (le barème du Lot B2) plutôt que d'une désync
     * d'état muette — celle qu'aucun autre mécanisme ne voit.
     */
    countAction(TelemetryAction.ChecksumMismatch);
    for (const group of groups) {
      if (group === largest) {
        continue;
      }
      for (const seat of group) {
        forfeitSeat(seat, NetworkForfeitReason.EtatDivergent, TelemetryAction.ForfeitDiverged);
      }
    }
  };

  return {
    isRemotePlayer: (playerId) => remotePlayerIds.has(playerId),
    sendAction: (actionIndex, action, timedOut) => room.sendAction(actionIndex, action, timedOut),

    /*
     * On diffuse la nôtre, puis on confronte celles déjà reçues à cet index — un pair plus rapide a
     * pu nous devancer. Le combat fini, plus rien : comparer deux états d'après-match n'apprend rien
     * et un forfait prononcé sur un combat terminé serait du bruit.
     */
    reportChecksum: (actionIndex, digest) => {
      if (attached === null || attached.isBattleOver()) {
        return;
      }
      localDigests.set(actionIndex, digest);
      pruneDigests(actionIndex);
      room.sendChecksum(actionIndex, digest);
      // Un seul verdict par index, sur l'ensemble des témoins — plus une confrontation par pair.
      evaluateDigests(actionIndex);
    },

    /*
     * Arme le chien de garde du SILENCE, celui que la fermeture de canal ne signale jamais : un
     * onglet gelé garde sa connexion techniquement ouverte, donc `handleChannelClosed` ne part pas.
     *
     * 🔴 Mesuré depuis MAINTENANT, c'est-à-dire depuis l'entrée dans l'attente — jamais depuis la
     * date du dernier message reçu (décision #951). Pendant notre propre tour, l'adversaire n'a rien
     * à envoyer : son silence est le comportement normal, et le compter serait éliminer un joueur
     * attentif pendant qu'on réfléchit.
     */
    onRemoteActionGap: awaitMissingAction,

    onWaitingRemote: (playerId) => {
      clearSilenceWatchdog();
      if (playerId === null) {
        return;
      }
      const seat = seatForPlayer(playerId);
      if (seat === undefined) {
        return;
      }
      /*
       * Toujours le délai long, et jamais le palier court de `BATTLE_GRACE_SHORT_MS`.
       *
       * Le palier appartient au chien de garde de **connexion** (`room.ts`), où un pair peut
       * réellement tomber, revenir, puis retomber. Ici il n'y a pas de fois suivante : si ce
       * minuteur tombe, il prononce le forfait et la partie est finie. Un palier y serait du code
       * qu'aucun chemin n'atteint.
       */
      silenceTimer = {
        seat,
        handle: timers.setTimeout(() => {
          silenceTimer = null;
          forfeitSeat(seat, NetworkForfeitReason.Absent, TelemetryAction.ForfeitAbsent);
        }, BATTLE_GRACE_AFTER_SILENCE_MS),
      };
    },

    attach: (orchestrator, signal) => {
      attached = orchestrator;

      /*
       * Réclamer les actions manquées : à la reprise d'une partie, et au retour de n'importe quel
       * pair. Une coupure sans rechargement perd aussi ce qui était en vol, et rien d'autre ne le
       * dirait : si c'est l'action attendue, aucune suivante n'arrive pour révéler le trou.
       *
       * 🔴 **Réémissible, parce qu'un hôte revenu n'a encore AUCUN canal.**
       *
       * `sendResyncRequest` diffuse sur les canaux ouverts ; un hôte qui revient par `Room.rejoin`
       * n'en a aucun — contrairement à l'invité, il ne compose pas, il attend d'être rappelé (jusqu'à
       * 2 s plus tard, décision #957). Sa demande partait donc dans le vide, silencieusement, et
       * personne ne la réémettait : il restait à un index inférieur, chaque action reçue se faisait
       * refuser sur `desynced_index`, et au troisième refus il **forfaitait un pair innocent**.
       * C'est la quatrième couche du même trou d'asymétrie que #957 et #960 — relevée en revue.
       *
       * Déclaré ici, avant les écouteurs qui l'appellent : les closures ne s'exécutent que plus tard,
       * mais lire une `const` déclarée cent lignes plus bas est un piège gratuit.
       */
      const requestResync = (): void => {
        room.sendResyncRequest(orchestrator.appliedActionCount);
      };

      /*
       * Le rattrapage, dans les deux sens (plan 202, étape 5, décision #955).
       *
       * Le pair RESTÉ répond : il rend la queue de son journal à partir de l'index demandé.
       * `actionsSince` est un membre mince de l'orchestrateur — la vue n'expose pas son moteur.
       */
      const unsubscribeResyncRequest = room.onResyncRequest((message) => {
        room.sendResync(
          message.seat,
          message.actionIndex,
          orchestrator.actionsSince(message.actionIndex),
          [...forfeitedSeats].map(([seat, departure]) => ({ seat, ...departure })),
        );
      });

      /*
       * Le pair REVENU applique. Une par une, dans l'ordre, par `submitRemoteAction` : le même
       * chemin, les mêmes quatre contrôles, le même barème. **Aucun mode « confiance »** — une
       * divergence pendant un rattrapage est justement le moment où on veut la voir.
       *
       * Les actions arrivent NUES, sans place d'auteur : c'est le Pokemon qui agit qui la donne. Pas
       * l'acteur courant : les actions gardées pendant une animation seraient toutes mises au compte de
       * celui dont c'est le tour maintenant, et refusées quand vient le leur.
       */
      const unsubscribeResync = room.onResync((message) => {
        for (const [offset, action] of message.actions.entries()) {
          const actionIndex = message.fromIndex + offset;
          if (actionIndex < orchestrator.appliedActionCount) {
            // Déjà jouée : à trois camps et plus, chaque pair resté répond, et répond la même chose.
            continue;
          }
          const playerId = orchestrator.ownerOf(action.pokemonId);
          if (playerId === null) {
            return;
          }
          const actorSeat = seatForPlayer(playerId);
          if (actorSeat === undefined) {
            return;
          }
          const outcome = orchestrator.submitRemoteAction({
            seat: actorSeat,
            playerId,
            actionIndex,
            action,
          });
          if (outcome === "rejected") {
            /*
             * Refusé : nos deux journaux ne racontent pas la même histoire, et insister ferait
             * empiler des refus sur un état déjà faux. Le barème a déjà compté celui-ci, et c'est
             * lui qui conclura — pas cette boucle.
             */
            return;
          }
          /*
           * 🔴 « Gardée » n'arrête PAS le rattrapage (plan 209, Lot C1). La première action appliquée
           * fait entrer en animation, donc toutes les suivantes du même lot sont mises en attente —
           * c'est normal, le tampon les rejouera dans l'ordre. S'arrêter là, comme le faisait le
           * booléen d'avant, **jetait la queue du lot** : ni appliquée, ni gardée, ni redemandée.
           */
        }
        // Après les actions : un camp parti tombe à son tour, une fois jouées celles qu'il a laissées.
        for (const { seat, reason, actionIndex } of message.forfeits) {
          withdrawSeat(seat, { reason, actionIndex });
        }
      });

      const unsubscribeAction = room.onAction((message) => {
        const playerId = playerIdForSeat(allPlayerIds, message.seat);
        if (playerId === undefined) {
          // Une place hors du format de cette partie : rien à quoi l'appliquer.
          return;
        }
        /*
         * Compteur de tours manqués (plan 202, décision #952), AVANT d'appliquer : que l'action soit
         * acceptée ou refusée, elle nous apprend que le pair est vivant et ce qu'il a fait de son
         * tour. Une action sans `timedOut` remet le compteur à zéro — un tour manqué isolé est un
         * accident, trois d'affilée sont une absence.
         */
        if (message.timedOut === true) {
          const missedTurns = (missedTurnsBySeat.get(message.seat) ?? 0) + 1;
          missedTurnsBySeat.set(message.seat, missedTurns);
          if (missedTurns === missedTurnLimit - 1) {
            // Le même avertissement que le « 2/3 » du barème de divergence : personne ne doit être
            // éliminé sans avoir vu venir le dernier coup.
            missedWarning = { seat: message.seat, missedTurns };
            refreshNotice();
          }
        } else {
          missedTurnsBySeat.delete(message.seat);
          if (missedWarning?.seat === message.seat) {
            missedWarning = null;
            refreshNotice();
          }
        }
        orchestrator.submitRemoteAction({
          seat: message.seat,
          playerId,
          actionIndex: message.actionIndex,
          action: message.action,
        });
        // Après son tour passé, et non à sa place : chez l'intéressé, il est déjà joué.
        if ((missedTurnsBySeat.get(message.seat) ?? 0) >= missedTurnLimit) {
          forfeitSeat(
            message.seat,
            NetworkForfeitReason.Absent,
            TelemetryAction.ForfeitMissedTurns,
            message.actionIndex + 1,
          );
        }
      });

      /*
       * Le salon a constaté qu'une place s'est tue et que son délai de grâce est écoulé. Il ne
       * décide rien (décision #951) : c'est ici qu'on traduit la place en joueur et qu'on applique.
       */
      const unsubscribeAbsent = room.onPeerAbsent((seat) => {
        forfeitSeat(seat, NetworkForfeitReason.Absent, TelemetryAction.ForfeitAbsent);
      });

      /*
       * Le canal d'une place est tombé et son délai court : c'est l'état le plus grave du bandeau,
       * et le seul qui porte un décompte. Le budget vient du salon — 10 s après un départ propre,
       * bien plus après un silence — plutôt que d'être redeviné ici.
       */
      const unsubscribeAwaited = room.onPeerAwaited((seat, graceMs) => {
        awaitedPeer = { seat, graceMs };
        refreshNotice();
      });

      /*
       * Le revenant est là. Son canal est NEUF, donc son état ICE ne changera pas en s'ouvrant :
       * sans ce signal le bandeau resterait sur une partie qui a repris.
       */
      const unsubscribeReturned = room.onPeerReturned((seat) => {
        if (awaitedPeer?.seat === seat) {
          awaitedPeer = null;
        }
        if (uncertainSeat === seat) {
          uncertainSeat = null;
        }
        refreshNotice();
        /*
         * 🔴 **Le chien de garde du silence RECOMMENCE son attente** (correctif de revue).
         *
         * Il court depuis l'entrée en `waiting_remote` (décision #951) et rien ne le réarmait : un
         * pair qui perdait sa connexion puis revenait à 25 s se faisait éliminer à 75 s, alors que
         * son propre chronomètre — remis à neuf par son écran fraîchement monté — lui annonçait
         * encore 10 s. Les deux camps voyaient deux vérités, et c'est celui qui était resté qui
         * tranchait. Un pair qui revient reprend son tour, donc son délai aussi.
         */
        if (silenceTimer?.seat === seat) {
          clearSilenceWatchdog();
          silenceTimer = {
            seat,
            handle: timers.setTimeout(() => {
              silenceTimer = null;
              forfeitSeat(seat, NetworkForfeitReason.Absent, TelemetryAction.ForfeitAbsent);
            }, BATTLE_GRACE_AFTER_SILENCE_MS),
          };
        }
        // Et il redemande la suite : c'est maintenant qu'il y a un canal pour la porter.
        requestResync();
      });

      /*
       * Le signal précoce (décision #956) : ICE sait en ~5 s ce que le chien de garde ne dira qu'à
       * 75 s. Purement informatif — `Failed` ne prononce rien, c'est `onPeerAwaited` qui prend la
       * suite avec son décompte, et `Uncertain` se rétablit très souvent tout seul.
       */
      const unsubscribeHealth = room.onPeerHealth((seat, health) => {
        if (health === ChannelHealth.Uncertain) {
          // Compté à CHAQUE dégradation, pas une fois par partie : ce qu'on cherche à savoir est si
          // le pair-à-pair sans relais tient, donc c'est la fréquence qui parle.
          countAction(TelemetryAction.ConnectionUncertain);
          uncertainSeat = seat;
        } else if (uncertainSeat === seat) {
          uncertainSeat = null;
        }
        refreshNotice();
      });
      const unsubscribeForfeit = room.onForfeit((message) => {
        if (forfeitedSeats.has(message.seat) && message.seat !== message.forfeitedSeat) {
          // Une place déjà sortie n'élimine plus personne.
          return;
        }
        /*
         * 🔴 SYMÉTRIQUE DU CONSTAT DE DIVERGENCE EN DUEL (2026-09-15) — et sans ça, le correctif ne
         * ferait que changer de camp le joueur qui gagne à tort. L'émetteur, lui, s'interrompt ; si
         * le receveur appliquait ce forfait, son moteur conclurait « l'adversaire abandonne », donc
         * « j'ai gagné ». Le duel divergent doit s'arrêter SANS résultat des deux côtés, quel que
         * soit celui qui a vu la divergence le premier.
         *
         * Borné au DUEL exprès : à trois camps et plus, un forfait pour divergence désigne le
         * MINORITAIRE (#1026), son élimination est légitime et la partie continue entre les autres.
         * C'est seulement à deux témoins que « qui s'est écarté ? » n'a pas de réponse (#943).
         */
        if (
          message.reason === NetworkForfeitReason.EtatDivergent &&
          isDivergentDuelSeat(message.forfeitedSeat)
        ) {
          divergencePronounced = true;
          clearSilenceWatchdog();
          clearAllNotices();
          orchestrator.interruptBattle();
          return;
        }
        /*
         * On applique, y compris quand c'est NOUS qui sommes désignés : c'est ainsi que l'intéressé
         * apprend qu'il est éliminé au lieu de continuer à jouer seul dans le vide (décision D5).
         * `forfeit` est idempotent, donc un constat qui arrive de deux pairs à la fois ne compte
         * qu'une fois.
         */
        withdrawSeat(message.forfeitedSeat, {
          reason: message.reason,
          actionIndex: message.actionIndex,
        });
        if (message.actionIndex > orchestrator.appliedActionCount) {
          awaitMissingAction(orchestrator.appliedActionCount);
        }
      });
      /*
       * 🔴 Réémettre l'empreinte de l'index COURANT, maintenant que le salon écoute.
       *
       * `orchestrator.start()` a déjà tourné — il est appelé à la fin de `runBattle`, ce branchement
       * vient après — et quand le moteur n'avait aucun événement de démarrage à jouer, son
       * `refreshUI()` synchrone a annoncé l'empreinte de lancement dans le vide, en marquant l'index
       * comme annoncé. Sans cette réémission, l'index 0 était perdu pour de bon et une divergence de
       * PLACEMENT (#902) repassait en silence — selon la composition des équipes, ce qui est le pire
       * des deux mondes pour une recette. Relevé en revue de code.
       */
      orchestrator.emitStateChecksum();

      const unsubscribeChecksum = room.onChecksum((message) => {
        let bySeat = remoteDigests.get(message.seat);
        if (bySeat === undefined) {
          bySeat = new Map();
          remoteDigests.set(message.seat, bySeat);
        }
        bySeat.set(message.actionIndex, message.digest);
        evaluateDigests(message.actionIndex);
      });
      /*
       * La demande part **après** les écouteurs, et c'est l'ordre qui compte : une action jouée par
       * le pair resté peut croiser la demande, et sans l'abonnement déjà en place elle serait perdue.
       */
      if (deps.resuming === true) {
        requestResync();
      }

      signal.addEventListener(
        "abort",
        () => {
          unsubscribeAction();
          unsubscribeForfeit();
          unsubscribeAbsent();
          unsubscribeAwaited();
          unsubscribeReturned();
          unsubscribeHealth();
          unsubscribeResyncRequest();
          unsubscribeResync();
          unsubscribeChecksum();
          // Un combat démonté ne compare plus rien : garder ces empreintes ferait comparer l'état
          // d'une partie à celui de la suivante.
          localDigests.clear();
          remoteDigests.clear();
          forfeitedSeats.clear();
          comparisonCounted = false;
          divergencePronounced = false;
          // Un minuteur qui survit à l'écran ferait prononcer un forfait dans une partie qui
          // n'existe plus — la même erreur que les écouteurs non défaits.
          clearSilenceWatchdog();
          clearGapWatchdog();
          attached = null;
        },
        { once: true },
      );
    },

    /*
     * On le DIT, et on ne l'applique pas chez nous : le joueur qui abandonne s'en va, son écran de
     * combat est démonté juste après. C'est la différence avec le forfait de divergence, où l'on
     * reste dans la partie et où notre propre moteur doit trancher.
     *
     * `forfeitedSeat` vaut notre place : c'est précisément le cas que ce champ prévoyait.
     */
    resign: () => {
      const seat = seatForPlayer(localPlayerId);
      if (seat === undefined) {
        return;
      }
      clearSilenceWatchdog();
      clearGapWatchdog();
      clearAllNotices();
      countAction(TelemetryAction.ForfeitResigned);
      room.sendForfeit(seat, NetworkForfeitReason.Abandon, attached?.appliedActionCount ?? 0);
    },

    onRejection: (rejection) => {
      /*
       * La cause précise, à chaque refus, y compris ceux qui ne décident rien.
       *
       * C'est ce que l'étape 5 du plan exigeait, et pour une raison de recette : un bug de
       * déterminisme de notre côté et une vraie divergence chez le pair donnent le même symptôme —
       * des actions refusées. Sans la cause, on ne peut pas les distinguer après coup.
       */
      // biome-ignore lint/suspicious/noConsole: diagnostic uniquement — le joueur voit le barème dans son interface, et c'est la seule trace de la CAUSE d'un refus. Sans elle, un bug de déterminisme de notre côté et une divergence chez le pair sont indiscernables en recette (exigence de l'étape 5 du plan 201).
      console.warn(
        `[réseau] action refusée (place ${rejection.seat}, ${rejection.strike}/${rejection.limit})`,
        rejection.cause,
      );
      if (rejection.strike < rejection.limit) {
        // Premier et deuxième refus : rien n'est décidé. Un hoquet isolé est un bug plausible de
        // notre côté, et éliminer quelqu'un dessus serait pire que le laisser jouer un tour de trop.
        return;
      }
      /*
       * Troisième refus : on constate la divergence. On le DIT avant de l'appliquer, pour que
       * l'intéressé et les camps tiers sachent pourquoi un camp disparaît — puis on l'applique chez
       * nous, parce qu'un pair divergent peut très bien ne pas nous écouter.
       */
      forfeitSeat(
        rejection.seat,
        NetworkForfeitReason.EtatDivergent,
        TelemetryAction.ForfeitDiverged,
      );
    },
  };
}
