import {
  type AdventureBattleState,
  type AdventureItemId,
  type AiProfile,
  type BattleState,
  Category,
  countsForSide,
  EASY_PROFILE,
  type HeldItemId,
  levelForExperience,
  MAX_KNOWN_MOVES,
  MAX_LEVEL,
  movesLearnedBetween,
  movesLearnedOnEvolving,
  type Nature,
  PlayerController,
  PlayerId,
  type PokemonGender,
  profileForDifficulty,
  resolveAiDifficulty,
  type TeamSelection,
  type WorldMapNode,
} from "@pokemon-tactic/core";
import {
  type AdventureTrainer,
  type AdventureTrainerMember,
  adventureSpecies,
  itemEvolutionOf,
  levelEvolutionOf,
  loadData,
  type StoryChallenge,
  TRAINER_CHARACTERS,
  TRAINER_DEFINITION_PREFIX,
  TRAINER_PORTRAIT_PREFIX,
  trainerCharacterFor,
} from "@pokemon-tactic/data";
import type { CombatSetup } from "../../app/screens";
import { combatInstanceIds } from "../../babylon/placement-flow";
import { mapUrlFromId } from "../../maps/map-identity";
import type { AbandonLabels } from "../../ui/dom/combat-menu";
import { awayFromStory, rivalLeaves, roamingLegendLeaves } from "../story/map-characters";
import { ALL_REGIONS, badgeOfLeader, findTrainer, regionOf } from "../story/regions";
import type { StoryKey } from "../story/story-text";
import {
  challengeById,
  challengeTrainers,
  pendingRival,
  rematchLevel,
  rivalFacedFlag,
  siteLineup,
  siteOfTrainer,
} from "../story/storyline";
import { battleNames } from "../story/trainer-groups";
import { trainerName } from "../story/trainer-text";
import { recordWildSighting } from "../story/wild-sightings";
import {
  type AdventureSave,
  addPendingMove,
  createOwnedPokemon,
  isPlayableMove,
  maxHpOf,
  type OwnedPokemon,
  randomNature,
  receivePokemon,
  registerCaught,
  registerSeen,
  startingMoves,
  trainerMoves,
} from "./adventure-save";
import { setFlag, updateAdventure } from "./adventure-store";
import {
  catchUpFactor,
  experienceAfter,
  experienceCatchingUp,
  experienceFor,
  risenFoe,
  teamLevel,
} from "./balance";
import { battleMapFor } from "./battle-map";
import { deployedTeam } from "./deployment";
import { carriedMegaStones } from "./mega-stones";
import { mayDisobey, obedienceCap } from "./obedience";

export interface WildFoe {
  species: string;
  level: number;
}

export type AdventureEncounter =
  /**
   * `onceFlag` : la rencontre n'a lieu qu'une fois ; posé quand le combat commence (`beginEncounter`).
   * `sighted` : le groupe visible sur l'étape (plan 310), pas un sauvage cherché.
   * `roaming` : le légendaire en balade que Red vient de coincer (plan 339).
   */
  | {
      kind: "wild";
      nodeId: string;
      foes: WildFoe[];
      onceFlag?: string;
      sighted?: boolean;
      roaming?: boolean;
    }
  /**
   * Un dresseur, ou plusieurs du même lieu alliés dans un seul camp (plan 313).
   * `rematch` : la revanche d'après la Ligue, leurs équipes relevées de niveau. `challengeId` : le défi
   * qui les réunit (plan 338), et qui compose leurs équipes.
   * `wanderingLevel` : croisé en balade (plan 337), l'équipe de son dernier combat montée jusqu'à ce niveau.
   */
  | {
      kind: "trainer";
      nodeId: string;
      trainerIds: readonly string[];
      rematch?: boolean;
      challengeId?: string;
      wanderingLevel?: number;
    };

/** Ce que l'Aventure fait voyager jusqu'au combat (`CombatSetup.adventure`, plan 255). */
export interface AdventureCombatContext {
  encounter: AdventureEncounter;
  battle: AdventureBattleState;
  levels: Record<string, number>;
  moves: Record<string, string[]>;
  natures: Record<string, Nature>;
  /** Des Pokémon du joueur seulement : ceux d'en face tirent le leur au combat. */
  genders: Record<string, PokemonGender>;
  /** Les Méga-Gemmes : seul objet tenu de l'Aventure (plan 334). */
  heldItems: Record<string, HeldItemId>;
  currentHp: Record<string, number>;
  trainerIds: string[];
  trainerNames: Record<string, string>;
  catchRates: Record<string, number>;
  /** Hausses de stats au début du combat : l'aura d'un Pokémon Dominant. */
  statStages: Record<string, NonNullable<AdventureTrainer["boosts"]>>;
  /** Id d'instance → `uid` du Pokémon du joueur. */
  playerUids: Record<string, string>;
  /**
   * Id d'instance d'un dresseur engagé → son portrait. Le sprite ne suffit pas : Koga emprunte celui du
   * gamin, et deux alliés d'un combat groupé peuvent partager le même.
   */
  trainerPortraits: Record<string, string>;
  /** Combat du tutoriel : attaques réduites, IA qui frappe, bulles d'aide. */
  tutorial: boolean;
}

interface CapturedPokemon {
  species: string;
  level: number;
  currentHp: number;
  moveIds: string[];
  nature: Nature;
  gender: PokemonGender;
}

/** Le résultat d'un combat, lu à sa fin (plan 255). */
export interface AdventureBattleOutcome {
  encounter: AdventureEncounter;
  won: boolean;
  /** Le joueur a quitté un combat sauvage avant la fin : ni victoire ni défaite. */
  fled: boolean;
  /** Le joueur a quitté avant la fin (contre un dresseur : une défaite ordinaire, même face au rival). */
  quit: boolean;
  /** PV de fin des Pokémon du joueur, par `uid`. */
  playerHp: Record<string, number>;
  defeated: WildFoe[];
  captured: CapturedPokemon[];
  bag: Partial<Record<AdventureItemId, number>>;
}

const PLAYER_SPRITE = "red";
/** Sprites de dresseurs empaquetés (`sprites-trainer-<id>.bin`) ; un absent retombe sur `gamin`. */
const PACKED_TRAINER_SPRITES: ReadonlySet<string> = new Set([
  "red",
  "pierre",
  "ondine",
  "major-bob",
  "erika",
  "jeannine",
  "morgane",
  "fillette",
  "gamin",
  "blue",
  "sbire-rocket",
  "scout",
  "montagnard",
  "campeur",
]);

function spriteId(sprite: string): string {
  return `${TRAINER_DEFINITION_PREFIX}${PACKED_TRAINER_SPRITES.has(sprite) ? sprite : "gamin"}`;
}

/** Le sprite de ce dresseur, sur la grille comme sur la carte. */
export function trainerSpriteId({ classId, id }: AdventureTrainer): string {
  return spriteId(trainerCharacterFor(classId, id).sprite);
}

const portraitId = (portrait: string): string => `${TRAINER_PORTRAIT_PREFIX}${portrait}`;

function trainerById(trainerId: string): AdventureTrainer {
  const trainer = findTrainer(trainerId);
  if (trainer === undefined) {
    throw new Error(`Unknown trainer: ${trainerId}`);
  }
  return trainer;
}

/** Le défi que cette rencontre joue, ou `undefined`. */
export function encounterChallenge(
  encounter: AdventureEncounter,
): StoryChallenge<StoryKey> | undefined {
  return encounter.kind === "trainer" && encounter.challengeId !== undefined
    ? challengeById(encounter.challengeId)
    : undefined;
}

/** Les dresseurs d'une rencontre, dans l'ordre où ils se présentent ; vide contre des sauvages. */
export function encounterTrainers(encounter: AdventureEncounter): AdventureTrainer[] {
  if (encounter.kind === "wild") {
    return [];
  }
  const challenge = encounterChallenge(encounter);
  if (challenge !== undefined) {
    return challengeTrainers(challenge);
  }
  const { trainerIds, wanderingLevel } = encounter;
  const trainers = trainerIds.map(trainerById);
  return wanderingLevel === undefined
    ? trainers
    : trainers.map((trainer) => awayFromStory(trainer, wanderingLevel));
}

/** Les Pokémon de ces dresseurs, au niveau où ils se battent. */
function trainerFoes(
  save: AdventureSave,
  trainers: readonly AdventureTrainer[],
  rematch: boolean,
): AdventureTrainerMember[] {
  return trainers.flatMap(({ team }) =>
    team.map((member) => ({
      ...member,
      ...risenFoe(save, {
        species: member.species,
        level: rematch ? rematchLevel(member.level) : member.level,
      }),
    })),
  );
}

/** Le combat qui sert de tutoriel : le premier que la région impose, dans la première région jouée. */
export function isTutorialTrainer(trainer: AdventureTrainer | undefined): boolean {
  return ALL_REGIONS.some(({ story }) => trainer?.id.startsWith(story.tutorialTrainer) === true);
}

/** Le combat contre le rival qui finit l'intro de la région (celui du labo de Kanto). */
export function isIntroBattle(save: AdventureSave, trainer: AdventureTrainer | undefined): boolean {
  const { intro, tutorialTrainer } = regionOf(save).story;
  return intro.battle !== undefined && trainer?.id.startsWith(tutorialTrainer) === true;
}

/**
 * L'IA du tutoriel frappe : sans poids sur les stats ni hasard, Rugissement ne passe jamais
 * devant Charge, et le combat tient en quelques échanges.
 */
const TUTORIAL_AI_PROFILE: AiProfile = {
  ...EASY_PROFILE,
  randomWeight: 0,
  topN: 1,
  scoringWeights: { ...EASY_PROFILE.scoringWeights, statChanges: 0 },
};

/** L'IA de l'adversaire : celle du tutoriel, sinon le niveau par défaut du jeu. */
export function foeAiProfile(context: AdventureCombatContext): AiProfile {
  return context.tutorial
    ? TUTORIAL_AI_PROFILE
    : profileForDifficulty(resolveAiDifficulty(undefined));
}

/** Une attaque de dégâts et une de statut, dans l'ordre connu : le tutoriel reste court. */
function tutorialMoves(moveIds: readonly string[]): string[] {
  const categories = new Map(loadData().moves.map((move) => [move.id, move.category]));
  const damage = moveIds.find((id) => categories.get(id) !== Category.Status);
  const status = moveIds.find((id) => categories.get(id) === Category.Status);
  return moveIds.filter((id) => id === damage || id === status);
}

/** La musique d'un combat d'Aventure : champion, rival, sinon le thème des dresseurs de la région. */
function combatMusicFor(save: AdventureSave, trainer: AdventureTrainer | undefined): string {
  const { music } = regionOf(save);
  if (trainer === undefined || (trainer.kind === "trial" && trainer.boosts === undefined)) {
    return "bw-wild";
  }
  if (trainer.kind === "gym-leader" || trainer.kind === "elite-four") {
    return music.leader;
  }
  // Le Maître de la Ligue, c'est Blue : il garde son thème.
  if (trainer.kind === "rival" || trainer.kind === "champion") {
    return "bw2-rival";
  }
  return music.trainer;
}

export function buildAdventureCombat(
  save: AdventureSave,
  encounter: AdventureEncounter,
  node: WorldMapNode,
  random: () => number = Math.random,
): { mapUrl: string; setup: CombatSetup } {
  const wild = encounter.kind === "wild";
  const trainers = encounterTrainers(encounter);
  // Champions, rival, Conseil et Maître se battent seuls : le premier dresseur donne le ton du combat.
  const [lead] = trainers;
  const foes: readonly AdventureTrainerMember[] =
    encounter.kind === "wild"
      ? encounter.foes
      : trainerFoes(save, trainers, encounter.rematch === true);
  const deployed = deployedTeam(save, foes.length, wild);
  const tutorial = isTutorialTrainer(lead) && save.leftRegions === undefined;
  const movesFor = (moveIds: readonly string[]): string[] =>
    tutorial ? tutorialMoves(moveIds) : [...moveIds];

  const playerDefinitions = [
    ...deployed.map((pokemon) => pokemon.species),
    spriteId(PLAYER_SPRITE),
  ];
  // Une épreuve oppose des Pokémon sans dresseur : personne derrière eux sur la grille.
  const humans = trainers.filter((trainer) => trainer.kind !== "trial");
  const characterOf = (trainer: AdventureTrainer) =>
    trainerCharacterFor(trainer.classId, trainer.id);
  const foeDefinitions = [
    ...foes.map((foe) => foe.species),
    ...humans.map((trainer) => spriteId(characterOf(trainer).sprite)),
  ];
  const playerIds = combatInstanceIds(0, playerDefinitions);
  const foeIds = combatInstanceIds(1, foeDefinitions);

  const context: AdventureCombatContext = {
    encounter,
    battle: {
      bags: { [PlayerId.Player1]: { ...save.bag } },
      wildPlayerIds: wild ? [PlayerId.Player2] : [],
      trainerKoCountdown: {},
      capturedIds: [],
      healedIds: [],
    },
    levels: {},
    moves: {},
    natures: {},
    genders: {},
    heldItems: {},
    currentHp: {},
    trainerIds: [],
    trainerNames: {},
    catchRates: {},
    statStages: {},
    playerUids: {},
    trainerPortraits: {},
    tutorial,
  };

  const obedienceCaps: Record<string, number> = {};
  const megaStones = carriedMegaStones(save);
  deployed.forEach((pokemon, index) => {
    const id = playerIds[index];
    if (id === undefined) {
      return;
    }
    context.levels[id] = pokemon.level;
    context.moves[id] = movesFor(pokemon.moveIds);
    context.natures[id] = pokemon.nature;
    context.genders[id] = pokemon.gender;
    context.currentHp[id] = pokemon.currentHp;
    context.playerUids[id] = pokemon.uid;
    const stone = megaStones.get(pokemon.uid);
    if (stone !== undefined) {
      context.heldItems[id] = stone;
    }
    if (mayDisobey(save, pokemon)) {
      obedienceCaps[id] = obedienceCap(save);
    }
  });
  if (Object.keys(obedienceCaps).length > 0) {
    context.battle.obedienceCaps = obedienceCaps;
  }
  const playerTrainerId = playerIds.at(-1);
  const highestPlayerLevel = Math.max(1, ...deployed.map((pokemon) => pokemon.level));
  if (playerTrainerId !== undefined) {
    context.trainerIds.push(playerTrainerId);
    context.trainerNames[playerTrainerId] = save.playerName;
    context.trainerPortraits[playerTrainerId] = portraitId(TRAINER_CHARACTERS.player.portrait);
    context.levels[playerTrainerId] = highestPlayerLevel;
  }

  foes.forEach((foe, index) => {
    const id = foeIds[index];
    if (id === undefined) {
      return;
    }
    const species = adventureSpecies(foe.species);
    context.levels[id] = foe.level;
    context.moves[id] = movesFor((wild ? startingMoves : trainerMoves)(foe.species, foe.level));
    context.natures[id] = randomNature(random);
    if (foe.megaStone !== undefined) {
      context.heldItems[id] = foe.megaStone;
    }
    if (wild) {
      context.catchRates[id] = species.catchRate;
    }
  });
  const [totemId] = foeIds;
  if (lead?.boosts !== undefined && totemId !== undefined) {
    context.statStages[totemId] = lead.boosts;
  }
  const names = battleNames(humans);
  humans.forEach((trainer, index) => {
    const id = foeIds[foes.length + index];
    if (id === undefined) {
      return;
    }
    context.trainerIds.push(id);
    context.trainerNames[id] = names[index] ?? trainerName(trainer);
    context.trainerPortraits[id] = portraitId(characterOf(trainer).portrait);
    context.levels[id] = Math.max(1, ...foes.map((foe) => foe.level));
  });
  if (lead !== undefined) {
    // Sacs adverses finis : 2 Potions pour les champions, le Conseil, le Maître et le rival hors du
    // labo de Kanto, rien ailleurs.
    const armed =
      MAJOR_TRAINER_KINDS.has(lead.kind) || (lead.kind === "rival" && !isTutorialTrainer(lead));
    if (armed) {
      context.battle.bags[PlayerId.Player2] = { potion: 2 };
    }
  }

  const teams: TeamSelection[] = [
    {
      playerId: PlayerId.Player1,
      pokemonDefinitionIds: playerDefinitions,
      controller: PlayerController.Human,
    },
    {
      playerId: PlayerId.Player2,
      pokemonDefinitionIds: foeDefinitions,
      controller: PlayerController.Ai,
    },
  ];
  const mapUrl = mapUrlFromId(battleMapFor(regionOf(save).battleSceneries, node)) ?? "";
  return {
    mapUrl,
    setup: {
      teams,
      formatKey: "2v6",
      autoPlacement: false,
      damagePreview: true,
      musicId: combatMusicFor(save, lead),
      adventure: context,
    },
  };
}

const MAJOR_TRAINER_KINDS: ReadonlySet<string> = new Set(["gym-leader", "elite-four", "champion"]);

/**
 * Le thème de la victoire du joueur (plan 258) : celui des champions contre un champion, un membre du
 * Conseil ou le Maître.
 */
export function victoryMusicOf(context: AdventureCombatContext): string {
  const major = encounterTrainers(context.encounter).some((trainer) =>
    MAJOR_TRAINER_KINDS.has(trainer.kind),
  );
  return major ? "bw-victory-gym" : "bw-victory-trainer";
}

/** Une évolution, et ce qu'elle apprend : raconté sur la carte, après la séquence. */
export interface EvolvedLine {
  readonly kind: "evolved";
  readonly uid: string;
  readonly from: string;
  readonly to: string;
  readonly learned: readonly string[];
  /** Quatre capacités déjà connues : celles-ci attendent sa réponse. */
  readonly wantsToLearn: readonly string[];
}

/** Une ligne du bilan d'après-combat, déjà traduite par l'appelant. */
export type OutcomeLine =
  | { kind: "experience"; amount: number }
  /** En retard sur l'équipe, il a reçu `factor` fois son gain (`campaign/balance.ts`). */
  | { kind: "catchUp"; uid: string; factor: number }
  | { kind: "level"; uid: string; species: string; level: number }
  | { kind: "learned"; species: string; moveId: string }
  /** Quatre capacités déjà connues : l'après-combat demande laquelle oublier. */
  | { kind: "wantsToLearn"; uid: string; species: string; moveId: string }
  | EvolvedLine
  | { kind: "captured"; species: string; toBox: boolean }
  | { kind: "money"; amount: number }
  | { kind: "defeat"; lost: number };

/** Ce que l'écran de combat rend à la carte : un résultat déjà écrit dans la sauvegarde (plan 311). */
export interface AdventureReturn {
  readonly outcome: AdventureBattleOutcome;
  readonly lines: readonly OutcomeLine[];
}

function grow(
  save: AdventureSave,
  pokemon: OwnedPokemon,
  gained: number,
  reference: number,
  lines: OutcomeLine[],
): void {
  const species = adventureSpecies(pokemon.species);
  const before = pokemon.level;
  const maxBefore = maxHpOf(pokemon);
  const experienceBefore = pokemon.experience;
  pokemon.experience = experienceCatchingUp(
    save,
    species.growthRate,
    experienceBefore,
    gained,
    reference,
  );
  if (pokemon.experience > experienceAfter(save, species.growthRate, experienceBefore, gained)) {
    const factor = catchUpFactor(save, species.growthRate, {
      before: experienceBefore,
      after: pokemon.experience,
      gained,
    });
    lines.push({ kind: "catchUp", uid: pokemon.uid, factor });
  }
  const after = levelForExperience(species.growthRate, pokemon.experience);
  if (after <= before) {
    return;
  }
  pokemon.level = after;
  const grown = pokemon.species;
  const wantsToLearn: string[] = [];
  lines.push({ kind: "level", uid: pokemon.uid, species: pokemon.species, level: after });
  for (const moveId of movesLearnedBetween(species.learnset, before, after, isPlayableMove)) {
    if (pokemon.moveIds.includes(moveId)) {
      continue;
    }
    if (pokemon.moveIds.length >= MAX_KNOWN_MOVES) {
      wantsToLearn.push(moveId);
    } else {
      pokemon.moveIds.push(moveId);
      lines.push({ kind: "learned", species: pokemon.species, moveId });
    }
  }
  const evolutions: EvolvedLine[] = [];
  // En chaîne : Chenipan qui passe du niveau 6 au 10 devient Chrysacier puis Papilusion.
  for (
    let evolution = levelEvolutionOf(pokemon, after);
    evolution !== undefined;
    evolution = levelEvolutionOf(pokemon, after)
  ) {
    registerCaught(save, [pokemon.species, evolution.to]);
    evolutions.push(evolveInto(save, pokemon, evolution.to));
  }
  // Ce que l'évolution propose aussi se demande une seule fois, après elle, sur la carte.
  for (const moveId of wantsToLearn) {
    if (!evolutions.some((line) => line.wantsToLearn.includes(moveId))) {
      addPendingMove(save, { uid: pokemon.uid, moveId });
      lines.push({ kind: "wantsToLearn", uid: pokemon.uid, species: grown, moveId });
    }
  }
  lines.push(...evolutions);
  // Les PV gagnés à la montée s'ajoutent aux PV actuels, comme dans le canon.
  pokemon.currentHp = Math.max(1, pokemon.currentHp + maxHpOf(pokemon) - maxBefore);
}

/**
 * Change l'espèce et apprend ce que l'évolution donne ; s'il connaît déjà quatre capacités, la question
 * attend dans la sauvegarde.
 */
function evolveInto(save: AdventureSave, pokemon: OwnedPokemon, to: string): EvolvedLine {
  const from = pokemon.species;
  const learned: string[] = [];
  const wantsToLearn: string[] = [];
  pokemon.species = to;
  const offered = movesLearnedOnEvolving(
    adventureSpecies(to).learnset,
    pokemon.level,
    isPlayableMove,
  );
  for (const moveId of offered) {
    if (pokemon.moveIds.includes(moveId)) {
      continue;
    }
    if (pokemon.moveIds.length >= MAX_KNOWN_MOVES) {
      addPendingMove(save, { uid: pokemon.uid, moveId });
      wantsToLearn.push(moveId);
    } else {
      pokemon.moveIds.push(moveId);
      learned.push(moveId);
    }
  }
  return { kind: "evolved", uid: pokemon.uid, from, to, learned, wantsToLearn };
}

/**
 * Fait évoluer un Pokémon par un objet (pierre, Fil de Liaison) et dépense l'objet ; les PV gagnés
 * s'ajoutent aux PV actuels. Rend `null` si l'objet n'a pas d'effet sur lui.
 */
export function evolveWithItem(
  save: AdventureSave,
  uid: string,
  itemId: AdventureItemId,
): EvolvedLine | null {
  const pokemon = [...save.team, ...save.box].find((entry) => entry.uid === uid);
  const owned = save.bag[itemId] ?? 0;
  const evolution = pokemon === undefined ? undefined : itemEvolutionOf(pokemon, itemId);
  if (pokemon === undefined || evolution === undefined || owned <= 0) {
    return null;
  }
  const maxBefore = maxHpOf(pokemon);
  const evolved = evolveInto(save, pokemon, evolution.to);
  if (pokemon.currentHp > 0) {
    pokemon.currentHp += maxHpOf(pokemon) - maxBefore;
  }
  save.bag[itemId] = owned - 1;
  return evolved;
}

export function healTeam(save: AdventureSave): void {
  for (const pokemon of [...save.team, ...save.box]) {
    pokemon.currentHp = maxHpOf(pokemon);
  }
}

/**
 * Le combat commence, placement fini : une rencontre unique est dépensée. Pas avant, car quitter
 * pendant le placement ne compte pas (plan 308) ; pas après, car fermer la page en plein combat
 * donnerait un second essai.
 */
export function beginEncounter(encounter: AdventureEncounter): void {
  if (encounter.kind === "wild" && encounter.onceFlag !== undefined) {
    const { onceFlag } = encounter;
    updateAdventure((draft) => setFlag(draft, onceFlag));
  }
}

/**
 * Chaque dresseur battu paie sa récompense et compte pour battu ; le bilan montre la somme. `again` : déjà
 * battu, il paie encore (revanche, défi ou rencontre en balade).
 */
function collectVictory(
  save: AdventureSave,
  trainers: readonly AdventureTrainer[],
  again: boolean,
  lines: OutcomeLine[],
): void {
  let money = 0;
  for (const trainer of trainers) {
    const firstWin = !again && !save.defeatedTrainers.includes(trainer.id);
    if (firstWin) {
      save.defeatedTrainers.push(trainer.id);
    }
    if (firstWin || again) {
      money += trainer.reward;
    }
    // Le badge s'écrit avec la victoire : un bilan interrompu ne doit pas fermer la Route 3.
    const badge = badgeOfLeader(trainer.id);
    if (badge !== undefined && !save.badges.includes(badge)) {
      save.badges.push(badge);
    }
  }
  if (money > 0) {
    save.money += money;
    lines.push({ kind: "money", amount: money });
  }
}

/** Applique le résultat d'un combat à la sauvegarde ; rend le bilan à afficher. */
export function applyAdventureOutcome(
  save: AdventureSave,
  outcome: AdventureBattleOutcome,
): OutcomeLine[] {
  const lines: OutcomeLine[] = [];
  const trainers = encounterTrainers(outcome.encounter);
  const [lead] = trainers;
  const challenge = encounterChallenge(outcome.encounter);
  registerSeen(
    save,
    outcome.encounter.kind === "wild"
      ? outcome.encounter.foes.map((foe) => foe.species)
      : trainerFoes(save, trainers, outcome.encounter.rematch === true).map((foe) => foe.species),
  );
  recordWildSighting(save, outcome);
  if (outcome.encounter.kind === "wild" && outcome.encounter.roaming === true) {
    roamingLegendLeaves(save, outcome.won);
  }
  for (const pokemon of save.team) {
    const hp = outcome.playerHp[pokemon.uid];
    if (hp !== undefined) {
      pokemon.currentHp = Math.max(0, hp);
    }
  }
  save.bag = { ...outcome.bag };

  const fromTrainer = lead !== undefined && lead.kind !== "trial";
  // Une capture rapporte l'XP d'un K.O. (relecture game-designer du plan 255) ; distribuée avant
  // d'ajouter les capturés, qui ne gagnent pas l'XP de leur propre capture.
  const beaten = [...outcome.defeated, ...outcome.captured];
  if (beaten.length > 0) {
    const gains = save.team
      .filter((pokemon) => pokemon.currentHp > 0)
      .map((pokemon) => ({
        pokemon,
        gained: experienceFor(save, beaten, fromTrainer, pokemon.level),
      }));
    // Une équipe à terre ou toute au niveau maximal n'en reçoit pas : rien à annoncer. Si l'écart de
    // niveau compte, chacun reçoit sa part : le bilan annonce la plus grande.
    const growing = gains.filter(({ pokemon }) => pokemon.level < MAX_LEVEL);
    if (growing.length > 0) {
      lines.push({ kind: "experience", amount: Math.max(...growing.map(({ gained }) => gained)) });
    }
    const reference = teamLevel(save.team);
    for (const { pokemon, gained } of gains) {
      grow(save, pokemon, gained, reference, lines);
    }
  }

  for (const captured of outcome.captured) {
    const owned = createOwnedPokemon(save, captured.species, captured.level);
    owned.currentHp = Math.max(1, captured.currentHp);
    owned.moveIds = [...captured.moveIds];
    owned.nature = captured.nature;
    owned.gender = captured.gender;
    lines.push({ kind: "captured", species: captured.species, toBox: receivePokemon(save, owned) });
  }

  if (outcome.fled) {
    return lines;
  }
  const introBattle = trainers.some((trainer) => isIntroBattle(save, trainer));
  if (introBattle) {
    setFlag(save, regionOf(save).story.intro.doneFlag);
    healTeam(save);
  }
  const rival = trainers.find((trainer) => trainer.kind === "rival");
  const wandering =
    outcome.encounter.kind === "trainer" && outcome.encounter.wanderingLevel !== undefined;
  if (rival !== undefined || lead?.kind === "champion") {
    rivalLeaves(save);
  }
  // Perdre un défi, ou contre un rival en balade, ne rejoue pas la Ligue que ces dresseurs gardent.
  const site =
    lead === undefined || challenge !== undefined || wandering ? undefined : siteOfTrainer(lead.id);
  const restarts = site?.restartsOnDefeat === true;
  if (outcome.won) {
    if (outcome.encounter.kind === "trainer") {
      const { rematch = false } = outcome.encounter;
      collectVictory(save, trainers, rematch || wandering || challenge !== undefined, lines);
    }
  } else if (rival !== undefined && !restarts && (!outcome.quit || introBattle)) {
    // Perdre contre le rival fait avancer la trame, comme dans le canon (relecture du plan 255), sauf en
    // tournoi : les demi-finales de Galar se gagnent.
    if (!wandering && !save.defeatedTrainers.includes(rival.id)) {
      save.defeatedTrainers.push(rival.id);
    }
    healTeam(save);
    lines.push({ kind: "defeat", lost: 0 });
  } else {
    const lost = Math.floor(save.money / 2);
    save.money -= lost;
    save.position = save.lastCenter;
    healTeam(save);
    if (site !== undefined && restarts) {
      const league = new Set(siteLineup(save, site.id).map((trainer) => trainer.id));
      save.defeatedTrainers = save.defeatedTrainers.filter((id) => !league.has(id));
    }
    lines.push({ kind: "defeat", lost });
  }
  // Un rival attend encore ici (combat abandonné, ou le second de la Route 22) : il se réveille à la
  // prochaine arrivée, sans retenir au départ un joueur qui vient de l'affronter.
  if (pendingRival(save, outcome.encounter.nodeId) !== null) {
    setFlag(save, rivalFacedFlag(outcome.encounter.nodeId));
  }
  return lines;
}

/** Le joueur a-t-il encore un Pokémon debout ? */
export function canFight(save: AdventureSave): boolean {
  return save.team.some((pokemon) => pokemon.currentHp > 0);
}

/**
 * Le résultat d'un combat d'Aventure, lu dans l'état du moteur à la sortie (plan 255). Quitter avant
 * la fin vaut fuite contre des sauvages, défaite contre un dresseur.
 */
export function readAdventureOutcome(
  state: BattleState,
  context: AdventureCombatContext,
): AdventureBattleOutcome {
  const standing = (playerId: string) =>
    [...state.pokemon.values()].some(
      (pokemon) => pokemon.playerId === playerId && countsForSide(pokemon),
    );
  const playerStanding = standing(PlayerId.Player1);
  const foesStanding = standing(PlayerId.Player2);
  const captured = state.adventure?.capturedIds ?? [];
  const fled = playerStanding && foesStanding;

  const playerHp: Record<string, number> = {};
  for (const [instanceId, uid] of Object.entries(context.playerUids)) {
    const instance = state.pokemon.get(instanceId);
    if (instance !== undefined) {
      playerHp[uid] = instance.currentHp;
    }
  }
  const defeated: WildFoe[] = [];
  const capturedMons: CapturedPokemon[] = [];
  for (const instance of state.pokemon.values()) {
    if (instance.playerId !== PlayerId.Player2 || instance.isTrainer === true) {
      continue;
    }
    if (captured.includes(instance.id)) {
      capturedMons.push({
        species: instance.definitionId,
        level: instance.level,
        currentHp: Math.ceil(instance.maxHp / 2),
        moveIds: [...instance.moveIds],
        nature: instance.nature,
        gender: instance.gender,
      });
    } else if (instance.currentHp <= 0) {
      defeated.push({ species: instance.definitionId, level: instance.level });
    }
  }
  return {
    encounter: context.encounter,
    won: playerStanding && !foesStanding,
    fled: fled && context.encounter.kind === "wild",
    quit: fled,
    playerHp,
    defeated,
    captured: capturedMons,
    bag: { ...(state.adventure?.bags[PlayerId.Player1] ?? {}) },
  };
}

/** Ce que le menu de combat propose pour quitter avant la fin, selon ce que cela coûte (`readAdventureOutcome`). */
export function abandonLabels({ kind }: AdventureEncounter): AbandonLabels {
  return kind === "wild"
    ? { entry: "combatMenu.flee", confirm: "combatMenu.confirmFlee" }
    : { entry: "combatMenu.abandon", confirm: "combatMenu.confirmDefeat" };
}
