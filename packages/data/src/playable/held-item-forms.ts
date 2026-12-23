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

/** Drives: the type each one gives to Techno-Buster. */
export const DRIVE_TYPES: ReadonlyMap<HeldItemId, PokemonType> = new Map([
  [HeldItemId.DouseDrive, PokemonType.Water],
  [HeldItemId.ShockDrive, PokemonType.Electric],
  [HeldItemId.BurnDrive, PokemonType.Fire],
  [HeldItemId.ChillDrive, PokemonType.Ice],
]);

/** Memories: the type each one gives to Coup Varia-Type. */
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

/** Species whose items change a move and not their form: they keep hold of them all the same. */
const LOCKED_MOVE_ITEMS: ReadonlyMap<string, ReadonlyMap<HeldItemId, PokemonType>> = new Map([
  ["genesect", DRIVE_TYPES],
  ["silvally", MEMORY_TYPES],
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
];

/** The definition a `speciesId` holding `heldItemId` fights as: its form, or the species itself. */
export function resolveHeldItemForm(speciesId: string, heldItemId: HeldItemId | undefined): string {
  return (
    HELD_ITEM_FORMS.find((form) => form.speciesId === speciesId && form.heldItemId === heldItemId)
      ?.formId ?? speciesId
  );
}

/** Items `speciesId` keeps hold of (all its form items, Genesect's Drives, Silvally's Memories), empty for most species. */
export function lockedHeldItemIds(speciesId: string): HeldItemId[] {
  const moveItems = LOCKED_MOVE_ITEMS.get(speciesId);
  if (moveItems !== undefined) {
    return [...moveItems.keys()];
  }
  return HELD_ITEM_FORMS.filter((form) => form.speciesId === speciesId).map(
    (form) => form.heldItemId,
  );
}

/** The base species of a held-item form, `undefined` for any other id. */
export function baseSpeciesOfForm(formId: string): string | undefined {
  return HELD_ITEM_FORMS.find((form) => form.formId === formId)?.speciesId;
}
