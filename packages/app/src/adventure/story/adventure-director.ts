import {
  ADVENTURE_ITEMS,
  type AdventureItemId,
  type WorldMapNode,
  WorldMapNodeKind,
} from "@pokemon-tactic/core";
import {
  type AdventureRegionId,
  type AdventureTrainer,
  type Gift,
  getTypeName,
  type Legend,
  legendFlag,
  loadData,
  type SpokenLine,
  type StoryChallenge,
  type StorySite,
  type StoryVisit,
} from "@pokemon-tactic/data";
import { createTypeChip } from "@pokemon-tactic/ui-dom";
import { playSceneMusic } from "../../audio/music-player";
import { getLanguage } from "../../i18n";
import { getTypeIconUrl } from "../../team/asset-paths";
import { getPortraitUrl } from "../../team/portrait-sheet";
import {
  type AdventureEncounter,
  type AdventureReturn,
  canFight,
  type EvolvedLine,
  encounterTrainers,
  evolveWithItem,
  healTeam,
  type WildFoe,
} from "../campaign/adventure-combat";
import { type AdventureSave, createOwnedPokemon, receivePokemon } from "../campaign/adventure-save";
import {
  addItem,
  hasFlag,
  requireAdventure,
  setFlag,
  updateAdventure,
} from "../campaign/adventure-store";
import { currentBalance, risenFoe } from "../campaign/balance";
import { departuresAt, hasLeft, hasTravelled, travelToRegion } from "../campaign/region-travel";
import type { ChoiceCard, DialogueBox } from "../dialogue/dialogue-box";
import type { WorldMapActionItem } from "../world-map/world-map-action-menu";
import { askPendingMoves, giveSiteReward } from "./after-battle";
import { announcedFlag, challengerAt, type MapCharacter } from "./map-characters";
import { regionalKey, regionalStory } from "./regional-text";
import { REGIONS, regionOf, rivalPerson } from "./regions";
import { receiveGain } from "./story-gain";
import {
  challengeLines,
  leaderSpeech,
  moveName,
  narrationLine,
  obtainedLine,
  pokemonName,
  portraitOf,
  rivalLine,
  spokenLine,
  visitLines,
} from "./story-lines";
import { nameList, type StoryKey, story } from "./story-text";
import {
  challengesAt,
  challengeTrainers,
  giftFlag,
  giftsAt,
  gymLineup,
  gymLock,
  hasWildPokemon,
  legendAt,
  nextGymOpponents,
  nextSiteOpponents,
  pendingRival,
  pendingTrainers,
  questGoalsAt,
  rematchTrainers,
  rivalAt,
  rivalFacedFlag,
  rollWildFoes,
  type StoryEvent,
  siteCleared,
  siteLock,
  siteMeetsGoal,
  siteOfTrainer,
  sitesAt,
  snorlaxAt,
  starterFlag,
  starterOf,
  visitDone,
  visitMeetsGoal,
  visitsAt,
} from "./storyline";
import { battleNames, trainerGroups } from "./trainer-groups";
import { isPlural, type TrainerLineKey, trainerName, trainerText } from "./trainer-text";
import { wildSightingAt } from "./wild-sightings";

/** Le jingle du soin des jeux (paquet de sons, `scripts/build-audio.ts`). */
const HEAL_JINGLE = "jingle:heal";
/** La musique d'évolution de Noir et Blanc pendant la séquence, sa fanfare sur les félicitations. */
const EVOLUTION_MUSIC = "jingle:evolution";
const EVOLUTION_FANFARE = "jingle:evolution-fanfare";
const HEAL_LINES = {
  nurse: { hello: "nurse.hello", heal: "nurse.heal" },
  mom: { hello: "mom.hello", heal: "mom.heal" },
} as const satisfies Record<string, { hello: StoryKey; heal: StoryKey }>;

const STARTER_LEVEL = 5;

function introDone(save: AdventureSave): boolean {
  return hasFlag(save, regionOf(save).story.intro.doneFlag);
}

/** Le Ronflex des routes 12 et 16, comme dans Rouge Feu. */
const SNORLAX_LEVEL = 30;

/** Le stock de la Boutique de cette ville. */
function shopItemsAt(save: AdventureSave, townId: string): readonly AdventureItemId[] {
  const { everywhere, inTown } = regionOf(save).story.shops;
  return [...everywhere, ...(inTown[townId] ?? [])];
}

/** Ce que le directeur demande à la boîte de dialogue. */
export type DirectorDialogue = Pick<
  DialogueBox,
  "say" | "sayAll" | "choose" | "chooseCard" | "ask" | "close"
>;

/** Ce que le directeur demande à l'écran de carte. */
interface DirectorHost {
  readonly dialogue: DirectorDialogue;
  /** Joue la séquence d'évolution ; rend de quoi la retirer. */
  evolve(from: string, to: string): Promise<() => void>;
  /** Lance un combat d'Aventure là où Red se tient. */
  fight(encounter: AdventureEncounter): void;
  /** Un dresseur a vu Red : le « ! » au-dessus de lui, avant sa réplique. */
  alert(): Promise<void>;
  /** Red vient de changer de région : la carte de la nouvelle s'ouvre. */
  openRegion(): void;
}

/** Les sauvages d'un groupe, chaque espèce une fois : « Roucool ×2 et Rattata ». */
function foesLabel(foes: readonly WildFoe[]): string {
  const counts = new Map<string, number>();
  for (const foe of foes) {
    counts.set(foe.species, (counts.get(foe.species) ?? 0) + 1);
  }
  return nameList(
    [...counts].map(([species, count]) =>
      count > 1 ? `${pokemonName(species)} ×${count}` : pokemonName(species),
    ),
  );
}

/** La carte d'un starter : son portrait, son nom et ses types. */
function starterCard(species: string): ChoiceCard {
  return {
    label: pokemonName(species),
    imageUrl: getPortraitUrl(species),
    detail: () => typeChips(species),
  };
}

function typeChips(species: string): HTMLElement {
  const types = document.createElement("span");
  types.className = "adv-choice-card-types";
  for (const type of loadData().pokemon.find((entry) => entry.id === species)?.types ?? []) {
    types.append(
      createTypeChip(type, getTypeName(type, getLanguage()), { iconUrl: getTypeIconUrl(type) }),
    );
  }
  return types;
}

/** L'action de lieu qui lance le combat de ce groupe : « Défier A et B ». */
export function trainersActionLabel(
  key: "menu.challenge" | "menu.rematch",
  trainers: readonly AdventureTrainer[],
): string {
  return story(key, { trainer: nameList(battleNames(trainers)) });
}

/**
 * Le metteur en scène de l'Aventure (plan 255) : intro du professeur, choix du starter, visites, rivaux,
 * Arènes, évolutions au retour d'un combat. Il parle par la boîte de dialogue et écrit la sauvegarde ;
 * la carte l'appelle à l'arrivée de Red et à la sortie d'un combat, raconté par `AfterBattle`.
 */
export class AdventureDirector {
  private running = false;

  constructor(private readonly host: DirectorHost) {}

  /** Une scène est en cours : la carte ne réagit plus aux gestes. */
  get busy(): boolean {
    return this.running;
  }

  /** Joue une scène ; une seule à la fois, la suivante est ignorée. */
  protected async scene(play: () => Promise<void>): Promise<void> {
    if (this.running) {
      return;
    }
    this.running = true;
    try {
      await play();
    } finally {
      this.running = false;
      this.host.dialogue.close();
    }
  }

  /** À l'ouverture de la carte : l'intro si elle n'est pas finie, puis les capacités sans réponse. */
  start(): void {
    const save = requireAdventure();
    if (!introDone(save)) {
      void this.scene(() => this.intro());
    } else if (save.pendingMoves.length > 0) {
      void this.scene(() => askPendingMoves(this.host.dialogue));
    }
  }

  private async intro(): Promise<void> {
    const dialogue = this.host.dialogue;
    let save = requireAdventure();
    const { intro, starters, home } = regionOf(save).story;
    // On ne quitte une région qu'en Maître de sa Ligue : pas de leçon de débutant à l'arrivée.
    const champion = hasTravelled(save);
    const sayAll = (lines: readonly SpokenLine<StoryKey>[]): Promise<void> =>
      dialogue.sayAll(lines.map((line) => spokenLine(line)));
    if (starterOf(save) === null) {
      if (champion) {
        await sayAll(intro.champion.hello);
      } else {
        await sayAll(intro.hello);
        const name = await dialogue.ask(spokenLine(intro.askName), save.playerName);
        save = updateAdventure((draft) => {
          draft.playerName = name;
        });
        await sayAll(intro.beforeChoice);
      }
      const index = await dialogue.chooseCard(spokenLine(intro.choose), starters.map(starterCard));
      const starter = starters[index] ?? starters[0] ?? "";
      let toBox = false;
      save = updateAdventure((draft) => {
        toBox = receivePokemon(draft, createOwnedPokemon(draft, starter, STARTER_LEVEL));
        setFlag(draft, starterFlag(starter));
      });
      await dialogue.say(spokenLine(intro.confirm, { pokemon: pokemonName(starter) }));
      if (toBox) {
        await dialogue.say(narrationLine("starter.toBox", { pokemon: pokemonName(starter) }));
      }
      const rivalPokemon = rivalAt(save, home)?.team.find(({ species }) =>
        starters.includes(species),
      )?.species;
      if (intro.rivalPick !== undefined && rivalPokemon !== undefined) {
        await dialogue.say(spokenLine(intro.rivalPick, { pokemon: pokemonName(rivalPokemon) }));
      }
    }
    await sayAll(champion ? intro.champion.end : intro.end);
    const rival = intro.battle === undefined ? null : rivalAt(save, home);
    if (rival === null) {
      updateAdventure((draft) => setFlag(draft, intro.doneFlag));
      return;
    }
    this.host.fight({ kind: "trainer", nodeId: home, trainerIds: [rival.id] });
  }

  /**
   * Un combat qui n'a pas pu se charger : `text` le dit, puis l'histoire reprend là où elle en était.
   * L'intro relance aussitôt son combat : elle demande d'abord, sinon un joueur sans réseau n'aurait
   * au clavier et à la manette que cette boucle, la boîte de dialogue gardant Échap et B.
   */
  resumeAfterLoadFailure(text: string, leave: () => void): void {
    let resume = true;
    void this.scene(async () => {
      if (introDone(requireAdventure())) {
        await this.host.dialogue.say({ text });
        return;
      }
      const options = [story("loadFailure.retry"), story("loadFailure.leave")];
      resume = (await this.host.dialogue.choose({ text }, options)) === 0;
    }).then(() => (resume ? this.start() : leave()));
  }

  /**
   * Le retour d'un combat déjà raconté et écrit sur l'écran de combat (plan 311) : il reste les
   * évolutions, puis l'adversaire suivant de l'Arène ou du lieu.
   */
  playReturn({ outcome, lines }: AdventureReturn): void {
    void this.scene(async () => {
      for (const line of lines) {
        if (line.kind === "evolved") {
          await this.showEvolution(line);
        }
      }
      await askPendingMoves(this.host.dialogue);
      const [trainer] = encounterTrainers(outcome.encounter);
      if (trainer !== undefined && outcome.won) {
        await this.offerNext(trainer.id, outcome.encounter.nodeId);
      }
      const site = trainer === undefined ? undefined : siteOfTrainer(trainer.id);
      if (
        trainer?.kind === "rival" ||
        (site?.reward.rivalStepsIn === true && siteCleared(requireAdventure(), site))
      ) {
        await this.rivalSteppingIn(outcome.encounter.nodeId, trainer);
      }
    });
  }

  /** « Quoi ? … évolue ! », la séquence, les félicitations, puis ce qu'il apprend. */
  private async showEvolution({ from, to, learned }: EvolvedLine): Promise<void> {
    await this.host.dialogue.say(narrationLine("outcome.evolving", { from: pokemonName(from) }));
    const stopMusic = await playSceneMusic(EVOLUTION_MUSIC);
    const close = await this.host.evolve(from, to);
    stopMusic();
    await this.host.dialogue.say({
      ...narrationLine("outcome.evolved", { from: pokemonName(from), to: pokemonName(to) }),
      jingle: EVOLUTION_FANFARE,
    });
    close();
    for (const moveId of learned) {
      const names = { pokemon: pokemonName(to), move: moveName(moveId) };
      await this.host.dialogue.say(narrationLine("outcome.learned", names));
    }
  }

  /** Une pierre ou le Fil de Liaison donnés depuis le Sac. */
  useEvolutionItem(uid: string, itemId: AdventureItemId): void {
    void this.scene(async () => {
      const evolutions: EvolvedLine[] = [];
      updateAdventure((draft) => {
        const evolved = evolveWithItem(draft, uid, itemId);
        if (evolved !== null) {
          evolutions.push(evolved);
        }
      });
      for (const evolved of evolutions) {
        await this.showEvolution(evolved);
      }
      await askPendingMoves(this.host.dialogue);
    });
  }

  /** Un élève d'Arène ou un dresseur de lieu battu : le suivant s'affronte sans repasser par la ville. */
  private async offerNext(trainerId: string, nodeId: string): Promise<void> {
    const nextInGym = gymLineup(requireAdventure(), nodeId).some((entry) => entry.id === trainerId)
      ? nextGymOpponents(requireAdventure(), nodeId)
      : [];
    if (nextInGym.length > 0) {
      if (await this.keepGoing(nextInGym)) {
        await this.gymStep(nextInGym, nodeId, true);
      }
      return;
    }
    const site = siteOfTrainer(trainerId);
    if (site === undefined) {
      return;
    }
    const nextInSite = nextSiteOpponents(requireAdventure(), site.id);
    if (nextInSite.length > 0 && (await this.keepGoing(nextInSite))) {
      await this.siteStep(site, nodeId);
    }
  }

  /** « Plus loin, un autre dresseur t'attend » : l'affronter tout de suite, ou sortir. */
  private async keepGoing(opponents: readonly AdventureTrainer[]): Promise<boolean> {
    if (opponents[0]?.kind === "trial") {
      const choice = await this.host.dialogue.choose(
        narrationLine(regionalKey(requireAdventure(), "trial.next")),
        [story("trial.continue"), story("site.leave")],
      );
      return choice === 0;
    }
    const several = opponents.length > 1 || opponents.some(isPlural);
    const choice = await this.host.dialogue.choose(
      narrationLine(several ? "site.nextGroup" : "site.next"),
      [story(several ? "site.fightGroup" : "site.fight"), story("site.leave")],
    );
    return choice === 0;
  }

  private async rivalChallenge(
    { trainer, text }: Extract<StoryEvent, { kind: "rival" }>,
    nodeId: string,
  ): Promise<void> {
    updateAdventure((draft) => {
      draft.flags = draft.flags.filter((flag) => flag !== rivalFacedFlag(nodeId));
    });
    await this.host.alert();
    await this.host.dialogue.say(rivalLine(requireAdventure(), trainer, text));
    await this.fightIfAble({ kind: "trainer", nodeId, trainerIds: [trainer.id] });
  }

  /**
   * Un rival que fait venir ce qui vient de se passer ici (une visite, le combat d'un autre rival) : il n'attend pas
   * que le joueur reparte.
   */
  private async rivalSteppingIn(nodeId: string, fought?: AdventureTrainer): Promise<void> {
    const save = requireAdventure();
    const event = save.position === nodeId ? pendingRival(save, nodeId) : null;
    if (event !== null && event.trainer.classId !== fought?.classId) {
      await this.rivalChallenge(event, nodeId);
    }
  }

  /** Joue l'évènement d'arrivée décidé par `travelEvent`. */
  play(event: StoryEvent, nodeId: string): void {
    void this.scene(async () => {
      const dialogue = this.host.dialogue;
      const save = requireAdventure();
      switch (event.kind) {
        case "lock":
          await dialogue.say(narrationLine(event.text));
          return;
        case "snorlax":
          await dialogue.say(narrationLine("snorlax.wake"));
          await this.fightIfAble({
            kind: "wild",
            nodeId,
            foes: [risenFoe(save, { species: "snorlax", level: SNORLAX_LEVEL })],
            onceFlag: event.flag,
          });
          return;
        case "rival":
          await this.rivalChallenge(event, nodeId);
          return;
        case "trainers":
          await this.challenge(event.trainers, nodeId, "trainer.spotted");
          return;
        case "character":
          if (canFight(save)) {
            await this.meet(event.character);
          }
          return;
        case "roaming":
          updateAdventure((draft) => setFlag(draft, announcedFlag(event.species)));
          await dialogue.say(
            narrationLine("legend.roams", { pokemon: pokemonName(event.species) }),
          );
          return;
        case "ambush": {
          const choice = await dialogue.choose(narrationLine("wild.appears"), [
            story("wild.fight"),
            story("wild.flee"),
          ]);
          if (choice === 0) {
            this.host.fight({ kind: "wild", nodeId, foes: event.foes });
          } else {
            await dialogue.say(narrationLine("wild.fled"));
          }
          return;
        }
        case "wild": {
          if (!canFight(save)) {
            return;
          }
          const choice = await dialogue.choose(
            narrationLine("wild.sighted", { pokemon: foesLabel(event.foes) }),
            [story("wild.fight"), story("wild.pass")],
          );
          if (choice === 0) {
            this.host.fight({ kind: "wild", nodeId, foes: event.foes, sighted: true });
          }
          return;
        }
      }
    });
  }

  /**
   * Chacun se présente à son tour, puis tous se battent ensemble (plan 313). Un chef d'équipe qui a sa
   * réplique (`leader.<id du combat>.intro`) la dit à la place de l'annonce commune.
   */
  private async challenge(
    trainers: readonly AdventureTrainer[],
    nodeId: string,
    key: TrainerLineKey,
    rematch = false,
  ): Promise<void> {
    await this.host.alert();
    const names = battleNames(trainers);
    await this.host.dialogue.sayAll(
      trainers.map((trainer, index) => {
        const name = names[index] ?? trainerName(trainer);
        return {
          portrait: portraitOf(trainer),
          name,
          text:
            leaderSpeech(trainer, "intro")?.text ??
            trainerText(index === 0 ? key : "trainer.joins", trainer, name),
        };
      }),
    );
    await this.fightIfAble({
      kind: "trainer",
      nodeId,
      trainerIds: trainers.map((trainer) => trainer.id),
      rematch,
    });
  }

  private async fightIfAble(encounter: AdventureEncounter): Promise<void> {
    if (canFight(requireAdventure())) {
      this.host.fight(encounter);
    } else {
      await this.host.dialogue.say(narrationLine("team.fainted"));
    }
  }

  /** Quelqu'un en balade se tient là : il parle, le joueur choisit. */
  private async meet(character: MapCharacter): Promise<void> {
    if (character.kind === "legend") {
      const line = narrationLine("legend.cornered", {
        pokemon: pokemonName(character.foe.species),
      });
      const answers = [story("wild.fight"), story("wild.pass")];
      if ((await this.host.dialogue.choose(line, answers)) === 0) {
        await this.fightCharacter(character);
      }
      return;
    }
    const [trainer] = character.trainers;
    if (trainer === undefined) {
      return;
    }
    await this.host.alert();
    const line =
      trainer.kind === "rocket"
        ? narrationLine(character.line)
        : rivalLine(requireAdventure(), trainer, character.line);
    const choice = await this.host.dialogue.choose(line, [story("wild.fight"), story("wild.pass")]);
    if (choice === 0) {
      await this.fightCharacter(character);
    }
  }

  private fightCharacter(character: MapCharacter): Promise<void> {
    if (character.kind === "legend") {
      const { node, foe } = character;
      const foes = [risenFoe(requireAdventure(), foe)];
      return this.fightIfAble({ kind: "wild", nodeId: node, foes, roaming: true });
    }
    const { node, trainers, level } = character;
    const [group = []] = trainerGroups(requireAdventure(), trainers);
    return this.fightIfAble({
      kind: "trainer",
      nodeId: node,
      trainerIds: group.map(({ id }) => id),
      ...(level === undefined ? {} : { wanderingLevel: level }),
    });
  }

  /** Les actions de l'Aventure pour le nœud où Red se tient. */
  actionsAt(
    node: WorldMapNode,
    openShop: (items: readonly AdventureItemId[]) => void,
  ): WorldMapActionItem[] {
    const save = requireAdventure();
    const items: WorldMapActionItem[] = [];
    const goals = questGoalsAt(save, node.id);
    if (node.kind === WorldMapNodeKind.Town) {
      if (node.id === regionOf(save).story.home) {
        items.push({ label: story("menu.home"), run: () => this.heal("mom", node.id) });
      } else {
        items.push(
          { label: story("menu.center"), run: () => this.heal("nurse", node.id) },
          { label: story("menu.shop"), run: () => openShop(shopItemsAt(save, node.id)) },
        );
      }
    }
    const opponents = nextGymOpponents(save, node.id);
    if (opponents.length > 0) {
      items.push({
        label: regionalStory(save, "menu.gym"),
        quest: goals.some(({ kind }) => kind === "badge"),
        run: () => this.gym(opponents, node.id),
      });
    }
    for (const site of sitesAt(save, node.id)) {
      if (!siteCleared(save, site)) {
        items.push({
          label: story(site.label),
          quest: goals.some((goal) => siteMeetsGoal(site, goal)),
          run: () => this.site(site, node.id),
        });
      }
    }
    for (const challenge of challengesAt(save, node.id)) {
      items.push({ label: story(challenge.label), run: () => this.alliedChallenge(challenge) });
    }
    for (const visit of visitsAt(save, node.id)) {
      const action: WorldMapActionItem = {
        label: story(visit.label),
        quest: goals.some((goal) => visitMeetsGoal(visit, goal)),
        run: () => this.visit(visit),
      };
      const replaced = items.findIndex((item) => item.label === action.label);
      items.splice(replaced < 0 ? items.length : replaced, replaced < 0 ? 0 : 1, action);
    }
    for (const gift of giftsAt(save, node.id)) {
      items.push({ label: story(gift.label), run: () => this.gift(gift) });
    }
    for (const region of departuresAt(save, node.id)) {
      items.push({
        label: story("menu.travel", { region: story(REGIONS[region].name) }),
        run: () => this.travel(region),
      });
    }
    const legend = legendAt(save, node.id);
    if (legend !== null) {
      items.push({
        label: story("legend.action", { pokemon: pokemonName(legend.species) }),
        quest: goals.some(
          (goal) => goal.kind === "flag" && goal.flag === legendFlag(legend.species),
        ),
        run: () => this.legend(legend, node.id),
      });
    }
    const snorlax = snorlaxAt(save, node.id);
    if (snorlax !== null) {
      items.push({
        label: story("snorlax.action"),
        run: () => this.play({ kind: "snorlax", flag: snorlax }, node.id),
      });
    }
    const challenger = challengerAt(save, node.id);
    if (challenger !== null) {
      items.push({
        label:
          challenger.kind === "legend"
            ? story("legend.action", { pokemon: pokemonName(challenger.foe.species) })
            : trainersActionLabel(
                "menu.challenge",
                trainerGroups(save, challenger.trainers)[0] ?? [],
              ),
        run: () => void this.scene(() => this.fightCharacter(challenger)),
      });
    }
    const sighted = wildSightingAt(save, node.id);
    if (sighted !== null) {
      items.push({
        label: story("menu.fightWild", { pokemon: foesLabel(sighted) }),
        run: () =>
          void this.scene(() =>
            this.fightIfAble({ kind: "wild", nodeId: node.id, foes: sighted, sighted: true }),
          ),
      });
    }
    if (hasWildPokemon(save, node.id)) {
      items.push({ label: story("menu.search"), run: () => this.search(node.id) });
    }
    for (const trainers of trainerGroups(save, pendingTrainers(save, node.id))) {
      items.push({
        label: trainersActionLabel("menu.challenge", trainers),
        run: () => void this.scene(() => this.challenge(trainers, node.id, "trainer.challenge")),
      });
    }
    for (const trainers of trainerGroups(save, rematchTrainers(save, node.id))) {
      items.push({
        label: trainersActionLabel("menu.rematch", trainers),
        run: () =>
          void this.scene(() => this.challenge(trainers, node.id, "trainer.rematch", true)),
      });
    }
    return items;
  }

  /** Partir pour une autre région, ou y revenir. */
  private travel(region: AdventureRegionId): void {
    void this.scene(async () => {
      const back = hasLeft(requireAdventure(), region);
      const first = currentBalance().disobedience
        ? (REGIONS[region].story.wording?.["travel.first"] ?? "travel.first")
        : "travel.firstObedient";
      const choice = await this.host.dialogue.choose(
        narrationLine(back ? "travel.back" : first, {
          region: story(REGIONS[region].name),
        }),
        [story("travel.go"), story("travel.stay")],
      );
      if (choice !== 0) {
        return;
      }
      updateAdventure((draft) => travelToRegion(draft, region));
      this.host.openRegion();
    });
  }

  /** Le soin en deux temps : l'accueil, puis au clic le soin sur le jingle des jeux. */
  private heal(person: "nurse" | "mom", nodeId: string): void {
    void this.scene(async () => {
      const lines = HEAL_LINES[person];
      await this.host.dialogue.say({ portrait: person, text: story(lines.hello) });
      updateAdventure((draft) => {
        healTeam(draft);
        draft.lastCenter = nodeId;
      });
      await this.host.dialogue.say({
        portrait: person,
        text: story(lines.heal),
        jingle: HEAL_JINGLE,
      });
    });
  }

  private gym(opponents: readonly AdventureTrainer[], nodeId: string): void {
    void this.scene(() => this.gymStep(opponents, nodeId));
  }

  /** Le prochain combat de l'Arène ; `chained` : enchaîné sur une victoire, sans le rappel des élèves. */
  private async gymStep(
    opponents: readonly AdventureTrainer[],
    nodeId: string,
    chained = false,
  ): Promise<void> {
    const lock = gymLock(requireAdventure(), nodeId);
    if (lock !== null) {
      await this.host.dialogue.say(narrationLine(lock));
      return;
    }
    const [leader] = opponents;
    if (leader?.kind === "gym-leader") {
      await this.leaderChallenge(leader, nodeId);
      return;
    }
    if (!chained) {
      await this.host.dialogue.say(narrationLine(regionalKey(requireAdventure(), "gym.trainer")));
    }
    await this.challenge(opponents, nodeId, "trainer.challenge");
  }

  /** Un lieu à étapes : le prochain combat de la file, ou la récompense si tous sont battus. */
  private site(site: StorySite<StoryKey>, nodeId: string): void {
    void this.scene(() => this.siteStep(site, nodeId));
  }

  private async siteStep(site: StorySite<StoryKey>, nodeId: string): Promise<void> {
    const save = requireAdventure();
    const lock = siteLock(save, site);
    if (lock !== null) {
      await this.host.dialogue.say(narrationLine(lock));
      return;
    }
    const opponents = nextSiteOpponents(save, site.id);
    const [opponent] = opponents;
    if (opponent === undefined) {
      await giveSiteReward(this.host.dialogue, site);
      return;
    }
    if (opponent.kind === "route" || opponent.kind === "rocket") {
      await this.challenge(opponents, nodeId, "trainer.challenge");
      return;
    }
    if (opponent.kind === "trial") {
      await this.host.alert();
      const text =
        opponent.boosts === undefined
          ? "trial.appears"
          : regionalKey(requireAdventure(), "trial.totem");
      await this.host.dialogue.say(narrationLine(text, { pokemon: trainerName(opponent) }));
      await this.fightIfAble({ kind: "trainer", nodeId, trainerIds: [opponent.id] });
      return;
    }
    if (opponent.kind !== "rival" && opponent.kind !== "champion") {
      await this.leaderChallenge(opponent, nodeId);
      return;
    }
    await this.host.alert();
    const rival = rivalPerson(save, opponent);
    const text = (opponent.kind === "champion" ? rival.champion?.intro : undefined) ?? rival.site;
    await this.host.dialogue.say(rivalLine(save, opponent, text));
    await this.fightIfAble({ kind: "trainer", nodeId, trainerIds: [opponent.id] });
  }

  /** Un champion ou un membre du Conseil dit sa réplique, puis se bat seul. */
  private async leaderChallenge(leader: AdventureTrainer, nodeId: string): Promise<void> {
    await this.host.alert();
    await this.host.dialogue.say(
      leaderSpeech(leader, "intro") ?? {
        portrait: portraitOf(leader),
        name: trainerName(leader),
        text: story("trainer.challenge", { trainer: trainerName(leader) }),
      },
    );
    await this.fightIfAble({ kind: "trainer", nodeId, trainerIds: [leader.id] });
  }

  /** Un défi (plan 338) : ce qui attend le joueur, sa réponse, puis tous parlent et se battent ensemble. */
  private alliedChallenge(challenge: StoryChallenge<StoryKey>): void {
    void this.scene(async () => {
      const trainers = challengeTrainers(challenge);
      const choice = await this.host.dialogue.choose(
        narrationLine(challenge.offer, {
          count: trainers.reduce((total, { team }) => total + team.length, 0),
        }),
        [story("site.fightGroup"), story("site.leave")],
      );
      if (choice !== 0) {
        return;
      }
      await this.host.alert();
      await this.host.dialogue.sayAll(challengeLines(challenge.intro));
      await this.fightIfAble({
        kind: "trainer",
        nodeId: challenge.nodeId,
        trainerIds: challenge.trainerIds,
        challengeId: challenge.id,
      });
    });
  }

  /** Une visite de la trame : ce qu'on y dit, ce qu'elle donne, puis la suite. */
  private visit(visit: StoryVisit<StoryKey>): void {
    void this.scene(async () => {
      const { dialogue } = this.host;
      const save = requireAdventure();
      if (visit.busy !== undefined && pendingTrainers(save, visit.nodeId).length > 0) {
        await dialogue.say(narrationLine(visit.busy));
        return;
      }
      if (visit.again !== undefined && visitDone(save, visit)) {
        await dialogue.say(spokenLine(visit.again));
        return;
      }
      const before = visitLines(save, visit.before);
      const after = visitLines(save, visit.after);
      await dialogue.sayAll(before);
      updateAdventure((draft) => receiveGain(draft, visit.gives));
      await dialogue.sayAll(after);
      if (visit.rivalStepsIn === true) {
        await this.rivalSteppingIn(visit.nodeId);
      }
    });
  }

  /** Un don : choisi parmi ses cartes s'il y en a plusieurs, rangé au PC si l'équipe est pleine. */
  private gift(gift: Gift<StoryKey>): void {
    void this.scene(async () => {
      const first = gift.choices[0] ?? "";
      const line = narrationLine(gift.text, { pokemon: pokemonName(first) });
      let species = first;
      if (gift.choices.length > 1) {
        const index = await this.host.dialogue.chooseCard(line, gift.choices.map(starterCard));
        species = gift.choices[index] ?? first;
      } else {
        await this.host.dialogue.say(line);
      }
      let toBox = false;
      updateAdventure((draft) => {
        toBox = receivePokemon(draft, createOwnedPokemon(draft, species, gift.level));
        setFlag(draft, giftFlag(gift));
      });
      await this.host.dialogue.say(
        obtainedLine(toBox ? "outcome.capturedBox" : "gift.received", {
          pokemon: pokemonName(species),
        }),
      );
    });
  }

  /** Un légendaire : la rencontre se joue une seule fois, quoi qu'il arrive une fois le combat lancé. */
  private legend(legend: Legend, nodeId: string): void {
    void this.scene(async () => {
      if (!canFight(requireAdventure())) {
        await this.host.dialogue.say(narrationLine("team.fainted"));
        return;
      }
      await this.host.dialogue.say(
        narrationLine("legend.appears", { pokemon: pokemonName(legend.species) }),
      );
      this.host.fight({
        kind: "wild",
        nodeId,
        foes: [risenFoe(requireAdventure(), legend)],
        onceFlag: legendFlag(legend.species),
      });
    });
  }

  private search(nodeId: string): void {
    void this.scene(async () => {
      const save = requireAdventure();
      if (!canFight(save)) {
        await this.host.dialogue.say(narrationLine("team.fainted"));
        return;
      }
      const foes = rollWildFoes(save, nodeId);
      if (foes.length === 0) {
        await this.host.dialogue.say(narrationLine("wild.none"));
        return;
      }
      this.host.fight({ kind: "wild", nodeId, foes });
    });
  }

  /** Achat d'un objet ; rend le texte du vendeur. */
  buy(itemId: AdventureItemId): string {
    const price = ADVENTURE_ITEMS[itemId].price;
    if (requireAdventure().money < price) {
      return story("clerk.broke");
    }
    updateAdventure((draft) => {
      draft.money -= price;
      addItem(draft, itemId);
    });
    return story("clerk.thanks");
  }
}
