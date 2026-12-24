import { afterEach, describe, expect, it, vi } from "vitest";
import { cssUrl } from "./dom-helpers.js";

describe("cssUrl", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ["GitHub Pages", "https://host.test/pokemon-tactics/"],
    ["itch.io", "https://host.test/html/1-2/index.html"],
    ["dev", "http://localhost:5173/"],
  ])("points at the page's own assets folder on %s", (_name, page) => {
    vi.stubGlobal("document", { baseURI: page });

    expect(cssUrl("assets/ui/sheet.png")).toBe(
      `url("${page.replace("index.html", "")}assets/ui/sheet.png")`,
    );
  });
});
