import { HeldItemId, PokemonType } from "@pokemon-tactic/core";
import type { HeldItemForm } from "./held-item-form";

/** Plates: the type each one gives to Arceus (Multi-Type) and to Jugement. */
export const PLATE_TYPES: ReadonlyMap<HeldItemId, PokemonType> = new Map([
  [HeldItemId.SkyPlate, PokemonType.Flying],
  [HeldItemId.DracoPlate, PokemonType.Dragon],
  [HeldItemId.MindPlate, PokemonType.Psychic],
  [HeldItemId.SpookyPlate, PokemonType.Ghost],
  [HeldItemId.IronPlate, PokemonType.Steel],
  [HeldItemId.FlamePlate, PokemonType.Fire],
  [HeldItemId.IciclePlate, PokemonType.Ice],
  [HeldItemId.MeadowPlate, PokemonType.Grass],
  [HeldItemId.SplashPlate, PokemonType.Water],
  [HeldItemId.InsectPlate, PokemonType.Bug],
  [HeldItemId.DreadPlate, PokemonType.Dark],
  [HeldItemId.FistPlate, PokemonType.Fighting],
  [HeldItemId.StonePlate, PokemonType.Rock],
  [HeldItemId.EarthPlate, PokemonType.Ground],
  [HeldItemId.ToxicPlate, PokemonType.Poison],
  [HeldItemId.ZapPlate, PokemonType.Electric],
  [HeldItemId.PixiePlate, PokemonType.Fairy],
]);

/** Drives: the type each one gives to Techno-Buster. Genesect only changes its look. */
export const DRIVE_TYPES: ReadonlyMap<HeldItemId, PokemonType> = new Map([
  [HeldItemId.DouseDrive, PokemonType.Water],
  [HeldItemId.ShockDrive, PokemonType.Electric],
  [HeldItemId.BurnDrive, PokemonType.Fire],
  [HeldItemId.ChillDrive, PokemonType.Ice],
]);

/** Memories: the type each one gives to Silvally (RKS System) and to Coup Varia-Type. */
export const MEMORY_TYPES: ReadonlyMap<HeldItemId, PokemonType> = new Map([
  [HeldItemId.BugMemory, PokemonType.Bug],
  [HeldItemId.DarkMemory, PokemonType.Dark],
  [HeldItemId.DragonMemory, PokemonType.Dragon],
  [HeldItemId.ElectricMemory, PokemonType.Electric],
  [HeldItemId.FairyMemory, PokemonType.Fairy],
  [HeldItemId.FightingMemory, PokemonType.Fighting],
  [HeldItemId.FireMemory, PokemonType.Fire],
  [HeldItemId.FlyingMemory, PokemonType.Flying],
  [HeldItemId.GhostMemory, PokemonType.Ghost],
  [HeldItemId.GrassMemory, PokemonType.Grass],
  [HeldItemId.GroundMemory, PokemonType.Ground],
  [HeldItemId.IceMemory, PokemonType.Ice],
  [HeldItemId.PoisonMemory, PokemonType.Poison],
  [HeldItemId.PsychicMemory, PokemonType.Psychic],
  [HeldItemId.RockMemory, PokemonType.Rock],
  [HeldItemId.SteelMemory, PokemonType.Steel],
  [HeldItemId.WaterMemory, PokemonType.Water],
]);

/** Masks: Ogerpon's form under each one. Massue Liane takes its type from that form. */
export const MASK_FORMS: ReadonlyMap<HeldItemId, string> = new Map([
  [HeldItemId.WellspringMask, "ogerpon-wellspring"],
  [HeldItemId.HearthflameMask, "ogerpon-hearthflame"],
  [HeldItemId.CornerstoneMask, "ogerpon-cornerstone"],
]);

/**
 * Forms fixed at battle start by the held item (plan 260, « Formes »). The team builder shows the
 * base species; the placed instance takes the form's definition. Each item here is also locked to
 * its species: it can't be removed from it nor given to it.
 */
export const HELD_ITEM_FORMS: readonly HeldItemForm[] = [
  { speciesId: "giratina", heldItemId: HeldItemId.GriseousOrb, formId: "giratina-origin" },
  ...[...PLATE_TYPES].map(([heldItemId, type]) => ({
    speciesId: "arceus",
    heldItemId,
    formId: `arceus-${type}`,
  })),
  { speciesId: "genesect", heldItemId: HeldItemId.DouseDrive, formId: "genesect-douse" },
  { speciesId: "genesect", heldItemId: HeldItemId.ShockDrive, formId: "genesect-shock" },
  { speciesId: "genesect", heldItemId: HeldItemId.BurnDrive, formId: "genesect-burn" },
  { speciesId: "genesect", heldItemId: HeldItemId.ChillDrive, formId: "genesect-chill" },
  ...[...MEMORY_TYPES].map(([heldItemId, type]) => ({
    speciesId: "silvally",
    heldItemId,
    formId: `silvally-${type}`,
  })),
  { speciesId: "dialga", heldItemId: HeldItemId.AdamantCrystal, formId: "dialga-origin" },
  { speciesId: "palkia", heldItemId: HeldItemId.LustrousGlobe, formId: "palkia-origin" },
  {
    speciesId: "zacian",
    heldItemId: HeldItemId.RustedSword,
    formId: "zacian-crowned",
    tradedMove: { from: "iron-head", to: "behemoth-blade" },
  },
  {
    speciesId: "zamazenta",
    heldItemId: HeldItemId.RustedShield,
    formId: "zamazenta-crowned",
    tradedMove: { from: "iron-head", to: "behemoth-bash" },
  },
  ...[...MASK_FORMS].map(([heldItemId, formId]) => ({ speciesId: "ogerpon", heldItemId, formId })),
];

/** The definition a `speciesId` holding `heldItemId` fights as: its form, or the species itself. */
export function resolveHeldItemForm(speciesId: string, heldItemId: HeldItemId | undefined): string {
  return findHeldItemForm(speciesId, heldItemId)?.formId ?? speciesId;
}

/** The moves `speciesId` fights with: its form may trade one of those the team chose. */
export function resolveHeldItemFormMoves(
  speciesId: string,
  heldItemId: HeldItemId | undefined,
  moveIds: readonly string[],
): string[] {
  const traded = findHeldItemForm(speciesId, heldItemId)?.tradedMove;
  return moveIds.map((moveId) => (moveId === traded?.from ? traded.to : moveId));
}

function findHeldItemForm(
  speciesId: string,
  heldItemId: HeldItemId | undefined,
): HeldItemForm | undefined {
  return HELD_ITEM_FORMS.find(
    (form) => form.speciesId === speciesId && form.heldItemId === heldItemId,
  );
}

/** Items `speciesId` keeps hold of (all its form items), empty for most species. */
export function lockedHeldItemIds(speciesId: string): HeldItemId[] {
  return HELD_ITEM_FORMS.filter((form) => form.speciesId === speciesId).map(
    (form) => form.heldItemId,
  );
}
