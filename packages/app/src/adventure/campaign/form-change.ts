import { MAX_KNOWN_MOVES } from "@pokemon-tactic/core";
import { formMoveOf, formPartnerOf, formsOf, getLegalMoves } from "@pokemon-tactic/data";
import { type AdventureSave, maxHpOf, type OwnedPokemon } from "./adventure-save";
import { levelMovesOf } from "./team-moves";

/** Les formes entre lesquelles il peut choisir, la sienne comprise ; aucune s'il n'a pas le choix. */
export function formChoicesOf(
  save: Pick<AdventureSave, "team" | "box">,
  { species }: Pick<OwnedPokemon, "species">,
): readonly string[] {
  const owned = new Set([...save.team, ...save.box].map((pokemon) => pokemon.species));
  const choices = formsOf(species).filter((form) => {
    const partner = formPartnerOf(form);
    return form === species || partner === undefined || owned.has(partner);
  });
  return choices.length > 1 ? choices : [];
}

/**
 * Change sa forme, gratuitement. Il oublie les attaques que la nouvelle n'a pas et apprend la sienne s'il a une place ;
 * sinon elle l'attend parmi celles de son niveau. Il garde la même part de ses PV : l'aller-retour ne soigne pas.
 */
export function changeForm(save: AdventureSave, uid: string, form: string): boolean {
  const pokemon = [...save.team, ...save.box].find((owned) => owned.uid === uid);
  if (
    pokemon === undefined ||
    form === pokemon.species ||
    !formChoicesOf(save, pokemon).includes(form)
  ) {
    return false;
  }
  const maxBefore = maxHpOf(pokemon);
  pokemon.species = form;
  const byLevel = levelMovesOf(pokemon).map(({ moveId }) => moveId);
  const learnable = new Set([...getLegalMoves(form), ...byLevel]);
  const moveIds = pokemon.moveIds.filter((moveId) => learnable.has(moveId));
  const own = formMoveOf(form);
  if (own !== undefined && !moveIds.includes(own) && moveIds.length < MAX_KNOWN_MOVES) {
    moveIds.push(own);
  }
  pokemon.moveIds = moveIds.length === 0 ? byLevel.slice(0, 1) : moveIds;
  if (pokemon.currentHp > 0) {
    pokemon.currentHp = Math.max(1, Math.round((pokemon.currentHp * maxHpOf(pokemon)) / maxBefore));
  }
  return true;
}
