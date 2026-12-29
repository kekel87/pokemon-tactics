import { describe, expect, it } from "vitest";
import { toShowdownId } from "../showdown-id";

describe("toShowdownId", () => {
  it("strips dashes", () => {
    expect(toShowdownId("fire-blast")).toBe("fireblast");
  });

  it("lowercases", () => {
    expect(toShowdownId("Fire-Blast")).toBe("fireblast");
  });

  it("handles ids without dashes", () => {
    expect(toShowdownId("psychic")).toBe("psychic");
  });

  it("handles nidoran-f and nidoran-m without collision", () => {
    expect(toShowdownId("nidoran-f")).toBe("nidoranf");
    expect(toShowdownId("nidoran-m")).toBe("nidoranm");
  });

  it("handles mr-mime", () => {
    expect(toShowdownId("mr-mime")).toBe("mrmime");
  });

  it("handles farfetch-d", () => {
    expect(toShowdownId("farfetch-d")).toBe("farfetchd");
  });
});
