import { loadData } from "@pokemon-tactic/data";
import { describe, expect, it } from "vitest";
import { ActionKind } from "../enums/action-kind";
import { AuraKind } from "../enums/aura-kind";
import { DefensiveKind } from "../enums/defensive-kind";
import { Direction } from "../enums/direction";
import { EntryHazardKind } from "../enums/entry-hazard-kind";
import { HeldItemId } from "../enums/held-item-id";
import { PokemonType } from "../enums/pokemon-type";
import { StatName } from "../enums/stat-name";
import { StatusType } from "../enums/status-type";
import { TerrainType } from "../enums/terrain-type";
import { Weather } from "../enums/weather";
import { ALLY_TILE, CASTER_TILE, FOE_TILE, MockPokemon, setupMove, volatile } from "../testing";
import type { AiProfile } from "../types/ai-profile";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { SemiInvulnerableState } from "../types/semi-invulnerable-state";
import { scoreAction } from "./action-scorer";
import { HARD_PROFILE, MEDIUM_PROFILE } from "./ai-profiles";

type Mon = Partial<PokemonInstance>;

interface Situation {
  caster?: Mon;
  foe?: Mon;
  ally?: Mon;
  weather?: Weather;
}

interface Judgment {
  moveId: string;
  at?: Position;
  /** The AI must want to play the move here... */
  worthIt: Situation;
  /** ...and must refuse it, or see nothing in it, here. */
  pointless: Record<string, Situation>;
}

const registry = new Map(loadData().moves.map((move) => [move.id, move]));

function score(
  moveId: string,
  situation: Situation,
  at: Position = FOE_TILE,
  profile: AiProfile = HARD_PROFILE,
): number {
  const { engine, state } = setupMove(moveId, situation);
  return scoreAction(
    { kind: ActionKind.UseMove, pokemonId: "caster", moveId, targetPosition: at },
    state,
    registry,
    engine,
    profile,
  );
}

const stages = (changes: Partial<PokemonInstance["statStages"]>): Mon => ({
  statStages: { ...MockPokemon.base.statStages, ...changes },
});
const status = (type: StatusType): Mon => ({ statusEffects: [{ type, remainingTurns: null }] });

const attacker: Mon = { moveIds: ["earthquake"] };
const dying: Mon = { currentHp: 5 };
const awayFromHome: Mon = { spawnPosition: { x: 5, y: 5 } };
const boosted = stages({ [StatName.Attack]: 4 });
const lowered = stages({ [StatName.Attack]: -4 });
const shielded: Mon = {
  activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 },
};

const JUDGMENTS: Judgment[] = [
  {
    moveId: "curse",
    worthIt: { caster: { definitionId: "gastly" } },
    pointless: {
      "on a foe already cursed": {
        caster: { definitionId: "gastly" },
        foe: volatile(StatusType.Cursed),
      },
    },
  },
  {
    moveId: "trick",
    worthIt: { foe: { heldItemId: HeldItemId.Leftovers } },
    pointless: {
      "when its own item never leaves it": {
        caster: { heldItemId: HeldItemId.IronBall, lockedHeldItemIds: [HeldItemId.IronBall] },
        foe: { heldItemId: HeldItemId.Leftovers },
      },
    },
  },
  {
    moveId: "endeavor",
    worthIt: { caster: dying },
    pointless: { "at equal health": {}, "on a weaker foe": { foe: dying } },
  },
  {
    moveId: "transform",
    worthIt: {
      foe: { combatStats: { ...MockPokemon.base.combatStats, attack: 400, speed: 400 } },
    },
    pointless: { "into an equal": {} },
  },
  {
    moveId: "belly-drum",
    at: CASTER_TILE,
    worthIt: {},
    pointless: {
      "without the HP to pay": { caster: { currentHp: 180 } },
      "with Attack at its peak": { caster: stages({ [StatName.Attack]: 6 }) },
      "with Contestation": { caster: { abilityId: "contrary" } },
    },
  },
  {
    moveId: "heart-swap",
    worthIt: { foe: boosted },
    pointless: { "for lowered stats": { foe: lowered }, "with nothing to swap": {} },
  },
  {
    moveId: "topsy-turvy",
    worthIt: { foe: boosted },
    pointless: { "on a weakened foe": { foe: lowered } },
  },
  {
    moveId: "psych-up",
    worthIt: { foe: boosted },
    pointless: { "when better boosted": { caster: boosted } },
  },
  {
    moveId: "haze",
    at: CASTER_TILE,
    worthIt: { foe: boosted },
    pointless: { "against its own boosts": { caster: boosted }, "with nothing to erase": {} },
  },
  {
    moveId: "disable",
    worthIt: { foe: { lastUsedMoveId: "earthquake" } },
    pointless: {
      "before the foe has played": {},
      twice: { foe: { lastUsedMoveId: "earthquake", ...volatile(StatusType.Disabled, 3) } },
    },
  },
  {
    moveId: "encore",
    worthIt: { foe: { lastUsedMoveId: "growl" } },
    pointless: { "before the foe has played": {} },
  },
  {
    moveId: "taunt",
    worthIt: { foe: { moveIds: ["growl", "leer"] } },
    pointless: { twice: { foe: volatile(StatusType.Taunted, 3) } },
  },
  {
    moveId: "wish",
    at: ALLY_TILE,
    worthIt: { ally: { currentHp: 100 } },
    pointless: { "for a healthy ally": { ally: {} } },
  },
  {
    moveId: "wish",
    at: CASTER_TILE,
    worthIt: { caster: { currentHp: 100 } },
    pointless: { "when unhurt": {} },
  },
  {
    moveId: "heal-pulse",
    at: ALLY_TILE,
    worthIt: { ally: { currentHp: 100 } },
    pointless: { "for a healthy ally": { ally: {} } },
  },
  {
    moveId: "baton-pass",
    at: ALLY_TILE,
    worthIt: { caster: boosted, ally: {} },
    pointless: { "with no boost to pass": { ally: {} } },
  },
  {
    moveId: "sleep-talk",
    at: CASTER_TILE,
    worthIt: { caster: status(StatusType.Asleep) },
    pointless: { awake: {} },
  },
  {
    moveId: "gastro-acid",
    worthIt: { foe: { abilityId: "huge-power" } },
    pointless: { "without an ability to erase": { foe: { abilityId: undefined } } },
  },
  {
    moveId: "yawn",
    worthIt: {},
    pointless: {
      "on a foe with a status": { foe: status(StatusType.Burned) },
      "on a drowsy foe": { foe: { drowsyTurns: 1 } },
      "on a Clone": { foe: { substituteHp: 100 } },
    },
  },
  {
    moveId: "after-you",
    at: ALLY_TILE,
    worthIt: { ally: { moveIds: ["earthquake"] } },
    pointless: {
      "for an ally that cannot attack": { ally: { moveIds: ["growl"] } },
      "for an ally underground": {
        ally: {
          moveIds: ["earthquake"],
          semiInvulnerableState: SemiInvulnerableState.Burrowing,
        },
      },
    },
  },
  {
    moveId: "final-gambit",
    worthIt: { caster: { currentHp: 30 }, foe: { ...attacker, currentHp: 20 } },
    pointless: {
      "that does not finish the foe": { caster: { currentHp: 390 }, ally: {} },
      "that only a type weakness would finish": {
        caster: { currentHp: 150 },
        foe: { typeOverride: [PokemonType.Normal], currentHp: 200 },
        ally: {},
      },
      "by the last of the team": { caster: dying, foe: attacker },
    },
  },
  {
    moveId: "healing-wish",
    at: ALLY_TILE,
    worthIt: { caster: dying, foe: attacker, ally: { currentHp: 50 } },
    pointless: {
      "by a healthy user": { ally: { currentHp: 200 } },
      "for a healthy ally": { caster: dying, foe: attacker, ally: {} },
      "by a healthy user, to revive": { ally: { currentHp: 0 } },
    },
  },
  {
    moveId: "hypnosis",
    worthIt: {},
    pointless: { "on a Clone": { foe: { substituteHp: 100 } } },
  },
  {
    moveId: "memento",
    worthIt: { caster: dying, foe: attacker, ally: {} },
    pointless: {
      "by a healthy user": { foe: attacker, ally: {} },
      "by the last of the team": { caster: dying, foe: attacker },
      "on a foe already at its lowest": {
        caster: dying,
        ally: {},
        foe: { ...attacker, ...stages({ [StatName.Attack]: -6, [StatName.SpAttack]: -6 }) },
      },
    },
  },
  {
    moveId: "explosion",
    at: CASTER_TILE,
    worthIt: { caster: dying, foe: { ...attacker, currentHp: 20 } },
    pointless: {
      "without a K.O.": { caster: dying, foe: attacker },
      "that kills an ally": {
        caster: dying,
        foe: { ...attacker, currentHp: 20 },
        ally: { currentHp: 20 },
      },
    },
  },
  {
    moveId: "magnet-rise",
    at: CASTER_TILE,
    worthIt: { foe: attacker },
    pointless: { "against no Ground attack": { foe: { moveIds: ["tackle"] } } },
  },
  {
    moveId: "destiny-bond",
    at: CASTER_TILE,
    worthIt: { caster: dying, foe: attacker },
    pointless: { "out of danger": { foe: attacker } },
  },
  {
    moveId: "follow-me",
    at: CASTER_TILE,
    worthIt: { ally: {} },
    pointless: { "with nobody around": { ally: {}, foe: { position: { x: 5, y: 5 } } } },
  },
  {
    moveId: "rage-powder",
    at: CASTER_TILE,
    worthIt: { ally: {} },
    pointless: { "on a Grass type": { ally: {}, foe: { definitionId: "bulbasaur" } } },
  },
  {
    moveId: "tailwind",
    at: CASTER_TILE,
    worthIt: { ally: {} },
    pointless: {},
  },
  {
    moveId: "horn-drill",
    worthIt: {},
    pointless: { "against Fermeté": { foe: { abilityId: "sturdy" } } },
  },
  {
    moveId: "skill-swap",
    worthIt: { foe: { abilityId: "huge-power" } },
    pointless: { "to give away its own": { caster: { abilityId: "huge-power" } } },
  },
  {
    moveId: "role-play",
    worthIt: { foe: { abilityId: "speed-boost" } },
    pointless: { "for a handicap": { foe: { abilityId: "truant" } } },
  },
  {
    moveId: "ally-switch",
    at: ALLY_TILE,
    worthIt: { caster: dying, foe: attacker, ally: {} },
    pointless: { "out of danger": { foe: attacker, ally: {} } },
  },
  {
    moveId: "gravity",
    at: CASTER_TILE,
    worthIt: { foe: { abilityId: "levitate" } },
    pointless: { "against a grounded foe": {} },
  },
  {
    moveId: "magic-room",
    at: CASTER_TILE,
    worthIt: { foe: { heldItemId: HeldItemId.Leftovers } },
    pointless: { "against a foe without an item": {} },
  },
  {
    moveId: "rest",
    at: CASTER_TILE,
    worthIt: { caster: { currentHp: 60 } },
    pointless: { "in good health": {} },
  },
  {
    moveId: "shift-gear",
    at: CASTER_TILE,
    worthIt: {},
    pointless: {
      "at its peak": { caster: stages({ [StatName.Attack]: 6, [StatName.Speed]: 6 }) },
    },
  },
  {
    moveId: "crafty-shield",
    at: CASTER_TILE,
    worthIt: { foe: { moveIds: ["toxic"] } },
    pointless: { "against attacks alone": { foe: { moveIds: ["tackle"] } } },
  },
  {
    moveId: "growl",
    worthIt: { foe: attacker },
    pointless: {
      "behind Vigilance": {
        foe: {
          ...attacker,
          activeDefense: { kind: DefensiveKind.CraftyShield, appliedAtAction: 0 },
        },
      },
    },
  },
  {
    // Its Dark moves are twice as strong on a Ghost.
    moveId: "trick-or-treat",
    worthIt: { caster: { moveIds: ["trick-or-treat", "crunch"] } },
    pointless: {
      "on a Ghost": { foe: { typeOverride: [PokemonType.Ghost] } },
      "without a move that gains by it": {},
      "behind a Clone": {
        caster: { moveIds: ["trick-or-treat", "crunch"] },
        foe: { substituteHp: 100 },
      },
    },
  },
  {
    moveId: "forests-curse",
    worthIt: { caster: { moveIds: ["forests-curse", "flamethrower"] } },
    pointless: {
      "on a Grass type": {
        caster: { moveIds: ["forests-curse", "flamethrower"] },
        foe: { typeOverride: [PokemonType.Grass] },
      },
      "without a move that gains by it": {},
    },
  },
  {
    moveId: "electrify",
    worthIt: { caster: { typeOverride: [PokemonType.Ground] }, foe: attacker },
    pointless: {
      "on a foe it would arm": { caster: { typeOverride: [PokemonType.Water] }, foe: attacker },
      "on a foe that never strikes": {
        caster: { typeOverride: [PokemonType.Ground] },
        foe: { moveIds: ["growl"] },
      },
      "twice on the same foe": {
        caster: { typeOverride: [PokemonType.Ground] },
        foe: { ...attacker, ...volatile(StatusType.Electrified, 1) },
      },
    },
  },
  {
    moveId: "parting-shot",
    worthIt: { foe: attacker },
    pointless: {
      "on a foe already at the lowest": { foe: stages({ attack: -6, spAttack: -6 }) },
      "against Corps Sain": { foe: { abilityId: "clear-body" } },
      "against Anti-Bruit": { foe: { abilityId: "soundproof" } },
    },
  },
  {
    moveId: "shore-up",
    at: CASTER_TILE,
    worthIt: { caster: { currentHp: 150 } },
    pointless: { "at full health": {} },
  },
  {
    moveId: "purify",
    at: ALLY_TILE,
    worthIt: { ally: status(StatusType.Burned), caster: { currentHp: 150 } },
    pointless: {
      "for a healthy ally": { ally: {}, caster: { currentHp: 150 } },
      "for an ally behind its Clone": { ally: { ...status(StatusType.Burned), substituteHp: 100 } },
    },
  },
  {
    moveId: "clangorous-soul",
    at: CASTER_TILE,
    worthIt: {},
    pointless: {
      "without the HP to pay": { caster: { currentHp: 120 } },
      "with every stat at its peak": {
        caster: stages({
          [StatName.Attack]: 6,
          [StatName.Defense]: 6,
          [StatName.SpAttack]: 6,
          [StatName.SpDefense]: 6,
          [StatName.Speed]: 6,
        }),
      },
    },
  },
  {
    moveId: "fairy-lock",
    at: CASTER_TILE,
    worthIt: {},
    pointless: {
      "against a Ghost": { foe: { typeOverride: [PokemonType.Ghost] } },
      "on a foe already held": { foe: volatile(StatusType.Trapped) },
    },
  },
  {
    moveId: "kings-shield",
    at: CASTER_TILE,
    worthIt: { foe: { moveIds: ["tackle"] } },
    pointless: {
      "against status moves alone": { foe: { moveIds: ["toxic"] } },
      "two turns in a row": {
        caster: { previousTurnMoveId: "kings-shield" },
        foe: { moveIds: ["tackle"] },
      },
    },
  },
  {
    moveId: "baneful-bunker",
    at: CASTER_TILE,
    worthIt: { foe: { moveIds: ["toxic"] } },
    pointless: {
      "with nothing to stop": { foe: { moveIds: ["splash"] } },
      "two turns in a row": {
        caster: { previousTurnMoveId: "baneful-bunker" },
        foe: { moveIds: ["tackle"] },
      },
    },
  },
  {
    moveId: "spectral-thief",
    worthIt: { foe: stages({ attack: 2 }) },
    pointless: {
      "on a Normal type": { foe: { typeOverride: [PokemonType.Normal] } },
      "on Blockhaus": {
        foe: { activeDefense: { kind: DefensiveKind.BanefulBunker, appliedAtAction: 0 } },
      },
    },
  },
  {
    moveId: "obstruct",
    at: CASTER_TILE,
    worthIt: { foe: { moveIds: ["tackle"] } },
    pointless: {
      "against status moves alone": { foe: { moveIds: ["toxic"] } },
      "two turns in a row": {
        caster: { previousTurnMoveId: "obstruct" },
        foe: { moveIds: ["tackle"] },
      },
    },
  },
  {
    moveId: "silk-trap",
    at: CASTER_TILE,
    worthIt: { foe: { moveIds: ["tackle"] } },
    pointless: {
      "against status moves alone": { foe: { moveIds: ["toxic"] } },
      "two turns in a row": {
        caster: { previousTurnMoveId: "silk-trap" },
        foe: { moveIds: ["tackle"] },
      },
    },
  },
  {
    moveId: "burning-bulwark",
    at: CASTER_TILE,
    worthIt: { foe: { moveIds: ["tackle"] } },
    pointless: {
      "against status moves alone": { foe: { moveIds: ["toxic"] } },
      "two turns in a row": {
        caster: { previousTurnMoveId: "burning-bulwark" },
        foe: { moveIds: ["tackle"] },
      },
    },
  },
  {
    moveId: "fillet-away",
    at: CASTER_TILE,
    worthIt: {},
    pointless: {
      "without the HP to pay": { caster: { currentHp: 200 } },
      "with Contestation": { caster: { abilityId: "contrary" } },
      "with every stat at its peak": {
        caster: stages({
          [StatName.Attack]: 6,
          [StatName.SpAttack]: 6,
          [StatName.Speed]: 6,
        }),
      },
    },
  },
  {
    moveId: "bide",
    at: CASTER_TILE,
    worthIt: { foe: { moveIds: ["tackle"] } },
    pointless: {
      "against a foe that cannot strike": { foe: { moveIds: ["growl"] } },
      "when too frail to wait": { foe: { moveIds: ["tackle"] }, caster: { currentHp: 100 } },
    },
  },
  {
    moveId: "geomancy",
    at: CASTER_TILE,
    worthIt: {},
    pointless: {
      "at the ceiling": {
        caster: stages({
          [StatName.SpAttack]: 6,
          [StatName.SpDefense]: 6,
          [StatName.Speed]: 6,
        }),
      },
    },
  },
  {
    moveId: "gear-up",
    at: CASTER_TILE,
    worthIt: { caster: { abilityId: "plus" } },
    pointless: { "with neither Plus nor Minus around": { ally: {} } },
  },
  {
    moveId: "victory-dance",
    at: CASTER_TILE,
    worthIt: {},
    pointless: {
      "with everything at its peak": {
        caster: stages({ [StatName.Attack]: 6, [StatName.Defense]: 6, [StatName.Speed]: 6 }),
      },
    },
  },
  {
    moveId: "shelter",
    at: CASTER_TILE,
    worthIt: { foe: attacker },
    pointless: { "with Defense at its peak": { caster: stages({ [StatName.Defense]: 6 }) } },
  },
  {
    moveId: "revival-blessing",
    at: ALLY_TILE,
    worthIt: { ally: { currentHp: 0 } },
    pointless: {
      "on an ally still standing": { ally: { currentHp: 10 } },
      "a second time": { caster: { hasRevivedAlly: true }, ally: { currentHp: 0 } },
    },
  },
  {
    moveId: "decorate",
    at: ALLY_TILE,
    worthIt: { ally: {} },
    pointless: {
      "on an ally at its peak": {
        ally: stages({ [StatName.Attack]: 6, [StatName.SpAttack]: 6 }),
      },
      "on an ally with Contraire": { ally: { abilityId: "contrary" } },
      "on an ally with Corps en Or": { ally: { abilityId: "good-as-gold" } },
      "on an ally behind its Clone": { ally: { substituteHp: 100 } },
    },
  },
  {
    moveId: "jungle-healing",
    at: CASTER_TILE,
    worthIt: { ally: { currentHp: 100 } },
    pointless: {
      "with everybody in good health": { ally: {} },
      "for its trainer, whom no healing reaches": {
        ally: { isTrainer: true, maxHp: 3, currentHp: 1 },
      },
    },
  },
  {
    moveId: "no-retreat",
    at: CASTER_TILE,
    worthIt: { caster: { moveIds: ["no-retreat", "tackle"] } },
    pointless: {
      "far from any foe": {
        caster: { moveIds: ["no-retreat", "tackle"] },
        foe: { position: { x: 5, y: 5 } },
      },
      twice: { caster: { moveIds: ["no-retreat", "tackle"], hasMadeLastStand: true } },
    },
  },
  {
    moveId: "octolock",
    worthIt: {},
    pointless: {
      "on a Ghost": { foe: { typeOverride: [PokemonType.Ghost] } },
      "on Contestation": { foe: { abilityId: "contrary" } },
      "on a Clone": { foe: { substituteHp: 100 } },
    },
  },
  {
    moveId: "teatime",
    at: CASTER_TILE,
    worthIt: { caster: { currentHp: 200, heldItemId: HeldItemId.SitrusBerry } },
    pointless: {
      "with no berry around": {},
      "for the sake of a wounded foe": {
        foe: { currentHp: 200, heldItemId: HeldItemId.SitrusBerry },
      },
      "in good health": { caster: { heldItemId: HeldItemId.SitrusBerry } },
      "to turn its berry against itself": {
        caster: { abilityId: "contrary", heldItemId: HeldItemId.LiechiBerry },
      },
    },
  },
  {
    moveId: "spicy-extract",
    worthIt: { foe: { moveIds: ["ember"] } },
    pointless: {
      "to arm a physical attacker": { foe: { moveIds: ["earthquake"] } },
      "on a Clone": { foe: { substituteHp: 100 } },
      "behind Abri": { foe: shielded },
    },
  },
  {
    moveId: "tidy-up",
    at: CASTER_TILE,
    worthIt: { caster: { moveIds: ["tidy-up", "tackle"] } },
    pointless: {
      "with its stats at their peak": {
        caster: {
          statStages: {
            ...MockPokemon.base.statStages,
            [StatName.Attack]: 6,
            [StatName.Speed]: 6,
          },
        },
      },
    },
  },
  {
    moveId: "doodle",
    worthIt: { foe: { abilityId: "speed-boost" } },
    pointless: {
      "for a handicap": { foe: { abilityId: "truant" } },
      "when all have it already": {
        caster: { abilityId: "speed-boost" },
        foe: { abilityId: "speed-boost" },
      },
      "behind a Clone": { foe: { abilityId: "speed-boost", substituteHp: 100 } },
    },
  },
];

const LOST_TURNS: Judgment[] = [
  { moveId: "roar", worthIt: { foe: awayFromHome }, pointless: { "on a foe already home": {} } },
  {
    moveId: "dream-eater",
    worthIt: { foe: status(StatusType.Asleep) },
    pointless: { "on a foe awake": {} },
  },
  {
    moveId: "burn-up",
    worthIt: { caster: { definitionId: "charmander" } },
    pointless: { "without the Fire type": { caster: { definitionId: "squirtle" } } },
  },
  {
    moveId: "double-shock",
    worthIt: { caster: { definitionId: "pikachu" } },
    pointless: { "without the Electric type": { caster: { definitionId: "squirtle" } } },
  },
  {
    moveId: "gigaton-hammer",
    worthIt: { caster: { previousTurnMoveId: "tackle" } },
    pointless: { "twice in a row": { caster: { previousTurnMoveId: "gigaton-hammer" } } },
  },
  {
    moveId: "spit-up",
    worthIt: { caster: { stockpileCount: 2 } },
    pointless: { "with nothing stored": {} },
  },
  {
    moveId: "poison-tail",
    worthIt: {},
    pointless: {
      "on an immune foe": { foe: { definitionId: "metagross" } },
      "on a foe underground": {
        foe: { semiInvulnerableState: SemiInvulnerableState.Burrowing },
      },
    },
  },
  {
    moveId: "thousand-arrows",
    worthIt: { foe: { definitionId: "gengar", abilityId: "levitate" } },
    pointless: { "against Absorbe-Terre": { foe: { abilityId: "earth-eater" } } },
  },
  {
    moveId: "flying-press",
    worthIt: {},
    pointless: { "on a Ghost": { foe: { definitionId: "gengar" } } },
  },
  {
    moveId: "core-enforcer",
    worthIt: {},
    pointless: { "on a Fairy": { foe: { definitionId: "clefairy" } } },
  },
  {
    moveId: "relic-song",
    worthIt: {},
    pointless: { "on a Ghost": { foe: { definitionId: "gengar" } } },
  },
  {
    moveId: "v-create",
    worthIt: {},
    pointless: { "against Torche": { foe: { abilityId: "flash-fire" } } },
  },
  {
    moveId: "water-shuriken",
    worthIt: {},
    pointless: { "against Absorb'Eau": { foe: { abilityId: "water-absorb" } } },
  },
  {
    moveId: "wildbolt-storm",
    worthIt: {},
    pointless: { "on a Ground type": { foe: { definitionId: "sandslash" } } },
  },
  {
    moveId: "tackle",
    worthIt: {},
    pointless: {
      "on Bouclier Royal": {
        foe: { activeDefense: { kind: DefensiveKind.KingsShield, appliedAtAction: 0 } },
      },
    },
  },
  {
    moveId: "hyperspace-hole",
    worthIt: { foe: { activeDefense: { kind: DefensiveKind.QuickGuard, appliedAtAction: 0 } } },
    pointless: { "against a Dark type": { foe: { typeOverride: [PokemonType.Dark] } } },
  },
  {
    moveId: "flame-burst",
    worthIt: {},
    pointless: { "against Torche": { foe: { abilityId: "flash-fire" } } },
  },
  {
    moveId: "natural-gift",
    worthIt: { caster: { heldItemId: HeldItemId.LiechiBerry } },
    pointless: { "without a berry": {} },
  },
  {
    moveId: "techno-blast",
    worthIt: { caster: { heldItemId: HeldItemId.BurnDrive }, foe: { definitionId: "gengar" } },
    pointless: { "on a Ghost without a Drive": { foe: { definitionId: "gengar" } } },
  },
  {
    moveId: "multi-attack",
    worthIt: { caster: { heldItemId: HeldItemId.FireMemory }, foe: { definitionId: "gengar" } },
    pointless: { "on a Ghost without a Memory": { foe: { definitionId: "gengar" } } },
  },
  {
    moveId: "revelation-dance",
    at: CASTER_TILE,
    worthIt: { caster: { typeOverride: [PokemonType.Fire] }, foe: { definitionId: "gengar" } },
    pointless: {
      "on a foe its type can't hurt": {
        caster: { typeOverride: [PokemonType.Normal] },
        foe: { definitionId: "gengar" },
      },
    },
  },
  {
    moveId: "plasma-fists",
    worthIt: {},
    pointless: { "on a Ground type": { foe: { definitionId: "sandslash" } } },
  },
  {
    moveId: "fusion-bolt",
    worthIt: {},
    pointless: { "on a Ground type": { foe: { definitionId: "sandslash" } } },
  },
  {
    moveId: "fusion-flare",
    worthIt: {},
    pointless: { "against Torche": { foe: { abilityId: "flash-fire" } } },
  },
  {
    moveId: "shadow-bone",
    worthIt: {},
    pointless: { "on a Normal type": { foe: { typeOverride: [PokemonType.Normal] } } },
  },
  {
    moveId: "shell-side-arm",
    worthIt: {},
    pointless: { "on a Steel type": { foe: { typeOverride: [PokemonType.Steel] } } },
  },
  {
    moveId: "strange-steam",
    at: CASTER_TILE,
    worthIt: {},
    pointless: {
      "behind Abri": {
        foe: { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
      },
    },
  },
  {
    moveId: "freezing-glare",
    worthIt: {},
    pointless: { "on a Dark type": { foe: { typeOverride: [PokemonType.Dark] } } },
  },
  {
    moveId: "thunderous-kick",
    worthIt: {},
    pointless: { "on a Ghost": { foe: { typeOverride: [PokemonType.Ghost] } } },
  },
  {
    moveId: "fiery-wrath",
    at: CASTER_TILE,
    worthIt: {},
    pointless: {
      "on a foe underground": { foe: { semiInvulnerableState: SemiInvulnerableState.Burrowing } },
    },
  },
  {
    moveId: "eerie-spell",
    worthIt: {},
    pointless: { "against Anti-Bruit": { foe: { abilityId: "soundproof" } } },
  },
  {
    moveId: "chloroblast",
    worthIt: { foe: { definitionId: "blastoise" } },
    pointless: { "against Herbivore": { foe: { abilityId: "sap-sipper" } } },
  },
  {
    moveId: "infernal-parade",
    worthIt: {},
    pointless: { "on a Normal type": { foe: { typeOverride: [PokemonType.Normal] } } },
  },
  {
    moveId: "ceaseless-edge",
    worthIt: {},
    pointless: {
      "behind Abri": {
        foe: { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
      },
    },
  },
  {
    moveId: "bitter-malice",
    worthIt: {},
    pointless: { "on a Normal type": { foe: { typeOverride: [PokemonType.Normal] } } },
  },
  {
    moveId: "esper-wing",
    worthIt: {},
    pointless: { "on a Dark type": { foe: { typeOverride: [PokemonType.Dark] } } },
  },
  {
    moveId: "mountain-gale",
    worthIt: {},
    pointless: {
      "behind Abri": {
        foe: { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
      },
    },
  },
  {
    moveId: "triple-arrows",
    worthIt: {},
    pointless: { "on a Ghost": { foe: { typeOverride: [PokemonType.Ghost] } } },
  },
  {
    moveId: "light-of-ruin",
    worthIt: {},
    pointless: {
      "behind Abri": {
        foe: { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
      },
    },
  },
  {
    moveId: "hyperspace-fury",
    worthIt: {
      caster: { definitionId: "hoopa-unbound" },
      foe: { activeDefense: { kind: DefensiveKind.Protect, appliedAtAction: 0 } },
    },
    pointless: { "in the hands of another": {} },
  },
  {
    moveId: "surging-strikes",
    worthIt: {},
    pointless: { "against Absorb'Eau": { foe: { abilityId: "water-absorb" } } },
  },
  {
    moveId: "blood-moon",
    at: { x: 4, y: 2 },
    worthIt: { foe: { position: { x: 4, y: 2 } } },
    pointless: {
      "on a Ghost": { foe: { position: { x: 4, y: 2 }, typeOverride: [PokemonType.Ghost] } },
    },
  },
  {
    moveId: "bleakwind-storm",
    worthIt: {},
    pointless: {
      "on a foe underground": {
        foe: { semiInvulnerableState: SemiInvulnerableState.Burrowing },
      },
    },
  },
  {
    moveId: "anchor-shot",
    worthIt: {},
    pointless: {
      "on a foe underground": {
        foe: { semiInvulnerableState: SemiInvulnerableState.Burrowing },
      },
    },
  },
  {
    moveId: "double-iron-bash",
    worthIt: {},
    pointless: { "behind Abri": { foe: shielded } },
  },
  {
    moveId: "spirit-shackle",
    worthIt: {},
    pointless: { "on a Normal type": { foe: { typeOverride: [PokemonType.Normal] } } },
  },
  {
    moveId: "dire-claw",
    worthIt: {},
    pointless: { "on a Steel type": { foe: { typeOverride: [PokemonType.Steel] } } },
  },
  {
    moveId: "stone-axe",
    worthIt: {},
    pointless: { "behind Abri": { foe: shielded } },
  },
  {
    moveId: "overdrive",
    worthIt: {},
    pointless: { "against Anti-Bruit": { foe: { abilityId: "soundproof" } } },
  },
  {
    moveId: "snipe-shot",
    worthIt: {},
    pointless: { "against Absorb'Eau": { foe: { abilityId: "water-absorb" } } },
  },
  {
    moveId: "aura-wheel",
    worthIt: { caster: { definitionId: "morpeko" } },
    pointless: { "by anybody but Morpeko": {} },
  },
  {
    moveId: "jaw-lock",
    worthIt: {},
    pointless: { "behind Abri": { foe: shielded } },
  },
  ...["psyblade", "tachyon-cutter", "flower-trick", "matcha-gotcha", "triple-dive"].map(
    (moveId) => ({ moveId, worthIt: {}, pointless: { "behind Abri": { foe: shielded } } }),
  ),
  { moveId: "mighty-cleave", worthIt: { foe: shielded }, pointless: {} },
  { moveId: "make-it-rain", worthIt: {}, pointless: { "behind Abri": { foe: shielded } } },
  { moveId: "ivy-cudgel", worthIt: {}, pointless: { "behind Abri": { foe: shielded } } },
  { moveId: "mortal-spin", worthIt: {}, pointless: { "behind Abri": { foe: shielded } } },
];

describe.each([...JUDGMENTS, ...LOST_TURNS])(
  "the AI on $moveId",
  ({ moveId, at, worthIt, pointless }) => {
    it("wants it when it helps", () => {
      expect(score(moveId, worthIt, at)).toBeGreaterThan(0);
    });

    it.each(Object.entries(pointless))("refuses it %s", (_reason, situation) => {
      expect(score(moveId, situation, at)).toBeLessThanOrEqual(0);
    });
  },
);

describe("the AI on attacks whose worth depends on the moment", () => {
  it("thinks twice before Croque Fort pins it beside a foe that can knock it out", () => {
    const foe: Mon = { moveIds: ["earthquake"] };
    expect(score("jaw-lock", { caster: { currentHp: 5 }, foe })).toBeLessThan(
      score("jaw-lock", { caster: { currentHp: 400 }, foe }),
    );
  });

  it("gives up Interversion when its ally would be stuck or knocked out on its tile", () => {
    const worthOn = (terrain: TerrainType) => {
      const { engine, state } = setupMove("ally-switch", {
        caster: { ...dying, typeOverride: [PokemonType.Flying] },
        foe: { moveIds: ["tackle"] },
        ally: {},
      });
      const tile = state.grid[CASTER_TILE.y]?.[CASTER_TILE.x];
      if (tile) {
        tile.terrain = terrain;
      }
      return scoreAction(
        {
          kind: ActionKind.UseMove,
          pokemonId: "caster",
          moveId: "ally-switch",
          targetPosition: ALLY_TILE,
        },
        state,
        registry,
        engine,
        HARD_PROFILE,
      );
    };

    expect(worthOn(TerrainType.Normal)).toBeGreaterThan(0);
    expect(worthOn(TerrainType.Obstacle)).toBeLessThan(0);
    expect(worthOn(TerrainType.Lava)).toBeLessThan(0);
  });

  it("prefers Fulgurayon when the rain lets it strike at once", () => {
    const inClear = score("electro-shot", {}, CASTER_TILE);
    expect(inClear).toBeGreaterThan(0);
    expect(score("electro-shot", { weather: Weather.Rain })).toBeGreaterThan(inClear);
  });

  it("likes Hydrovapeur better under the sun", () => {
    const foe = { currentHp: 4000, maxHp: 4000 };
    expect(score("hydro-steam", { foe, weather: Weather.Sun })).toBeGreaterThan(
      score("hydro-steam", { foe }),
    );
  });

  it("goes to Grand Nettoyage for a trap three tiles away", () => {
    const worthWith = (tile: Position) => {
      const { engine, state } = setupMove("tidy-up");
      state.entryHazards = [{ kind: EntryHazardKind.Spikes, tile, layers: 1 }];
      return scoreAction(
        {
          kind: ActionKind.UseMove,
          pokemonId: "caster",
          moveId: "tidy-up",
          targetPosition: CASTER_TILE,
        },
        state,
        registry,
        engine,
        HARD_PROFILE,
      );
    };
    expect(worthWith({ x: 2, y: 5 })).toBeGreaterThan(worthWith({ x: 5, y: 5 }));
  });

  it("plays Change-Côté to take the screens of a foe, never to give away its own", () => {
    const worth = (casterPokemonId: string | undefined, direction?: Direction) => {
      const { engine, state } = setupMove("court-change");
      if (casterPokemonId !== undefined) {
        state.auras = [
          { kind: AuraKind.Reflect, casterPokemonId, remainingRounds: 3, postedAtAction: 0 },
        ];
      }
      if (direction !== undefined) {
        state.tailwind = { direction, remainingTurns: 3, setterPokemonId: "foe" };
      }
      return scoreAction(
        {
          kind: ActionKind.UseMove,
          pokemonId: "caster",
          moveId: "court-change",
          targetPosition: FOE_TILE,
        },
        state,
        registry,
        engine,
        HARD_PROFILE,
      );
    };

    expect(worth("foe")).toBeGreaterThan(0);
    expect(worth("caster")).toBeLessThanOrEqual(0);
    expect(worth(undefined)).toBeLessThanOrEqual(0);
    // The foe looks West, the caster East.
    expect(worth(undefined, Direction.West)).toBeGreaterThan(0);
    expect(worth(undefined, Direction.East)).toBeLessThanOrEqual(0);
  });

  it("prefers Sanction Suprême on a foe that has just acted, for the ability it loses", () => {
    const sleeper = { abilityId: "levitate", lastActedAtAction: 3 };
    const caster = { lastActedAtAction: 5 };
    expect(
      score("core-enforcer", { caster, foe: { ...sleeper, lastActedAtAction: 8 } }),
    ).toBeGreaterThan(score("core-enforcer", { caster, foe: sleeper }));
  });

  it("strikes a foe in the back with Poursuite rather than in the face", () => {
    const back = score("pursuit", { foe: { orientation: Direction.East } });
    expect(back).toBeGreaterThan(score("pursuit", { foe: { orientation: Direction.West } }));
  });

  it("counts the double damage of Poursuite in the back only once", () => {
    const foe = { orientation: Direction.East };
    // Same power as Poursuite once doubled.
    expect(score("pursuit", { foe })).toBeCloseTo(score("crunch", { foe }), 0);
  });

  it("holds Mitra-Poing back while a foe can interrupt it", () => {
    const harmless = score("focus-punch", { foe: { moveIds: ["growl"] } });
    expect(score("focus-punch", { foe: attacker })).toBeLessThan(harmless);
  });

  it("grounds a flying foe with Anti-Air rather than a grounded one", () => {
    const flying = score("smack-down", { foe: { abilityId: "levitate" } });
    expect(flying).toBeGreaterThan(score("smack-down", {}));
  });

  it("revives an ally with Vœu Soin when about to faint", () => {
    const situation = { caster: dying, foe: attacker, ally: { currentHp: 0 } };
    expect(score("healing-wish", situation, ALLY_TILE)).toBeGreaterThan(0);
  });

  it("drives away a boosted foe first", () => {
    expect(score("roar", { foe: { ...boosted, ...awayFromHome } })).toBeGreaterThan(
      score("roar", { foe: awayFromHome }),
    );
  });

  it("plays Flamme Ultime when Protéen is about to give it the Fire type", () => {
    const caster = { definitionId: "squirtle", abilityId: "protean" };
    expect(score("burn-up", { caster })).toBeGreaterThan(0);
  });

  it("sets Prescience on the tile of a foe underground", () => {
    const foe = { semiInvulnerableState: SemiInvulnerableState.Burrowing };
    expect(score("future-sight", { foe })).toBeGreaterThan(0);
  });

  it("doesn't let Blockhaus betray an unseen Vaccin in Moyenne", () => {
    const worth = (foe: Mon, profile: AiProfile) =>
      score("baneful-bunker", { foe: { moveIds: ["tackle"], ...foe } }, CASTER_TILE, profile);
    const immune = { abilityId: "immunity" };
    expect(worth(immune, HARD_PROFILE)).toBeLessThan(worth({}, HARD_PROFILE));
    expect(worth(immune, MEDIUM_PROFILE)).toBe(worth({}, MEDIUM_PROFILE));
    expect(worth({ ...immune, revealedAbility: true }, MEDIUM_PROFILE)).toBeLessThan(
      worth({}, MEDIUM_PROFILE),
    );
  });

  it("only counts on an unseen Annule Garde in Difficile", () => {
    const foe = {
      semiInvulnerableState: SemiInvulnerableState.Flying,
      abilityId: "no-guard",
    };
    expect(score("night-slash", { foe }, FOE_TILE, MEDIUM_PROFILE)).toBeLessThanOrEqual(0);
    expect(score("night-slash", { foe })).toBeGreaterThan(0);
  });

  it("doesn't slash at a foe standing out of reach above it", () => {
    const { engine, state } = setupMove("night-slash");
    const tile = state.grid[FOE_TILE.y]?.[FOE_TILE.x];
    if (!tile) {
      throw new Error("no tile");
    }
    const play = () =>
      scoreAction(
        {
          kind: ActionKind.UseMove,
          pokemonId: "caster",
          moveId: "night-slash",
          targetPosition: FOE_TILE,
        },
        state,
        registry,
        engine,
        HARD_PROFILE,
      );
    expect(play()).toBeGreaterThan(0);
    tile.height = 3;
    expect(play()).toBeLessThanOrEqual(0);
  });
});
