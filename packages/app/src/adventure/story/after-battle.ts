import { type AdventureTrainer, BICYCLE, type StorySite } from "@pokemon-tactic/data";
import type { BattleOutcomeRewards } from "@pokemon-tactic/render-ports";
import {
  type AdventureBattleOutcome,
  type AdventureReturn,
  applyAdventureOutcome,
  encounterTrainers,
  isIntroBattle,
  isRescue,
  type OutcomeLine,
} from "../campaign/adventure-combat";
import type { AdventureSave, OwnedPokemon } from "../campaign/adventure-save";
import { requireAdventure, updateAdventure } from "../campaign/adventure-store";
import { finishedRegionCount, OPENS_AFTER } from "../campaign/finished-regions";
import { opensFlight } from "../campaign/flight";
import { buildOutcomeRewards } from "../campaign/outcome-rewards";
import type { DialogueBox } from "../dialogue/dialogue-box";
import { regionalKey } from "./regional-text";
import { badgeOfLeader, regionOf, rivalPerson } from "./regions";
import { receiveSiteReward } from "./story-gain";
import {
  leaderSpeech,
  moveName,
  narrationLine,
  obtainedLine,
  pokemonName,
  rivalLine,
  spokenLine,
  visitLines,
} from "./story-lines";
import { badgeName, type StoryKey, story } from "./story-text";
import { legendsAt, nextSiteOpponents, siteOfTrainer } from "./storyline";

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

/**
 * L'après-combat de l'Aventure, sur l'écran de combat (plan 311) : dialogues, panneau de fin,
 * capacités à apprendre, puis la carte. Le résultat s'écrit d'un seul coup avant la première
 * réplique : fermer la page ensuite ne perd ni ne recompte rien.
 */
export class AfterBattle {
  private settled: SettledBattle | null = null;
  private leaving = false;

  constructor(private readonly host: AfterBattleHost) {}

  /** Le combat est fini, ou abandonné : les dialogues, puis le panneau de fin. Une fuite rentre droit à la carte. */
  async end(showPanel: (rewards: BattleOutcomeRewards | undefined) => void): Promise<void> {
    if (this.settled !== null) {
      return;
    }
    const settled = this.settle();
    if (settled.outcome.fled) {
      await this.leave();
      return;
    }
    await this.tell(settled);
    this.host.dialogue.close();
    showPanel(settled.rewards);
  }

  /** « Continuer » sur le panneau. */
  async leave(): Promise<void> {
    const settled = this.settled;
    if (this.leaving || settled === null) {
      return;
    }
    this.leaving = true;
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

  private async tell({ outcome, lines }: SettledBattle): Promise<void> {
    const dialogue = this.host.dialogue;
    await dialogue.say(narrationLine(outcome.won ? "outcome.won" : "outcome.lost"));
    // Expérience, niveaux, capacités et argent sont sur le panneau (plan 258) : ils ne se disent pas ici.
    for (const line of lines) {
      if (line.kind === "captured") {
        await dialogue.say(
          narrationLine(line.toBox ? "outcome.capturedBox" : "outcome.captured", {
            pokemon: pokemonName(line.species),
          }),
        );
      } else if (line.kind === "defeat") {
        await dialogue.say(narrationLine(line.lost > 0 ? "outcome.defeat" : "outcome.defeatRival"));
      }
    }
    const { nodeId } = outcome.encounter;
    for (const { species } of legendsAt(requireAdventure(), nodeId)) {
      if (outcome.encounter.kind === "wild" && outcome.encounter.foes[0]?.species === species) {
        await dialogue.say(narrationLine("legend.stays", { pokemon: pokemonName(species) }));
      }
    }
    const { rescue, end } = regionOf(requireAdventure()).story.intro;
    if (rescue !== undefined && isRescue(outcome.encounter)) {
      const thanks = outcome.won ? rescue.won : rescue.lost;
      await dialogue.sayAll([thanks, ...end].map((line) => spokenLine(line)));
      return;
    }
    // Seuls ceux qui se battent seuls ont une réplique : le premier du groupe suffit.
    // En revanche, tout est déjà dit et donné : ni badge, ni récompense du lieu.
    const { encounter } = outcome;
    const isRematch = encounter.kind === "trainer" && encounter.rematch === true;
    const [trainer] = encounterTrainers(encounter);
    if (trainer !== undefined && !isRematch) {
      await this.trainerReply(trainer, outcome.won, lines);
    }
  }

  /** La réplique du dresseur, puis ce qu'il laisse : badge, récompense du lieu. */
  private async trainerReply(
    trainer: AdventureTrainer,
    won: boolean,
    lines: readonly OutcomeLine[],
  ): Promise<void> {
    const dialogue = this.host.dialogue;
    const save = requireAdventure();
    const { intro } = regionOf(save).story;
    if (intro.battle !== undefined && isIntroBattle(save, trainer)) {
      await dialogue.sayAll([
        rivalLine(save, trainer, won ? intro.battle.won : intro.battle.lost),
        spokenLine(intro.battle.after),
      ]);
      return;
    }
    if (trainer.kind === "champion" || trainer.kind === "rival") {
      const rival = rivalPerson(save, trainer);
      const beaten = (trainer.kind === "champion" ? rival.champion?.won : undefined) ?? rival.won;
      await dialogue.say(rivalLine(save, trainer, won ? beaten : rival.lost));
    } else if (won) {
      const line = leaderSpeech(trainer, "won");
      if (line !== null) {
        await dialogue.say(line);
      }
      const badge = badgeOfLeader(trainer.id);
      if (badge !== undefined) {
        await dialogue.say(
          obtainedLine(regionalKey(save, "badge.got"), { badge: badgeName(badge) }),
        );
        if (opensFlight(save, badge)) {
          await dialogue.say(
            obtainedLine("travel.license", { region: story(regionOf(save).name) }),
          );
        }
      }
      for (const line of lines) {
        if (line.kind === "machine") {
          await dialogue.say(obtainedLine("machine.got", { move: moveName(line.moveId) }));
        }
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
      await dialogue.say(narrationLine(regionalKey(requireAdventure(), "league.lost")));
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

/** Tous les dresseurs d'un lieu sont battus : sa récompense, écrite avant d'être annoncée. */
export async function giveSiteReward(
  dialogue: Pick<DialogueBox, "say" | "sayAll">,
  site: StorySite<StoryKey>,
): Promise<void> {
  const { keyItem, text, ifOwned } = site.reward;
  const owned = keyItem !== undefined && requireAdventure().keyItems.includes(keyItem);
  const save = updateAdventure((draft) => receiveSiteReward(draft, site));
  const { championFlag, congratulations, professor } = regionOf(save).story;
  /** Le professeur s'il est venu à la Ligue, sinon qui félicite. */
  const herald =
    congratulations.find(({ by }) => by?.name === professor.by.name) ??
    congratulations[0] ??
    professor;
  if (site.reward.flag === championFlag) {
    await dialogue.sayAll([
      ...visitLines(save, congratulations),
      narrationLine(text, {
        team: save.team.map((pokemon) => pokemonName(pokemon.species)).join(", "),
      }),
      // Le permis international ne se reçoit qu'une fois, à la première Ligue.
      ...(finishedRegionCount(save) === OPENS_AFTER.worldFlight
        ? [spokenLine({ by: herald.by, text: "travel.beyond" }), obtainedLine("travel.open")]
        : []),
    ]);
    return;
  }
  await dialogue.say(obtainedLine(owned && ifOwned !== undefined ? ifOwned.text : text));
  if (keyItem === BICYCLE && !owned) {
    await dialogue.say(narrationLine("ride.howTo"));
  }
}
