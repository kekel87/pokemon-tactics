import {
  ADVENTURE_ITEMS,
  AdventureItemEffectKind,
  type AdventureItemId,
} from "@pokemon-tactic/core";
import { type AdventureSave, maxHpOf, type OwnedPokemon } from "./adventure-save";

/** Une Potion ne ranime pas : ni au combat, ni depuis le Sac. */
export function canHeal(pokemon: OwnedPokemon, itemId: AdventureItemId): boolean {
  return (
    ADVENTURE_ITEMS[itemId].effect.kind === AdventureItemEffectKind.Heal &&
    pokemon.currentHp > 0 &&
    pokemon.currentHp < maxHpOf(pokemon)
  );
}

/** Soigne un Pokémon de l'équipe entre deux combats ; l'objet n'est perdu que s'il a servi. */
export function healWithItem(save: AdventureSave, uid: string, itemId: AdventureItemId): void {
  const pokemon = save.team.find((owned) => owned.uid === uid);
  const { effect } = ADVENTURE_ITEMS[itemId];
  const count = save.bag[itemId] ?? 0;
  if (
    pokemon === undefined ||
    count <= 0 ||
    effect.kind !== AdventureItemEffectKind.Heal ||
    !canHeal(pokemon, itemId)
  ) {
    return;
  }
  pokemon.currentHp = Math.min(maxHpOf(pokemon), pokemon.currentHp + effect.hp);
  save.bag[itemId] = count - 1;
}
