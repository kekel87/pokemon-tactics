import {
  type BattleEngine,
  type BattleState,
  Category,
  EffectKind,
  getEffectivePowerFloor,
  HeldItemId,
  type HpLoss,
  type MoveDefinition,
  type MovePreview,
  type OhkoImmunity,
  ownLossOf,
  type PokemonInstance,
  type PokemonType,
  type Position,
  SurvivalGuardKind,
  takesSetLoss,
} from "@pokemon-tactic/core";
import { getMoveName } from "@pokemon-tactic/data";
import {
  CombatPreviewOutcome,
  type InfoPanelAttack,
  type InfoPanelData,
  type PresentationContext,
  type TileInfoChip,
} from "@pokemon-tactic/render-ports";
import { buildInfoPanelView } from "./battle-views.js";
import { forecastAsShown } from "./forecast-as-shown.js";
import { figureRange, hpPercent, hpShareRange } from "./hp-share-range.js";
import { buildSecondaryEffectChip } from "./secondary-effect-chip.js";

/** The two halves of the forecast: the arrow card, and the cursor card showing the victim. */
export interface CombatPreviewResult {
  readonly attack: InfoPanelAttack;
  /** Null when the move strikes an empty tile. */
  readonly target: InfoPanelData | null;
}

/** Localisation key naming the survival guard appended to a lethal verdict. */
const SURVIVAL_GUARD_LABEL: Record<SurvivalGuardKind, string> = {
  [SurvivalGuardKind.Endure]: "combatPreview.guard.endure",
  [SurvivalGuardKind.Sturdy]: "combatPreview.guard.sturdy",
  [SurvivalGuardKind.FocusSash]: "combatPreview.guard.focusSash",
};

/** Why an OHKO move does nothing here — Fermeté is a full immunity, not a 1-HP survival. */
const OHKO_IMMUNITY_LABEL: Record<OhkoImmunity, string> = {
  type: "combatPreview.noEffect",
  ice: "combatPreview.ohko.iceImmune",
  sturdy: "combatPreview.ohko.sturdyImmune",
};

/**
 * Whether the player is allowed to KNOW the target's ability (human decision 2026-07-25: nuance the
 * verdict only when the source is visible; extended 2026-07-27 to the OHKO immunity).
 *
 * Mirror of the panel's own rule (plan 176): not fogged → the ability is on screen, so it may be
 * named; fogged → only once a reveal (Anticipation, or watching it fire) unlocked it. Reading it any
 * other way would make the forecast name what the panel hides — or hide what the panel prints.
 */
function isAbilityKnownToPlayer(target: PokemonInstance, fogged: boolean): boolean {
  return !fogged || target.revealedAbility === true;
}

/**
 * Whether the survive-at-1-HP guard may be named in the verdict — the rule is "name only what the
 * player can already see". Ténacité is an action they watched, so it is always fair game. Fermeté
 * depends on the ability being known (plan 175), and since plan 176 the fog hides an enemy's held
 * item until Fouille scouts it, so Ceinture Force follows the same test as the panel it mirrors.
 */
function isGuardKnownToPlayer(
  guard: SurvivalGuardKind,
  abilityKnown: boolean,
  itemKnown: boolean,
): boolean {
  if (guard === SurvivalGuardKind.Sturdy) {
    return abilityKnown;
  }
  if (guard === SurvivalGuardKind.FocusSash) {
    return itemKnown;
  }
  return true;
}

/**
 * The OHKO immunity as the player may see it: Fermeté is hidden until revealed, so an unrevealed one
 * reads as a plain "K.O." and the surprise happens on execution. Type and Glace immunities stay
 * visible — the enemy panel already shows types.
 */
function visibleOhkoImmunity(preview: MovePreview, abilityKnown: boolean): OhkoImmunity | null {
  if (preview.ohkoImmunity === "sturdy" && !abilityKnown) {
    return null;
  }
  return preview.ohkoImmunity;
}

/**
 * A foe as the fog lets the player see it: an unrevealed ability or item is there, but unknown. A stand-in
 * rather than nothing, or a Tour de Magie said to do nothing would give an empty-handed foe away. Never
 * the item of the attacker: swapping the same two would do nothing either.
 */
function asSeenThroughFog(foe: PokemonInstance, attacker: PokemonInstance): PokemonInstance {
  const unknownItemId =
    attacker.heldItemId === HeldItemId.Leftovers ? HeldItemId.ShellBell : HeldItemId.Leftovers;
  return {
    ...foe,
    ...(foe.revealedAbility === true ? {} : { abilityIdOverride: "unknown" }),
    ...(foe.revealedItem === true ? {} : { heldItemId: unknownItemId }),
  };
}

/** A move that can actually deal damage — the only kind type immunity fully blocks. */
function isDamagingMove(move: MoveDefinition): boolean {
  return (
    move.category !== Category.Status && (getEffectivePowerFloor(move) > 0 || takesSetLoss(move))
  );
}

/** The same loss whatever the stats, the position or a critical hit: Croc Fatal, Frappe Atlas. */
function takesFixedLoss(move: MoveDefinition): boolean {
  return takesSetLoss(move) || move.damageFromLevel === true || move.fixedDamage !== undefined;
}

/** Crit odds as displayed: the two certainties read as words, everything else as a whole percent. */
function critValueOf(context: PresentationContext, critChance: number): string {
  if (critChance === 1) {
    return context.translate("combatPreview.crit.guaranteed");
  }
  if (critChance === 0) {
    return context.translate("combatPreview.crit.impossible");
  }
  return context.translate("format.percent", { value: Math.round(critChance * 100) });
}

function buildModifierChips(
  context: PresentationContext,
  preview: MovePreview,
  move: MoveDefinition,
  isMasked: boolean,
): TileInfoChip[] {
  const chips: TileInfoChip[] = [];
  const damage = preview.damage;
  // The estimate multiplies whatever it is given: nothing it says bears on a status move.
  if (!damage || move.category === Category.Status) {
    return chips;
  }
  // Tout ou Rien, Croc Fatal, Frappe Atlas: of all the multipliers, only immunity counts.
  const isFixedDamage = takesFixedLoss(move);
  if (isFixedDamage ? damage.effectiveness === 0 : damage.effectiveness !== 1) {
    chips.push({
      iconUrls: isMasked ? [] : [context.getTypeIconUrl(damage.resolvedMoveType)],
      text: `×${damage.effectiveness}`,
      title: context.translate("combatPreview.modifier.type"),
      tone: damage.effectiveness > 1 ? "buff" : "danger",
    });
  }
  if (isFixedDamage) {
    return chips;
  }
  // Named rather than pictogrammed: a bare 🎯 ×0.85 told the player nothing (human 2026-07-25).
  if (damage.facingModifier !== 1) {
    chips.push({
      text: `${context.translate(
        damage.facingModifier > 1 ? "combatPreview.facing.back" : "combatPreview.facing.front",
      )} ×${damage.facingModifier}`,
      title: context.translate("combatPreview.modifier.facing"),
      tone: damage.facingModifier > 1 ? "buff" : "danger",
    });
  }
  if (damage.heightModifier !== 1) {
    chips.push({
      text: `${context.translate("combatPreview.modifier.height")} ×${damage.heightModifier}`,
      title: context.translate("combatPreview.modifier.height"),
      tone: damage.heightModifier > 1 ? "buff" : "danger",
    });
  }
  if (damage.terrainModifier !== 1) {
    chips.push({
      text: `${context.translate("combatPreview.modifier.terrain")} ×${damage.terrainModifier}`,
      title: context.translate("combatPreview.modifier.terrain"),
      tone: damage.terrainModifier > 1 ? "buff" : "danger",
    });
  }
  if (damage.weatherModifier !== 1) {
    chips.push({
      text: `${context.translate("combatPreview.modifier.weather")} ×${damage.weatherModifier}`,
      title: context.translate("combatPreview.modifier.weather"),
      tone: damage.weatherModifier > 1 ? "buff" : "danger",
    });
  }
  if (damage.screenModifier !== 1) {
    chips.push({
      text: `${context.translate("combatPreview.modifier.screen")} ×${damage.screenModifier}`,
      title: context.translate("combatPreview.modifier.screen"),
      tone: "danger",
    });
  }
  return chips;
}

/**
 * Lethality + the only text worth printing next to it.
 *
 * The three K.O. states are conveyed by `outcome` alone (the DOM colours the damage figure with
 * it); `verdictLabel` stays empty for them. It is filled only when colour cannot say it: an
 * immunity, and a known survive-at-1-HP guard that would otherwise make a red "this kills" lie.
 */
function buildVerdict(
  context: PresentationContext,
  preview: MovePreview,
  target: PokemonInstance,
  move: MoveDefinition,
  shownImmunity: OhkoImmunity | null,
  abilityKnown: boolean,
  itemKnown: boolean,
  isIdle: boolean,
): { outcome: CombatPreviewOutcome; verdictLabel: string } {
  // OHKO moves (Abîme, Guillotine, Empal'Korne, Glaciation) never produce a damage range: they kill
  // outright or do nothing. Read through `damage` here and the panel claims "survit" on a move that
  // one-shots. Fermeté is a TOTAL immunity against them, not a survive-at-1-HP.
  const cloneTakesIt =
    preview.damage?.pastClone !== undefined && move.category !== Category.Status
      ? context.translate("combatPreview.cloneTakesIt")
      : "";
  if (preview.isOhko && cloneTakesIt !== "" && shownImmunity === null) {
    return { outcome: CombatPreviewOutcome.Survives, verdictLabel: cloneTakesIt };
  }
  if (preview.isOhko) {
    return shownImmunity === null
      ? { outcome: CombatPreviewOutcome.GuaranteedKo, verdictLabel: "" }
      : {
          outcome: CombatPreviewOutcome.NoEffect,
          verdictLabel: context.translate(
            OHKO_IMMUNITY_LABEL[shownImmunity] ?? "combatPreview.noEffect",
          ),
        };
  }

  const guard =
    preview.survivalGuard !== null &&
    isGuardKnownToPlayer(preview.survivalGuard, abilityKnown, itemKnown)
      ? preview.survivalGuard
      : null;
  const caveat = guard
    ? context.translate("combatPreview.verdict.unless", {
        guard: context.translate(SURVIVAL_GUARD_LABEL[guard]),
      })
    : "";

  if (preview.isFatalGambit) {
    return { outcome: CombatPreviewOutcome.GuaranteedKo, verdictLabel: caveat };
  }

  const damage = preview.damage;
  // Type immunity only blocks a DAMAGING move: `effect-processor.ts` lets a status move through
  // regardless (a Normal-type debuff still lands on a Ghost). Reading `effectiveness === 0` alone
  // announced "Sans effet" for Rugissement on Ectoplasma, whose Attack drop does apply.
  if (isIdle || (damage && damage.effectiveness === 0 && isDamagingMove(move))) {
    return {
      outcome: CombatPreviewOutcome.NoEffect,
      verdictLabel: context.translate("combatPreview.noEffect"),
    };
  }
  const loss = damage && ownLossOf(damage);
  if (!loss || loss.max < target.currentHp || move.cannotKo === true) {
    return { outcome: CombatPreviewOutcome.Survives, verdictLabel: cloneTakesIt };
  }

  return {
    outcome:
      loss.min >= target.currentHp
        ? CombatPreviewOutcome.GuaranteedKo
        : CombatPreviewOutcome.PossibleKo,
    verdictLabel: [cloneTakesIt, caveat].filter(Boolean).join(", "),
  };
}

/**
 * Predicted HP left, expressed as the share of max HP: the worst case first, mirroring how the damage
 * range reads. A lethal hit collapses to a flat 0 %.
 */
function buildRemainingLabel(
  context: PresentationContext,
  preview: MovePreview,
  target: PokemonInstance,
  move: MoveDefinition,
  shownImmunity: OhkoImmunity | null,
  raisedHp: number | null,
): string {
  const left = (percent: string) => context.translate("combatPreview.remaining", { percent });
  if (raisedHp !== null) {
    return left(`${hpPercent(raisedHp, target.maxHp)}`);
  }
  if (preview.isFatalGambit) {
    return left("0");
  }
  const { damage } = preview;
  if (preview.isOhko) {
    return shownImmunity === null && damage?.pastClone === undefined ? left("0") : "";
  }
  const loss = damage && ownLossOf(damage);
  if (loss === null || loss.max <= 0) {
    return "";
  }
  // Faux-Chage always leaves 1 HP.
  const floor = move.cannotKo === true ? 1 : 0;
  if (loss.max >= target.currentHp && floor === 0) {
    return left("0");
  }
  const worst = hpPercent(Math.max(floor, target.currentHp - loss.max), target.maxHp);
  const best = hpPercent(Math.max(floor, target.currentHp - loss.min), target.maxHp);
  return left(figureRange(worst, best, "–"));
}

/**
 * The move's Charge Time cost for this exact strike (plan 178), total and Pression surcharge kept
 * SEPARATE: the ability belongs to the target, and seeing the tax is what makes it a tactical fact.
 * Two fields rather than one string so the DOM can colour the surcharge — folded into `CT: 750 (+50)`
 * it was invisible among the other figures (human 2026-08-03).
 */
function buildCtTexts(
  context: PresentationContext,
  engine: BattleEngine,
  moveId: string,
  targetIds: readonly string[],
): { ctText: string; ctSurchargeText: string } {
  const cost = engine.previewMoveCtCost(moveId, targetIds);
  return {
    ctText: context.translate("move.ctCost", { value: cost.total }),
    ctSurchargeText: cost.pressureBonus > 0 ? `+${cost.pressureBonus}` : "",
  };
}

/**
 * The user's own loss. A recoil follows the HP really taken from the targets: under fog it would hand
 * back the figures the panel hides, so only a price known beforehand is told.
 */
function buildUserLoss(
  context: PresentationContext,
  attacker: PokemonInstance,
  move: MoveDefinition,
  loss: HpLoss | null,
  isTargetFogged: boolean,
): InfoPanelAttack["userLoss"] {
  const isDamageRecoil = move.effects.some(
    (effect) => effect.kind === EffectKind.Recoil && effect.ofMaxHp !== true,
  );
  if (loss === null || (isTargetFogged && isDamageRecoil)) {
    return null;
  }
  const amount = loss.min === loss.max ? `${loss.max}` : `${loss.min}–${loss.max}`;
  const verdict =
    loss.min >= attacker.currentHp
      ? { key: "combatPreview.userLoss.ko", outcome: CombatPreviewOutcome.GuaranteedKo }
      : loss.max >= attacker.currentHp
        ? { key: "combatPreview.userLoss.possibleKo", outcome: CombatPreviewOutcome.PossibleKo }
        : { key: "combatPreview.userLoss", outcome: CombatPreviewOutcome.Survives };
  return { text: context.translate(verdict.key, { amount }), outcome: verdict.outcome };
}

/** What the card names. Drawn at random (Métronome, Assistance, Blabla Dodo), a called move stays masked. */
function buildMoveIdentity(
  context: PresentationContext,
  move: MoveDefinition,
  type: PokemonType,
  isMasked: boolean,
): Pick<InfoPanelAttack, "moveName" | "moveTypeIconUrl"> {
  return isMasked
    ? { moveName: context.translate("infoPanel.unknown"), moveTypeIconUrl: null }
    : {
        moveName: getMoveName(move.id, context.getLanguage()),
        moveTypeIconUrl: context.getTypeIconUrl(type),
      };
}

/** The arrow card of a move thrown at an empty tile: what it costs, and nothing on anybody. */
function buildAimlessAttack(
  context: PresentationContext,
  move: MoveDefinition,
  isMasked: boolean,
  cost: Pick<InfoPanelAttack, "ctText" | "ctSurchargeText" | "userLoss">,
): InfoPanelAttack {
  return {
    ...buildMoveIdentity(context, move, move.type, isMasked),
    accuracyText: "",
    critText: "",
    damageValue: "—",
    damageUnitLabel: "",
    outcome: CombatPreviewOutcome.NoEffect,
    ...cost,
    modifierChips: [],
    effectChip: null,
  };
}

/**
 * Build the combat-preview view-model (plan 175) for the focused target of a locked-in attack.
 *
 * `targetIds` is the whole footprint (allies included — friendly fire is a real cost here), and
 * `focusIndex` selects which one the panel details; the caller cycles it. Returns null when the
 * focused target no longer exists, so a stale index simply clears the panel. With nobody in the
 * footprint, only what the move costs its user is worth a card.
 *
 * `moveId` is the move as SELECTED (the engine re-resolves any Force Nature / Champlification morph
 * itself), while `displayMove` is that already-morphed definition — used only to read the secondary
 * effect, so the chip describes what will actually land.
 */
export function buildCombatPreviewView(
  context: PresentationContext,
  engine: BattleEngine,
  state: BattleState,
  attackerId: string,
  moveId: string,
  displayMove: MoveDefinition,
  targetIds: readonly string[],
  focusIndex: number,
  targetPosition?: Position,
): CombatPreviewResult | null {
  const attacker = state.pokemon.get(attackerId);
  const targetId = targetIds[focusIndex];
  const target = targetId === undefined ? undefined : state.pokemon.get(targetId);
  const aim = targetPosition ?? target?.position;
  if (!attacker || !aim) {
    return null;
  }
  const called = attacker.pendingCalledMove;
  const isMasked = called?.sourceMoveId === moveId && !called.reveal;
  const unseenFoes = context.isEnemyInfoHidden()
    ? [...state.pokemon.values()].filter((mon) => mon.playerId !== attacker.playerId)
    : [];
  const asPlayerSees = <T>(read: () => T): T =>
    engine.withMonsAs(
      unseenFoes.map((foe) => asSeenThroughFog(foe, attacker)),
      read,
    );
  const userLoss = buildUserLoss(
    context,
    attacker,
    displayMove,
    asPlayerSees(() => engine.previewUserHpLoss(attackerId, moveId, aim)),
    unseenFoes.some(({ id }) => targetIds.includes(id)),
  );
  const cost = { ...buildCtTexts(context, engine, moveId, targetIds), userLoss };
  if (targetIds.length === 0 && userLoss !== null) {
    return { attack: buildAimlessAttack(context, displayMove, isMasked, cost), target: null };
  }
  if (!target) {
    return null;
  }
  const isAlly = target.playerId === attacker.playerId;
  // Fog (plan 176): an enemy's max HP is hidden, so absolute damage bounds cannot be shown — printing
  // "42–50 PV" next to "→ 51–56 % PV" would hand the max back in one subtraction. Bounds become a
  // share of the target's max HP instead. An ally's readout is unchanged, exact figures and all.
  const fogged = !isAlly && context.isEnemyInfoHidden();
  const subject = { attacker, moveId, target, targetPosition };
  const preview = forecastAsShown(context, engine, state, subject);
  if (!preview) {
    return null;
  }

  const itemKnown = !fogged || target.revealedItem === true;
  // Resolved once and shared by the verdict and the "HP left" line: masking the immunity in one but
  // not the other would print "K.O." over an empty forecast bar.
  const abilityKnown = isAbilityKnownToPlayer(target, fogged);
  const damage = preview.damage;
  const hasDamage = damage !== null && damage.max > 0;
  const loss = damage && ownLossOf(damage);
  const shownImmunity = visibleOhkoImmunity(preview, abilityKnown);
  const isIdle =
    preview.isInVain ||
    asPlayerSees(() => engine.isStatusMoveIdleOn(attackerId, moveId, target.id, targetPosition));
  const { outcome, verdictLabel } = buildVerdict(
    context,
    preview,
    target,
    displayMove,
    shownImmunity,
    abilityKnown,
    itemKnown,
    isIdle,
  );

  const raised =
    targetPosition === undefined
      ? null
      : engine.previewRaisedMon(attackerId, moveId, targetPosition);
  const raisedHp = raised?.pokemon.id === target.id ? raised.hp : null;

  const remainingLabel = buildRemainingLabel(
    context,
    preview,
    target,
    displayMove,
    shownImmunity,
    raisedHp,
  );
  const restoredHp = raisedHp === null || fogged ? 0 : raisedHp - target.currentHp;

  return {
    attack: {
      ...buildMoveIdentity(
        context,
        displayMove,
        damage?.resolvedMoveType ?? displayMove.type,
        isMasked,
      ),
      accuracyText: context.translate("combatPreview.accuracy.short", {
        value:
          preview.accuracy === null
            ? context.translate("combatPreview.accuracy.guaranteed")
            : context.translate("format.percent", { value: Math.round(preview.accuracy) }),
      }),
      // Rounded to a whole percent (human decision 2026-07-25): the genre standard is a percentage,
      // but a decimal like "6.25 %" is false precision next to this panel's short numbers.
      // A status move never crits, nor does a fixed loss: the line would be pure noise there.
      critText:
        isDamagingMove(displayMove) && !takesFixedLoss(displayMove)
          ? context.translate("combatPreview.crit.short", {
              value: critValueOf(context, preview.critChance),
            })
          : "",
      damageValue:
        (preview.isOhko && damage?.pastClone === undefined) || preview.isFatalGambit
          ? context.translate("combatPreview.ohko.headline")
          : hasDamage
            ? fogged
              ? hpShareRange(damage, target.maxHp, "–")
              : figureRange(damage.min, damage.max, "–")
            : "—",
      damageUnitLabel:
        hasDamage && !preview.isOhko
          ? context.translate(
              fogged ? "combatPreview.damageUnitPercent" : "combatPreview.damageUnit",
            )
          : "",
      outcome,
      // Charge Time (plan 178): here — and ONLY here — the surcharge is knowable, because the targets
      // are locked in. Pression is billed per target and stacks on an AoE (`computePressureBonus`),
      // so the submenu tooltip can only show the base cost.
      ...cost,
      modifierChips: buildModifierChips(context, preview, displayMove, isMasked),
      effectChip: buildSecondaryEffectChip(context, displayMove),
    },
    // The victim's readout is a normal InfoPanel view with the forecast layered on, so the cursor
    // card is literally the same component as the active-Pokémon panel (human 2026-07-25).
    target: {
      ...buildInfoPanelView(context, target, state, engine.getDisplaySpeed(target), isAlly),
      // The forecast card never shows the stat block, even for an ally (human 2026-07-25): it is a
      // damage readout, and the attacker's own panel already carries the detailed stats.
      stats: undefined,
      preview: {
        damage: loss !== null && loss.max > 0 ? { min: loss.min, max: loss.max } : null,
        remainingLabel,
        outcome,
        verdictLabel:
          restoredHp > 0
            ? context.translate("combatPreview.restores", { amount: restoredHp })
            : verdictLabel,
        focusIndex,
        totalTargets: targetIds.length,
      },
    },
  };
}
