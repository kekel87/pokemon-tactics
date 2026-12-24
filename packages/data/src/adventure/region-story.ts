import type { AdventureItemId } from "@pokemon-tactic/core";

/**
 * La trame d'une région en données (plan 322) : le moteur (`packages/app/src/adventure/story/storyline.ts`)
 * est le même pour toutes. `Text` : la clé des textes affichés (`StoryKey` côté app).
 */

/** Ce qu'il faut avoir : tout ce qui est écrit doit être rempli. */
export interface StoryCondition {
  readonly badge?: string;
  /** Nombre de badges de la région. */
  readonly badgeCount?: number;
  readonly keyItem?: string;
  readonly flag?: string;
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
  /** Ce qui ferme le lieu ; sans lui, il est ouvert. */
  readonly lock?: StoryLock<Text>;
  readonly reward: {
    readonly keyItem?: string;
    readonly flag?: string;
    /** Un objet du sac en plus (la Master Ball de Sylphe SARL). */
    readonly item?: AdventureItemId;
    readonly text: Text;
  };
}

/** Les Pokémon légendaires (plan 259) : un sauvage seul, une seule chance par lieu. */
export interface Legend {
  readonly species: string;
  readonly level: number;
  readonly nodeId: string;
  /** Ce qu'il faut pour que la rencontre ait lieu ; sans lui, elle attend dès le début. */
  readonly needs?: StoryCondition;
}

/** Un Pokémon donné (plan 259) : une seule fois, au choix quand il y en a plusieurs. */
export interface Gift<Text extends string> {
  readonly id: string;
  readonly nodeId: string;
  readonly label: Text;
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

/** La première course de la trame : un objet reçu à un endroit, remis à un autre. */
export interface StoryErrand {
  readonly receive: { readonly nodeId: string; readonly flag: string };
  readonly deliver: { readonly nodeId: string; readonly flag: string };
}

/** Ce que demande une étape de la trame : un badge, un objet clé ou un drapeau. */
export type QuestGoal =
  | { readonly kind: "badge"; readonly leaderId: string }
  | { readonly kind: "key"; readonly item: string }
  | { readonly kind: "flag"; readonly flag: string };

export interface QuestStep {
  readonly goal: QuestGoal;
  readonly nodeId: string;
}

export interface RegionStory<Text extends string> {
  readonly starters: readonly string[];
  /** Le starter du joueur → celui du rival, avec ses évolutions. */
  readonly rivalStarters: Readonly<Record<string, readonly string[]>>;
  /** Les champions dans l'ordre du jeu, avec leur badge. */
  readonly badgeOfLeader: Readonly<Record<string, string>>;
  /** Posé quand la Ligue de la région est gagnée. */
  readonly championFlag: string;
  readonly errand: StoryErrand;
  readonly rivalStages: readonly RivalStage<Text>[];
  /** Ce qui ferme l'Arène d'une ville. */
  readonly gymLocks: Readonly<Record<string, StoryLock<Text>>>;
  readonly sites: readonly StorySite<Text>[];
  readonly legends: readonly Legend[];
  readonly gifts: readonly Gift<Text>[];
  readonly edgeLocks: readonly EdgeLock<Text>[];
  /** Les étapes de la trame dans l'ordre du jeu ; la première pas faite porte le « ! ». */
  readonly questSteps: readonly QuestStep[];
  /** Les lieux en cul-de-sac : personne ne les traverse, on n'y voit aucun sauvage de loin. */
  readonly placesWithoutSighting: readonly string[];
}

/** Le drapeau d'un légendaire rencontré. */
export const legendFlag = (species: string): string => `legend:${species}`;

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
