import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const PACKAGES_DIRECTORY = join(import.meta.dirname, "../../..");
const RAW_URL_IN_VARIABLE = /setProperty\(\s*["'`]--[^,]+,\s*["'`]url\(/;

describe("CSS variables", () => {
  it("get their url() from cssUrl only: a relative one breaks in the built game", () => {
    const sources = readdirSync(PACKAGES_DIRECTORY)
      .filter((name) => existsSync(join(PACKAGES_DIRECTORY, name, "src")))
      .flatMap((name) =>
        readdirSync(join(PACKAGES_DIRECTORY, name, "src"), {
          recursive: true,
          encoding: "utf8",
        }).map((file) => join(name, "src", file)),
      )
      .filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts"));
    const offenders = sources.filter((file) =>
      RAW_URL_IN_VARIABLE.test(readFileSync(join(PACKAGES_DIRECTORY, file), "utf8")),
    );

    expect(sources.length).toBeGreaterThan(0);
    expect(offenders).toEqual([]);
  });
});
