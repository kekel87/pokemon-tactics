import { describe, expect, it } from "vitest";
import { flightPath } from "./flight-path";
import { PLANISPHERE, REGION_PLACES } from "./planisphere";

const { kanto, johto, kalos, unova } = REGION_PLACES;

describe("the flight over the planisphere", () => {
  it("goes from one region to the other", () => {
    const path = flightPath(kanto.pin, kalos.pin);

    expect(path.at(0)).toEqual(kanto.pin);
    expect(path.at(1).map(Math.round)).toEqual(kalos.pin);
    expect(path.isWestward).toBe(true);
    expect(flightPath(kalos.pin, kanto.pin).isWestward).toBe(false);
  });

  it("crosses the Atlantic rather than the whole world", () => {
    const path = flightPath(kalos.pin, unova.pin);

    expect(path.isWestward).toBe(true);
    expect(Math.round(path.at(1)[0])).toBe(unova.pin[0] - PLANISPHERE.width);
  });

  it("lasts longer the further it goes, and shows a short one closer", () => {
    const near = flightPath(kanto.pin, johto.pin);
    const far = flightPath(kanto.pin, kalos.pin);

    expect(near.seconds).toBeGreaterThanOrEqual(2);
    expect(far.seconds).toBeGreaterThan(near.seconds);
    expect(far.seconds).toBeLessThanOrEqual(8);
    expect(near.zoom).toBeGreaterThan(far.zoom);
  });
});
