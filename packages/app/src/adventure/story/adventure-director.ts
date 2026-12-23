import {
  ADVENTURE_ITEMS,
  type AdventureItemId,
  type WorldMapNode,
  WorldMapNodeKind,
} from "@pokemon-tactic/core";
import {
  type AdventureTrainer,
  getMoveName,
  getPokemonName,
  getTypeName,
  loadData,
  trainerCharacterFor,
} from "@pokemon-tactic/data";
import { createTypeChip } from "@pokemon-tactic/ui-dom";
import { playSceneMusic } from "../../audio/music-player";
import { getLanguage } from "../../i18n";
import { getTypeIconUrl } from "../../team/asset-paths";
import { getPortraitUrl } from "../../team/portrait-sheet";
import {
  type AdventureBattleOutcome,
  type AdventureEncounter,
  applyAdventureOutcome,
  canFight,
  evolveWithItem,
  healTeam,
  isTutorialTrainer,
  type OutcomeLine,
  trainerById,
  type WildFoe,
} from "../campaign/adventure-combat";
import { createOwnedPokemon, receivePokemon } from "../campaign/adventure-save";
import {
  addItem,
  hasFlag,
  requireAdventure,
  setFlag,
  updateAdventure,
} from "../campaign/adventure-store";
import type { ChoiceCard, DialogueBox, DialogueLine } from "../dialogue/dialogue-box";
import { playEvolution } from "../world-map/evolution-scene";
import type { WorldMapActionItem } from "../world-map/world-map-action-menu";
import { badgeName, leaderLine, type StoryKey, story } from "./story-text";
import {
  BADGE_OF_LEADER,
  Flag,
  type Gift,
  giftFlag,
  giftsAt,
  gymLineup,
  gymLock,
  hasKeyItem,
  hasWildPokemon,
  KeyItem,
  type Legend,
  legendAt,
  legendFlag,
  nextGymOpponent,
  nextSiteOpponent,
  pendingTrainers,
  questAt,
  questGoalAt,
  rematchTrainers,
  rivalAt,
  rollWildFoes,
  STARTERS,
  type StoryEvent,
  type StorySite,
  siteCleared,
  siteLineup,
  siteMeetsGoal,
  siteOfTrainer,
  sitesAt,
  snorlaxAt,
  starterFlag,
  starterOf,
} from "./storyline";
import { wildSightingAt } from "./wild-sightings";

/** Les jingles des jeux (paquet de sons, `scripts/build-audio.ts`). */
const HEAL_JINGLE = "jingle:heal";
const ITEM_JINGLE = "jingle:item";
/** La musique d'évolution de Noir et Blanc pendant la séquence, sa fanfare sur les félicitations. */
const EVOLUTION_MUSIC = "jingle:evolution";
const EVOLUTION_FANFARE = "jingle:evolution-fanfare";
const HEAL_LINES = {
  nurse: { hello: "nurse.hello", heal: "nurse.heal" },
  mom: { hello: "mom.hello", heal: "mom.heal" },
} as const satisfies Record<string, { hello: StoryKey; heal: StoryKey }>;

/** Le Ronflex des routes 12 et 16, comme dans Rouge Feu. */
const SNORLAX_LEVEL = 30;

const SHOP_ITEMS: readonly AdventureItemId[] = [
  "poke-ball",
  "potion",
  "antidote",
  "paralyze-heal",
  "burn-heal",
  "ice-heal",
  "awakening",
  "super-potion",
  "great-ball",
];

/** Les pierres et le Fil de Liaison, au Centre Commercial de Céladopole comme dans Rouge Feu. */
const CELADON_ITEMS: readonly AdventureItemId[] = [
  "fire-stone",
  "thunder-stone",
  "water-stone",
  "leaf-stone",
  "moon-stone",
  "linking-cord",
];

/** Les villes où l'Hyper Ball, l'Hyper Potion et Total Soin se vendent (à partir de Céladopole). */
const ULTRA_BALL_TOWNS: ReadonlySet<string> = new Set([
  "celadon-city",
  "fuchsia-city",
  "saffron-city",
  "cinnabar-island",
  "indigo-plateau",
]);

function shopItemsAt(townId: string): readonly AdventureItemId[] {
  const items: AdventureItemId[] = [...SHOP_ITEMS];
  if (ULTRA_BALL_TOWNS.has(townId)) {
    items.push("ultra-ball", "hyper-potion", "full-heal");
  }
  if (townId === "celadon-city") {
    items.push(...CELADON_ITEMS);
  }
  return items;
}

/** Ce que le directeur demande à la boîte de dialogue. */
export type DirectorDialogue = Pick<
  DialogueBox,
  "say" | "sayAll" | "choose" | "chooseCard" | "ask" | "close"
>;

/** Ce que le directeur demande à l'écran de carte. */
interface DirectorHost {
  readonly dialogue: DirectorDialogue;
  /** La couche où se joue la séquence d'évolution. */
  readonly overlay: HTMLElement;
  /** Lance un combat d'Aventure là où Red se tient. */
  fight(encounter: AdventureEncounter): void;
  /** Un dresseur a vu Red : le « ! » au-dessus de lui, avant sa réplique. */
  alert(): Promise<void>;
}

const pokemonName = (id: string): string => getPokemonName(id, getLanguage());

/** Les sauvages d'un groupe, chaque espèce une fois : « Roucool ×2, Rattata ». */
function foesLabel(foes: readonly WildFoe[]): string {
  const counts = new Map<string, number>();
  for (const foe of foes) {
    counts.set(foe.species, (counts.get(foe.species) ?? 0) + 1);
  }
  return [...counts]
    .map(([species, count]) =>
      count > 1 ? `${pokemonName(species)} ×${count}` : pokemonName(species),
    )
    .join(", ");
}

/**
 * Ce que le panneau de fin du combat a déjà montré (plan 258) : l'XP, les niveaux, les capacités
 * apprises et l'argent. Un combat fui ou quitté n'a pas eu de panneau, la carte raconte tout.
 */
function shownOnPanel(outcome: AdventureBattleOutcome, line: OutcomeLine): boolean {
  if (outcome.fled || outcome.quit) {
    return false;
  }
  return (
    line.kind === "experience" ||
    line.kind === "level" ||
    line.kind === "learned" ||
    line.kind === "money"
  );
}

/** La carte d'un starter : son portrait, son nom et ses types. */
function starterCard(species: string): ChoiceCard {
  const types = document.createElement("span");
  types.className = "adv-choice-card-types";
  for (const type of loadData().pokemon.find((entry) => entry.id === species)?.types ?? []) {
    types.append(
      createTypeChip(type, getTypeName(type, getLanguage()), { iconUrl: getTypeIconUrl(type) }),
    );
  }
  return { label: pokemonName(species), imageUrl: getPortraitUrl(species), detail: types };
}
const moveName = (id: string): string => getMoveName(id, getLanguage());

function portraitOf(trainer: AdventureTrainer): string {
  return trainerCharacterFor(trainer.classId, trainer.id).portrait;
}

/**
 * Le metteur en scène de l'Aventure (plan 255) : intro du Prof. Chen, choix du starter, colis, rivaux,
 * Arènes, bilans d'après-combat. Il parle par la boîte de dialogue et écrit la sauvegarde ; la carte
 * l'appelle à l'arrivée de Red et à la sortie d'un combat.
 */
export class AdventureDirector {
  private running = false;

  constructor(private readonly host: DirectorHost) {}

  /** Une scène est en cours : la carte ne réagit plus aux gestes. */
  get busy(): boolean {
    return this.running;
  }

  /** Joue une scène ; une seule à la fois, la suivante est ignorée. */
  private async scene(play: () => Promise<void>): Promise<void> {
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

  private oak(key: StoryKey, params: Record<string, string | number> = {}): DialogueLine {
    return { portrait: "oak", name: "Prof. Chen", text: story(key, params) };
  }

  private blue(key: StoryKey, params: Record<string, string | number> = {}): DialogueLine {
    return { portrait: "blue", name: "Blue", text: story(key, params) };
  }

  private narration(key: StoryKey, params: Record<string, string | number> = {}): DialogueLine {
    return { text: story(key, params) };
  }

  /** Une narration d'objet ou de Pokémon obtenu, sur le jingle des jeux. */
  private obtained(key: StoryKey, params: Record<string, string | number> = {}): DialogueLine {
    return { text: story(key, params), jingle: ITEM_JINGLE };
  }

  /** À l'ouverture de la carte : l'intro si elle n'est pas finie. */
  start(): void {
    const save = requireAdventure();
    if (!hasFlag(save, Flag.IntroDone)) {
      void this.scene(() => this.intro());
    }
  }

  private async intro(): Promise<void> {
    const dialogue = this.host.dialogue;
    let save = requireAdventure();
    if (starterOf(save) === null) {
      await dialogue.sayAll([this.oak("oak.hello"), this.oak("oak.me"), this.oak("oak.world")]);
      const name = await dialogue.ask(this.oak("oak.askName"), save.playerName);
      save = updateAdventure((draft) => {
        draft.playerName = name;
      });
      await dialogue.sayAll([this.oak("oak.rival", { name }), this.blue("blue.hey")]);
      const index = await dialogue.chooseCard(
        this.oak("oak.choose", { name }),
        STARTERS.map((starter) => starterCard(starter)),
      );
      const starter = STARTERS[index] ?? STARTERS[0];
      save = updateAdventure((draft) => {
        draft.team.push(createOwnedPokemon(draft, starter, 5));
        setFlag(draft, starterFlag(starter));
      });
      await dialogue.say(this.oak("oak.confirm", { pokemon: pokemonName(starter) }));
      const rival = rivalAt(save, "pallet-town");
      const rivalPokemon = rival?.team[0]?.species;
      if (rivalPokemon !== undefined) {
        await dialogue.say(this.blue("blue.pick", { pokemon: pokemonName(rivalPokemon) }));
      }
    }
    const rival = rivalAt(save, "pallet-town");
    await dialogue.sayAll([
      this.blue("blue.challenge", { name: save.playerName }),
      this.oak("oak.trainer"),
    ]);
    if (rival === null) {
      updateAdventure((draft) => setFlag(draft, Flag.IntroDone));
      return;
    }
    this.host.fight({ kind: "trainer", nodeId: "pallet-town", trainerId: rival.id });
  }

  /**
   * Écrit le résultat d'un combat dans la sauvegarde, d'un seul coup, dès le retour sur la carte et
   * avant tout chargement : rien ne doit se perdre si la carte ne s'ouvre pas ou si le joueur part
   * pendant le bilan. Rend le bilan à jouer avec `playOutcome`.
   */
  static applyOutcome(outcome: AdventureBattleOutcome): OutcomeLine[] {
    let lines: OutcomeLine[] = [];
    updateAdventure((draft) => {
      lines = applyAdventureOutcome(draft, outcome);
    });
    return lines;
  }

  /** Joue le bilan d'un combat déjà appliqué, puis la suite de la trame. */
  playOutcome(outcome: AdventureBattleOutcome, lines: readonly OutcomeLine[]): void {
    void this.scene(async () => {
      const dialogue = this.host.dialogue;
      if (!outcome.fled) {
        await dialogue.say(this.narration(outcome.won ? "outcome.won" : "outcome.lost"));
      }
      for (const line of lines) {
        if (shownOnPanel(outcome, line)) {
          continue;
        }
        if (line.kind === "wantsToLearn") {
          await this.chooseForgotten(line.uid, line.species, line.moveId);
        } else if (line.kind === "evolved") {
          await this.showEvolution(line.from, line.to);
        } else {
          await dialogue.say({ text: this.outcomeText(line) });
        }
      }
      if (outcome.encounter.kind === "trainer" && !outcome.fled) {
        await this.afterTrainer(outcome.encounter.trainerId, outcome.won, outcome.encounter.nodeId);
      }
    });
  }

  /** « Quoi ? … évolue ! », la séquence, puis les félicitations. */
  private async showEvolution(from: string, to: string): Promise<void> {
    await this.host.dialogue.say(this.narration("outcome.evolving", { from: pokemonName(from) }));
    const stopMusic = await playSceneMusic(EVOLUTION_MUSIC);
    const close = await playEvolution(this.host.overlay, from, to);
    stopMusic();
    await this.host.dialogue.say({
      ...this.narration("outcome.evolved", { from: pokemonName(from), to: pokemonName(to) }),
      jingle: EVOLUTION_FANFARE,
    });
    close();
  }

  /** Une pierre ou le Fil de Liaison donnés depuis le Sac. */
  useEvolutionItem(uid: string, itemId: AdventureItemId): void {
    void this.scene(async () => {
      let from: string | null = null;
      const save = updateAdventure((draft) => {
        from = evolveWithItem(draft, uid, itemId);
      });
      const to = [...save.team, ...save.box].find((pokemon) => pokemon.uid === uid)?.species;
      if (from !== null && to !== undefined) {
        await this.showEvolution(from, to);
      }
    });
  }

  /** Quatre capacités déjà connues : laquelle oublier, ou renoncer à la nouvelle. */
  private async chooseForgotten(uid: string, species: string, moveId: string): Promise<void> {
    const pokemon = requireAdventure().team.find((entry) => entry.uid === uid);
    if (pokemon === undefined) {
      return;
    }
    const known = [...pokemon.moveIds];
    const choice = await this.host.dialogue.choose(
      this.narration("outcome.wantsToLearn", {
        pokemon: pokemonName(species),
        move: moveName(moveId),
      }),
      [...known.map(moveName), story("outcome.dontLearn")],
    );
    const old = known[choice];
    if (old === undefined) {
      await this.host.dialogue.say(
        this.narration("outcome.didNotLearn", {
          pokemon: pokemonName(species),
          move: moveName(moveId),
        }),
      );
      return;
    }
    updateAdventure((draft) => {
      const target = draft.team.find((entry) => entry.uid === uid);
      if (target !== undefined) {
        target.moveIds = target.moveIds.map((id) => (id === old ? moveId : id));
      }
    });
    await this.host.dialogue.say(
      this.narration("outcome.forgot", {
        pokemon: pokemonName(species),
        old: moveName(old),
        move: moveName(moveId),
      }),
    );
  }

  private outcomeText(line: Exclude<OutcomeLine, { kind: "wantsToLearn" | "evolved" }>): string {
    switch (line.kind) {
      case "experience":
        return story("outcome.experience", { amount: line.amount });
      case "level":
        return story("outcome.level", { pokemon: pokemonName(line.species), level: line.level });
      case "learned":
        return story("outcome.learned", {
          pokemon: pokemonName(line.species),
          move: moveName(line.moveId),
        });
      case "captured":
        return story(line.toBox ? "outcome.capturedBox" : "outcome.captured", {
          pokemon: pokemonName(line.species),
        });
      case "money":
        return story("outcome.money", { amount: line.amount });
      case "defeat":
        return line.lost > 0
          ? story("outcome.defeat", { amount: line.lost })
          : story("outcome.defeatRival");
    }
  }

  private async afterTrainer(trainerId: string, won: boolean, nodeId: string): Promise<void> {
    const dialogue = this.host.dialogue;
    if (isTutorialTrainer(trainerById(trainerId))) {
      await dialogue.sayAll([
        this.blue(won ? "blue.wonLab" : "blue.lostLab"),
        this.oak("oak.afterLab"),
      ]);
      return;
    }
    const trainer = trainerById(trainerId);
    if (trainer.kind === "champion") {
      await dialogue.say(this.blue(won ? "champion.won" : "rival.lost"));
    } else if (trainer.kind === "rival") {
      await dialogue.say(this.blue(won ? "rival.won" : "rival.lost"));
    } else if (won) {
      const line = leaderLine(trainerId, "won");
      if (line !== null) {
        await dialogue.say({ portrait: portraitOf(trainer), name: trainer.name, text: line });
      }
      const badge = BADGE_OF_LEADER[trainerId];
      if (badge !== undefined) {
        await dialogue.say(this.obtained("badge.got", { badge: badgeName(badge) }));
      }
      // Un élève d'Arène battu : le suivant s'affronte sans repasser par la ville.
      const nextInGym = gymLineup(nodeId).some((entry) => entry.id === trainerId)
        ? nextGymOpponent(requireAdventure(), nodeId)
        : null;
      if (nextInGym !== null && (await this.keepGoing())) {
        await this.gymStep(nextInGym, nodeId, true);
        return;
      }
    }
    const site = siteOfTrainer(trainerId);
    if (site === undefined) {
      return;
    }
    if (!won) {
      if (site.id === "elite-four") {
        // Comme le jeu : une défaite à la Ligue fait tout recommencer.
        const league = new Set(siteLineup(requireAdventure(), site.id).map((entry) => entry.id));
        updateAdventure((draft) => {
          draft.defeatedTrainers = draft.defeatedTrainers.filter((id) => !league.has(id));
        });
        await dialogue.say(this.narration("league.lost"));
      }
      return;
    }
    if (nextSiteOpponent(requireAdventure(), site.id) === null) {
      await this.giveSiteReward(site);
    } else if (await this.keepGoing()) {
      await this.siteStep(site, nodeId);
    }
  }

  /** « Plus loin, un autre dresseur t'attend » : l'affronter tout de suite, ou sortir. */
  private async keepGoing(): Promise<boolean> {
    const choice = await this.host.dialogue.choose(this.narration("site.next"), [
      story("site.fight"),
      story("site.leave"),
    ]);
    return choice === 0;
  }

  /** Joue l'évènement d'arrivée décidé par `arrivalEvent`. */
  play(event: StoryEvent, nodeId: string): void {
    void this.scene(async () => {
      const dialogue = this.host.dialogue;
      const save = requireAdventure();
      switch (event.kind) {
        case "lock":
          await dialogue.say(this.narration(event.text));
          return;
        case "snorlax":
          updateAdventure((draft) => setFlag(draft, event.flag));
          await dialogue.say(this.narration("snorlax.wake"));
          await this.fightIfAble({
            kind: "wild",
            nodeId,
            foes: [{ species: "snorlax", level: SNORLAX_LEVEL }],
          });
          return;
        case "parcel":
          await dialogue.sayAll([
            { portrait: "clerk", name: story("menu.shop"), text: story("clerk.parcel") },
            this.obtained("parcel.got"),
          ]);
          updateAdventure((draft) => {
            draft.keyItems.push("parcel");
            setFlag(draft, Flag.ParcelReceived);
          });
          return;
        case "deliver":
          await dialogue.say(this.oak("oak.parcel", { name: save.playerName }));
          updateAdventure((draft) => {
            draft.keyItems = draft.keyItems.filter((item) => item !== "parcel");
            draft.keyItems.push(KeyItem.Pokedex);
            addItem(draft, "poke-ball", 5);
            setFlag(draft, Flag.ParcelDelivered);
          });
          await dialogue.sayAll([this.obtained("parcel.reward"), this.oak("oak.go")]);
          return;
        case "rival":
          await this.host.alert();
          await dialogue.say(this.blue(event.text, { name: save.playerName }));
          await this.fightIfAble({ kind: "trainer", nodeId, trainerId: event.trainer.id });
          return;
        case "trainer":
          await this.challenge(event.trainer, nodeId, "trainer.spotted");
          return;
        case "wild": {
          if (!canFight(save)) {
            return;
          }
          const choice = await dialogue.choose(
            this.narration("wild.sighted", { pokemon: foesLabel(event.foes) }),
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

  private async challenge(
    trainer: AdventureTrainer,
    nodeId: string,
    key: StoryKey,
    rematch = false,
  ): Promise<void> {
    await this.host.alert();
    await this.host.dialogue.say({
      portrait: portraitOf(trainer),
      name: trainer.name,
      text: story(key, { trainer: trainer.name }),
    });
    await this.fightIfAble({ kind: "trainer", nodeId, trainerId: trainer.id, rematch });
  }

  private async fightIfAble(encounter: AdventureEncounter): Promise<void> {
    if (canFight(requireAdventure())) {
      this.host.fight(encounter);
    } else {
      await this.host.dialogue.say(this.narration("team.fainted"));
    }
  }

  /** Les actions de l'Aventure pour le nœud où Red se tient. */
  actionsAt(
    node: WorldMapNode,
    openShop: (items: readonly AdventureItemId[]) => void,
  ): WorldMapActionItem[] {
    const save = requireAdventure();
    const items: WorldMapActionItem[] = [];
    const goal = questGoalAt(save, node.id);
    if (node.kind === WorldMapNodeKind.Town) {
      const quest = questAt(save, node.id);
      if (node.id === "pallet-town") {
        items.push({ label: story("menu.home"), run: () => this.heal("mom", node.id) });
        if (quest === "deliver") {
          items.push({
            label: story("menu.lab"),
            quest: true,
            run: () => this.play({ kind: "deliver" }, node.id),
          });
        }
      } else {
        items.push(
          { label: story("menu.center"), run: () => this.heal("nurse", node.id) },
          {
            label: story("menu.shop"),
            quest: quest === "parcel",
            run:
              quest === "parcel"
                ? () => this.play({ kind: "parcel" }, node.id)
                : () => openShop(shopItemsAt(node.id)),
          },
        );
      }
      const opponent = nextGymOpponent(save, node.id);
      if (opponent !== null) {
        items.push({
          label: story("menu.gym"),
          quest: goal?.kind === "badge",
          run: () => this.gym(opponent, node.id),
        });
      }
    }
    for (const site of sitesAt(node.id)) {
      if (!siteCleared(save, site)) {
        items.push({
          label: story(site.label),
          quest: siteMeetsGoal(site, goal),
          run: () => this.site(site, node.id),
        });
      }
    }
    if (node.id === "route-25-2") {
      items.push({
        label: story("bill.place"),
        quest: goal?.kind === "key" && goal.item === KeyItem.SsTicket,
        run: () => this.bill(),
      });
    }
    if (node.id === "safari-zone" && !hasFlag(save, Flag.SafariExplored)) {
      items.push({
        label: story("safari.place"),
        quest: goal?.kind === "flag" && goal.flag === Flag.SafariExplored,
        run: () => this.safari(),
      });
    }
    for (const gift of giftsAt(save, node.id)) {
      items.push({ label: story(gift.label), run: () => this.gift(gift) });
    }
    const legend = legendAt(save, node.id);
    if (legend !== null) {
      items.push({
        label: story("legend.action", { pokemon: pokemonName(legend.species) }),
        quest: goal?.kind === "flag" && goal.flag === legendFlag(legend.species),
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
    if (hasWildPokemon(node.id)) {
      items.push({ label: story("menu.search"), run: () => this.search(node.id) });
    }
    for (const trainer of pendingTrainers(save, node.id)) {
      items.push({
        label: story("menu.challenge", { trainer: trainer.name }),
        run: () => void this.scene(() => this.challenge(trainer, node.id, "trainer.challenge")),
      });
    }
    for (const trainer of rematchTrainers(save, node.id)) {
      items.push({
        label: story("menu.rematch", { trainer: trainer.name }),
        run: () => void this.scene(() => this.challenge(trainer, node.id, "trainer.rematch", true)),
      });
    }
    return items;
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

  private gym(opponent: AdventureTrainer, nodeId: string): void {
    void this.scene(() => this.gymStep(opponent, nodeId));
  }

  /** Le prochain adversaire de l'Arène ; `chained` : enchaîné sur une victoire, sans le rappel des élèves. */
  private async gymStep(
    opponent: AdventureTrainer,
    nodeId: string,
    chained = false,
  ): Promise<void> {
    const lock = gymLock(requireAdventure(), nodeId);
    if (lock !== null) {
      await this.host.dialogue.say(this.narration(lock));
      return;
    }
    if (opponent.kind === "gym-leader") {
      await this.host.alert();
      await this.host.dialogue.say({
        portrait: portraitOf(opponent),
        name: opponent.name,
        text:
          leaderLine(opponent.id, "intro") ??
          story("trainer.challenge", { trainer: opponent.name }),
      });
      await this.fightIfAble({ kind: "trainer", nodeId, trainerId: opponent.id });
      return;
    }
    if (!chained) {
      await this.host.dialogue.say(this.narration("gym.trainer"));
    }
    await this.challenge(opponent, nodeId, "trainer.challenge");
  }

  /** Un lieu à étapes : le prochain dresseur de la file, ou la récompense si tous sont battus. */
  private site(site: StorySite, nodeId: string): void {
    void this.scene(() => this.siteStep(site, nodeId));
  }

  private async siteStep(site: StorySite, nodeId: string): Promise<void> {
    const save = requireAdventure();
    const lock = site.lock?.(save) ?? null;
    if (lock !== null) {
      await this.host.dialogue.say(this.narration(lock));
      return;
    }
    const opponent = nextSiteOpponent(save, site.id);
    if (opponent === null) {
      await this.giveSiteReward(site);
      return;
    }
    await this.host.alert();
    const intro =
      opponent.kind === "champion"
        ? story("rival.champion", { name: save.playerName })
        : opponent.kind === "rival"
          ? story("rival.site", { name: save.playerName })
          : (leaderLine(opponent.id, "intro") ??
            story("trainer.challenge", { trainer: opponent.name }));
    await this.host.dialogue.say({
      portrait: portraitOf(opponent),
      name: opponent.kind === "rival" || opponent.kind === "champion" ? "Blue" : opponent.name,
      text: intro,
    });
    await this.fightIfAble({ kind: "trainer", nodeId, trainerId: opponent.id });
  }

  private async giveSiteReward(site: StorySite): Promise<void> {
    const save = updateAdventure((draft) => {
      if (site.reward.keyItem !== undefined && !draft.keyItems.includes(site.reward.keyItem)) {
        draft.keyItems.push(site.reward.keyItem);
      }
      setFlag(draft, site.reward.flag ?? site.id);
      if (site.reward.item !== undefined) {
        addItem(draft, site.reward.item);
      }
    });
    if (site.reward.flag === Flag.HallOfFame) {
      await this.host.dialogue.sayAll([
        this.oak("oak.hallOfFame", { name: save.playerName }),
        this.narration("reward.hallOfFame", {
          team: save.team.map((pokemon) => pokemonName(pokemon.species)).join(", "),
        }),
      ]);
      return;
    }
    await this.host.dialogue.say(this.obtained(site.reward.text));
  }

  private bill(): void {
    void this.scene(async () => {
      const save = requireAdventure();
      if (pendingTrainers(save, "route-25-2").length > 0) {
        await this.host.dialogue.say(this.narration("bill.busy"));
        return;
      }
      if (hasKeyItem(save, KeyItem.SsTicket)) {
        await this.host.dialogue.say({ portrait: "bill", name: "Léo", text: story("bill.done") });
        return;
      }
      updateAdventure((draft) => {
        draft.keyItems.push(KeyItem.SsTicket);
      });
      await this.host.dialogue.say({
        portrait: "bill",
        name: "Léo",
        text: story("bill.thanks"),
        jingle: ITEM_JINGLE,
      });
    });
  }

  private safari(): void {
    void this.scene(async () => {
      updateAdventure((draft) => {
        for (const item of [KeyItem.Surf, KeyItem.Strength]) {
          if (!draft.keyItems.includes(item)) {
            draft.keyItems.push(item);
          }
        }
        setFlag(draft, Flag.SafariExplored);
      });
      await this.host.dialogue.say(this.obtained("safari.reward"));
    });
  }

  /** Un don : choisi parmi ses cartes s'il y en a plusieurs, rangé au PC si l'équipe est pleine. */
  private gift(gift: Gift): void {
    void this.scene(async () => {
      const first = gift.choices[0] ?? "";
      const line = this.narration(gift.text, { pokemon: pokemonName(first) });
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
        this.obtained(toBox ? "gift.toBox" : "gift.received", { pokemon: pokemonName(species) }),
      );
    });
  }

  /** Un légendaire : la rencontre se joue une seule fois, quoi qu'il arrive. */
  private legend(legend: Legend, nodeId: string): void {
    void this.scene(async () => {
      if (!canFight(requireAdventure())) {
        await this.host.dialogue.say(this.narration("team.fainted"));
        return;
      }
      updateAdventure((draft) => setFlag(draft, legendFlag(legend.species)));
      await this.host.dialogue.say(
        this.narration("legend.appears", { pokemon: pokemonName(legend.species) }),
      );
      this.host.fight({
        kind: "wild",
        nodeId,
        foes: [{ species: legend.species, level: legend.level }],
      });
    });
  }

  private search(nodeId: string): void {
    void this.scene(async () => {
      const save = requireAdventure();
      if (!canFight(save)) {
        await this.host.dialogue.say(this.narration("team.fainted"));
        return;
      }
      const foes = rollWildFoes(save, nodeId);
      if (foes.length === 0) {
        await this.host.dialogue.say(this.narration("wild.none"));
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
