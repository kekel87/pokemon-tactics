import { asRevealed } from "../battle/as-revealed";
import type { BattleEngine } from "../battle/BattleEngine";
import { effectiveAbilityId } from "../battle/effective-ability";
import { acrossCloneWear, freshCloneHp, hasSubstitute } from "../battle/substitute-system";
import type { AiCapabilities } from "../types/ai-capabilities";
import type { DamageEstimate } from "../types/damage-estimate";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";

/*
 * Ce que l'IA a le droit de SAVOIR d'un adversaire (plan 214, tranche « information cachée »).
 *
 * 🔴 **L'asymétrie existait déjà, et à l'envers de ce qu'on croyait.** Le brouillard (plan 176) cache au
 * JOUEUR l'objet tenu et le talent d'un ennemi jusqu'à ce qu'il les voie agir — `revealedItem` /
 * `revealedAbility`. L'IA, elle, lisait `heldItemId` et le talent effectif directement dans l'état,
 * sans rien demander à personne. Le levier de difficulté n'est donc pas de RENSEIGNER Difficile, c'est
 * d'AVEUGLER les paliers bas : leur faire jouer la même partie que le joueur humain, avec les mêmes
 * points d'interrogation.
 *
 * Patron repris de Freeciv, dont les IA basses tournent sous `H_FOG` / `H_MAP` : elles ne trichent pas
 * moins bien, elles voient littéralement moins de carte.
 *
 * ⚠️ **Ne concerne que les ADVERSAIRES.** Une IA connaît évidemment l'équipement de sa propre équipe ;
 * ces fonctions ne sont appelées que sur des cibles ennemies, comme le brouillard lui-même qui ne
 * masque jamais un allié.
 *
 * ⚠️ **Les PV exacts sont volontairement HORS de cette tranche**, bien que le brouillard les remplace
 * par un pourcentage. La prévisualisation des dégâts (plan 198) affiche au joueur le verdict « K.O. »
 * sur la cible visée : il SAIT donc si son coup tue, sans connaître le nombre. Aveugler l'IA sur ce
 * point la mettrait EN DESSOUS du joueur, pas à égalité — l'inverse du but.
 */

/** Aucun palier ne lit une Méga-Gemme adverse encore cachée : la surprise vaut aussi pour Difficile. */
function withoutUnseenStone(target: PokemonInstance): PokemonInstance {
  if (target.megaEvolution?.heldItemId === undefined || target.revealedItem === true) {
    return target;
  }
  const { heldItemId: _heldItemId, megaEvolution: _megaEvolution, ...rest } = target;
  return rest;
}

/** L'objet tenu de `target`, ou `undefined` si ce palier n'a pas le droit de le connaître. */
export function knownHeldItemId(
  target: PokemonInstance,
  capabilities: AiCapabilities,
): PokemonInstance["heldItemId"] {
  if (capabilities.seesHiddenInfo || target.revealedItem === true) {
    return withoutUnseenStone(target).heldItemId;
  }
  return undefined;
}

/**
 * Le talent effectif de `target`, ou `undefined` si ce palier n'a pas le droit de le connaître.
 *
 * `effectiveAbilityId` et non `abilityId` brut : un talent supprimé ou échangé en cours de partie doit
 * rester celui qui agit vraiment, exactement comme pour une IA qui voit tout.
 */
export function knownAbilityId(
  target: PokemonInstance,
  capabilities: AiCapabilities,
): string | undefined {
  if (capabilities.seesHiddenInfo || target.revealedAbility === true) {
    return effectiveAbilityId(target);
  }
  return undefined;
}

/**
 * `target` tel que ce palier le connaît : l'objet et le talent qu'il n'a pas le droit de lire sont
 * retirés. À passer au moteur quand la réponse dépend de l'un ou de l'autre.
 */
export function asKnown(target: PokemonInstance, capabilities: AiCapabilities): PokemonInstance {
  return capabilities.seesHiddenInfo ? withoutUnseenStone(target) : asRevealed(target);
}

/** The HP this profile gives the Clone of a foe: half of a fresh one when it can't see its wear. */
export function knownCloneHp(
  engine: BattleEngine,
  target: PokemonInstance,
  capabilities: AiCapabilities,
): number {
  if (!hasSubstitute(target) || capabilities.seesHiddenInfo) {
    return target.substituteHp ?? 0;
  }
  return Math.ceil(freshCloneHp(engine.getGameState(target.playerId), target) / 2);
}

/**
 * `estimateDamage` as this profile may read it: the Fantômasque or Tête de Gel of a foe takes the hit
 * in the estimate only once it has been seen, and so does what weighs on its Speed. How worn its Clone
 * is stays unknown.
 */
export function estimateKnownDamage(
  engine: BattleEngine,
  attackerId: string,
  moveId: string,
  target: PokemonInstance,
  capabilities: AiCapabilities,
  targetPosition?: Position,
  attackerPosition?: Position,
): DamageEstimate | null {
  const estimate = () =>
    engine.estimateDamage(attackerId, moveId, target.id, targetPosition, attackerPosition);
  if (capabilities.seesHiddenInfo) {
    const known = withoutUnseenStone(target);
    return known === target ? estimate() : engine.withMonsAs([known], estimate);
  }
  if (!hasSubstitute(target)) {
    return engine.withoutUnseen(target, estimate);
  }
  const against = (substituteHp: number) => {
    const guessed = { ...target, substituteHp };
    return engine.withMonsAs([guessed], () => engine.withoutUnseen(guessed, estimate));
  };
  const fresh = against(freshCloneHp(engine.getGameState(target.playerId), target));
  return fresh && acrossCloneWear(fresh, against(1));
}

/**
 * Runs `read` with every foe of `reader` standing on the board as this profile knows it: a veil held
 * by a teammate of the target counts only once it has been seen.
 */
export function withFoesAsKnown<T>(
  reader: PokemonInstance,
  engine: BattleEngine,
  capabilities: AiCapabilities,
  read: () => T,
): T {
  if (capabilities.seesHiddenInfo) {
    return read();
  }
  const foes = [...engine.getGameState(reader.playerId).pokemon.values()].filter(
    (mon) => mon.playerId !== reader.playerId,
  );
  return engine.withMonsAs(
    foes.map((foe) => asKnown(foe, capabilities)),
    read,
  );
}
