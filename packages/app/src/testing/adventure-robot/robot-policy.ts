import {
  ADVENTURE_ITEMS,
  AdventureItemEffectKind,
  AdventureItemId,
  MAX_LEVEL,
  type PokemonType,
} from "@pokemon-tactic/core";
import {
  LEVEL_EVOLUTIONS,
  loadData,
  typeChart,
  type WildEncounterSlot,
} from "@pokemon-tactic/data";
import {
  ADVENTURE_TEAM_SIZE,
  type AdventureSave,
  maxHpOf,
  type OwnedPokemon,
} from "../../adventure/campaign/adventure-save";
import { regionBadgeCount } from "../../adventure/story/regions";

/** Les choix du joueur simulé (plan 315) : pas des règles du jeu, seulement une façon d'y jouer. */

const WANTED_BALLS = 8;
const WANTED_POTIONS = 8;
/** Une attaque de statut ne vaut presque rien pour ce joueur : il frappe. */
const STATUS_MOVE_VALUE = 5;

function typesOf(species: string): readonly PokemonType[] {
  return loadData().pokemon.find((entry) => entry.id === species)?.types ?? [];
}

/** Ce que vaut une attaque pour cette espèce : puissance, précision, bonus de type. */
export function moveValue(species: string, moveId: string): number {
  const move = loadData().moves.find((entry) => entry.id === moveId);
  if (move === undefined || move.power <= 0) {
    return STATUS_MOVE_VALUE;
  }
  const types = typesOf(species);
  const accuracy = move.accuracy > 0 ? Math.min(100, move.accuracy) / 100 : 1;
  return move.power * accuracy * (types.includes(move.type) ? 1.5 : 1);
}

/** L'index de la capacité à oublier, ou `null` si la nouvelle ne vaut pas mieux que la moins bonne. */
export function moveToForget(
  species: string,
  known: readonly string[],
  offered: string,
): number | null {
  const values = known.map((moveId) => moveValue(species, moveId));
  const worst = Math.min(...values);
  return moveValue(species, offered) > worst ? values.indexOf(worst) : null;
}

/** Niveaux gagnés à l'entraînement après une défaite. */
const LEVELS_PER_LOSS = 2;
/** Défaites contre le même adversaire au bout desquelles un joueur s'entraîne, même avec l'avantage du niveau. */
const LOSSES_BEFORE_TRAINING = 4;

/**
 * Le niveau à atteindre avant de retenter ce combat ; 0 : le retenter tel quel.
 *
 * Au-dessus de l'adversaire, ce n'est d'abord pas le niveau qui a manqué : s'entraîner à chaque défaite gonflait
 * les niveaux du robot, et la difficulté mesurée avec.
 */
export function levelAfterLoss(level: number, foeLevel: number, losses: number): number {
  return level > foeLevel && losses < LOSSES_BEFORE_TRAINING
    ? 0
    : Math.min(MAX_LEVEL, level + LEVELS_PER_LOSS);
}

function healthOf(team: readonly OwnedPokemon[]): number {
  const total = team.reduce((sum, pokemon) => sum + maxHpOf(pokemon), 0);
  return team.reduce((sum, pokemon) => sum + pokemon.currentHp, 0) / Math.max(1, total);
}

function effectiveness(type: PokemonType, defender: string): number {
  return typesOf(defender).reduce((product, own) => product * (typeChart[type]?.[own] ?? 1), 1);
}

/** Ce que ce Pokémon inflige à cet adversaire, rapporté à ce qu'il encaisse de ses types. */
function matchup(pokemon: OwnedPokemon, foe: string): number {
  const strongest = Math.max(
    ...pokemon.moveIds.map((moveId) => {
      const type = loadData().moves.find((entry) => entry.id === moveId)?.type;
      return type === undefined ? 0 : moveValue(pokemon.species, moveId) * effectiveness(type, foe);
    }),
  );
  const suffered = Math.max(...typesOf(foe).map((type) => effectiveness(type, pokemon.species)));
  return (strongest * pokemon.level) / Math.max(0.25, suffered);
}

/** L'équipe d'un joueur qui a déjà perdu ce combat : les mieux placés face à ces espèces en tête. */
export function teamAgainst(
  team: readonly OwnedPokemon[],
  foes: readonly string[],
): OwnedPokemon[] {
  const worth = (pokemon: OwnedPokemon) =>
    foes.reduce((sum, foe) => sum + matchup(pokemon, foe), 0);
  return [...team].sort((a, b) => worth(b) - worth(a));
}

/** Assez en forme pour un combat de plus : ni K.O. ni équipe entamée aux deux tiers. */
export function isFit(save: AdventureSave): boolean {
  return save.team.every((pokemon) => pokemon.currentHp > 0) && healthOf(save.team) >= 0.66;
}

/** Une équipe complète au fil des badges ; une seule fois chaque famille. */
export function wantsRecruit(save: AdventureSave): boolean {
  return save.team.length < Math.min(ADVENTURE_TEAM_SIZE, 3 + regionBadgeCount(save));
}

/** La première forme d'une espèce : deux Papilusion ne font pas une équipe. */
function familyOf(species: string): string {
  const before = LEVEL_EVOLUTIONS.find((entry) => entry.to === species);
  return before === undefined ? species : familyOf(before.from);
}

export function wantsSpecies(save: AdventureSave, species: string): boolean {
  return (
    save.team.length < ADVENTURE_TEAM_SIZE &&
    !save.team.some((pokemon) => familyOf(pokemon.species) === familyOf(species))
  );
}

function bestAffordable(
  stock: readonly AdventureItemId[],
  money: number,
  kind: AdventureItemEffectKind,
): AdventureItemId | null {
  return (
    stock
      .filter(
        (id) => ADVENTURE_ITEMS[id].effect.kind === kind && ADVENTURE_ITEMS[id].price <= money,
      )
      .sort((a, b) => ADVENTURE_ITEMS[b].price - ADVENTURE_ITEMS[a].price)[0] ?? null
  );
}

function countOf(save: AdventureSave, kind: AdventureItemEffectKind): number {
  return Object.values(AdventureItemId)
    .filter((id) => ADVENTURE_ITEMS[id].effect.kind === kind)
    .reduce((sum, id) => sum + (save.bag[id] ?? 0), 0);
}

/** Une ball à lancer sur un sauvage ordinaire : la Master Ball attend un légendaire. */
export function hasSpareBall(save: AdventureSave): boolean {
  return countOf(save, AdventureItemEffectKind.Ball) > (save.bag[AdventureItemId.MasterBall] ?? 0);
}

/**
 * Le prochain achat, ou `null` : des balls tant que l'équipe n'est pas complète, puis des soins, au
 * plus un dixième de la bourse par objet ; enfin l'objet d'évolution dont l'équipe a l'usage.
 */
export function nextPurchase(
  save: AdventureSave,
  stock: readonly AdventureItemId[],
  evolvesWith: (itemId: AdventureItemId) => boolean,
): AdventureItemId | null {
  const { Ball, Heal } = AdventureItemEffectKind;
  if (save.team.length < ADVENTURE_TEAM_SIZE && countOf(save, Ball) < WANTED_BALLS) {
    const ball = bestAffordable(stock, Math.max(200, save.money / 10), Ball);
    if (ball !== null && ADVENTURE_ITEMS[ball].price <= save.money) {
      return ball;
    }
  }
  if (countOf(save, Heal) < WANTED_POTIONS) {
    const potion = bestAffordable(stock, Math.max(300, save.money / 10), Heal);
    if (potion !== null && ADVENTURE_ITEMS[potion].price <= save.money) {
      return potion;
    }
  }
  return (
    stock.find(
      (id) =>
        ADVENTURE_ITEMS[id].effect.kind === AdventureItemEffectKind.Evolve &&
        ADVENTURE_ITEMS[id].price <= save.money / 2 &&
        (save.bag[id] ?? 0) === 0 &&
        evolvesWith(id),
    ) ?? null
  );
}

/** Le lieu d'entraînement : les sauvages les plus forts sans dépasser l'équipe, puis le plus proche. */
export function trainingNode(
  encounters: Readonly<Record<string, readonly WildEncounterSlot[]>>,
  candidates: readonly { readonly node: string; readonly distance: number }[],
  level: number,
  battleLevel: (level: number) => number,
): string | null {
  const rated = candidates.flatMap(({ node, distance }) => {
    const table = encounters[node] ?? [];
    const weight = table.reduce((sum, slot) => sum + slot.weight, 0);
    if (weight === 0) {
      return [];
    }
    const wildLevel =
      table.reduce((sum, slot) => sum + (slot.weight * (slot.minLevel + slot.maxLevel)) / 2, 0) /
      weight;
    return [{ node, distance, level: battleLevel(wildLevel) }];
  });
  const fair = rated.filter((entry) => entry.level <= level);
  if (fair.length === 0) {
    return rated.sort((a, b) => a.level - b.level || a.distance - b.distance)[0]?.node ?? null;
  }
  return fair.sort((a, b) => b.level - a.level || a.distance - b.distance)[0]?.node ?? null;
}
