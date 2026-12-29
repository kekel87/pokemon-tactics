import {
  type Nature,
  SP_PER_STAT_MAX,
  SP_TOTAL_MAX,
  type StatSpread,
  validateStatSpread,
} from "@pokemon-tactic/core";
import { type AbilitySlot, abilitySlotsOf, loadData } from "@pokemon-tactic/data";
import { type AdventureSave, maxHpOf, type OwnedPokemon } from "./adventure-save";
import { type Feature, isOpen } from "./finished-regions";
import { teachMove } from "./team-moves";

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

export function spentPoints(spread: StatSpread): number {
  return Object.values(spread).reduce((total, points) => total + points, 0);
}

/** Ajoute (ou retire) des points à une stat, sans dépasser ni sa limite ni le total. */
export function withPoints(spread: StatSpread, stat: StatKey, change: number): StatSpread {
  const current = spread[stat] ?? 0;
  const free = SP_TOTAL_MAX - spentPoints(spread);
  const points = Math.max(0, Math.min(SP_PER_STAT_MAX, current + Math.min(change, free)));
  const { [stat]: _, ...others } = spread;
  return points === 0 ? others : { ...others, [stat]: points };
}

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

/** Paie et applique un réglage ; faux, et rien ne change, s'il n'est pas ouvert ou trop cher. */
function buy(
  save: AdventureSave,
  uid: string,
  feature: Feature,
  priceOf: (pokemon: OwnedPokemon) => number,
  apply: (pokemon: OwnedPokemon) => void,
): boolean {
  const pokemon = [...save.team, ...save.box].find((owned) => owned.uid === uid);
  const price = pokemon === undefined ? 0 : priceOf(pokemon);
  if (pokemon === undefined || !isOpen(save, feature) || price > save.money) {
    return false;
  }
  save.money -= price;
  apply(pokemon);
  return true;
}

export function buyStatSpread(save: AdventureSave, uid: string, spread: StatSpread): boolean {
  return (
    validateStatSpread(spread).valid &&
    buy(
      save,
      uid,
      "statPoints",
      (pokemon) => statSpreadPrice(pokemon.statSpread ?? {}, spread),
      (pokemon) => {
        const maxBefore = maxHpOf(pokemon);
        pokemon.statSpread = spread;
        // Les PV suivent, comme à une montée de niveau ; un K.O. le reste.
        if (pokemon.currentHp > 0) {
          pokemon.currentHp = Math.max(1, pokemon.currentHp + maxHpOf(pokemon) - maxBefore);
        }
      },
    )
  );
}

export function buyNature(save: AdventureSave, uid: string, nature: Nature): boolean {
  return buy(
    save,
    uid,
    "nature",
    (pokemon) => (pokemon.nature === nature ? 0 : SETTING_PRICES.nature),
    (pokemon) => {
      pokemon.nature = nature;
    },
  );
}

/** Paie une attaque de maître des capacités et la met à la place `slot`. */
export function buySpecialMove(
  save: AdventureSave,
  uid: string,
  slot: number,
  moveId: string,
): boolean {
  return buy(
    save,
    uid,
    "specialMoves",
    (pokemon) => (pokemon.moveIds.includes(moveId) ? 0 : SETTING_PRICES.specialMove),
    () => teachMove(save, uid, slot, moveId),
  );
}

export function buyAbility(save: AdventureSave, uid: string, slot: AbilitySlot): boolean {
  const feature = slot === "hidden" ? "hiddenAbility" : "ability";
  const isCurrent = (pokemon: OwnedPokemon): boolean =>
    abilitySlotsOf(pokemon.species).some(
      ([own, abilityId]) => own === slot && abilityId === currentAbilityOf(pokemon),
    );
  return buy(
    save,
    uid,
    feature,
    (pokemon) => (isCurrent(pokemon) ? 0 : SETTING_PRICES[feature]),
    (pokemon) => {
      // Une évolution sans talent à la place achetée la garde pour la suivante : rien à réécrire.
      if (!isCurrent(pokemon)) {
        pokemon.abilitySlot = slot;
      }
    },
  );
}
