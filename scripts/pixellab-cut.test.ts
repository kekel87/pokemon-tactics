import { describe, expect, it } from "vitest";
import {
  closePinholes,
  cutBreathAndVexation,
  cutGestures,
  cutWalkAndFall,
  darkenPupils,
  GESTURE_FRAMES,
  GESTURE_IMPACT,
  paletteOf,
  removeEffects,
  replaceDamaged,
  spread,
} from "./pixellab-cut.js";
import { createPicture, type Picture } from "./pixellab-frames.js";

const COLOURS: Readonly<Record<string, readonly number[]>> = {
  r: [200, 0, 0, 255],
  b: [0, 0, 200, 255],
  y: [255, 255, 0, 255],
};

function draw(rows: readonly string[]): Picture {
  const picture = createPicture(rows[0]?.length ?? 0, rows.length);
  rows.forEach((row, y) => {
    [...row].forEach((letter, x) => {
      picture.data.set(COLOURS[letter] ?? [0, 0, 0, 0], (y * picture.width + x) * 4);
    });
  });
  return picture;
}

/** A figure whose arm reaches `reach` pixels, on a row of its own. */
function reaching(reach: number): Picture {
  return draw(["r........", `r${"r".repeat(reach)}${".".repeat(8 - reach)}`]);
}

/** A figure whose head is `drop` rows lower, one foot forward by `step`. */
function walking(step: number, drop = 0): Picture {
  const rows: string[] = Array.from({ length: 8 }, (_, y) => (y < drop ? "....." : "r...."));
  rows[7] = `r${".".repeat(step)}r${".".repeat(3 - step)}`;
  return draw(rows);
}

describe("pixellab cut", () => {
  it("removes the flash beside the body and the specks around it", () => {
    const picture = draw(["rryy.", "rr..r"]);
    expect(removeEffects(picture, paletteOf([draw(["r"])]))).toEqual(draw(["rr...", "rr..."]));
  });

  it("recolours a foreign spot shut inside the body instead of piercing it", () => {
    const picture = draw(["rrr", "ryr", "rrr"]);
    expect(removeEffects(picture, paletteOf([draw(["r"])]))).toEqual(draw(["rrr", "rrr", "rrr"]));
  });

  it("closes pinholes and leaves the gap between arm and body", () => {
    expect(closePinholes(draw(["bbb", "b.b", "bbb"]))).toEqual(draw(["bbb", "bbb", "bbb"]));
    const gap = draw(["bbbbbb", "b....b", "bbbbbb"]);
    expect(closePinholes(gap)).toEqual(gap);
  });

  it("replaces a half-erased frame and the ones named by eye with the next whole one", () => {
    const whole = reaching(6);
    const { frames, replaced } = replaceDamaged([whole, reaching(1), whole, whole, whole], [3]);
    expect(replaced).toEqual([1, 3]);
    expect(frames[1]).toBe(whole);
  });

  it("spreads frame numbers evenly, both ends included", () => {
    expect(spread(2, 8, 4)).toEqual([2, 4, 6, 8]);
  });

  it("cuts two gestures at the rest pose, each acting on the same frame", () => {
    const reaches = [0, 1, 3, 6, 3, 2, 1, 1, 0, 1, 2, 4, 7, 7, 7, 7, 7];
    const { first, second } = cutGestures(reaches.map(reaching));
    expect(first).toHaveLength(GESTURE_FRAMES);
    expect(second).toHaveLength(GESTURE_FRAMES);
    expect(first[GESTURE_IMPACT]).toBe(3);
    expect(first.at(-1)).toBe(8);
    expect(second[0]).toBe(8);
    expect(reaches[second[GESTURE_IMPACT] ?? 0]).toBe(7);
  });

  it("obeys a cut chosen by eye", () => {
    const reaches = [0, 1, 3, 6, 3, 2, 1, 1, 0, 1, 2, 4, 7, 7, 7, 7, 7];
    expect(cutGestures(reaches.map(reaching), 10).second[0]).toBe(10);
  });

  it("closes the walk on the step it began with, then falls", () => {
    const steps = [0, 1, 2, 3, 2, 0, 2, 3, 2, 1, 0].map((step) => walking(step));
    const { walk, fall } = cutWalkAndFall([...steps, walking(0, 4), walking(0, 5), walking(0, 5)]);
    expect(walk).toHaveLength(GESTURE_FRAMES);
    expect(walk[0]).toBe(1);
    expect(walk.at(-1)).toBeLessThan(9);
    expect(fall[0]).toBe(10);
    expect(fall.at(-1)).toBe(13);
  });

  it("plays the breath there and back, then keeps the end of the clip for the vexation", () => {
    const { breath, vexation } = cutBreathAndVexation(
      Array.from({ length: 17 }, () => draw(["r"])),
    );
    expect(breath).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 7, 6, 5, 4, 3, 2, 1]);
    expect(vexation).toEqual([9, 10, 11, 12, 13, 14, 15, 16]);
  });

  it("cuts a 12-frame clip into gestures as long as those of a 16-frame one", () => {
    const reaches = [0, 1, 3, 6, 3, 1, 0, 2, 4, 7, 7, 7, 7];
    const { first, second } = cutGestures(reaches.map(reaching));
    expect(first).toEqual([0, 1, 2, 2, 3, 4, 5, 6]);
    expect(second).toHaveLength(GESTURE_FRAMES);
    expect(second[0]).toBe(6);
    expect(second[GESTURE_IMPACT]).toBe(9);
    expect(second.at(-1)).toBe(12);

    const steps = [0, 1, 2, 3, 0, 2, 3, 1, 0].map((step) => walking(step));
    const { walk, fall } = cutWalkAndFall([...steps, ...[4, 5, 5, 5].map((d) => walking(0, d))]);
    expect(walk).toHaveLength(GESTURE_FRAMES);
    expect(walk[0]).toBe(1);
    expect(walk.at(-1)).toBeLessThan(7);
    expect(fall).toHaveLength(GESTURE_FRAMES);
    expect(fall[0]).toBe(8);
    expect(fall.at(-1)).toBe(12);

    const { breath, vexation } = cutBreathAndVexation(
      Array.from({ length: 13 }, () => draw(["r"])),
    );
    expect(breath).toHaveLength(16);
    expect(Math.max(...breath)).toBe(6);
    expect(vexation[0]).toBe(7);
    expect(vexation.at(-1)).toBe(12);
  });

  it("darkens a brown pupil between the white of the eye and the skin, not the hair", () => {
    const brown = [140, 90, 60, 255];
    const face = createPicture(4, 7);
    const paint = (x: number, y: number, colour: readonly number[]) =>
      face.data.set(colour, (y * face.width + x) * 4);
    paint(1, 0, brown);
    paint(0, 6, [250, 250, 250, 255]);
    paint(1, 6, brown);
    paint(2, 6, [250, 180, 140, 255]);
    paint(3, 6, brown);
    const darkened = darkenPupils(face);
    const at = (x: number, y: number) => [
      ...darkened.data.subarray((y * 4 + x) * 4, (y * 4 + x) * 4 + 4),
    ];
    expect(at(1, 6)).toEqual([33, 16, 43, 255]);
    expect(at(1, 0)).toEqual(brown);
    expect(at(3, 6)).toEqual(brown);
  });
});
