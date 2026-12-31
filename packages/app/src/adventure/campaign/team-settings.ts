import {
  MAX_KNOWN_MOVES,
  type Nature,
  type StatSpread,
  validateStatSpread,
} from "@pokemon-tactic/core";
import { type AbilitySlot, abilitySlotsOf, loadData } from "@pokemon-tactic/data";
import { type AdventureSave, maxHpOf, type OwnedPokemon } from "./adventure-save";
import { type Feature, isOpen } from "./finished-regions";
import { freeMovesOf, specialMovesOf } from "./team-moves";

/** Les réglages payants d'un Pokémon, hors combat (plan 347). Des prix d'essai, à régler au lot 6. */
export const SETTING_PRICES = {
  /** Par point ajouté ; en retirer un ne coûte rien et ne rend rien. */
  statPoint: 200,
  nature: 20_000,
  ability: 30_000,
  hiddenAbility: 100_000,
  /** À chaque fois : une attaque oubliée se repaie. */
  specialMove: 10_000,
} as const;

type StatKey = keyof StatSpread;

const STAT_KEYS: readonly StatKey[] = ["hp", "attack", "defense", "spAttack", "spDefense", "speed"];

/** Ce que coûte de passer d'une répartition à l'autre : les seuls points ajoutés, stat par stat. */
export function statSpreadPrice(from: StatSpread, to: StatSpread): number {
  const added = (Object.keys(to) as StatKey[]).reduce(
    (total, stat) => total + Math.max(0, (to[stat] ?? 0) - (from[stat] ?? 0)),
    0,
  );
  return added * SETTING_PRICES.statPoint;
}

interface AbilityChoice {
  readonly slot: AbilitySlot;
  readonly abilityId: string;
  readonly price: number;
  readonly feature: Feature;
}

export function abilityChoicesOf({ species }: Pick<OwnedPokemon, "species">): AbilityChoice[] {
  return abilitySlotsOf(species).map(([slot, abilityId]) => {
    const feature = slot === "hidden" ? "hiddenAbility" : "ability";
    return { slot, abilityId, price: SETTING_PRICES[feature], feature };
  });
}

/** Le talent acheté, à sa place dans l'espèce du moment ; aucun si elle n'a rien à cette place. */
export function chosenAbilityOf({
  species,
  abilitySlot,
}: Pick<OwnedPokemon, "species" | "abilitySlot">): string | undefined {
  return abilitySlotsOf(species).find(([slot]) => slot === abilitySlot)?.[1];
}

/** Celui avec lequel il se bat : le talent acheté, sinon celui que l'espèce a d'office. */
export function currentAbilityOf(
  pokemon: Pick<OwnedPokemon, "species" | "abilitySlot">,
): string | undefined {
  return (
    chosenAbilityOf(pokemon) ??
    loadData().pokemon.find(({ id }) => id === pokemon.species)?.abilityId ??
    abilitySlotsOf(pokemon.species)[0]?.[1]
  );
}

/** Ce que le joueur veut changer à un Pokémon ; ce qui manque reste tel quel. */
export interface SettingsChange {
  readonly statSpread?: StatSpread;
  readonly nature?: Nature;
  readonly abilitySlot?: AbilitySlot;
  readonly moveIds?: readonly string[];
}

/** Ce qu'il faut payer pour ces attaques : celles d'un maître des capacités qu'il ne connaît pas déjà. */
function paidMoves(
  save: AdventureSave,
  pokemon: OwnedPokemon,
  moveIds: readonly string[],
): readonly string[] {
  const free = new Set([
    ...pokemon.moveIds,
    ...freeMovesOf(save, pokemon).map(({ moveId }) => moveId),
  ]);
  return moveIds.filter((moveId) => !free.has(moveId));
}

/** D'une à quatre attaques différentes, toutes à sa portée. */
function canKnow(save: AdventureSave, pokemon: OwnedPokemon, moveIds: readonly string[]): boolean {
  const special = new Set(specialMovesOf(save, pokemon).map(({ moveId }) => moveId));
  return (
    moveIds.length > 0 &&
    moveIds.length <= MAX_KNOWN_MOVES &&
    new Set(moveIds).size === moveIds.length &&
    paidMoves(save, pokemon, moveIds).every((moveId) => special.has(moveId))
  );
}

interface BillLine {
  readonly setting: keyof SettingsChange;
  /** Ce qui doit être ouvert pour l'acheter ; absent, il l'est toujours. */
  readonly feature?: Feature;
  readonly price: number;
}

/** Ce que ces changements demandent, réglage par réglage ; rien pour ceux qui ne changent rien. */
function settingsBill(
  save: AdventureSave,
  pokemon: OwnedPokemon,
  { statSpread, nature, abilitySlot, moveIds }: SettingsChange,
): BillLine[] {
  const bill: BillLine[] = [];
  const owned = pokemon.statSpread ?? {};
  if (
    statSpread !== undefined &&
    STAT_KEYS.some((stat) => (statSpread[stat] ?? 0) !== (owned[stat] ?? 0))
  ) {
    bill.push({
      setting: "statSpread",
      feature: "statPoints",
      price: statSpreadPrice(owned, statSpread),
    });
  }
  if (nature !== undefined && nature !== pokemon.nature) {
    bill.push({ setting: "nature", feature: "nature", price: SETTING_PRICES.nature });
  }
  const ability = abilityChoicesOf(pokemon).find(({ slot }) => slot === abilitySlot);
  if (ability !== undefined && ability.abilityId !== currentAbilityOf(pokemon)) {
    bill.push({ setting: "abilitySlot", feature: ability.feature, price: ability.price });
  }
  if (moveIds !== undefined && moveIds.join() !== pokemon.moveIds.join()) {
    const paid = paidMoves(save, pokemon, moveIds).length;
    bill.push({
      setting: "moveIds",
      ...(paid === 0 ? {} : { feature: "specialMoves" }),
      price: paid * SETTING_PRICES.specialMove,
    });
  }
  return bill;
}

/** Le prix de tous ces changements ; `null` s'ils ne changent rien. */
export function settingsPrice(
  save: AdventureSave,
  pokemon: OwnedPokemon,
  change: SettingsChange,
): number | null {
  const bill = settingsBill(save, pokemon, change);
  return bill.length === 0 ? null : bill.reduce((total, { price }) => total + price, 0);
}

/** Paie et applique tout d'un coup ; faux, et rien ne change, si un réglage est fermé ou le tout trop cher. */
export function buySettings(save: AdventureSave, uid: string, change: SettingsChange): boolean {
  const pokemon = [...save.team, ...save.box].find((owned) => owned.uid === uid);
  if (
    pokemon === undefined ||
    !validateStatSpread(change.statSpread ?? {}).valid ||
    !canKnow(save, pokemon, change.moveIds ?? pokemon.moveIds)
  ) {
    return false;
  }
  const bill = settingsBill(save, pokemon, change);
  const price = settingsPrice(save, pokemon, change) ?? 0;
  if (
    price > save.money ||
    bill.some(({ feature }) => feature !== undefined && !isOpen(save, feature))
  ) {
    return false;
  }
  save.money -= price;
  const maxBefore = maxHpOf(pokemon);
  for (const { setting } of bill) {
    if (setting === "statSpread") {
      pokemon.statSpread = change.statSpread;
    } else if (setting === "nature") {
      pokemon.nature = change.nature ?? pokemon.nature;
    } else if (setting === "moveIds") {
      pokemon.moveIds = [...(change.moveIds ?? pokemon.moveIds)];
    } else {
      pokemon.abilitySlot = change.abilitySlot;
    }
  }
  // Les PV suivent, comme à une montée de niveau ; un K.O. le reste.
  if (pokemon.currentHp > 0) {
    pokemon.currentHp = Math.max(1, pokemon.currentHp + maxHpOf(pokemon) - maxBefore);
  }
  return true;
}
