import type { TeamSelection } from "@pokemon-tactic/core";
import type { AdventureRegionId } from "@pokemon-tactic/data";
import type { NetworkErrorCode, NetworkSeeds, RoomRole } from "@pokemon-tactic/network";
import type {
  AdventureCombatContext,
  AdventureReturn,
} from "../adventure/campaign/adventure-combat";
import type { TelemetryTeam } from "../analytics/telemetry";
import type { KnownTeams } from "../team/warm-battle-files";
import type { BattleResumeSave } from "./battle-persistence";
import type { LoadFailure } from "./load-failure";
import type { ReplayFailure, SharedReplay } from "./replay-code";

/**
 * Screen FSM (plan 120) — screen IDs and legal transition table.
 * Source of truth for the transition diagram in docs/plans/120-jalon4a-fsm-scenes.md.
 */
export type ScreenId =
  | "main-menu"
  | "adventure"
  | "world-map"
  | "battle-mode"
  | "lobby"
  | "team-select"
  | "my-teams"
  | "team-edit"
  | "settings"
  | "controls"
  | "credits"
  | "combat"
  | "map-editor";

/**
 * Ce qu'un écran doit savoir d'une partie en ligne (plan 199).
 *
 * Le **format est déjà gravé** quand cet objet existe : il se choisit dans le `lobby`, avant la
 * création du salon, ce qui fixe le nombre de places avant la naissance du code et supprime donc
 * toute éjection de joueur (décision #896).
 */
export interface HostIntent {
  readonly role: typeof RoomRole.Host;
  readonly teamCount: number;
}

/** L'invité ne configure rien : la carte et le format lui arrivent de l'hôte. */
export interface GuestIntent {
  readonly role: typeof RoomRole.Guest;
  readonly code: string;
}

export type NetworkIntent = HostIntent | GuestIntent;

/** Battle configuration carried from team-select into combat (plan 120 step 6). */
/** Le moment où un combat se joue : lumière et ambiance seulement, aucune règle n'en dépend. */
export type BattleMoment = "day" | "night";

export interface CombatSetup {
  teams: TeamSelection[];
  formatKey: string;
  autoPlacement: boolean;
  /**
   * Prévisualisation des dégâts (plan 198) : paramètre de PARTIE, pas réglage d'interface — gelé ici
   * à l'entrée en combat plutôt que relu en direct dans `getSettings()` (décision #893). En ligne,
   * l'hôte le fixe pour tout le monde ; deux joueurs ne peuvent pas jouer sous deux règles
   * différentes.
   */
  damagePreview: boolean;
  /**
   * La musique du combat (plan 239) : une piste, ou le medley — jamais « Aléatoire », tiré à la
   * composition du setup (en ligne par l'hôte, dont le tirage arrive dans le `start`).
   *
   * Absente sur les chemins qui ne passent pas par l'écran de sélection (bac à sable, atelier des
   * attaques) et dans une sauvegarde de reprise antérieure : le combat se joue alors sans musique.
   */
  musicId?: string;
  /**
   * Le CHOIX d'où vient `musicId`, quand ce n'est pas lui : « Aléatoire ». Gelé ici pour que
   * « Rejouer » retire une musique sans relire les préférences (décision #893). Local seulement :
   * en ligne le tirage appartient à l'hôte.
   */
  musicChoiceId?: string;
  /** Absent (en ligne, anciennes sauvegardes) : le jour. */
  moment?: BattleMoment;
  /** La part des places prises dans les tribunes ; absente : toutes. */
  attendance?: number;
  /**
   * Provenance des équipes pour `battle_started` (plan 196). Portée ici parce que `TeamSelection`
   * (core) ne connaît pas la notion d'équipe éphémère : c'est un concept de l'écran de sélection,
   * et le core n'a pas à l'apprendre pour de la télémétrie.
   *
   * Absente sur les chemins qui ne passent pas par l'écran de sélection (bac à sable, `?combat=1`),
   * qui n'émettent donc rien — ce qui est le comportement voulu.
   */
  telemetryTeams?: readonly TelemetryTeam[];
  /**
   * Les trois graines d'une partie en ligne (plan 199, décision #902) : combat, placement, IA.
   * **Absentes en local**, où une seule source d'entropie est tirée à l'entrée en combat.
   *
   * Il en faut trois et non une parce que le placement automatique **tire au hasard** et le faisait
   * depuis un tirage local : sans graine venue de l'hôte, deux pairs obtiennent deux plateaux
   * différents avant le premier tour. La troisième rend l'IA rejouable des deux côtés sans qu'un seul
   * message ne s'échange (décision #901).
   */
  seeds?: NetworkSeeds;
  /**
   * La place que **cette machine** tient dans une partie en ligne (1 = l'hôte), plan 201, Lot B2.
   *
   * 🔴 C'est l'information qui manquait de bout en bout : `teams[].controller` dit qui est humain,
   * **jamais qui c'est moi**. Une place distante est rabattue sur `human` à la composition du setup,
   * donc sans elle l'écran de combat rend la main au joueur local au tour de son adversaire.
   *
   * Absente en local, où tous les humains sont devant le même écran.
   */
  localSeat?: number;
  /**
   * Le code du salon d'une partie en ligne (plan 202, étape 5).
   *
   * 🔴 Il entre dans le setup — donc dans la sauvegarde de reprise — parce que **le code EST
   * l'adresse** (#904) : sans lui, un pair qui recharge sa page n'a rien à rappeler. `localSeat`
   * disait déjà quelle place était la nôtre, mais pas dans quelle partie.
   *
   * Absent en local, comme `localSeat`.
   */
  roomCode?: string;
  /**
   * L'identifiant de partie de la télémétrie, tiré par l'HÔTE et reçu dans le `start` (plan 204).
   *
   * 🔴 Il est ici, et pas tiré à l'ouverture de la télémétrie comme en local, parce que les deux
   * pairs émettent chacun leur `battle_started` et leur `battle_ended`. Sans identifiant commun,
   * rien à la lecture ne dit que ces lignes sont la même partie : une partie en ligne comptait
   * pour deux dans les parties, les cartes, les formats, les durées et le taux d'abandon.
   *
   * Absent en local, où un seul client déclare la partie et tire donc son identifiant lui-même.
   */
  battleId?: string;
  /** Combat de l'Aventure (plan 255) : niveaux, PV, dresseurs, sacs ; le retour va à la carte. */
  adventure?: AdventureCombatContext;
  /**
   * Essai d'une carte depuis l'éditeur (plan 344) : ni sauvegarde de reprise, ni télémétrie, ni replay,
   * l'adresse de la carte ne vivant que dans cet onglet ; toute sortie rend à l'éditeur.
   */
  mapTrial?: true;
}

/** Retour d'un combat dont les fichiers n'ont pas pu se charger. */
export interface LoadFailureReturn {
  readonly loadFailure: LoadFailure;
}

/** Red a passé une frontière du Japon en marchant : il continue vers ce lieu. */
export interface RegionCrossing {
  readonly heading: { readonly region: AdventureRegionId; readonly id: string };
  readonly zoomIndex: number;
}

/** Params passed to each screen's mount(). Extended as plan 120 steps land. */
export interface ScreenParamsById {
  "main-menu": LoadFailureReturn | undefined;
  /** L'écran Aventure (plan 251), atteint seulement derrière le verrou `adventure-unlock.ts`. */
  adventure: undefined;
  /** La carte du monde (plan 253), ouverte par « Nouvelle aventure » ; pas de sauvegarde avant le lot 3. */
  "world-map": AdventureReturn | LoadFailureReturn | RegionCrossing | undefined;
  /**
   * Une cause, quand on revient d'un replay qui n'a pas pu être lu (plan 246) : « Revoir un combat »
   * vit ici depuis le plan 251, le message s'affiche donc sous le bouton qui l'a lancé.
   */
  "battle-mode": { readonly replayFailure: ReplayFailure } | undefined;
  /**
   * Une cause de refus, quand on **revient** au lobby au lieu d'y entrer (plan 209, Lot C3).
   *
   * 🔴 Le cas qui l'a créée : l'hôte réduit le format et une place disparaît. L'occupant ne peut pas
   * rester sur l'écran d'équipe d'un salon qui ne l'attend plus, et une ligne rouge en pied de page
   * ne lui apprend rien — c'est exactement le défaut que le plan 207 avait corrigé pour les refus
   * d'entrée, en les prononçant en modale. Même traitement pour les refus de SORTIE.
   */
  lobby: { readonly refusal: NetworkErrorCode } | undefined;
  /**
   * Union **discriminée par la présence de `mapId`**, et non un `mapId` optionnel : l'invité d'une
   * partie en ligne est le seul à entrer ici sans carte — il n'en a pas choisi, elle lui arrive de
   * l'hôte, et il n'en verra que le nom (plan 199).
   *
   * Le rendre optionnel avait coûté une garantie de compilation, rattrapée par un `throw` au montage
   * (« team-select sans carte hors du chemin invité en ligne »). Sous cette forme, c'est le
   * compilateur qui interdit de naviguer sans carte autrement qu'en invité, et le `throw` disparaît
   * avec le cas qu'il couvrait.
   *
   * 🔴 Un **identifiant** et non une URL depuis le plan 208, et ce n'est pas cosmétique : le choix
   * peut valoir `RANDOM_MAP_ID`, qui ne désigne aucun fichier. L'identifiant est déjà le contrat
   * partout ailleurs — réseau, télémétrie, préférences — l'URL n'étant qu'un détail de déploiement
   * (`map-identity.ts`).
   */
  "team-select":
    | { mapId: string; network?: HostIntent }
    /**
     * `mapId?: undefined` explicite, et non simplement absent : sans lui, le contrôle de propriétés
     * en excès laisse compiler `{ mapId, network: <invité> }` — `mapId` appartenant à l'autre
     * membre de l'union — et un tel paramètre prenait la branche hôte, avec un mode réseau actif
     * mais aucun salon. Déclaré ainsi, il ne se représente plus.
     */
    | { mapId?: undefined; network: GuestIntent };
  "my-teams": undefined;
  "team-edit": { teamId: string };
  settings: undefined;
  controls: undefined;
  credits: undefined;
  /** L'éditeur de cartes (plan 344), derrière le verrou `map-editor-unlock.ts`. */
  "map-editor": LoadFailureReturn | undefined;
  /**
   * No `setup` = the `?combat=1` dev route (Jalon 3 demo content until step 7).
   * A `resume` (plan 181) rebuilds a battle from its saved action log and skips the placement phase.
   */
  combat: {
    mapUrl: string;
    setup?: CombatSetup;
    resume?: BattleResumeSave;
    /** Rejoue un combat terminé (plan 242) au lieu d'en jouer un. */
    replay?: SharedReplay;
    /**
     * La partie locale suivante, si rien ne change : ses fichiers se téléchargent pendant celle-ci.
     * Hors du setup, que la sauvegarde et le code de replay écrivent : ce tirage reste secret.
     */
    nextGame?: { readonly teams: KnownTeams; readonly musicChoiceId: string };
  };
}

export const SCREEN_TRANSITIONS: Readonly<Record<ScreenId, readonly ScreenId[]>> = {
  // `combat` is reachable straight from the menu by the resume entry (plan 181) — the only way into a
  // battle that skips map + team selection, because the saved battle already carries both.
  "main-menu": ["adventure", "battle-mode", "map-editor", "settings", "credits", "combat"],
  adventure: ["main-menu", "world-map"],
  "world-map": ["adventure", "combat", "main-menu", "world-map"],
  // 🔴 Plus d'escale sur le choix du terrain (plan 208) : « Local » entre DROIT dans la
  // sélection d'équipe, avec la carte retenue d'office (dernière jouée, sinon tirage). La carte se
  // change depuis là, en modale, ce qui préserve la composition en cours au lieu de la jeter.
  "battle-mode": ["team-select", "lobby", "my-teams", "combat", "main-menu"],
  // Idem pour l'hôte : le salon naît à l'entrée de la salle d'attente, sans détour par un écran de
  // terrain. L'invité y entrait déjà directement, la carte lui arrivant de l'hôte (plan 199).
  lobby: ["team-select", "battle-mode"],
  // Le retour de la salle d'attente rend au `lobby` en ligne, au choix du mode en local — l'écran
  // de terrain qu'il rendait auparavant n'existe plus.
  "team-select": ["combat", "battle-mode", "lobby"],
  // Le Constructeur d'équipe vit au Stade de Combat depuis le plan 251 : il ne sert pas en Aventure.
  "my-teams": ["team-edit", "battle-mode"],
  "team-edit": ["my-teams"],
  settings: ["main-menu", "controls"],
  // On n'entre dans les contrôles que depuis Réglages : le retour y ramène, plutôt que d'éjecter le
  // joueur jusqu'au menu principal (revue 2026-08-25).
  controls: ["settings"],
  credits: ["main-menu"],
  "map-editor": ["main-menu", "combat"],
  // `battle-mode` seulement pour un replay (plan 251), lu, quitté ou illisible : il rend au bouton qui
  // l'a lancé. Un replay n'est jamais en ligne : le menu principal reste le seul point de fermeture du salon.
  combat: ["main-menu", "battle-mode", "world-map", "map-editor"],
};
