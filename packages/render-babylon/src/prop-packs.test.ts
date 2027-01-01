import { gzipSync } from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readPackedProp, usePropPacks } from "./prop-packs.js";

const PATH = "assets/decorations/props/arene-12345678.bin";

describe("prop packs", () => {
  afterEach(() => {
    usePropPacks({});
    vi.unstubAllGlobals();
  });

  it("gives each model its own bytes, with one download for those asked together", async () => {
    const fetchPack = vi.fn(async () => new Response(gzipSync(Buffer.from([1, 2, 3, 4, 5]))));
    vi.stubGlobal("fetch", fetchPack);
    usePropPacks({
      [PATH]: [
        ["socle", 2],
        ["statue", 3],
      ],
    });

    const models = await Promise.all([readPackedProp("socle"), readPackedProp("statue")]);

    expect(models.map((bytes) => [...(bytes ?? [])])).toEqual([
      [1, 2],
      [3, 4, 5],
    ]);
    expect(fetchPack).toHaveBeenCalledOnce();
  });

  it("leaves the other models to their own file", async () => {
    expect(await readPackedProp("buisson")).toBeNull();
  });

  it("asks again after a failed download", async () => {
    const fetchPack = vi
      .fn<() => Promise<Response>>()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(gzipSync(Buffer.from([7]))));
    vi.stubGlobal("fetch", fetchPack);
    usePropPacks({ [PATH]: [["socle", 1]] });

    await expect(readPackedProp("socle")).rejects.toThrow("503");
    expect([...((await readPackedProp("socle")) ?? [])]).toEqual([7]);
  });
});
