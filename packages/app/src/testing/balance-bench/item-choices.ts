import {
  Category,
  HeldItemId,
  type MoveDefinition,
  type PokemonDefinition,
  PokemonType,
} from "@pokemon-tactic/core";
import { typeChart } from "@pokemon-tactic/data";

/** Items any Pokémon may hold without its build asking for it. */
const ITEMS_FOR_ANYONE: readonly HeldItemId[] = [
  HeldItemId.Leftovers,
  HeldItemId.LifeOrb,
  HeldItemId.FocusSash,
  HeldItemId.FocusBand,
  HeldItemId.SitrusBerry,
  HeldItemId.OranBerry,
  HeldItemId.LumBerry,
  HeldItemId.RockyHelmet,
  HeldItemId.ExpertBelt,
  HeldItemId.ShellBell,
  HeldItemId.ScopeLens,
  HeldItemId.RazorClaw,
  HeldItemId.WideLens,
  HeldItemId.ZoomLens,
  HeldItemId.BrightPowder,
  HeldItemId.LaxIncense,
  HeldItemId.QuickClaw,
  HeldItemId.AirBalloon,
  HeldItemId.HeavyDutyBoots,
  HeldItemId.WeaknessPolicy,
  HeldItemId.KingsRock,
  HeldItemId.RazorFang,
  HeldItemId.EnigmaBerry,
  HeldItemId.JabocaBerry,
  HeldItemId.RowapBerry,
  HeldItemId.CustapBerry,
  HeldItemId.SalacBerry,
  HeldItemId.LiechiBerry,
  HeldItemId.PetayaBerry,
  HeldItemId.GanlonBerry,
  HeldItemId.ApicotBerry,
  HeldItemId.LansatBerry,
  HeldItemId.StarfBerry,
  HeldItemId.MicleBerry,
  HeldItemId.KeeBerry,
  HeldItemId.MarangaBerry,
  HeldItemId.LeppaBerry,
  HeldItemId.CovertCloak,
  HeldItemId.ClearAmulet,
  HeldItemId.ProtectivePads,
  HeldItemId.SafetyGoggles,
  HeldItemId.ShedShell,
  HeldItemId.RedCard,
  HeldItemId.EjectButton,
  HeldItemId.MentalHerb,
  HeldItemId.Metronome,
  HeldItemId.BlunderPolicy,
  HeldItemId.AbilityShield,
  HeldItemId.UtilityUmbrella,
  HeldItemId.MirrorHerb,
  HeldItemId.DestinyKnot,
  HeldItemId.FloatStone,
];

interface TypeItems {
  /** Raise the moves of that type. */
  boosts: readonly HeldItemId[];
  /** Halves one super effective hit of that type. */
  berry: HeldItemId;
}

const TYPE_ITEMS: Readonly<Record<PokemonType, TypeItems>> = {
  [PokemonType.Normal]: {
    boosts: [HeldItemId.SilkScarf, HeldItemId.NormalGem],
    berry: HeldItemId.ChilanBerry,
  },
  [PokemonType.Fire]: {
    boosts: [HeldItemId.Charcoal, HeldItemId.FlamePlate, HeldItemId.FireGem],
    berry: HeldItemId.OccaBerry,
  },
  [PokemonType.Water]: {
    boosts: [HeldItemId.MysticWater, HeldItemId.SplashPlate, HeldItemId.WaterGem],
    berry: HeldItemId.PasshoBerry,
  },
  [PokemonType.Electric]: {
    boosts: [HeldItemId.Magnet, HeldItemId.ZapPlate, HeldItemId.ElectricGem],
    berry: HeldItemId.WacanBerry,
  },
  [PokemonType.Grass]: {
    boosts: [HeldItemId.MiracleSeed, HeldItemId.MeadowPlate, HeldItemId.GrassGem],
    berry: HeldItemId.RindoBerry,
  },
  [PokemonType.Ice]: {
    boosts: [HeldItemId.NeverMeltIce, HeldItemId.IciclePlate, HeldItemId.IceGem],
    berry: HeldItemId.YacheBerry,
  },
  [PokemonType.Fighting]: {
    boosts: [HeldItemId.BlackBelt, HeldItemId.FistPlate, HeldItemId.FightingGem],
    berry: HeldItemId.ChopleBerry,
  },
  [PokemonType.Poison]: {
    boosts: [HeldItemId.PoisonBarb, HeldItemId.ToxicPlate, HeldItemId.PoisonGem],
    berry: HeldItemId.KebiaBerry,
  },
  [PokemonType.Ground]: {
    boosts: [HeldItemId.SoftSand, HeldItemId.EarthPlate, HeldItemId.GroundGem],
    berry: HeldItemId.ShucaBerry,
  },
  [PokemonType.Flying]: {
    boosts: [HeldItemId.SharpBeak, HeldItemId.SkyPlate, HeldItemId.FlyingGem],
    berry: HeldItemId.CobaBerry,
  },
  [PokemonType.Psychic]: {
    boosts: [HeldItemId.TwistedSpoon, HeldItemId.MindPlate, HeldItemId.PsychicGem],
    berry: HeldItemId.PayapaBerry,
  },
  [PokemonType.Bug]: {
    boosts: [HeldItemId.SilverPowder, HeldItemId.InsectPlate, HeldItemId.BugGem],
    berry: HeldItemId.TangaBerry,
  },
  [PokemonType.Rock]: {
    boosts: [HeldItemId.HardStone, HeldItemId.StonePlate, HeldItemId.RockGem],
    berry: HeldItemId.ChartiBerry,
  },
  [PokemonType.Ghost]: {
    boosts: [HeldItemId.SpellTag, HeldItemId.SpookyPlate, HeldItemId.GhostGem],
    berry: HeldItemId.KasibBerry,
  },
  [PokemonType.Dragon]: {
    boosts: [HeldItemId.DragonFang, HeldItemId.DracoPlate, HeldItemId.DragonGem],
    berry: HeldItemId.HabanBerry,
  },
  [PokemonType.Dark]: {
    boosts: [HeldItemId.BlackGlasses, HeldItemId.DreadPlate, HeldItemId.DarkGem],
    berry: HeldItemId.ColburBerry,
  },
  [PokemonType.Steel]: {
    boosts: [HeldItemId.MetalCoat, HeldItemId.IronPlate, HeldItemId.SteelGem],
    berry: HeldItemId.BabiriBerry,
  },
  [PokemonType.Fairy]: {
    boosts: [HeldItemId.FairyFeather, HeldItemId.PixiePlate, HeldItemId.FairyGem],
    berry: HeldItemId.RoseliBerry,
  },
};

/** The items a player could reasonably give to that Pokémon with those moves, besides its build's own. */
export function sensibleItemsFor(
  pokemon: PokemonDefinition,
  moves: readonly MoveDefinition[],
): HeldItemId[] {
  const attacks = moves.filter(({ category }) => category !== Category.Status);
  const physical = attacks.filter(({ category }) => category === Category.Physical).length;
  const special = attacks.length - physical;
  const weaknesses = Object.values(PokemonType).filter(
    (type) =>
      pokemon.types.reduce((product, own) => product * (typeChart[type]?.[own] ?? 1), 1) > 1,
  );
  return [
    ...ITEMS_FOR_ANYONE,
    ...[...new Set(attacks.map(({ type }) => type))].flatMap((type) => TYPE_ITEMS[type].boosts),
    ...weaknesses.map((type) => TYPE_ITEMS[type].berry),
    ...(physical >= 3 ? [HeldItemId.ChoiceBand] : []),
    ...(special >= 3 ? [HeldItemId.ChoiceSpecs] : []),
    ...(attacks.length >= 3 ? [HeldItemId.ChoiceScarf] : []),
    ...(attacks.length === 4 ? [HeldItemId.AssaultVest] : []),
    ...(physical >= 2 ? [HeldItemId.MuscleBand] : []),
    ...(special >= 2 ? [HeldItemId.WiseGlasses] : []),
    ...(pokemon.types.includes(PokemonType.Poison) ? [HeldItemId.BlackSludge] : []),
  ];
}
