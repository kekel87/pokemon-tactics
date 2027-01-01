import { experienceForLevel, MAX_LEVEL } from "@pokemon-tactic/core";
import { type AdventureTrainer, adventureSpecies } from "@pokemon-tactic/data";
import type { BattleOutcomeGrowth, BattleOutcomeRewards } from "@pokemon-tactic/render-ports";
import { regionOf } from "../story/regions";
import { trainerName } from "../story/trainer-text";
import {
  type AdventureBattleOutcome,
  applyAdventureOutcome,
  encounterTrainers,
} from "./adventure-combat";
import type { AdventureSave, OwnedPokemon } from "./adventure-save";

/** La part de la barre d'XP remplie dans le niveau actuel, de 0 à 1 ; pleine au niveau maximal. */
export function experienceProgress(species: string, level: number, experience: number): number {
  if (level >= MAX_LEVEL) {
    return 1;
  }
  const rate = adventureSpecies(species).growthRate;
  const floor = experienceForLevel(rate, level);
  const ceiling = experienceForLevel(rate, level + 1);
  return Math.min(1, Math.max(0, (experience - floor) / Math.max(1, ceiling - floor)));
}

/** En dessous, « ×1 » ne dirait rien. */
const SHOWN_CATCH_UP = 1.05;

/**
 * Le Pokémon qui se nomme au bilan : un Dominant, dès son premier combat, avant qu'il ne mange l'herbe ;
 * ou celui qui se bat à côté de lui (Oyacata pour Nigirigon). Les étapes d'une épreuve d'Alola restent des sauvages.
 */
function dominantFaced(save: AdventureSave, lead: AdventureTrainer): AdventureTrainer | undefined {
  if (lead.boosts !== undefined) {
    return lead;
  }
  const titan = regionOf(save).trainers.find(
    ({ site, classId }) => classId === "titan" && site === lead.site,
  );
  return titan?.team[0]?.species === lead.team[0]?.species ? titan : titan && lead;
}

/**
 * Ce que le combat rapporte (plan 258), pour le panneau de fin : le bilan est appliqué à une copie de
 * la sauvegarde, la vraie s'écrit juste après (`AfterBattle`). Rien à montrer après une fuite ou une
 * victoire sans gain, sauf le nom d'un Dominant.
 */
export function buildOutcomeRewards(
  save: AdventureSave,
  outcome: AdventureBattleOutcome,
  moveName: (moveId: string) => string,
): BattleOutcomeRewards | undefined {
  const after = structuredClone(save);
  const lines = applyAdventureOutcome(after, outcome);
  const experience = lines.find((line) => line.kind === "experience")?.amount ?? 0;
  const money = lines.find((line) => line.kind === "money")?.amount ?? 0;
  const moneyLost = lines.find((line) => line.kind === "defeat")?.lost;
  const [lead] = encounterTrainers(outcome.encounter);
  const dominant = lead && dominantFaced(save, lead);
  if (experience === 0 && money === 0 && moneyLost === undefined && dominant === undefined) {
    return undefined;
  }
  const before = new Map(save.team.map((pokemon) => [pokemon.uid, pokemon]));
  const pokemon: BattleOutcomeGrowth[] = [];
  for (const grown of after.team) {
    const old: OwnedPokemon | undefined = before.get(grown.uid);
    if (old === undefined || old.level >= MAX_LEVEL || grown.experience === old.experience) {
      continue;
    }
    // Ce qu'une évolution apprend se dit après elle, sur la carte.
    const known = new Set([
      ...old.moveIds,
      ...lines.flatMap((line) =>
        line.kind === "evolved" && line.uid === grown.uid ? line.learned : [],
      ),
    ]);
    const catchUp = lines.find((line) => line.kind === "catchUp" && line.uid === grown.uid);
    pokemon.push({
      definitionId: old.species,
      levelBefore: old.level,
      levelAfter: grown.level,
      progressBefore: experienceProgress(old.species, old.level, old.experience),
      progressAfter: experienceProgress(grown.species, grown.level, grown.experience),
      ...(catchUp?.kind === "catchUp" && catchUp.factor >= SHOWN_CATCH_UP
        ? { catchUp: catchUp.factor }
        : {}),
      learnedMoves: grown.moveIds.filter((id) => !known.has(id)).map(moveName),
      wantsToLearn: lines.flatMap((line) =>
        line.kind === "wantsToLearn" && line.uid === grown.uid ? [moveName(line.moveId)] : [],
      ),
    });
  }
  return {
    experience,
    money,
    ...(moneyLost === undefined ? {} : { moneyLost }),
    balance: after.money,
    ...(dominant === undefined ? {} : { wildSide: trainerName(dominant) }),
    pokemon,
  };
}
