/**
 * Agrégation du relevé de télémétrie — module PARTAGÉ (plan 196, étape 8). La page est rendue par
 * `dashboard-page.ts`.
 *
 * Deux consommateurs, un seul générateur :
 *   - `scripts/telemetry-stats.ts` → rapport terminal + fichier local (`/stats`)
 *   - `worker.ts` → page live protégée par mot de passe (`GET /tableau`)
 *
 * Il vit dans le paquet du Worker et **ne dépend de rien** : ni `packages/data`, ni `packages/app`,
 * ni aucune globale de Cloudflare. C'est ce qui permet au Worker de servir la page sans importer un
 * paquet du jeu, et au script de la produire hors ligne.
 *
 * ⚠️ Les noms de cartes sont recopiés ici (`MAP_NAMES`) faute de pouvoir importer `maps-registry.ts`
 * du paquet `app`. Un test de parité (`report.test.ts`) casse si une carte est ajoutée sans mettre
 * cette table à jour — c'est le garde-fou contre la dérive, pas la bonne foi.
 */

import type { EventKind } from "./validate.js";

export interface EventRow {
  id: number;
  /**
   * Horloge SERVEUR. La colonne SQL s'appelle `received_at` ; les deux requêtes l'aliasent en
   * `receivedAt` (`SELECT received_at AS receivedAt`) plutôt que de traîner un nom en serpent dans
   * tout le TypeScript — c'est la pratique normale, et ça évite de désactiver une règle de nommage
   * pour un détail de schéma.
   */
  receivedAt: number;
  kind: EventKind;
  build: string;
  platform: string;
  visitor: string | null;
  country: string | null;
  browser: string | null;
  os: string | null;
  lang: string | null;
  payload: string;
}

/**
 * Appareil du joueur, en paliers. Porté par la session et, depuis le plan 224, par le démarrage et
 * le départ d'une partie. **Facultatif** : les lignes d'avant n'en ont pas, et ne sont jamais
 * réécrites (décision #868).
 */
export interface DevicePayload {
  inputSource?: string | null;
  screen?: string;
}

export interface SessionPayload extends DevicePayload {
  first?: boolean;
  uiLanguage?: string;
  referrer?: string | null;
  screens?: Record<string, number>;
  actions?: Record<string, number>;
  /** Depuis TACHE-60 : palier de retour, sur la seule ligne `first` (`visit-beacon.ts`). */
  returning?: string | null;
  /** Écrans atteints pour la première fois de la visite. */
  reached?: string[];
  errors?: Record<string, number>;
  loadTime?: string | null;
}

/** Comment la partie a tourné chez le joueur, sur les deux façons d'en sortir. */
interface ComfortPayload {
  frameRate?: string | null;
  graphicsCard?: boolean | null;
}

export interface TeamMemberPayload {
  species: string;
  ability: string;
  item: string | null;
  nature: string;
  moves: string[];
}

export interface TeamPayload {
  side: number;
  source: string;
  generated?: boolean;
  members?: TeamMemberPayload[];
}

export interface BattleStartedPayload extends DevicePayload {
  battleId: string;
  mode: string;
  map: string;
  format: string;
  humans: number;
  ai: number;
  autoPlacement: boolean;
  damagePreview: boolean;
  /** `"easy,medium"` quand la partie mêle deux niveaux, vide sans IA. */
  aiDifficulties?: string;
  teams: TeamPayload[];
}

export interface MemberOutcomePayload {
  species: string;
  /**
   * Provenance de l'équipe (plan 212, Lot E). **Facultatif** : les lignes d'avant ce plan n'en ont
   * pas — elles ne suivaient que les équipes bâties à la main, donc le repli sur `human-built` est
   * exact et non approximatif. Rien ne réécrit l'historique (décision #868).
   */
  source?: string;
  /** Camp du Pokemon, 0-indexé. Facultatif pour la même raison que `source`. */
  side?: number;
  moves: Record<string, number>;
  knockedOutTurn: number | null;
  knockedOutCause: string | null;
}

/**
 * Un DÉPART mesuré, et non « une partie abandonnée » (plan 212, Lot F).
 *
 * 🔴 **La nuance est réelle, pas cosmétique** (revue de code, 2026-09-16). L'exclusivité que le lot
 * garantit est « **un pair** émet une fin ou un départ, jamais les deux » — pas « une partie ». En
 * ligne, un départ produit systématiquement les DEUX lignes sous le même `battleId` : le partant
 * émet son `battle_abandoned`, et son adversaire, dont le délai de grâce expire, émet un
 * `battle_ended` par forfait. Les deux ensembles de déduplication ne se croisent jamais.
 *
 * Conséquence à connaître avant de lire le rapport : `battlesAbandoned` **n'est pas** le complément
 * de `battlesEnded`. En solo — 21 parties sur 22 du trafic mesuré — l'invariant est strictement
 * respecté et la question ne se pose pas.
 *
 * Ce qui reste vrai quoi qu'il arrive : `abandonRate` se calcule toujours par ABSENCE de
 * `battle_ended`, donc il ne bouge pas d'un iota. Cette ligne ne le corrige pas, elle le DÉTAILLE —
 * à quel tour, après combien de temps, et dans quel état de PV.
 */
export interface BattleAbandonedPayload extends DevicePayload, ComfortPayload {
  battleId: string;
  turns: number;
  durationMs: number;
  from?: string;
  /** Camp de celui qui part, 0-indexé. `null` en hot-seat, où tous les camps sont locaux. */
  side?: number | null;
  /** PV restants sur PV maximum, par camp 0-indexé rendu en chaîne, entre 0 et 1. */
  healthRatios?: Record<string, number>;
}

export interface BattleEndedPayload extends ComfortPayload {
  battleId: string;
  winnerSide: number | null;
  draw: boolean;
  /**
   * `"combat"` ou `"forfeit"` (plan 201). **Facultatif** : les lignes déjà en base n'en ont pas, et
   * le schéma est « événement brut, agrégation à la lecture » — rien ne réécrit l'historique.
   *
   * Pas encore agrégé : la Phase 8 devra écarter les forfaits des statistiques de matchup, sans quoi
   * elle comptera comme décisives des parties qui ne se sont pas jouées.
   */
  endReason?: string;
  durationMs: number;
  turns: number;
  outcomes: MemberOutcomePayload[];
  /**
   * Les camps de l'IA (plan 227), absents des lignes d'avant. Ne servent qu'aux AFFRONTEMENTS : la
   * limite de l'humain du 2026-10-05 tient les espèces de l'IA hors de tout usage et de tout `n` de
   * la cohorte de force.
   */
  aiTeams?: { side: number; species: string[] }[];
}

/**
 * Fuseau d'affichage. Un Worker n'a **aucun fuseau local** : il tourne en UTC, donc `toLocaleString`
 * y rendait deux heures de moins que l'heure française (relevé le 2026-09-02 : « 18:27 » pour 20h27).
 * Le découpage par jour souffrait du même biais — un événement à 00h30 heure de Paris comptait pour
 * la veille.
 *
 * ⚠️ Le sel du haché de visiteur reste en **UTC** (`dayStamp`, `visitor.ts`) et ne doit PAS suivre ce
 * fuseau : c'est le mécanisme de confidentialité, il doit tourner à heure fixe indépendamment de qui
 * regarde le relevé.
 */
export const TIME_ZONE = "Europe/Paris";

/** `sv-SE` rend un format déjà ISO (`2026-09-02`), sans avoir à recomposer les morceaux. */
const DAY_FORMAT = new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE });

/** Jour ISO dans le fuseau d'affichage : `2026-09-02`. */
function dayKeyOf(timestamp: number): string {
  return DAY_FORMAT.format(new Date(timestamp));
}

/**
 * Clé de seau selon le pas. La semaine est ramenée à son **lundi**, le mois à son premier jour.
 *
 * L'arithmétique se fait sur la date du calendrier de Paris traitée comme une date UTC : c'est sans
 * risque puisque la valeur ne sert que de clé de regroupement, jamais d'instant.
 */
function bucketKeyOf(timestamp: number, granularity: Granularity): string {
  const day = dayKeyOf(timestamp);
  if (granularity === Granularity.Day) {
    return day;
  }
  if (granularity === Granularity.Month) {
    return `${day.slice(0, 7)}-01`;
  }
  const date = new Date(`${day}T00:00:00Z`);
  // `getUTCDay()` rend 0 le dimanche : on le ramène à 6 pour que la semaine commence le lundi.
  const offset = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
}

const MONTH_FORMAT = new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", month: "short" });

/** Étiquette d'axe : `02/09` au jour et à la semaine, `sept. 26` au mois. */
function bucketLabelOf(key: string, granularity: Granularity): string {
  const [year, month, day] = key.split("-");
  if (granularity === Granularity.Month) {
    return `${MONTH_FORMAT.format(new Date(`${key}T00:00:00Z`))} ${year?.slice(2) ?? ""}`;
  }
  return `${day}/${month}`;
}

export type Tally = Map<string, number>;

/**
 * 🔴 Le relevé est une porte ouverte : n'importe qui peut poster une ligne, et le Worker ne lit pas son
 * contenu. Ce qui n'est pas un texte et un nombre ne se compte pas, quoi qu'en dise le type.
 */
export function bump(tally: Tally, key: string, by = 1): void {
  if (typeof key !== "string" || !Number.isFinite(by)) {
    return;
  }
  tally.set(key, (tally.get(key) ?? 0) + by);
}

/**
 * Libellé lisible d'une tablée, construit ici plutôt que dans une table de correspondance.
 *
 * Une table nommant chaque combinaison serait à compléter à chaque nouveau format — et le plan 212
 * a montré ce que ça coûte : trois libellés oubliés ont dégradé le rapport en silence pendant deux
 * plans. Un libellé calculé ne peut pas manquer.
 */
export function participantsLabel(humans: unknown, ai: unknown): string {
  /*
   * Défensif À DESSEIN, malgré `humans: number` dans le type. Ce type décrit ce que l'émetteur
   * ACTUEL envoie ; le rapport, lui, relit des lignes stockées, dont certaines ont pu être écrites
   * par une version d'avant — et `validate.ts` ne contrôle NI `humans` NI `ai`. Faire confiance au
   * type produirait « undefined joueurs » dans le relevé, c'est-à-dire un chiffre faux présenté
   * comme un fait.
   */
  if (!Number.isFinite(humans) || !Number.isFinite(ai)) {
    return "avant la mesure";
  }
  const gens = humans === 1 ? "1 joueur" : `${humans as number} joueurs`;
  return ai === 0 ? `${gens}, sans IA` : `${gens} + ${ai as number} IA`;
}

export function top(tally: Tally, limit = 12): [string, number][] {
  return [...tally].sort((left, right) => right[1] - left[1]).slice(0, limit);
}

export interface Report {
  days: number;
  rows: number;
  visits: number;
  /** Somme des uniques journaliers sur la période : le sel tourne chaque jour, donc jamais dédupliqué d'un jour à l'autre. */
  uniqueVisitors: number;
  /** `uniqueVisitors / days` — la seule lecture honnête du précédent, et celle qu'affiche la barre. */
  visitorsPerDay: number | null;
  visitsByPlatform: Tally;
  countries: Tally;
  browsers: Tally;
  systems: Tally;
  languages: Tally;
  screenSizes: Tally;
  inputSources: Tally;
  referrers: Tally;
  screens: Tally;
  actions: Tally;
  battlesStarted: number;
  battlesEnded: number;
  abandonRate: number | null;
  battlesByMap: Tally;
  battlesByFormat: Tally;
  battlesByMode: Tally;
  /**
   * Combien de gens et combien d'IA autour d'une partie (demandé par l'humain, 2026-09-16).
   *
   * Les champs `humans` et `ai` voyagent depuis le premier jour de la télémétrie ; seul le rendu
   * les ignorait. `Formats` dit la forme du plateau (2v6 = deux camps de six), `Modes` dit le canal
   * (solo, même écran, en ligne) — ni l'un ni l'autre ne dit combien de personnes jouaient
   * réellement. C'est pourtant ce qu'il faut pour lire les statistiques de la Phase 8 : un
   * équilibrage mesuré sur des parties à un seul humain contre l'IA ne dit rien du jeu à plusieurs.
   */
  battlesByParticipants: Tally;
  teamSources: Tally;
  /** Statistiques d'usage à la Showdown : présence dans une équipe bâtie par un humain. */
  speciesUsage: Tally;
  abilityUsage: Tally;
  itemUsage: Tally;
  movesetUsage: Tally;
  /**
   * Attaques réellement lancées, **équipes bâties à la main SEULEMENT** (plan 212, Lot E).
   *
   * 🔴 Reste dans le bloc du GOÛT, et c'est une limite posée par l'humain le 2026-09-16 : lue en
   * face d'`movesetUsage`, elle révèle les attaques qu'on emporte et qu'on ne lance jamais — un
   * signal qui n'a de sens que si le joueur a choisi son équipe. Une équipe aléatoire n'y entre
   * jamais ; c'est `movesCastAll` qui la reçoit.
   */
  movesCast: Tally;
  /**
   * Bloc de la FORCE (plan 212, Lot E) : toutes les équipes tenues par un humain, aléatoires
   * comprises. **Ne s'additionne JAMAIS avec le bloc d'usage** — ce sont deux questions.
   */
  movesCastAll: Tally;
  /** Combien de fois chaque espèce a été VUE dans la cohorte de force. Le dénominateur, donc le `n`. */
  speciesAppearances: Tally;
  /** Combien de fois chaque espèce était dans le camp vainqueur. À lire sur `speciesAppearances`. */
  speciesWins: Tally;
  /**
   * Affrontements (plan 227) : clé `espèce|adversaire`, une fois par partie et par paire. L'espèce
   * est toujours tenue par un HUMAIN ; l'adversaire peut être humain ou de l'IA. Les forfaits n'y
   * entrent pas — une partie qui ne s'est pas jouée ne dit rien de qui bat qui.
   */
  matchupAppearances: Tally;
  /** Combien de ces affrontements l'espèce a gagnés. À lire sur `matchupAppearances`. */
  matchupWins: Tally;
  /**
   * Tombé sans avoir lancé une seule attaque. Signal d'initiative, pas de puissance : un Pokemon qui
   * meurt avant de jouer n'est pas faible, il est lent. Gratuit à partir de ce qu'on collecte déjà.
   */
  diedWithoutActing: Tally;
  knockOutCauses: Tally;
  /**
   * DÉPARTS mesurés — pas parties abandonnées. Voir `BattleAbandonedPayload` : en ligne, un départ
   * coexiste avec la fin par forfait que l'adversaire émet pour la même partie. Ce n'est donc pas le
   * complément de `battlesEnded`, et `abandonRate` reste la seule mesure du taux.
   */
  battlesAbandoned: number;
  abandonBySource: Tally;
  /**
   * Dans quel état on lâche : en perdant, en gagnant, ou au coude à coude. **Le chiffre qui désigne
   * un correctif** — perdre est un problème d'équilibrage, gagner un problème de rythme.
   */
  abandonByPosture: Tally;
  /**
   * MÉDIANES et non moyennes (plan 224) : la moitié des départs tombe au tour 1, et une dizaine de
   * parties lâchées après 50 tours tiraient la moyenne à 8,6 — un chiffre qui ne décrivait personne.
   */
  medianAbandonTurns: number | null;
  medianAbandonDurationMs: number | null;
  /** Répartition des départs par tranche de tours — voir `AbandonTurnRange`. */
  abandonByTurnRange: Tally;
  /**
   * Départs rapides (≤ `QUICK_ABANDON_MAX_TURNS`) rapportés aux parties lancées, par source
   * d'entrée puis par palier d'écran (plan 224). Seules les lignes qui portent le champ comptent, au
   * numérateur comme au dénominateur : mêler les lignes d'avant ce plan ferait baisser tous les taux.
   */
  quickAbandonByInput: Map<string, DeviceAbandons>;
  quickAbandonByScreen: Map<string, DeviceAbandons>;
  /**
   * Comment les parties se sont terminées : au combat, par forfait, ou sans qu'on le sache pour
   * les lignes d'avant le plan 201 (plan 204). Compté une fois par partie.
   *
   * 🔴 Ne pas le confondre avec le taux d'abandon, qui mesure l'ABSENCE de `battle_ended`. Un
   * forfait en émet un : il compte donc parmi les parties finies, et c'est ce compteur — pas
   * l'autre — qui dit combien de parties ne sont pas allées à leur terme.
   */
  battlesByEndReason: Tally;
  averageTurns: number | null;
  averageDurationMs: number | null;
  /** Versions du jeu, comptées par VISITE. Rapport terminal uniquement. */
  builds: Tally;
  /** Série temporelle continue, au pas de `granularity` — trous compris. */
  series: SeriesPoint[];
  granularity: Granularity;
  /** Visites par palier de retour. Vide pour les versions d'avant la mesure. */
  returning: Tally;
  /** Visites ayant atteint chaque écran, là où `screens` compte les passages. */
  reached: Tally;
  /** Des versions d'avant `reached` sont dans la période : `reached` y est surestimé. */
  isReachedEstimated: boolean;
  loadTimes: Tally;
  frameRates: Tally;
  graphicsCards: Tally;
  errorsByBuild: Map<string, Tally>;
  /** Un joueur contre l'IA, par niveau, parties jouées jusqu'au bout. */
  aiResults: Map<string, AiResult>;
  /** Fois où une attaque choisie à la main était là dans une partie finie : ce que `movesCast` mesure. */
  movesInEndedBattles: Tally;
}

export interface AiResult {
  played: number;
  won: number;
}

/**
 * Pas de la série temporelle. **Dérivé de la fenêtre**, comme le font itch.io (son sélecteur
 * « Daily »), Plausible et GA4 : au-delà de quelques semaines, une colonne par jour devient
 * illisible et on agrège. Mon premier jet plafonnait à 90 colonnes, ce qui **perdait** les données
 * au-delà au lieu de les regrouper — relevé par l'humain le 2026-09-02.
 */
export const Granularity = {
  Day: "day",
  Week: "week",
  Month: "month",
} as const;
export type Granularity = (typeof Granularity)[keyof typeof Granularity];

export function granularityFor(days: number): Granularity {
  if (days <= 31) {
    return Granularity.Day;
  }
  if (days <= 120) {
    return Granularity.Week;
  }
  return Granularity.Month;
}

export const GRANULARITY_LABELS: Record<Granularity, string> = {
  day: "par jour",
  week: "par semaine",
  month: "par mois",
};

export interface SeriesPoint {
  /** Clé du seau, du plus ancien au plus récent. */
  key: string;
  /** Étiquette d'axe, déjà lisible. */
  label: string;
  visits: number;
  started: number;
  ended: number;
}

/**
 * Le mode des parties EN LIGNE, tel que `modeOf()` le produit côté application
 * (`packages/app/src/analytics/battle-telemetry-session.ts`).
 *
 * 🔴 Recopié d'un paquet à l'autre, comme `MAP_NAMES` — mais c'est le premier littéral de ce
 * fichier qui gouverne un CALCUL et non un libellé. Le renommer d'un seul côté ferait cesser la
 * déduplication en silence : les parties en ligne recompteraient double, sans qu'aucun test ne
 * rougisse. D'où le test de parité dans `report.test.ts`, sur le modèle de celui des cartes.
 */
export const ONLINE_MODE = "online";

interface MatchupBattle {
  winnerSide: number | null;
  /** Espèces tenues par un humain, par camp : les seuls SUJETS d'un affrontement. */
  humanSides: Map<number, Set<string>>;
  /** Toutes les espèces, IA comprise, par camp : les ADVERSAIRES. */
  allSides: Map<number, Set<string>>;
}

function speciesOfSide(sides: Map<number, Set<string>>, side: number): Set<string> {
  let species = sides.get(side);
  if (!species) {
    species = new Set();
    sides.set(side, species);
  }
  return species;
}

/** Une ligne de fin dans sa partie ; en ligne, chaque pair n'en apporte que son camp. */
function collectMatchupSides(
  battles: Map<string, MatchupBattle>,
  payload: BattleEndedPayload,
): void {
  if (payload.draw || payload.endReason === END_REASON_FORFEIT) {
    return;
  }
  let battle = battles.get(payload.battleId);
  if (!battle) {
    battle = { winnerSide: payload.winnerSide, humanSides: new Map(), allSides: new Map() };
    battles.set(payload.battleId, battle);
  }
  for (const outcome of payload.outcomes) {
    if (outcome.side !== undefined) {
      speciesOfSide(battle.humanSides, outcome.side).add(outcome.species);
      speciesOfSide(battle.allSides, outcome.side).add(outcome.species);
    }
  }
  for (const team of payload.aiTeams ?? []) {
    for (const species of team.species) {
      speciesOfSide(battle.allSides, team.side).add(species);
    }
  }
}

function countMatchups(report: Report, battles: Map<string, MatchupBattle>): void {
  for (const battle of battles.values()) {
    for (const [side, ownSpecies] of battle.humanSides) {
      const opponents = new Set(
        [...battle.allSides].flatMap(([otherSide, species]) =>
          otherSide === side ? [] : [...species],
        ),
      );
      for (const species of ownSpecies) {
        for (const opponent of opponents) {
          const key = `${species}|${opponent}`;
          bump(report.matchupAppearances, key);
          if (battle.winnerSide === side) {
            bump(report.matchupWins, key);
          }
        }
      }
    }
  }
}

interface SoloBattle {
  difficulty: string;
  side: number;
}

/** Un seul joueur face à une IA d'un seul niveau : le seul cas où gagner juge ce niveau. */
function soloBattleOf(payload: BattleStartedPayload): SoloBattle | null {
  const difficulty = payload.aiDifficulties ?? "";
  const side = payload.teams.find((team) => team.source.startsWith("human"))?.side;
  if (payload.humans !== 1 || difficulty === "" || difficulty.includes(",") || side === undefined) {
    return null;
  }
  return { difficulty, side };
}

function sideKey(battleId: string, side: number | undefined): string {
  return `${battleId}|${side}`;
}

/** Par JOUEUR et non par partie : en ligne, chacun joue sur sa machine. */
function countComfort(report: Report, comfort: ComfortPayload): void {
  if (comfort.frameRate) {
    bump(report.frameRates, comfort.frameRate);
  }
  if (typeof comfort.graphicsCard === "boolean") {
    bump(report.graphicsCards, comfort.graphicsCard ? "with" : "without");
  }
}

/** Une ligne mal formée est sautée : elle ne doit pas emporter toute la page. */
function forEachReadable(rows: readonly EventRow[], read: (row: EventRow) => void): void {
  for (const row of rows) {
    try {
      read(row);
    } catch {
      // Rien à en tirer : son contenu vient d'un client inconnu.
    }
  }
}

export function buildReport(rows: EventRow[], days: number): Report {
  const report: Report = {
    days,
    rows: rows.length,
    visits: 0,
    uniqueVisitors: 0,
    visitorsPerDay: null,
    visitsByPlatform: new Map(),
    countries: new Map(),
    browsers: new Map(),
    systems: new Map(),
    languages: new Map(),
    screenSizes: new Map(),
    inputSources: new Map(),
    referrers: new Map(),
    screens: new Map(),
    actions: new Map(),
    battlesStarted: 0,
    battlesEnded: 0,
    abandonRate: null,
    battlesByMap: new Map(),
    battlesByFormat: new Map(),
    battlesByMode: new Map(),
    battlesByParticipants: new Map(),
    teamSources: new Map(),
    speciesUsage: new Map(),
    abilityUsage: new Map(),
    itemUsage: new Map(),
    movesetUsage: new Map(),
    movesCast: new Map(),
    movesCastAll: new Map(),
    speciesAppearances: new Map(),
    speciesWins: new Map(),
    matchupAppearances: new Map(),
    matchupWins: new Map(),
    diedWithoutActing: new Map(),
    knockOutCauses: new Map(),
    battlesAbandoned: 0,
    abandonBySource: new Map(),
    abandonByPosture: new Map(),
    medianAbandonTurns: null,
    medianAbandonDurationMs: null,
    abandonByTurnRange: new Map(),
    quickAbandonByInput: new Map(),
    quickAbandonByScreen: new Map(),
    battlesByEndReason: new Map(),
    averageTurns: null,
    averageDurationMs: null,
    builds: new Map(),
    series: [],
    granularity: granularityFor(days),
    returning: new Map(),
    reached: new Map(),
    isReachedEstimated: false,
    loadTimes: new Map(),
    frameRates: new Map(),
    graphicsCards: new Map(),
    errorsByBuild: new Map(),
    aiResults: new Map(),
    movesInEndedBattles: new Map(),
  };

  const visitors = new Set<string>();
  const granularity = granularityFor(days);
  const perBucket = new Map<string, SeriesPoint>();
  const dayEntry = (timestamp: number): SeriesPoint => {
    const key = bucketKeyOf(timestamp, granularity);
    const existing = perBucket.get(key);
    if (existing) {
      return existing;
    }
    const fresh: SeriesPoint = {
      key,
      label: bucketLabelOf(key, granularity),
      visits: 0,
      started: 0,
      ended: 0,
    };
    perBucket.set(key, fresh);
    return fresh;
  };
  let turnsTotal = 0;
  let durationTotal = 0;
  const abandonTurns: number[] = [];
  const abandonDurations: number[] = [];
  /** Une partie quittée par les DEUX pairs ne compte qu'une fois, comme les fins (plan 204). */
  const countedAbandons = new Set<string>();

  /*
   * 🔴 PREMIÈRE PASSE — les identifiants des parties EN LIGNE (plan 204).
   *
   * En ligne, les deux pairs émettent chacun leur `battle_started` et leur `battle_ended` : sans
   * regroupement, une partie compte pour deux dans TOUT ce qui se compte par partie (parties,
   * cartes, formats, modes, durées, tours, série journalière, taux d'abandon). Seules les
   * compositions étaient justes, parce que chaque pair ne déclare que son camp (plan 201, étape 7).
   *
   * Pourquoi une passe séparée plutôt qu'un seul parcours : un `battle_ended` peut arriver au
   * Worker AVANT le `battle_started` de l'autre pair — les envois sont du fire-and-forget, et
   * l'ordre d'insertion serveur n'est pas l'ordre logique. En une passe, la déduplication aurait
   * dépendu de cet ordre en silence.
   *
   * 🔴 Et on ne déduplique QUE le mode `online`. `createBattleId()` rend 8 caractères hexadécimaux,
   * soit 32 bits : deux parties sans aucun rapport peuvent porter le même identifiant. C'est
   * improbable à notre échelle, mais le mode d'échec serait une vraie partie effacée du relevé sans
   * une ligne d'erreur. Une partie locale n'est donc jamais candidate, quelle que soit la collision.
   */
  /*
   * 🔴 FIN SANS DÉPART DANS LA FENÊTRE (plan 227). Les deux consommateurs bornent leur requête à N
   * jours : une partie commencée avant la borne et finie dedans n'a que sa fin dans `rows`. Comptée,
   * elle gonflait `battlesEnded` au-dessus de `battlesStarted` — taux d'abandon NÉGATIF — et, en
   * ligne, ses deux fins comptaient double puisque `onlineBattleIds` ne la connaissait pas. On
   * l'écarte entière, issues comprises : la fenêtre ne mesure que les parties qu'elle a vues naître.
   */
  const startedBattleIds = new Set<string>();
  const onlineBattleIds = new Set<string>();
  const soloBattles = new Map<string, SoloBattle>();
  const carriedMoves = new Map<string, string[]>();
  forEachReadable(rows, (row) => {
    if (row.kind !== "battle_started") {
      return;
    }
    const payload = JSON.parse(row.payload) as BattleStartedPayload;
    startedBattleIds.add(payload.battleId);
    if (payload.mode === ONLINE_MODE) {
      onlineBattleIds.add(payload.battleId);
    }
    const solo = soloBattleOf(payload);
    if (solo !== null) {
      soloBattles.set(payload.battleId, solo);
    }
    for (const team of payload.teams) {
      carriedMoves.set(
        sideKey(payload.battleId, team.side),
        (team.members ?? []).flatMap((member) => member.moves),
      );
    }
  });

  /*
   * Deux ensembles DISTINCTS, un par genre d'événement — et c'est le piège de cette règle. Un
   * ensemble unique aurait fait sauter aussi le PREMIER `battle_ended` de chaque partie en ligne,
   * son identifiant y ayant déjà été inscrit par le `battle_started` : `battlesEnded` serait tombé
   * à zéro pour toutes les parties en ligne, et le taux d'abandon à 100 %.
   */
  const countedStarts = new Set<string>();
  const countedEnds = new Set<string>();
  /** Les camps de chaque partie finie, recollés sur les deux lignes d'une partie en ligne. */
  const matchupBattles = new Map<string, MatchupBattle>();

  forEachReadable(rows, (row) => {
    if (row.kind === "session") {
      const payload = JSON.parse(row.payload) as SessionPayload;
      // 🔴 Les VISITES se comptent par le drapeau `first`, jamais par le nombre de lignes : les
      // compteurs partent en deltas, donc une visite produit une à plusieurs lignes (décision #883).
      if (payload.first === true) {
        report.visits += 1;
        bump(report.visitsByPlatform, row.platform);
        dayEntry(row.receivedAt).visits += 1;
        // 🔴 Par VISITE et non par ligne. Compté sur toutes les lignes, ce total valait le nombre
        // d'événements — « 8 versions » pour 4 visites, ce qui ne veut rien dire (relevé par
        // l'humain le 2026-09-02). Il ne sert qu'à repérer qu'on mélange deux versions du jeu.
        bump(report.builds, row.build);
      }
      if (row.visitor) {
        visitors.add(row.visitor);
      }
      // 🔴 Toute l'AUDIENCE se compte sur la ligne `first`, pour la même raison que `builds` : une
      // visite produit désormais deux lignes dans le cas courant (une au boot, une à la fermeture,
      // décision #888), et ces dimensions décrivent le VISITEUR, pas l'événement. Comptées par
      // ligne, elles doubleraient sur les visites qui atteignent le menu et resteraient à 1 sur les
      // visites écourtées — des totaux gonflés, et incohérents entre eux.
      if (payload.first === true) {
        if (row.country) {
          bump(report.countries, row.country);
        }
        if (row.browser) {
          // Famille sans version (« Firefox 154 » → « Firefox ») : à l'échelle du jeu, une ligne par
          // version noierait la liste pour une information qu'on n'exploite pas. Le regroupement se
          // fait ICI et non dans le Worker — la version reste en base, disponible le jour où elle
          // servirait (vérifier la compatibilité d'une API, par exemple).
          bump(report.browsers, row.browser.replace(/ \d+$/, ""));
        }
        if (row.os) {
          bump(report.systems, row.os);
        }
        if (row.lang) {
          bump(report.languages, row.lang);
        }
        if (payload.screen) {
          bump(report.screenSizes, payload.screen);
        }
        bump(report.referrers, payload.referrer ?? "(direct ou iframe)");
        if (payload.returning) {
          bump(report.returning, payload.returning);
        }
      }
      // Les versions d'avant `reached` n'ont que les passages, et une visite y fait plusieurs lignes.
      if (payload.reached === undefined && Object.keys(payload.screens ?? {}).length > 0) {
        report.isReachedEstimated = true;
      }
      for (const screen of payload.reached ?? Object.keys(payload.screens ?? {})) {
        bump(report.reached, screen);
      }
      if (payload.loadTime) {
        bump(report.loadTimes, payload.loadTime);
      }
      for (const [error, count] of Object.entries(payload.errors ?? {})) {
        const errors = report.errorsByBuild.get(row.build) ?? new Map();
        report.errorsByBuild.set(row.build, errors);
        bump(errors, error, count);
      }
      // Seule exception, et elle est structurelle : la source d'entrée est TOUJOURS absente de la
      // ligne de boot (`initTelemetry()` précède `initInputSystem()`, qui pose l'attribut). La
      // compter par ligne revient donc à la compter une fois par visite — celle où le joueur a
      // effectivement touché quelque chose.
      if (payload.inputSource) {
        bump(report.inputSources, payload.inputSource);
      }
      for (const [screen, count] of Object.entries(payload.screens ?? {})) {
        bump(report.screens, screen, count);
      }
      for (const [action, count] of Object.entries(payload.actions ?? {})) {
        bump(report.actions, action, count);
      }
      return;
    }

    if (row.kind === "battle_started") {
      const payload = JSON.parse(row.payload) as BattleStartedPayload;
      // La PARTIE une seule fois (plan 204). Le second pair d'une partie en ligne n'ajoute rien
      // ici : c'est la même partie, sur la même carte, dans le même format.
      //
      // 🔴 Le mode se lit sur la LIGNE, jamais sur l'appartenance de l'identifiant au monde en
      // ligne : une ligne locale ne doit ni entrer dans l'ensemble, ni pouvoir être sautée. Une
      // première version regardait `onlineBattleIds` ici, et une partie locale qui aurait
      // collisionné avec un identifiant en ligne disparaissait du relevé — exactement le mode
      // d'échec contre lequel on se protège. Relevé en revue de code.
      let alreadyCounted = false;
      if (payload.mode === ONLINE_MODE) {
        alreadyCounted = countedStarts.has(payload.battleId);
        countedStarts.add(payload.battleId);
      }
      if (!alreadyCounted) {
        report.battlesStarted += 1;
        dayEntry(row.receivedAt).started += 1;
        bump(report.battlesByMap, payload.map);
        bump(report.battlesByFormat, payload.format);
        bump(report.battlesByMode, payload.mode);
        // Dans le MÊME garde que le reste : en ligne, chaque pair déclare la partie, et compter
        // les participants sur les deux lignes doublerait chaque partie à plusieurs — précisément
        // celles qu'on cherche à voir.
        bump(report.battlesByParticipants, participantsLabel(payload.humans, payload.ai));
      }
      // Hors du garde, comme les équipes : en ligne, chaque pair joue sur SON appareil et peut
      // partir de son côté — le dénominateur se compte donc par joueur, pas par partie.
      countDevice(report, payload, "started");
      // 🔴 Les ÉQUIPES, elles, se cumulent sur les DEUX lignes — hors du garde ci-dessus. Chaque
      // pair ne déclare que son propre camp : les sauter reviendrait à perdre la moitié des
      // compositions des statistiques d'usage, c'est-à-dire la raison d'être du Lot A.
      for (const team of payload.teams) {
        bump(report.teamSources, team.source);
        // Seules les équipes bâties par un humain portent une composition : c'est voulu, une équipe
        // aléatoire ne renseignerait que le générateur (décision du 2026-08-31).
        for (const member of team.members ?? []) {
          bump(report.speciesUsage, member.species);
          bump(report.abilityUsage, member.ability);
          if (member.item) {
            bump(report.itemUsage, member.item);
          }
          for (const move of member.moves) {
            bump(report.movesetUsage, move);
          }
        }
      }
      return;
    }

    if (row.kind === "battle_abandoned") {
      /*
       * La partie a été quittée en cours (plan 212, Lot F). Une ligne À CÔTÉ de `battle_ended`,
       * jamais à sa place : `abandonRate` continue de se lire sur l'ÉCART entre les démarrages et
       * les fins, et ce bloc n'y touche pas. Il dit seulement ce que ce taux ne pouvait pas dire —
       * à quel tour, après combien de temps, et dans quel état.
       */
      const payload = JSON.parse(row.payload) as BattleAbandonedPayload;
      const turnRange = turnRangeOf(payload.turns);
      countComfort(report, payload);
      // AVANT le dédoublonnage, comme le dénominateur l'est hors du garde des démarrages : en ligne,
      // les deux pairs peuvent partir, chacun de son appareil. Relevé en revue de code.
      if (turnRange === AbandonTurnRange.Quick) {
        countDevice(report, payload, "quick");
      }
      if (countedAbandons.has(payload.battleId)) {
        return;
      }
      countedAbandons.add(payload.battleId);
      report.battlesAbandoned += 1;
      bump(report.abandonBySource, payload.from ?? ABANDON_SOURCE_UNKNOWN);
      abandonTurns.push(payload.turns);
      abandonDurations.push(payload.durationMs);
      bump(report.abandonByTurnRange, turnRange);
      const posture = postureOf(payload.healthRatios, payload.side);
      if (posture !== null) {
        bump(report.abandonByPosture, posture);
      }
      return;
    }

    const payload = JSON.parse(row.payload) as BattleEndedPayload;
    if (!startedBattleIds.has(payload.battleId)) {
      return;
    }
    countComfort(report, payload);
    const solo = soloBattles.get(payload.battleId);
    if (solo !== undefined && payload.endReason !== END_REASON_FORFEIT) {
      const result = report.aiResults.get(solo.difficulty) ?? { played: 0, won: 0 };
      report.aiResults.set(solo.difficulty, result);
      result.played += 1;
      result.won += payload.winnerSide === solo.side ? 1 : 0;
    }
    for (const side of new Set(payload.outcomes.map((outcome) => outcome.side))) {
      for (const move of carriedMoves.get(sideKey(payload.battleId, side)) ?? []) {
        bump(report.movesInEndedBattles, move);
      }
    }
    // Même règle qu'au démarrage, avec son propre ensemble (plan 204). La PREMIÈRE ligne vue donne
    // la durée et le nombre de tours : chaque pair mesure depuis son propre `startedAt`, aucune
    // n'est plus vraie que l'autre, et moyenner deux mesures du même phénomène n'apporterait rien.
    const endAlreadyCounted =
      onlineBattleIds.has(payload.battleId) && countedEnds.has(payload.battleId);
    countedEnds.add(payload.battleId);
    if (!endAlreadyCounted) {
      report.battlesEnded += 1;
      dayEntry(row.receivedAt).ended += 1;
      turnsTotal += payload.turns;
      durationTotal += payload.durationMs;
      // Une fois par partie, comme le reste de ce bloc. `endReason` manque aux lignes d'avant le
      // plan 201 : elles tombent dans une clé à part plutôt que d'être ignorées — leur nombre dit
      // la profondeur de l'historique, et un total qui ne retomberait pas sur `battlesEnded`
      // laisserait croire à une perte.
      bump(report.battlesByEndReason, payload.endReason ?? END_REASON_UNKNOWN);
    }
    collectMatchupSides(matchupBattles, payload);
    // Les issues par Pokemon se cumulent sur les deux lignes, comme les équipes : `outcomes` suit
    // les camps dont la composition a voyagé, donc un camp par pair en ligne.
    for (const outcome of payload.outcomes) {
      /*
       * 🔴 LE TRI QUI TIENT LA LIMITE POSÉE PAR L'HUMAIN (plan 212, Lot E), et il se fait ICI, à la
       * lecture, conformément à la décision #868.
       *
       * Deux questions, deux cohortes, jamais additionnées :
       * - le GOÛT — ce que les joueurs choisissent — ne se lit que sur les équipes bâties à la main ;
       * - la FORCE — ce qui gagne réellement — se lit sur toutes les équipes humaines, et une équipe
       *   aléatoire y vaut mieux qu'une équipe bâtie, le Pokemon y ayant été distribué et non choisi.
       *
       * Les lignes d'avant ce plan n'ont pas de `source` : elles ne portent que des équipes bâties à
       * la main, puisque c'étaient les seules suivies. Le repli est donc exact, pas approximatif.
       */
      const source = outcome.source ?? TEAM_SOURCE_HUMAN_BUILT;
      const movesCast = Object.entries(outcome.moves);
      for (const [move, count] of movesCast) {
        bump(report.movesCastAll, move, count);
        if (source === TEAM_SOURCE_HUMAN_BUILT) {
          bump(report.movesCast, move, count);
        }
      }
      if (outcome.knockedOutCause) {
        bump(report.knockOutCauses, outcome.knockedOutCause);
      }
      /*
       * Le dénominateur de tout ce qui suit : sans lui, un taux de victoire à 100 % sur une seule
       * apparition se lirait comme un Pokemon cassé.
       *
       * ⚠️ Il mélange deux régimes de collecte, et contrairement au repli sur `source` celui-ci
       * n'est PAS exact. Avant le plan 212, `outcomes` ne contenait que les Pokemon ayant agi ou
       * chuté ; depuis le semis du roster, il contient tout le monde. « Était sur le terrain » et
       * « a fait quelque chose » s'additionnent donc, ce qui gonfle mécaniquement le taux de
       * victoire des espèces vues AVANT le plan. Volume concerné dérisoire (5 parties terminées,
       * dont 4 aux issues vides) et le seuil d'affichage le masque largement, mais la fenêtre se
       * referme d'elle-même à mesure que les nouvelles lignes arrivent.
       */
      bump(report.speciesAppearances, outcome.species);
      if (outcome.side !== undefined && payload.winnerSide === outcome.side && !payload.draw) {
        bump(report.speciesWins, outcome.species);
      }
      if (movesCast.length === 0 && typeof outcome.knockedOutTurn === "number") {
        bump(report.diedWithoutActing, outcome.species);
      }
    }
  });

  countMatchups(report, matchupBattles);
  report.uniqueVisitors = visitors.size;
  /*
   * 🔴 Le total brut ne se montre JAMAIS tel quel. Le sel du haché tourne chaque jour
   * (`visitor.ts`), donc `visitors.size` compte des couples (visiteur, jour) et non des personnes :
   * affiché sous « Visiteurs / jour », il se lisait comme « 41 visiteurs chaque jour » alors qu'il
   * valait 41 journées-visiteur sur 30 jours (relevé par l'humain le 2026-09-17). La moyenne, elle,
   * dit exactement ce que le libellé promet.
   */
  report.visitorsPerDay = days > 0 ? visitors.size / days : null;
  // Axe CONTINU, seaux vides compris : un trou dans la fréquentation est une information, et une
  // série qui saute les périodes creuses déforme la lecture du rythme.
  //
  // On recule en millisecondes puis on formate DANS le fuseau : recomposer une date en UTC pour
  // l'afficher ensuite à Paris décalait la série d'un jour près des changements d'heure.
  //
  // Jour par jour quel que soit le pas : reculer de 30 en 30 saute un mois court.
  const now = Date.now();
  const buckets = new Map<string, SeriesPoint>();
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const key = bucketKeyOf(now - offset * 86_400_000, granularity);
    if (!buckets.has(key)) {
      buckets.set(
        key,
        perBucket.get(key) ?? {
          key,
          label: bucketLabelOf(key, granularity),
          visits: 0,
          started: 0,
          ended: 0,
        },
      );
    }
  }
  report.series = [...buckets.values()].sort((left, right) => left.key.localeCompare(right.key));
  if (report.battlesStarted > 0) {
    report.abandonRate = 1 - report.battlesEnded / report.battlesStarted;
  }
  if (report.battlesEnded > 0) {
    report.averageTurns = turnsTotal / report.battlesEnded;
    report.averageDurationMs = durationTotal / report.battlesEnded;
  }
  report.medianAbandonTurns = median(abandonTurns);
  report.medianAbandonDurationMs = median(abandonDurations);
  return report;
}

export const PLATFORM_LABELS: Record<string, string> = { itch: "itch.io", ghp: "GitHub Pages" };
export const SOURCE_LABELS: Record<string, string> = {
  "human-built": "bâtie à la main",
  "human-random": "aléatoire, choix humain",
  "ai-random": "aléatoire de l'IA",
  "ai-built": "sauvegardée, à l'IA",
};
export const CAUSE_LABELS: Record<string, string> = {
  damage: "dégâts",
  fall: "chute",
  "lethal-terrain": "terrain létal",
  "ring-out": "sortie d'arène",
};
/**
 * Noms FR des cartes. Recopiés de `packages/app/src/maps/maps-registry.ts`, que ce paquet n'a pas le
 * droit d'importer — un Worker ne tire aucun paquet du jeu. `report.test.ts` vérifie la parité, donc
 * ajouter une carte sans toucher à cette table fait échouer le gate.
 */
export const MAP_NAMES: Record<string, string> = {
  "simple-arena": "Arène Simple",
  forest: "Forêt Dense",
  "cramped-cave": "Grotte Exiguë",
  volcano: "Volcan Actif",
  swamp: "Tourbière",
  desert: "Dunes et Ruines",
  "naval-arena": "Archipel des Pontons",
  toundra: "Toundra",
  "le-mur": "Le Mur",
  route: "Route",
  gym: "Arène de champion",
  building: "Intérieur de bâtiment",
  town: "Place de ville",
  "bois-aux-chenes": "Bois aux Chênes",
  "rue-ecorcia": "Rue d'Écorcia",
  "port-poivressel": "Port de Poivressel",
  "plage-hano-hano": "Plage Hano-Hano",
  "lac-savoir": "Lac Savoir",
  "grotte-miroitante": "Grotte Miroitante",
  "arene-roche": "Arène Roche",
  "arene-eau": "Arène Eau",
  "arene-electrik": "Arène Électrik",
  "arene-glace": "Arène Glace",
  "arene-combat": "Arène Combat",
  "arene-plante": "Arène Plante",
  "arene-psy": "Arène Psy",
  "arene-insecte": "Arène Insecte",
  "arene-vol": "Arène Vol",
  "arene-feu": "Arène Feu",
  "arene-spectre": "Arène Spectre",
  "arene-dragon": "Arène Dragon",
  "arene-acier": "Arène Acier",
  "repaire-rocket": "Repaire Rocket",
  "centre-pokemon": "Centre Pokémon",
};
export const SCREEN_LABELS: Record<string, string> = {
  "main-menu": "Menu principal",
  "battle-mode": "Mode de combat",
  lobby: "Salon en ligne",
  "team-builder": "Constructeur d'équipe",
  "team-select": "Sélection d'équipe",
  credits: "Crédits",
  controls: "Écran des contrôles",
};
export const ACTION_LABELS: Record<string, string> = {
  "showdown-modal": "Échange Showdown ouvert",
  "showdown-import-ok": "Import Showdown réussi",
  "showdown-import-fail": "Import Showdown ÉCHOUÉ",
  "showdown-export": "Export Showdown",
  "team-save": "Équipe créée",
  "team-delete": "Équipe supprimée",
  "team-generate": "Équipe générée",
  "language-change": "Langue changée",
  "fullscreen-toggle": "Plein écran basculé",
  "combat-speed-normal": "Vitesse des combats → normale",
  "combat-speed-fast": "Vitesse des combats → rapide",
  "combat-speed-instant": "Vitesse des combats → instantanée",
  "volume-change": "Volume général changé",
  "effects-volume-change": "Volume des effets changé",
  "volume-mute": "Son coupé",
  "music-volume-change": "Volume de la musique de combat changé",
  "interface-volume-change": "Volume de l'interface changé",
  "menu-music-volume-change": "Volume de la musique de menu changé",
  "menu-theme-chosen": "Thème des menus changé",
  "music-track-chosen": "Musique du combat → une piste",
  "music-random-chosen": "Musique du combat → aléatoire",
  "music-medley-chosen": "Musique du combat → medley",
  "turn-cries-none": "Cri au début du tour → aucun",
  "turn-cries-mine": "Cri au début du tour → mes Pokémon",
  "turn-cries-all": "Cri au début du tour → tous",
  "combat-menu-open": "Menu de combat ouvert",
  "combat-menu-restart": "Partie recommencée",
  "combat-menu-forfeit": "Partie abandonnée",
  "combat-menu-quit": "Quitté en gardant la sauvegarde",
  "resume-offered": "Reprise proposée",
  "resume-accepted": "Reprise acceptée",
  "remap-binding": "Touche réassignée",
  "map-modal-open": "Choix de carte ouvert",
  "map-changed": "Carte changée",
  "map-modal-dismissed": "Choix de carte refermé sans changement",
  "room-created": "Partie en ligne créée",
  "room-joined": "Partie en ligne rejointe",
  "room-abandoned": "Salon quitté avant le lancement",
  "room-failed-code_introuvable": "Échec en ligne — code introuvable",
  "room-failed-salon_plein": "Échec en ligne — salon plein",
  "room-failed-partie_commencee": "Échec en ligne — partie déjà commencée",
  "room-failed-version_incompatible": "Échec en ligne — versions incompatibles",
  "room-failed-connexion_impossible": "Échec en ligne — connexion impossible",
  "room-failed-delai_depasse": "Échec en ligne — délai dépassé",
  "room-failed-format_reduit": "Échec en ligne — format réduit en cours de route",
  "room-relay-used": "En ligne — passé par le relais (traversée directe impossible)",
  "turn-timed-out": "Tour parti au dépassement du chrono",
  "forfeit-absent": "Forfait — connexion perdue",
  "forfeit-missed-turns": "Forfait — trois tours manqués",
  "forfeit-diverged": "Forfait — parties divergentes",
  "forfeit-resigned": "Forfait — abandon volontaire",
  "reconnect-succeeded": "Reprise en ligne réussie",
  "reconnect-failed": "Reprise en ligne ÉCHOUÉE",
  "connection-uncertain": "Connexion dégradée (ICE)",
  "checksum-compared": "Sommes de contrôle confrontées (le dénominateur)",
  "checksum-mismatch": "Somme de contrôle divergente",
  "host-migrated": "Hébergement repris par un autre joueur",
  "placement-timed-out": "Placement posé d'office au dépassement du chrono",
  "eliminated-kept-watching": "Éliminé — a continué à regarder",
  "eliminated-left": "Éliminé — a quitté la partie",
};
/**
 * Clé d'une ligne qui porte le relevé d'appareil mais pas de source d'entrée : le joueur n'avait
 * encore rien touché que l'`input-system` sache nommer.
 */
const INPUT_SOURCE_UNKNOWN = "unknown";

export const INPUT_LABELS: Record<string, string> = {
  pointer: "Souris",
  keyboard: "Clavier",
  gamepad: "Manette",
  touch: "Tactile",
  [INPUT_SOURCE_UNKNOWN]: "Inconnue",
};
/**
 * Clé des parties terminées AVANT que `endReason` n'existe (plan 201). Elles sont rangées à part
 * plutôt qu'ignorées : leur nombre dit la profondeur de l'historique, et le total de la table
 * retombe sur `battlesEnded` — sans quoi on croirait à une perte.
 */
export const END_REASON_UNKNOWN = "unknown";
/** Recopié de `BattleEndReason.Forfeit` (app), comme `ONLINE_MODE` : écarte les forfaits des affrontements. */
const END_REASON_FORFEIT = "forfeit";

/**
 * Au-delà de ce tour, un départ n'est plus « rapide » (plan 224). Aligné sur la tranche basse de
 * `AbandonTurnRange` : le joueur n'a vu qu'un ou deux tours, il n'a pas joué la partie.
 */
export const QUICK_ABANDON_MAX_TURNS = 2;

/** Tranches de tours des départs (plan 224). Une médiane seule ne montrerait pas les deux bosses. */
export const AbandonTurnRange = {
  Quick: "quick",
  Engaged: "engaged",
  Late: "late",
} as const;
export type AbandonTurnRange = (typeof AbandonTurnRange)[keyof typeof AbandonTurnRange];

const LATE_ABANDON_MIN_TURNS = 11;

export const ABANDON_TURN_RANGE_LABELS: Record<AbandonTurnRange, string> = {
  [AbandonTurnRange.Quick]: `tours 0 à ${QUICK_ABANDON_MAX_TURNS}`,
  [AbandonTurnRange.Engaged]: `tours ${QUICK_ABANDON_MAX_TURNS + 1} à ${LATE_ABANDON_MIN_TURNS - 1}`,
  [AbandonTurnRange.Late]: `tour ${LATE_ABANDON_MIN_TURNS} et plus`,
};

function turnRangeOf(turns: number): AbandonTurnRange {
  if (turns <= QUICK_ABANDON_MAX_TURNS) {
    return AbandonTurnRange.Quick;
  }
  return turns < LATE_ABANDON_MIN_TURNS ? AbandonTurnRange.Engaged : AbandonTurnRange.Late;
}

/** Parties lancées et quittées dans les premiers tours, pour un appareil donné (plan 224). */
export interface DeviceAbandons {
  started: number;
  quick: number;
}

function deviceEntry(table: Map<string, DeviceAbandons>, key: string): DeviceAbandons {
  const existing = table.get(key);
  if (existing) {
    return existing;
  }
  const fresh: DeviceAbandons = { started: 0, quick: 0 };
  table.set(key, fresh);
  return fresh;
}

/**
 * Compte une ligne dans les deux tables d'appareil. Une ligne d'avant le plan 224 ne porte pas
 * `screen` et n'entre nulle part — ni au numérateur, ni au dénominateur.
 */
function countDevice(report: Report, device: DevicePayload, field: keyof DeviceAbandons): void {
  if (typeof device.screen !== "string" || typeof (device.inputSource ?? "") !== "string") {
    return;
  }
  deviceEntry(report.quickAbandonByInput, device.inputSource ?? INPUT_SOURCE_UNKNOWN)[field] += 1;
  deviceEntry(report.quickAbandonByScreen, device.screen)[field] += 1;
}

function median(values: readonly number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle] ?? 0;
  return sorted.length % 2 === 1 ? upper : ((sorted[middle - 1] ?? upper) + upper) / 2;
}

/** Provenance par défaut des issues d'avant le plan 212 — elles ne suivaient que les équipes bâties. */
const TEAM_SOURCE_HUMAN_BUILT = "human-built";
/** Une ligne d'abandon sans `from` : possible si un client ancien en émettait, aucun aujourd'hui. */
const ABANDON_SOURCE_UNKNOWN = "unknown";

/**
 * Dans quel état le joueur a lâché (plan 212, Lot F). **Le chiffre qui désigne un correctif.**
 *
 * Abandonner en train de perdre est un problème d'ÉQUILIBRAGE ; abandonner en train de gagner, un
 * problème de RYTHME — la partie est jugée trop longue alors qu'elle est déjà acquise. Deux causes
 * qui appellent des correctifs opposés, et qu'un taux d'abandon global confond.
 *
 * Le seuil de 10 points d'écart sépare une partie réellement engagée d'un coude à coude : en deçà,
 * conclure « il perdait » sur trois points de PV serait une sur-lecture.
 *
 * `Untouched` (plan 224) se lit AVANT les trois autres : personne n'a encore perdu un PV. Ces départs
 * passaient pour du coude à coude — 37 sur 51 au 2026-10-04 — alors qu'ils ne disent rien de
 * l'équilibrage : le joueur est parti avant que le combat commence vraiment.
 */
export const AbandonPosture = {
  Untouched: "untouched",
  Losing: "losing",
  Winning: "winning",
  Even: "even",
} as const;
export type AbandonPosture = (typeof AbandonPosture)[keyof typeof AbandonPosture];

export const ABANDON_POSTURE_LABELS: Record<AbandonPosture, string> = {
  [AbandonPosture.Untouched]: "avant tout dégât",
  [AbandonPosture.Losing]: "en train de perdre (équilibrage)",
  [AbandonPosture.Winning]: "en train de gagner (rythme)",
  [AbandonPosture.Even]: "au coude à coude",
};

/**
 * D'où le joueur est parti. Recopié d'`AbandonSource` côté application — ce paquet ne dépend pas de
 * l'application, et c'est cette table qui empêche les clés brutes d'apparaître au rapport.
 *
 * 🔴 Ajoutée en revue de code : la section « D'où on part » passait par `ACTION_LABELS`, qui ne
 * contient aucune de ces valeurs, et s'affichait donc en anglais brut. C'est le défaut exact que le
 * lot D de ce même plan existe pour tuer, reproduit dans le même commit.
 */
export const ABANDON_SOURCE_LABELS: Record<string, string> = {
  menu: "« Quitter » depuis le menu",
  abandon: "« Abandonner » depuis le menu",
  diverged: "parties devenues divergentes",
  "tab-closed": "onglet fermé",
  [ABANDON_SOURCE_UNKNOWN]: "avant la mesure",
};

const ABANDON_POSTURE_MARGIN = 0.1;

/**
 * Compare les PV du partant au meilleur de ses adversaires.
 *
 * Rend `null` quand il n'y a pas de quoi conclure : pas de camp désigné (hot-seat), camp absent du
 * relevé, ou un seul camp mesuré. **En inventer une posture serait pire que de n'en compter aucune**
 * — c'est ce chiffre qui doit désigner un correctif, pas en suggérer un au hasard.
 */
function postureOf(
  healthRatios: Record<string, number> | undefined,
  side: number | null | undefined,
): AbandonPosture | null {
  if (healthRatios === undefined || side === null || side === undefined) {
    return null;
  }
  const own = healthRatios[String(side)];
  const others = Object.entries(healthRatios)
    .filter(([key]) => key !== String(side))
    .map(([, ratio]) => ratio);
  if (own === undefined || others.length === 0) {
    return null;
  }
  if (own >= 1 && others.every((ratio) => ratio >= 1)) {
    return AbandonPosture.Untouched;
  }
  const bestOpponent = Math.max(...others);
  if (Math.abs(own - bestOpponent) < ABANDON_POSTURE_MARGIN) {
    return AbandonPosture.Even;
  }
  return own < bestOpponent ? AbandonPosture.Losing : AbandonPosture.Winning;
}

export const END_REASON_LABELS: Record<string, string> = {
  combat: "au combat",
  forfeit: "par forfait",
  [END_REASON_UNKNOWN]: "avant la mesure",
};

export const MODE_LABELS: Record<string, string> = {
  "local-vs-ai": "solo contre l'IA",
  "local-hotseat": "deux joueurs sur le même écran",
  // Manquait depuis que le mode existe (plan 201) : la table le rendait en anglais brut.
  online: "en ligne",
};

/**
 * Noms de pays et de langues en français, par `Intl.DisplayNames` — donc **sans embarquer de table**
 * de 250 pays dans le Worker. Les instances sont créées une fois par isolat, c'est bon marché.
 */
const REGION_NAMES = new Intl.DisplayNames(["fr"], { type: "region" });
const LANGUAGE_NAMES = new Intl.DisplayNames(["fr"], { type: "language" });

/** Codes que Cloudflare renvoie et qui ne sont pas des pays. */
const SPECIAL_REGIONS: Record<string, string> = { T1: "Réseau Tor", XX: "Origine inconnue" };

/** `FR` → `🇫🇷` : les deux lettres deviennent des indicateurs régionaux, aucune image à charger. */
function flagOf(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) {
    return "";
  }
  return String.fromCodePoint(...[...code].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65));
}

export function countryLabel(code: string): string {
  const special = SPECIAL_REGIONS[code];
  if (special) {
    return special;
  }
  try {
    const name = REGION_NAMES.of(code);
    return name && name !== code ? `${flagOf(code)} ${name}` : code;
  } catch {
    return code;
  }
}

/**
 * Langue en clair (`fr` → « français »). **Pas de drapeau** : une langue n'est pas un pays — le
 * français se parle en France, au Canada, en Belgique, en Suisse, en Afrique — et on ne stocke que
 * la langue principale, sans région (décision #879). Coller un drapeau reviendrait à inventer une
 * information qu'on a délibérément choisi de ne pas collecter.
 */
export function languageLabel(tag: string): string {
  try {
    const name = LANGUAGE_NAMES.of(tag);
    return name && name !== tag ? name : tag;
  } catch {
    return tag;
  }
}

export function label(dictionary: Record<string, string>, key: string): string {
  return Object.hasOwn(dictionary, key) ? (dictionary[key] ?? key) : key;
}
