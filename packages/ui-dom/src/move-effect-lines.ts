import type { Effect, MoveDefinition } from "@pokemon-tactic/core";
import { ConditionKind, EffectKind, EffectTarget, StatusType, Weather } from "@pokemon-tactic/core";
import { getTypeName } from "@pokemon-tactic/data";
import { chipEffects } from "@pokemon-tactic/view-core";
import type { UiDomConfig } from "./config.js";

type StatChange = Extract<Effect, { kind: typeof EffectKind.StatChange }>;
type StatusEffect = Extract<Effect, { kind: typeof EffectKind.Status }>;

/** Statuses whose name says enough. The others have a tag of their own (`STATUS_TAG_KEY`). */
const STATUS_NAME_KEY: Partial<Record<StatusType, string>> = {
  [StatusType.Burned]: "status.burned",
  [StatusType.Paralyzed]: "status.paralyzed",
  [StatusType.Poisoned]: "status.poisoned",
  [StatusType.BadlyPoisoned]: "status.badlyPoisoned",
  [StatusType.Frozen]: "status.frozen",
  [StatusType.Asleep]: "status.asleep",
  [StatusType.Confused]: "status.confused",
  [StatusType.Flinch]: "status.flinched",
  [StatusType.Trapped]: "status.trapped",
};

const STAT_SHORT_KEY: Record<StatChange["stat"], string> = {
  hp: "battleLog.stat.hp",
  attack: "stat.atk",
  defense: "stat.def",
  spAttack: "stat.spA",
  spDefense: "stat.spD",
  speed: "stat.spd",
  accuracy: "stat.acc",
  evasion: "stat.eva",
};

/** Beyond this many stats their full names no longer fit on one line of a phone. */
const MAX_FULL_STAT_NAMES = 2;

/**
 * What the effects of a move do, one short line each: hits, stat stages, statuses, heals, weather,
 * displacement. Leaves out what the chance chip above already says (`chipEffects`).
 */
export function effectLines(move: MoveDefinition, config: UiDomConfig): string[] {
  const shownByChip = new Set<Effect>(chipEffects(move));
  const effects = move.effects.filter((effect) => !shownByChip.has(effect));
  const lines: string[] = [];

  for (const effect of effects) {
    const line = effectLine(effect, config);
    if (line !== null) {
      lines.push(line);
    }
  }
  lines.push(
    ...statLines(
      effects.filter((effect) => effect.kind === EffectKind.StatChange),
      config,
    ),
    ...statLines(
      (move.chargeEffects ?? []).filter((effect) => effect.kind === EffectKind.StatChange),
      config,
      config.translate("moveTooltip.effect.who.userCharging"),
    ),
  );
  if (move.boostOnKo !== undefined) {
    lines.push(
      config.translate("moveTooltip.effect.onKo", {
        stat: config.translate(`battleLog.stat.${move.boostOnKo.stat}`),
        stages: `+${move.boostOnKo.stages}`,
      }),
    );
  }
  if (move.recharge === true) {
    lines.push(config.translate("moveTooltip.effect.recharge"));
  }
  return lines;
}

function effectLine(effect: Effect, config: UiDomConfig): string | null {
  const { translate } = config;
  switch (effect.kind) {
    case EffectKind.Damage: {
      if (effect.hits === undefined) {
        return null;
      }
      const hits =
        typeof effect.hits === "number" ? effect.hits : `${effect.hits.min}-${effect.hits.max}`;
      return translate("moveTooltip.effect.hits", { hits });
    }
    case EffectKind.Status:
      return statusLine(effect, config);
    case EffectKind.HealSelf: {
      const heal = sentence(
        translate("moveTooltip.effect.who.user"),
        translate("moveTooltip.effect.heal", { percent: toPercent(effect.percent) }),
        config,
      );
      const inSun = effect.percentInWeather?.[Weather.Sun];
      const inRain = effect.percentInWeather?.[Weather.Rain];
      return inSun === undefined || inRain === undefined
        ? heal
        : `${heal} ${translate("moveTooltip.effect.healByWeather", {
            sun: toPercent(inSun),
            other: toPercent(inRain),
          })}`;
    }
    case EffectKind.HealTarget:
      return sentence(
        effect.radius === undefined
          ? translate(
              effect.appliesIf === ConditionKind.TargetIsAlly
                ? "moveTooltip.effect.who.ally"
                : "moveTooltip.effect.who.target",
            )
          : translate("moveTooltip.effect.who.allies", { radius: effect.radius }),
        translate("moveTooltip.effect.heal", { percent: toPercent(effect.percent) }),
        config,
      );
    case EffectKind.ReviveOrHeal:
      return effect.healPercent === 0
        ? null
        : translate("moveTooltip.effect.reviveOrHeal", {
            revive: toPercent(effect.revivePercent),
            heal: toPercent(effect.healPercent),
          });
    case EffectKind.SetWeather:
      return translate("moveTooltip.effect.weather", {
        weather: translate(`weather.${effect.weather}`),
        turns: effect.turns,
      });
    case EffectKind.Knockback:
      return translate("moveTooltip.effect.knockback", { distance: effect.distance });
    case EffectKind.PhazeToSpawn:
      return translate("moveTooltip.effect.phaze");
    case EffectKind.PostFutureSight:
      return translate("moveTooltip.effect.futureSight", { turns: effect.delayTurns });
    default:
      return null;
  }
}

function statusLine(effect: StatusEffect, config: UiDomConfig): string | null {
  // These traps have a tag that says all of it.
  if ("turns" in effect || "linkRadius" in effect || "dropsPerTurn" in effect) {
    return null;
  }
  const statuses = "statuses" in effect ? effect.statuses : [effect.status];
  const names = statuses.flatMap((status) => {
    const key = STATUS_NAME_KEY[status];
    return key === undefined ? [] : [config.translate(key)];
  });
  if (names.length === 0) {
    return null;
  }
  const perTurn = "damagePerTurn" in effect ? effect.damagePerTurn : undefined;
  const what =
    perTurn === undefined
      ? names.join(" / ")
      : config.translate("moveTooltip.effect.bound", { divisor: Math.round(1 / perTurn) });
  const isConditional =
    "appliesIf" in effect && effect.appliesIf === ConditionKind.TargetBoostedRecently;
  const who = isConditional
    ? "moveTooltip.effect.who.targetBoosted"
    : effect.target === EffectTarget.Self
      ? "moveTooltip.effect.who.user"
      : "moveTooltip.effect.who.target";
  return sentence(config.translate(who), what + chanceSuffix(effect.chance, config), config);
}

/** One line for all the stats that move together: same recipient, same stages, same odds. */
function statLines(changes: StatChange[], config: UiDomConfig, forcedWho?: string): string[] {
  const groups = new Map<string, { who: string; suffix: string; stats: Set<StatChange["stat"]> }>();
  for (const change of changes) {
    // Plat du Jour has its own tag, condition included.
    if (change.appliesIf === ConditionKind.CommanderNearby) {
      continue;
    }
    const who = forcedWho ?? recipientOf(change, config);
    const stages = change.stages > 0 ? `+${change.stages}` : String(change.stages);
    const suffix = stages + sunSuffix(change, config) + chanceSuffix(change.chance, config);
    const key = `${who}|${suffix}`;
    const group = groups.get(key) ?? { who, suffix, stats: new Set() };
    group.stats.add(change.stat);
    groups.set(key, group);
  }
  return [...groups.values()].map(({ who, suffix, stats }) => {
    const names = [...stats].map((stat) =>
      config.translate(
        stats.size > MAX_FULL_STAT_NAMES ? STAT_SHORT_KEY[stat] : `battleLog.stat.${stat}`,
      ),
    );
    return sentence(who, `${names.join(", ")} ${suffix}`, config);
  });
}

function recipientOf(change: StatChange, { translate, getLanguage }: UiDomConfig): string {
  if (change.typeGate !== undefined) {
    return translate("moveTooltip.effect.who.ofType", {
      type: getTypeName(change.typeGate, getLanguage()),
    });
  }
  // Magnétisme and Engrenage: the only gate there is names Plus and Minus.
  if (change.abilityGate !== undefined) {
    return translate("moveTooltip.effect.who.plusMinus");
  }
  if (change.radius !== undefined) {
    return translate("moveTooltip.effect.who.allies", { radius: change.radius });
  }
  if (change.appliesIf === ConditionKind.TargetOppositeGender) {
    return translate("moveTooltip.effect.who.targetOtherGender");
  }
  return translate(
    change.target === EffectTarget.Self
      ? "moveTooltip.effect.who.user"
      : "moveTooltip.effect.who.target",
  );
}

function sentence(who: string, what: string, config: UiDomConfig): string {
  return config.translate("moveTooltip.effect.line", { who, what });
}

/** Croissance: what it would give in the sun, silent once the stages shown already count it. */
function sunSuffix(change: StatChange, config: UiDomConfig): string {
  const stages = change.stagesInWeather?.[Weather.Sun];
  return stages === undefined || stages === change.stages
    ? ""
    : ` ${config.translate("moveTooltip.effect.inSun", { stages })}`;
}

function chanceSuffix(chance: number | undefined, config: UiDomConfig): string {
  return chance === undefined || chance >= 100
    ? ""
    : ` · ${config.translate("format.percent", { value: chance })}`;
}

/** A `0..1` effect fraction as a whole percentage (1/3 → 33). */
export function toPercent(fraction: number): number {
  return Math.round(fraction * 100);
}
