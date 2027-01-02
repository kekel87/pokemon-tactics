import type { AdventureItemId } from "@pokemon-tactic/core";
import type { AdventureTrainer } from "./adventure-trainer";
import { TRAINER_CHARACTERS } from "./trainer-characters";

/**
 * La trame d'une région en données (plan 322) : le moteur (`packages/app/src/adventure/story/storyline.ts`)
 * est le même pour toutes. `Text` : la clé des textes affichés (`StoryKey` côté app).
 */

/** Où en est le Pokédex de la génération de la région, sans compter les fabuleux qu'il fait venir. */
export const PokedexGoal = { Half: "half", Complete: "complete" } as const;
export type PokedexGoal = (typeof PokedexGoal)[keyof typeof PokedexGoal];

/** Ce qu'il faut avoir : tout ce qui est écrit doit être rempli. */
export interface StoryCondition {
  readonly pokedex?: PokedexGoal;
  readonly badge?: string;
  /** Nombre de badges de la région. */
  readonly badgeCount?: number;
  readonly keyItem?: string;
  /** Un objet clé que le joueur ne doit pas avoir encore. */
  readonly lacks?: string;
  readonly flag?: string;
  /** Plusieurs moments de la trame, dans n'importe quel ordre. */
  readonly flags?: readonly string[];
  /** Un moment de la trame qui ne doit pas être passé : la scène n'aurait plus de sens après lui. */
  readonly until?: string;
  /** Début de l'id des dresseurs d'un combat du rival, gagné ou perdu (`RivalStage.trainerPrefix`). */
  readonly rivalFought?: string;
  /** Au Pokédex, au moins une de ces espèces : croisée en combat (`seen`), ou possédée un jour (`caught`). */
  readonly seen?: readonly string[];
  readonly caught?: readonly string[];
}

/** Une condition et ce qu'on dit au joueur tant qu'elle manque. */
export interface StoryLock<Text extends string> {
  readonly needs: StoryCondition;
  readonly reason: Text;
}

/** Un Pokémon endormi qui ferme un passage jusqu'à ce qu'un objet clé le réveille. */
export interface SleeperLock<Text extends string> {
  /** Posé quand le passage est libre. */
  readonly flag: string;
  /** L'étape où il est couché : on peut y aller. */
  readonly node: string;
  readonly wakeItem: string;
  readonly reason: Text;
  /** Dit quand l'objet est en poche : il reste à s'en servir. */
  readonly readyReason: Text;
}

/** Un verrou de la carte, dans les deux sens. */
export type EdgeLock<Text extends string> = {
  readonly between: readonly [string, string];
} & (
  | (StoryLock<Text> & { readonly sleeper?: undefined })
  | { readonly sleeper: SleeperLock<Text> }
);

/** Les lieux à étapes (plan 259) : une file de dresseurs par une action du lieu, puis une récompense. */
export interface StorySite<Text extends string> {
  readonly id: string;
  readonly nodeId: string;
  readonly label: Text;
  /** La Ligue : une défaite fait tout recommencer. */
  readonly restartsOnDefeat?: true;
  /** Quand le lieu s'annonce au menu ; sans lui, toujours. Pour un événement que son nom raconterait trop tôt. */
  readonly appears?: StoryCondition;
  /** Ce qui ferme le lieu ; sans lui, il est ouvert. */
  readonly lock?: StoryLock<Text>;
  readonly reward: {
    readonly keyItem?: string;
    readonly flag?: string;
    /** Un objet du sac en plus (la Master Ball de Sylphe SARL). */
    readonly item?: AdventureItemId;
    readonly text: Text;
    /** À qui a déjà `keyItem` (reçu dans une autre région) : cet objet du sac à la place, et ce qu'on en dit. */
    readonly ifOwned?: {
      readonly item: AdventureItemId;
      readonly count?: number;
      readonly text: Text;
    };
    /** Comme pour une visite : le rival que la victoire fait venir se bat aussitôt. */
    readonly rivalStepsIn?: true;
  };
}

/** Les Pokémon légendaires (plan 259) : un sauvage seul, qui attend au même endroit jusqu'à sa capture. */
export interface Legend {
  readonly species: string;
  readonly level: number;
  /** Il garde son niveau et ses stats : l'histoire l'exige, ou ce n'est pas un légendaire. */
  readonly plain?: true;
  readonly nodeId: string;
  /** Ce qu'il faut pour que la rencontre ait lieu ; sans lui, elle attend dès le début. */
  readonly needs?: StoryCondition;
  /** Son drapeau, quand une autre région a déjà cette espèce : chacune a la sienne. */
  readonly flag?: string;
}

/** Un Pokémon donné (plan 259) : une seule fois, au choix quand il y en a plusieurs. */
export interface Gift<Text extends string> {
  readonly id: string;
  readonly nodeId: string;
  readonly label: Text;
  /** Qui parle ; sans lui, une narration. */
  readonly by?: StoryPerson<Text>;
  readonly text: Text;
  readonly choices: readonly string[];
  readonly level: number;
  readonly needs?: StoryCondition;
}

/** Une rencontre avec le rival en chemin ; ceux des lieux à étapes sont dans la file du lieu. */
export interface RivalStage<Text extends string> {
  readonly nodeId: string;
  /** Début de l'id des dresseurs de cette rencontre : un par starter du joueur. */
  readonly trainerPrefix: string;
  readonly text: Text;
  readonly needs?: StoryCondition;
}

/** Quelqu'un qui parle : son portrait (`trainer-portraits.png`) et la clé de son nom. */
export interface StoryPerson<Text extends string> {
  readonly portrait: string;
  readonly name: Text;
}

/** Une réplique ; sans `by`, une narration. */
export interface SpokenLine<Text extends string> {
  readonly by?: StoryPerson<Text>;
  readonly text: Text;
  /** L'objet que nomme `{item}`. */
  readonly item?: string;
  /** Un objet ou un Pokémon obtenu : la réplique joue le jingle des jeux. */
  readonly obtained?: true;
  /** L'objet clé `item` déjà en poche (reçu dans une autre région), `text` remplace la réplique ; sans lui, elle saute. */
  readonly ifOwned?: { readonly item: string; readonly text?: Text };
}

/** Ce qu'une visite change dans la partie. */
export interface StoryGain {
  readonly takes?: string;
  readonly keyItems?: readonly string[];
  /** Donné à la place d'un objet clé déjà en poche (reçu dans une autre région). */
  readonly ifOwned?: { readonly item: AdventureItemId; readonly count?: number };
  readonly items?: Partial<Readonly<Record<AdventureItemId, number>>>;
  readonly flag?: string;
  /** L'équipe est soignée en passant. */
  readonly heals?: true;
}

/** Une visite de la trame : une action d'un lieu où quelqu'un parle et donne quelque chose, une seule fois. */
export interface StoryVisit<Text extends string> {
  readonly id: string;
  readonly nodeId: string;
  /** L'action ; quand le lieu en a déjà une de ce nom (la Boutique), la visite prend sa place. */
  readonly label: Text;
  readonly needs?: StoryCondition;
  /** Dit tant que des dresseurs attendent encore sur l'étape. */
  readonly busy?: Text;
  readonly before?: readonly SpokenLine<Text>[];
  readonly gives: StoryGain;
  readonly after?: readonly SpokenLine<Text>[];
  /** Le rival que la visite fait venir se bat aussitôt ; sans lui, il attend que le joueur reparte. */
  readonly rivalStepsIn?: true;
  /** Dit aux visites suivantes ; sans lui, l'action disparaît. */
  readonly again?: SpokenLine<Text>;
}

/** Le début de la partie : le professeur, le nom du joueur, le choix du starter. */
export interface StoryIntro<Text extends string> {
  readonly doneFlag: string;
  readonly hello: readonly SpokenLine<Text>[];
  readonly askName: SpokenLine<Text>;
  readonly beforeChoice: readonly SpokenLine<Text>[];
  readonly choose: SpokenLine<Text>;
  /** `{pokemon}` : le starter choisi. */
  readonly confirm: SpokenLine<Text>;
  /** `{pokemon}` : celui que prend le rival, quand l'intro finit par un combat. */
  readonly rivalPick?: SpokenLine<Text>;
  readonly end: readonly SpokenLine<Text>[];
  /** Pour qui arrive en Maître d'une autre région : `hello` remplace tout jusqu'au choix, `end` la fin. */
  readonly champion: {
    readonly hello: readonly SpokenLine<Text>[];
    readonly end: readonly SpokenLine<Text>[];
  };
  /** Le combat contre le rival qui finit l'intro ; sans lui, le joueur part aussitôt. */
  readonly battle?: { readonly won: Text; readonly lost: Text; readonly after: SpokenLine<Text> };
  /** Le sauvage dont il faut sauver le professeur, juste après le choix ; une de ses répliques, puis `end`. */
  readonly rescue?: {
    readonly nodeId: string;
    readonly foe: { readonly species: string; readonly level: number };
    readonly won: SpokenLine<Text>;
    readonly lost: SpokenLine<Text>;
  };
}

/** Le rival et ses répliques hors des rencontres en chemin (`rivalStages`). */
export interface RegionRival<Text extends string> extends StoryPerson<Text> {
  readonly won: Text;
  readonly lost: Text;
  /** Dans un lieu à étapes. */
  readonly site: Text;
  /** Quand c'est lui, le Maître de la Ligue. */
  readonly champion?: { readonly intro: Text; readonly won: Text };
}

/** Un autre rival de la région (Bianca, N) : ses combats portent sa classe. */
export interface OtherRival<Text extends string> extends RegionRival<Text> {
  /** Comme `RegionStory.rivalStarters` ; sans lui, son équipe est la même pour tous les joueurs. */
  readonly starters?: Readonly<Record<string, readonly string[]>>;
}

/** Ce que vendent les Boutiques. */
export interface RegionShops {
  readonly everywhere: readonly AdventureItemId[];
  /** En plus, dans ces villes. */
  readonly inTown: Readonly<Record<string, readonly AdventureItemId[]>>;
}

/** Ce que demande une étape de la trame : un badge, un objet clé, un drapeau ou un combat du rival. */
export type QuestGoal =
  | { readonly kind: "badge"; readonly leaderId: string }
  | { readonly kind: "key"; readonly item: string }
  | { readonly kind: "flag"; readonly flag: string }
  | { readonly kind: "rival"; readonly trainerPrefix: string };

export interface QuestStep {
  readonly goal: QuestGoal;
  readonly nodeId: string;
  /**
   * La route de cette étape, quand la région en ouvre plusieurs ensemble (Paldea) : celles qui se suivent dans la
   * liste avancent chacune de leur côté, et l'étape sans route qui vient après les attend toutes.
   */
  readonly route?: string;
}

/** Les textes communs qu'une région dit à sa façon : les épreuves d'Alola, la Ligue de Galar, les dominants de Paldea. */
export type RegionWording =
  | "menu.gym"
  | "gym.trainer"
  | "badge.got"
  | "panel.badgeCase"
  | "adventure.saveSummary"
  | "trial.next"
  | "trial.totem"
  | "league.lost";

/** Les Pokémon que Red monte sur la carte du monde, quand une région en prête un. */
export type MountSpecies = "tauros" | "koraidon";

export interface RegionStory<Text extends string> {
  /** Ce qui remplace un texte commun dans cette région. */
  readonly wording?: Partial<Readonly<Record<RegionWording, Text>>>;
  /** La ville de départ : la maison du joueur, sans Centre ni Boutique. */
  readonly home: string;
  /** Le badge qui autorise Vol dans les jeux de la région : le joueur y reçoit son Permis de Vol (`decision-1403`). */
  readonly flight: StoryCondition;
  readonly intro: StoryIntro<Text>;
  /**
   * Début de l'id du dresseur dont le combat sert de tutoriel : bulles d'aide, attaques réduites, IA simple.
   * C'est le premier combat que le joueur ne peut pas éviter.
   */
  readonly tutorialTrainer: string;
  readonly starters: readonly string[];
  /** Qui donne les starters qu'on n'a pas choisis, et où, quand le Pokédex avance (decision-1387). */
  readonly professor: { readonly by: StoryPerson<Text>; readonly nodeId: string };
  /** Le starter du joueur → celui du rival, avec ses évolutions. */
  readonly rivalStarters: Readonly<Record<string, readonly string[]>>;
  /** Les champions dans l'ordre du jeu, avec leur badge ; ceux d'une même Arène donnent le même (`leaderAgainst`). */
  readonly badgeOfLeader: Readonly<Record<string, string>>;
  /** Le starter du joueur → le champion qu'il affronte, dans une Arène qui en a plusieurs. */
  readonly leaderAgainst?: Readonly<Record<string, string>>;
  /** Posé quand la Ligue de la région est gagnée. */
  readonly championFlag: string;
  /** Ce qu'on dit au nouveau Maître, juste avant le Hall d'Honneur. */
  readonly congratulations: readonly SpokenLine<Text>[];
  readonly rival: RegionRival<Text>;
  /** Classe de dresseur → les rivaux en plus du premier. */
  readonly otherRivals?: Readonly<Record<string, OtherRival<Text>>>;
  readonly visits: readonly StoryVisit<Text>[];
  readonly shops: RegionShops;
  /** Le moment où une région sans bicyclette prête une monture terrestre (Alola, Paldea). */
  readonly mount?: { readonly species: MountSpecies; readonly when: StoryCondition };
  readonly rivalStages: readonly RivalStage<Text>[];
  /** Ce qui ferme l'Arène d'une ville, ou la grande épreuve d'un lieu. */
  readonly gymLocks: Readonly<Record<string, StoryLock<Text>>>;
  readonly sites: readonly StorySite<Text>[];
  readonly legends: readonly Legend[];
  readonly gifts: readonly Gift<Text>[];
  /** Les dresseurs des routes n'arrêtent personne : ils se battent si le joueur les défie, comme à Paldea. */
  readonly trainersOnRequest?: true;
  /** Étapes dont les dresseurs ne défient le joueur qu'une fois la condition remplie. */
  readonly trainersWaitFor?: Readonly<Record<string, StoryCondition>>;
  /** Étapes sans aucun sauvage tant que la condition n'est pas remplie. */
  readonly wildsWaitFor?: Readonly<Record<string, StoryCondition>>;
  readonly edgeLocks: readonly EdgeLock<Text>[];
  /** Les étapes de la trame dans l'ordre du jeu ; la première pas faite porte le « ! ». */
  readonly questSteps: readonly QuestStep[];
  /** Les lieux en cul-de-sac : personne ne les traverse, on n'y voit aucun sauvage de loin. */
  readonly placesWithoutSighting: readonly string[];
}

/** Les badges de la région, une fois chacun, dans l'ordre du jeu. */
export const badgesOf = ({
  badgeOfLeader,
}: Pick<RegionStory<string>, "badgeOfLeader">): readonly string[] => [
  ...new Set(Object.values(badgeOfLeader)),
];

/** Ce dresseur se bat-il contre un joueur qui a pris ce starter ? Seuls les rivaux et certains champions choisissent. */
export function facesStarter(
  { rivalStarters, otherRivals, leaderAgainst = {} }: RegionStory<string>,
  { id, kind, classId, team }: AdventureTrainer,
  starter: string | null,
): boolean {
  if (kind === "gym-leader") {
    return !Object.values(leaderAgainst).includes(id) || leaderAgainst[starter ?? ""] === id;
  }
  if (kind !== "rival" && kind !== "champion") {
    return true;
  }
  const other = otherRivals?.[classId];
  if (other !== undefined && other.starters === undefined) {
    return true;
  }
  const own = (other?.starters ?? rivalStarters)[starter ?? ""] ?? [];
  return team.some((member) => own.includes(member.species));
}

/** Le drapeau d'un légendaire rencontré. */
export const legendFlag = (species: string): string => `legend:${species}`;

/** Le drapeau de ce légendaire-ci, posé dès que le combat commence. */
export const flagOfLegend = ({ species, flag }: Legend): string => flag ?? legendFlag(species);

/** Posé à la capture : le Pokédex ne dit pas de quelle région vient une espèce. */
export const capturedFlag = (legendFlag: string): string => `${legendFlag}:captured`;

export const badgeStep = (leaderId: string, nodeId: string): QuestStep => ({
  goal: { kind: "badge", leaderId },
  nodeId,
});

export const keyStep = (item: string, nodeId: string): QuestStep => ({
  goal: { kind: "key", item },
  nodeId,
});

export const flagStep = (flag: string, nodeId: string): QuestStep => ({
  goal: { kind: "flag", flag },
  nodeId,
});

export const rivalStep = (trainerPrefix: string, nodeId: string): QuestStep => ({
  goal: { kind: "rival", trainerPrefix },
  nodeId,
});

/** Ces étapes, sur une route qui avance de son côté (`QuestStep.route`). */
export const onRoute = (route: string, ...steps: readonly QuestStep[]): QuestStep[] =>
  steps.map((step) => ({ ...step, route }));

/**
 * Les étapes que le joueur peut faire maintenant, dans l'ordre de la liste : la première pas faite, ou la première
 * pas faite de chaque route quand plusieurs sont ouvertes ensemble.
 */
export function openQuestSteps(
  steps: readonly QuestStep[],
  isDone: (goal: QuestGoal) => boolean,
): QuestStep[] {
  const open: QuestStep[] = [];
  for (const step of steps) {
    if (step.route === undefined && open.length > 0) {
      break;
    }
    if (open.some(({ route }) => route === step.route) || isDone(step.goal)) {
      continue;
    }
    open.push(step);
    if (step.route === undefined) {
      break;
    }
  }
  return open;
}

/** L'objet clé que chaque professeur donne une fois pour toutes : un Maître venu d'ailleurs garde le sien. */
export const POKEDEX = "pokedex";

/** L'objet clé qui permet de méga-évoluer, dans toutes les régions (plan 334). */
export const MEGA_RING = "mega-ring";

const STEVEN = {
  portrait: TRAINER_CHARACTERS.steven.portrait,
  name: "person.steven",
} as const satisfies StoryPerson<string>;

/**
 * Pierre Rochard apporte le Méga-Anneau à qui a fini assez de régions sans l'avoir reçu à Kalos (decision-1360) :
 * dans Rubis Oméga et Saphir Alpha, c'est lui qui remet le Méga-Bracelet.
 */
export const MEGA_RING_SCENE = {
  before: [
    { by: STEVEN, text: "megaRing.steven.hello" },
    { by: STEVEN, text: "megaRing.steven.gift" },
  ],
  gives: { keyItems: [MEGA_RING] },
  after: [
    { text: "megaRing.got", obtained: true },
    { by: STEVEN, text: "megaRing.steven.stones" },
  ],
} as const satisfies Pick<StoryVisit<string>, "before" | "gives" | "after">;

/** L'objet clé qui fait rouler Red sur la carte, dans toutes les régions (plan 336). */
export const BICYCLE = "bicycle";

/** Ce qu'on dit à qui reçoit la Bicyclette. */
export const BICYCLE_LINES = [
  { text: "ride.got", obtained: true },
  { text: "ride.howTo" },
] as const;

/** Le magasin de vélos d'une ville ; il n'a plus rien à offrir à qui roule déjà. */
export const bikeShop = <const Text extends string>({
  id,
  nodeId,
  text,
  needs,
}: {
  readonly id: string;
  readonly nodeId: string;
  /** Pourquoi le patron la donne. */
  readonly text: Text;
  readonly needs?: StoryCondition;
}) =>
  ({
    id,
    nodeId,
    label: "menu.bikeShop",
    ...(needs === undefined ? {} : { needs }),
    before: [{ text }],
    gives: { keyItems: [BICYCLE] },
    after: BICYCLE_LINES,
  }) as const;

/** Le professeur remet le Pokédex ; à qui l'a déjà, `owned` et pas de jingle. */
export const pokedexLines = <const Text extends string>(
  by: StoryPerson<Text>,
  text: Text,
  owned: Text,
) =>
  [
    { by, text, ifOwned: { item: POKEDEX, text: owned } },
    { text: "pokedex.got", obtained: true, ifOwned: { item: POKEDEX } },
  ] as const;

/** Tous les badges d'une région à huit Arènes : ce que demandent sa Ligue et la route qui y mène. */
export const BADGE_COUNT_FOR_LEAGUE = 8;

/** La Ligue d'une région : le même lieu à étapes partout, ses membres et son garde mis à part. */
export const leagueSite = <const Text extends string>({
  id,
  nodeId,
  flag,
  reason,
  badgeCount = BADGE_COUNT_FOR_LEAGUE,
}: {
  readonly id: string;
  readonly nodeId: string;
  /** Le `championFlag` de la région. */
  readonly flag: string;
  readonly reason: Text;
  readonly badgeCount?: number;
}) =>
  ({
    id,
    nodeId,
    label: "site.elite-four",
    restartsOnDefeat: true,
    lock: { needs: { badgeCount }, reason },
    reward: { flag, text: "reward.hallOfFame" },
  }) as const;
