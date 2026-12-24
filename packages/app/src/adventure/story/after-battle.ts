import type { AdventureTrainer, StorySite } from "@pokemon-tactic/data";
import type { BattleOutcomeRewards } from "@pokemon-tactic/render-ports";
import { getLanguage, t } from "../../i18n";
import {
  type AdventureBattleOutcome,
  type AdventureReturn,
  applyAdventureOutcome,
  encounterTrainers,
  isIntroBattle,
  type OutcomeLine,
} from "../campaign/adventure-combat";
import type { AdventureSave, OwnedPokemon } from "../campaign/adventure-save";
import { addItem, requireAdventure, setFlag, updateAdventure } from "../campaign/adventure-store";
import { buildOutcomeRewards } from "../campaign/outcome-rewards";
import type { DialogueBox } from "../dialogue/dialogue-box";
import { badgeOfLeader, regionOf } from "./regions";
import {
  moveName,
  narrationLine,
  obtainedLine,
  pokemonName,
  portraitOf,
  rivalLine,
  spokenLine,
} from "./story-lines";
import { badgeName, leaderLine, type StoryKey, story } from "./story-text";
import { nextSiteOpponents, siteOfTrainer } from "./storyline";

type AfterBattleDialogue = Pick<DialogueBox, "say" | "sayAll" | "choose" | "close">;

/** Ce que l'après-combat demande à l'écran de combat. */
interface AfterBattleHost {
  readonly dialogue: AfterBattleDialogue;
  /** Le résultat lu dans l'état du moteur ; demandé une seule fois. */
  readOutcome(): AdventureBattleOutcome;
  /** Retour sur la carte, tout étant déjà écrit dans la sauvegarde. */
  leave(result: AdventureReturn): void;
}

interface SettledBattle extends AdventureReturn {
  readonly rewards: BattleOutcomeRewards | undefined;
}

type ToldLine = Exclude<OutcomeLine, { kind: "wantsToLearn" | "evolved" }>;

/** Ce que le panneau de fin montre déjà (plan 258) ; sans panneau, le dialogue raconte tout. */
const PANEL_LINES: ReadonlySet<OutcomeLine["kind"]> = new Set([
  "experience",
  "level",
  "learned",
  "money",
]);

/**
 * L'après-combat de l'Aventure, sur l'écran de combat (plan 311) : dialogues, panneau de fin,
 * capacités à apprendre, puis la carte. Le résultat s'écrit d'un seul coup avant la première
 * réplique : fermer la page ensuite ne perd ni ne recompte rien.
 */
export class AfterBattle {
  private settled: SettledBattle | null = null;
  private leaving = false;

  constructor(private readonly host: AfterBattleHost) {}

  /** Le combat est fini : les dialogues, puis le panneau de fin. */
  async end(showPanel: (rewards: BattleOutcomeRewards | undefined) => void): Promise<void> {
    if (this.settled !== null) {
      return;
    }
    const settled = this.settle();
    await this.tell(settled, true);
    this.host.dialogue.close();
    showPanel(settled.rewards);
  }

  /** « Continuer » sur le panneau, ou combat quitté avant la fin (sans panneau). */
  async leave(): Promise<void> {
    if (this.leaving) {
      return;
    }
    this.leaving = true;
    let settled = this.settled;
    if (settled === null) {
      settled = this.settle();
      await this.tell(settled, false);
    }
    await askPendingMoves(this.host.dialogue, settled.lines);
    this.host.dialogue.close();
    this.host.leave({ outcome: settled.outcome, lines: settled.lines });
  }

  private settle(): SettledBattle {
    const outcome = this.host.readOutcome();
    // Avant l'écriture : les gains se mesurent sur la sauvegarde d'avant le combat.
    const rewards = buildOutcomeRewards(requireAdventure(), outcome, moveName);
    let lines: OutcomeLine[] = [];
    updateAdventure((draft) => {
      lines = applyAdventureOutcome(draft, outcome);
    });
    this.settled = { outcome, lines, rewards };
    return this.settled;
  }

  private async tell({ outcome, lines }: SettledBattle, panelFollows: boolean): Promise<void> {
    const dialogue = this.host.dialogue;
    if (!outcome.fled) {
      await dialogue.say(narrationLine(outcome.won ? "outcome.won" : "outcome.lost"));
    }
    for (const line of lines) {
      if (
        line.kind !== "wantsToLearn" &&
        line.kind !== "evolved" &&
        !(panelFollows && PANEL_LINES.has(line.kind))
      ) {
        await dialogue.say({ text: outcomeText(line) });
      }
      if (line.kind === "defeat" && !panelFollows) {
        const amount = requireAdventure().money.toLocaleString(getLanguage());
        await dialogue.say({ text: t("battle.moneyLeft", { amount }) });
      }
    }
    // Seuls ceux qui se battent seuls ont une réplique : le premier du groupe suffit.
    const [trainer] = encounterTrainers(outcome.encounter);
    if (trainer !== undefined) {
      await this.trainerReply(trainer, outcome.won);
    }
  }

  /** La réplique du dresseur, puis ce qu'il laisse : badge, récompense du lieu. */
  private async trainerReply(trainer: AdventureTrainer, won: boolean): Promise<void> {
    const dialogue = this.host.dialogue;
    const save = requireAdventure();
    const { intro, rival } = regionOf(save).story;
    if (intro.battle !== undefined && isIntroBattle(save, trainer)) {
      await dialogue.sayAll([
        rivalLine(save, won ? intro.battle.won : intro.battle.lost),
        spokenLine(intro.battle.after),
      ]);
      return;
    }
    if (trainer.kind === "champion" || trainer.kind === "rival") {
      const beaten = (trainer.kind === "champion" ? rival.champion?.won : undefined) ?? rival.won;
      await dialogue.say(rivalLine(save, won ? beaten : rival.lost));
    } else if (won) {
      const line = leaderLine(trainer.id, "won");
      if (line !== null) {
        await dialogue.say({ portrait: portraitOf(trainer), name: trainer.name, text: line });
      }
      const badge = badgeOfLeader(trainer.id);
      if (badge !== undefined) {
        await dialogue.say(obtainedLine("badge.got", { badge: badgeName(badge) }));
      }
    }
    const site = siteOfTrainer(trainer.id);
    if (site === undefined) {
      return;
    }
    if (won) {
      if (nextSiteOpponents(requireAdventure(), site.id).length === 0) {
        await giveSiteReward(dialogue, site);
      }
    } else if (site.restartsOnDefeat === true) {
      await dialogue.say(narrationLine("league.lost"));
    }
  }
}

/**
 * Quatre capacités déjà connues : laquelle oublier, ou renoncer à la nouvelle. Chaque question vit dans
 * la sauvegarde jusqu'à sa réponse : la carte la repose si la page s'est fermée avant. Un Pokémon au
 * PC répond aussi ; un Pokémon parti, ou qui connaît déjà la capacité, n'a plus rien à répondre.
 * `lines` : le combat qui vient de finir, où un Pokémon garde le nom d'avant son évolution ; ce que
 * l'évolution propose attend qu'elle soit montrée.
 */
export async function askPendingMoves(
  dialogue: Pick<DialogueBox, "say" | "choose">,
  lines: readonly OutcomeLine[] = [],
): Promise<void> {
  const evolutions = lines.filter((line) => line.kind === "evolved");
  for (const pending of [...requireAdventure().pendingMoves]) {
    const { uid, moveId } = pending;
    if (evolutions.some((line) => line.uid === uid && line.wantsToLearn.includes(moveId))) {
      continue;
    }
    const settle = (forgotten?: string): void => {
      updateAdventure((draft) => {
        draft.pendingMoves = draft.pendingMoves.filter((entry) => entry !== pending);
        const target = ownedByUid(draft, uid);
        if (target !== undefined) {
          target.moveIds = target.moveIds.map((id) => (id === forgotten ? moveId : id));
        }
      });
    };
    const pokemon = ownedByUid(requireAdventure(), uid);
    if (pokemon === undefined || pokemon.moveIds.includes(moveId)) {
      settle();
      continue;
    }
    const before = lines.find((line) => line.kind === "wantsToLearn" && line.uid === uid);
    const species = before?.kind === "wantsToLearn" ? before.species : pokemon.species;
    const names = { pokemon: pokemonName(species), move: moveName(moveId) };
    const known = [...pokemon.moveIds];
    const choice = await dialogue.choose(narrationLine("outcome.wantsToLearn", names), [
      ...known.map(moveName),
      story("outcome.dontLearn"),
    ]);
    const old = known[choice];
    settle(old);
    await dialogue.say(
      old === undefined
        ? narrationLine("outcome.didNotLearn", names)
        : narrationLine("outcome.forgot", { ...names, old: moveName(old) }),
    );
  }
}

function ownedByUid(save: AdventureSave, uid: string): OwnedPokemon | undefined {
  return [...save.team, ...save.box].find((pokemon) => pokemon.uid === uid);
}

function outcomeText(line: ToldLine): string {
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

/** Tous les dresseurs d'un lieu sont battus : sa récompense, écrite avant d'être annoncée. */
export async function giveSiteReward(
  dialogue: Pick<DialogueBox, "say" | "sayAll">,
  site: StorySite<StoryKey>,
): Promise<void> {
  const save = updateAdventure((draft) => {
    if (site.reward.keyItem !== undefined && !draft.keyItems.includes(site.reward.keyItem)) {
      draft.keyItems.push(site.reward.keyItem);
    }
    setFlag(draft, site.reward.flag ?? site.id);
    if (site.reward.item !== undefined) {
      addItem(draft, site.reward.item);
    }
  });
  if (site.reward.flag === regionOf(save).story.championFlag) {
    await dialogue.sayAll([
      spokenLine(
        { by: { portrait: "oak", name: "person.oak" }, text: "oak.hallOfFame" },
        { name: save.playerName },
      ),
      narrationLine(site.reward.text, {
        team: save.team.map((pokemon) => pokemonName(pokemon.species)).join(", "),
      }),
      narrationLine("travel.open"),
    ]);
    return;
  }
  await dialogue.say(obtainedLine(site.reward.text));
}
