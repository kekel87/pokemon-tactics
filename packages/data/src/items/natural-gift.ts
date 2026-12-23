import type { HeldItemHandler } from "@pokemon-tactic/core";
import { HeldItemId, HeldItemTypeSource, PokemonType } from "@pokemon-tactic/core";

/** Don Naturel (natural-gift): the berries that turn it to each type. */
const BERRIES_BY_TYPE: Partial<Record<PokemonType, readonly HeldItemId[]>> = {
  [PokemonType.Bug]: [HeldItemId.EnigmaBerry, HeldItemId.FigyBerry, HeldItemId.TangaBerry],
  [PokemonType.Dark]: [
    HeldItemId.ColburBerry,
    HeldItemId.IapapaBerry,
    HeldItemId.MarangaBerry,
    HeldItemId.RowapBerry,
  ],
  [PokemonType.Dragon]: [HeldItemId.AguavBerry, HeldItemId.HabanBerry, HeldItemId.JabocaBerry],
  [PokemonType.Electric]: [HeldItemId.PechaBerry, HeldItemId.WacanBerry],
  [PokemonType.Fairy]: [HeldItemId.KeeBerry, HeldItemId.RoseliBerry],
  [PokemonType.Fighting]: [HeldItemId.ChopleBerry, HeldItemId.LeppaBerry, HeldItemId.SalacBerry],
  [PokemonType.Fire]: [HeldItemId.CheriBerry, HeldItemId.OccaBerry],
  [PokemonType.Flying]: [HeldItemId.CobaBerry, HeldItemId.LansatBerry, HeldItemId.LumBerry],
  [PokemonType.Ghost]: [HeldItemId.CustapBerry, HeldItemId.KasibBerry, HeldItemId.MagoBerry],
  [PokemonType.Grass]: [HeldItemId.LiechiBerry, HeldItemId.RawstBerry, HeldItemId.RindoBerry],
  [PokemonType.Ground]: [HeldItemId.ApicotBerry, HeldItemId.PersimBerry, HeldItemId.ShucaBerry],
  [PokemonType.Ice]: [HeldItemId.AspearBerry, HeldItemId.GanlonBerry, HeldItemId.YacheBerry],
  [PokemonType.Normal]: [HeldItemId.ChilanBerry],
  [PokemonType.Poison]: [HeldItemId.KebiaBerry, HeldItemId.OranBerry, HeldItemId.PetayaBerry],
  [PokemonType.Psychic]: [HeldItemId.PayapaBerry, HeldItemId.SitrusBerry, HeldItemId.StarfBerry],
  [PokemonType.Rock]: [HeldItemId.ChartiBerry, HeldItemId.MicleBerry, HeldItemId.WikiBerry],
  [PokemonType.Steel]: [HeldItemId.BabiriBerry],
  [PokemonType.Water]: [HeldItemId.ChestoBerry, HeldItemId.PasshoBerry],
};

/** Berries that give it 100 power, the others 80. */
const STRONG_BERRIES: ReadonlySet<string> = new Set([
  HeldItemId.ApicotBerry,
  HeldItemId.CustapBerry,
  HeldItemId.EnigmaBerry,
  HeldItemId.GanlonBerry,
  HeldItemId.JabocaBerry,
  HeldItemId.KeeBerry,
  HeldItemId.LansatBerry,
  HeldItemId.LiechiBerry,
  HeldItemId.MarangaBerry,
  HeldItemId.MicleBerry,
  HeldItemId.PetayaBerry,
  HeldItemId.RowapBerry,
  HeldItemId.SalacBerry,
  HeldItemId.StarfBerry,
]);

const TYPE_BY_BERRY: ReadonlyMap<string, PokemonType> = new Map(
  Object.values(PokemonType).flatMap((type) =>
    (BERRIES_BY_TYPE[type] ?? []).map((berryId) => [berryId, type] as const),
  ),
);

/** Adds to a berry what it gives to Don Naturel. */
export function withNaturalGift(handler: HeldItemHandler): HeldItemHandler {
  const type = TYPE_BY_BERRY.get(handler.id);
  if (type === undefined) {
    return handler;
  }
  const power = STRONG_BERRIES.has(handler.id) ? 100 : 80;
  return { ...handler, grantedMoveType: { source: HeldItemTypeSource.Berry, type, power } };
}
