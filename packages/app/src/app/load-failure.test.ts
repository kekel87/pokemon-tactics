import { SpriteFilesOutdatedError } from "@pokemon-tactic/view-core";
import { describe, expect, it } from "vitest";
import { LoadFailure, loadFailureOf } from "./load-failure";

describe("loadFailureOf", () => {
  it("tells a release under the open page from a network failure", () => {
    expect(loadFailureOf(new SpriteFilesOutdatedError("changed"))).toBe(LoadFailure.Outdated);
    expect(loadFailureOf(new TypeError("Failed to fetch"))).toBe(LoadFailure.Network);
  });
});
