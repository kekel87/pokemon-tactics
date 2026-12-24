import { AdventureItemId } from "@pokemon-tactic/core";
import { getPokemonName, legendFlag, type QuestGoal } from "@pokemon-tactic/data";
import type { AdventureSave } from "../../adventure/campaign/adventure-save";
import { hasFlag } from "../../adventure/campaign/adventure-store";
import { badgeOfLeader, regionOf } from "../../adventure/story/regions";
import { badgeName, itemName } from "../../adventure/story/story-text";
import { Flag, giftFlag, isOwnRival, KeyItem, siteCleared } from "../../adventure/story/storyline";

/** Ce que coûte une étape de la trame. */
export interface StageRecord {
  readonly label: string;
  trainerBattles: number;
  wildBattles: number;
  /** Combats cherchés après une défaite, pour monter de niveau. */
  trainingBattles: number;
  /** Adversaire → défaites. */
  losses: Record<string, number>;
  captures: number;
  /** Tours du combat le plus long. */
  longestBattle: number;
  /** À la fin de l'étape. */
  levels: number[];
  money: number;
}

export interface RunReport {
  readonly starter: string;
  readonly seed: number;
  readonly stages: StageRecord[];
  /** La trame est finie : Mewtwo rencontré. */
  finished: boolean;
  /** Pourquoi la partie s'arrête avant d'avoir tout ramassé, ou `null`. */
  stop: string | null;
  /** Constat → nombre de fois. */
  readonly findings: Map<string, number>;
  /** Ce que la partie n'a jamais donné, une fois la trame finie. */
  missing: string[];
  team: string;
  battles: number;
}

export function newStage(label: string): StageRecord {
  return {
    label,
    trainerBattles: 0,
    wildBattles: 0,
    trainingBattles: 0,
    losses: {},
    captures: 0,
    longestBattle: 0,
    levels: [],
    money: 0,
  };
}

const FLAG_LABELS: Readonly<Record<string, string>> = {
  [Flag.ParcelReceived]: "Colis reçu",
  [Flag.ParcelDelivered]: "Colis livré",
  [Flag.SafariExplored]: "Parc Safari",
  [Flag.SilphFreed]: "Sylphe SARL",
  [Flag.HallOfFame]: "Ligue Pokémon",
  "legend:mewtwo": "Mewtwo",
};

export function goalLabel(goal: QuestGoal): string {
  switch (goal.kind) {
    case "badge":
      return badgeName(badgeOfLeader(goal.leaderId) ?? goal.leaderId);
    case "key":
      return itemName(goal.item);
    case "flag":
      return FLAG_LABELS[goal.flag] ?? goal.flag;
  }
}

/** Récompenses, objets, dons, légendaires et dresseurs que la partie n'a jamais croisés. */
export function neverGiven(save: AdventureSave, offered: ReadonlySet<string>): string[] {
  const { trainers, story } = regionOf(save);
  const missing: string[] = [];
  for (const [leader, badge] of Object.entries(story.badgeOfLeader)) {
    if (!save.badges.includes(badge)) {
      missing.push(`${badgeName(badge)} (${leader})`);
    }
  }
  for (const item of Object.values(KeyItem)) {
    if (!save.keyItems.includes(item)) {
      missing.push(itemName(item));
    }
  }
  for (const site of story.sites) {
    if (!siteCleared(save, site)) {
      missing.push(`récompense de « ${site.id} »`);
    }
  }
  for (const item of Object.values(AdventureItemId)) {
    if (!offered.has(item)) {
      missing.push(`${itemName(item)}, ni vendu ni donné`);
    }
  }
  for (const gift of story.gifts) {
    if (!hasFlag(save, giftFlag(gift))) {
      missing.push(`don « ${gift.id} » (${gift.nodeId})`);
    }
  }
  for (const { species } of story.legends) {
    if (!hasFlag(save, legendFlag(species))) {
      missing.push(`rencontre de ${getPokemonName(species, "fr")}`);
    }
  }
  const standing = trainers.filter(
    (trainer) =>
      !save.defeatedTrainers.includes(trainer.id) &&
      ((trainer.kind !== "rival" && trainer.kind !== "champion") || isOwnRival(save, trainer)),
  );
  if (standing.length > 0) {
    const who = standing.map((trainer) => `${trainer.name}, ${trainer.site ?? trainer.nodeId}`);
    missing.push(`${standing.length} dresseur(s) jamais battu(s) (${who.join(" ; ")})`);
  }
  return missing;
}

const pad = (value: string | number, width: number): string => String(value).padStart(width);

export function formatRun(run: RunReport): string {
  const lines = [
    `=== ${getPokemonName(run.starter, "fr")}, graine ${run.seed} : ${
      run.finished ? "Kanto terminé" : "ARRÊTÉ"
    }, ${run.battles} combats ===`,
  ];
  if (run.stop !== null) {
    lines.push(`Arrêt${run.finished ? " après Mewtwo" : ""} : ${run.stop}`);
  }
  lines.push(
    `${"Étape".padEnd(20)} dress. sauv. entr. capt. défaites niveaux       argent  tours max`,
  );
  for (const stage of run.stages) {
    const lost = Object.values(stage.losses).reduce((sum, count) => sum + count, 0);
    const levels =
      stage.levels.length === 0
        ? "-"
        : `${Math.min(...stage.levels)}-${Math.max(...stage.levels)} (${stage.levels.length})`;
    lines.push(
      [
        stage.label.padEnd(20),
        pad(stage.trainerBattles, 6),
        pad(stage.wildBattles, 5),
        pad(stage.trainingBattles, 5),
        pad(stage.captures, 5),
        pad(lost, 8),
        levels.padEnd(13),
        pad(stage.money, 7),
        pad(stage.longestBattle, 10),
      ].join(" "),
    );
  }
  const losses = run.stages.flatMap((stage) => Object.entries(stage.losses));
  if (losses.length > 0) {
    lines.push(`Défaites : ${losses.map(([foe, count]) => `${foe} ×${count}`).join(", ")}`);
  }
  lines.push(`Équipe : ${run.team}`);
  if (run.missing.length > 0) {
    lines.push("Jamais donné ni croisé :", ...run.missing.map((entry) => `  - ${entry}`));
  }
  lines.push(
    run.findings.size === 0
      ? "Constats : aucun par les contrôles du robot, non exhaustif."
      : "Constats :",
    ...[...run.findings].map(([text, count]) => `  - ${text}${count > 1 ? ` (×${count})` : ""}`),
  );
  return lines.join("\n");
}
