import {
  type Effect,
  EffectKind,
  type MoveDefinition,
  StatName,
  StatusType,
} from "@pokemon-tactic/core";
import type { PresentationContext, TileInfoChip } from "@pokemon-tactic/render-ports";

/**
 * Secondary-effect chip (plan 175, shared by plan 178) — the move's first chance-based side effect
 * as a chip (`30 %` + status icon, or `Vitesse 1↓ · 20 %`).
 *
 * Lives in its own module because BOTH the confirm-phase forecast and the move tooltip show it, and
 * a duplicated builder drifts: plan 175 found `estimateDamage` and `handle-damage` had silently
 * diverged for months (weather morphs, rain penalty, Coup d'Main), skewing both the displayed figure
 * and ~10 AI heuristics — hence `damage-context.ts`. One builder, two callers.
 *
 * Derived from the definition alone (no battle state), so the tooltip can call it while merely
 * hovering a move, before any target exists.
 */

/**
 * Statuses that ship `label-<status>.png` chip art → localisation key of their name (for a11y, since
 * the visible name is baked into the image).
 */
const STATUS_CHIP_LABEL_KEY: Partial<Record<StatusType, string>> = {
  [StatusType.Burned]: "status.burned",
  [StatusType.Paralyzed]: "status.paralyzed",
  [StatusType.Poisoned]: "status.poisoned",
  [StatusType.BadlyPoisoned]: "status.badlyPoisoned",
  [StatusType.Frozen]: "status.frozen",
  [StatusType.Asleep]: "status.asleep",
};

/** Statuses a move may inflict by chance without any art of their own: the chip writes their name. */
const STATUS_WITHOUT_ART_KEY: Partial<Record<StatusType, string>> = {
  [StatusType.Confused]: "status.confused",
  [StatusType.Flinch]: "status.flinched",
};

function statusName(context: PresentationContext, status: StatusType): string {
  const key = STATUS_CHIP_LABEL_KEY[status] ?? STATUS_WITHOUT_ART_KEY[status];
  return key === undefined ? status : context.translate(key);
}

const STAT_LABEL: Record<string, string> = {
  [StatName.Attack]: "stat.atk",
  [StatName.Defense]: "stat.def",
  [StatName.SpAttack]: "stat.spA",
  [StatName.SpDefense]: "stat.spD",
  [StatName.Speed]: "stat.spd",
  [StatName.Accuracy]: "stat.acc",
  [StatName.Evasion]: "stat.eva",
};

type ChanceEffect = Extract<
  Effect,
  { kind: typeof EffectKind.Status } | { kind: typeof EffectKind.StatChange }
> & { readonly chance: number };

/** The effects the chip speaks for: the first chance-based one, and those rolled together with it. */
export function chipEffects(move: MoveDefinition): ChanceEffect[] {
  const uncertain = move.effects.filter(
    (effect): effect is ChanceEffect =>
      (effect.kind === EffectKind.Status || effect.kind === EffectKind.StatChange) &&
      effect.chance !== undefined &&
      effect.chance > 0 &&
      effect.chance < 100,
  );
  const [first] = uncertain;
  if (first === undefined) {
    return [];
  }
  return first.kind === EffectKind.StatChange && first.chanceGroup !== undefined
    ? uncertain.filter(
        (effect) =>
          effect.kind === EffectKind.StatChange && effect.chanceGroup === first.chanceGroup,
      )
    : [first];
}

export function buildSecondaryEffectChip(
  context: PresentationContext,
  move: MoveDefinition,
): TileInfoChip | null {
  const effects = chipEffects(move);
  const [effect] = effects;
  if (effect === undefined) {
    return null;
  }
  const title = context.translate("combatPreview.secondaryEffect");
  const chance = context.translate("format.percent", { value: effect.chance });
  if (effect.kind === EffectKind.Status) {
    // One of several ailments (Triplattaque): no art names them all.
    if ("statuses" in effect && effect.statuses.length > 1) {
      const names = effect.statuses.map((status) => statusName(context, status));
      return { text: `${names.join(" / ")} · ${chance}`, title, tone: "info" };
    }
    const status = "status" in effect ? effect.status : effect.statuses[0];
    // Status CHIP (plan 178), not the bare glyph: the `label-*` art names the status itself, so the
    // player reads "BRÛLÉ 10 %" instead of decoding a pictogram. Statuses without chip art are
    // written out: they have no glyph either.
    if (STATUS_CHIP_LABEL_KEY[status] === undefined) {
      return { text: `${statusName(context, status)} · ${chance}`, title, tone: "info" };
    }
    return {
      statusLabelUrl: context.getStatusLabelUrl(status),
      statusLabelAlt: statusName(context, status),
      text: chance,
      title,
      tone: "info",
    };
  }
  // Names the stat and the direction: a lone "⬇ 20 %" left the player guessing what dropped.
  const stats = effects.flatMap((change) => {
    if (change.kind !== EffectKind.StatChange) {
      return [];
    }
    const statKey = STAT_LABEL[change.stat];
    return [statKey ? context.translate(statKey) : change.stat];
  });
  const arrow = effect.stages > 0 ? "↑" : "↓";
  return {
    text: `${stats.join(", ")} ${Math.abs(effect.stages)}${arrow} · ${chance}`,
    title,
    tone: effect.stages > 0 ? "buff" : "danger",
  };
}
