import type { Effect, MoveDefinition } from "@pokemon-tactic/core";
import { EffectKind } from "@pokemon-tactic/core";
import { loadData } from "@pokemon-tactic/data";
import type { PresentationContext } from "@pokemon-tactic/render-ports";
import { buildSecondaryEffectChip } from "@pokemon-tactic/view-core";
import { describe, expect, it } from "vitest";
import type { UiDomConfig } from "./config.js";
import { effectLines } from "./move-effect-lines.js";
import { tagLines } from "./move-tooltip.js";

const translate = (key: string, params?: Record<string, string | number>) => {
  const name = key.replace("moveTooltip.effect.", "").replace("battleLog.stat.", "");
  return params === undefined ? name : `${name}(${Object.values(params).join(" ")})`;
};
const config = { translate, getLanguage: () => "fr" } as unknown as UiDomConfig;
const context = {
  translate,
  getStatusIconUrl: (status: string) => status,
  getStatusLabelUrl: (status: string) => status,
} as unknown as PresentationContext;

const moves = new Map(loadData().moves.map((move) => [move.id, move]));

function moveOf(id: string): MoveDefinition {
  const move = moves.get(id);
  if (move === undefined) {
    throw new Error(`no such move: ${id}`);
  }
  return move;
}

function shownBy(move: MoveDefinition): string {
  return JSON.stringify([
    effectLines(move, config),
    tagLines(move, config),
    buildSecondaryEffectChip(context, move),
  ]);
}

/** An effect is mute when the tooltip reads the same without it. A plain hit is the power's to say. */
function muteEffectsOf(move: MoveDefinition): Effect[] {
  const shown = shownBy(move);
  return move.effects.filter(
    (effect) =>
      !(effect.kind === EffectKind.Damage && Object.keys(effect).length === 1) &&
      shownBy({ ...move, effects: move.effects.filter((other) => other !== effect) }) === shown,
  );
}

/** Another line of the tooltip already covers the effect: same recipients, or a tag for the whole move. */
const SAID_BY_ANOTHER_LINE = [
  "fairy-lock",
  "fling",
  "flower-shield",
  "no-retreat",
  "pollen-puff",
  "revival-blessing",
  "rototiller",
];

describe("effectLines", () => {
  it.each([
    ["smokescreen", ["line(who.target accuracy -1)"]],
    ["hyperspace-fury", ["line(who.user defense -1)"]],
    ["surging-strikes", ["hits(3)"]],
    ["scale-shot", ["hits(2-5)", "line(who.user defense -1)", "line(who.user speed +1)"]],
    ["triple-arrows", ["line(who.target status.flinched · format.percent(30))"]],
    ["ancient-power", []],
    ["no-retreat", ["line(who.user stat.atk, stat.def, stat.spA, stat.spD, stat.spd +1)"]],
    ["flower-shield", ["line(who.ofType(Plante) defense +1)"]],
    ["skull-bash", ["knockback(1)", "line(who.userCharging defense +1)"]],
    ["wrap", ["line(who.target bound(8))"]],
    ["moonlight", ["line(who.user heal(50)) healByWeather(67 25)"]],
    ["life-dew", ["line(who.allies(2) heal(25))"]],
    ["hyper-beam", ["recharge"]],
    ["growth", ["line(who.user attack, spAttack +1 inSun(2))"]],
  ])("%s", (id, lines) => {
    expect(effectLines(moveOf(id), config)).toEqual(lines);
  });

  it("never leaves an effect of a new move unsaid", () => {
    const mute = [...moves.values()].filter((move) => muteEffectsOf(move).length > 0);
    expect(mute.map(({ id }) => id).sort()).toEqual(SAID_BY_ANOTHER_LINE);
  });

  it.each([
    ["relic-song", "moveTooltip.tag.turnsUserForm"],
    ["raging-bull", "moveTooltip.tag.typeFromUserForm"],
    ["ivy-cudgel", "moveTooltip.tag.typeFromUserForm"],
  ])("says what the user's form has to do with %s", (id, tag) => {
    expect(tagLines(moveOf(id), config)).toContain(tag);
  });
});
