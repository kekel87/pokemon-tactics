import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fetchFilePart } from "./file-part.js";

const PAGE = "https://game.test/index.html";

/** The browser's storage, reduced to what the parts use. */
function stubStorage(): Map<string, Uint8Array<ArrayBuffer>> {
  const stored = new Map<string, Uint8Array<ArrayBuffer>>();
  const absolute = (url: string) => new URL(url, PAGE).href;
  vi.stubGlobal("location", { href: PAGE });
  vi.stubGlobal("caches", {
    open: async () => ({
      match: async (url: string) => {
        const bytes = stored.get(absolute(url));
        return bytes && new Response(bytes);
      },
      put: async (url: string, response: Response) => {
        stored.set(absolute(url), new Uint8Array(await response.arrayBuffer()));
      },
      keys: async () => [...stored.keys()].map((url) => ({ url })),
      delete: async ({ url }: { url: string }) => stored.delete(url),
    }),
  });
  return stored;
}

describe("the parts of a file", () => {
  const network = vi.fn(async (_url: string, init?: RequestInit) => {
    const range = new Headers(init?.headers).get("range")?.replace("bytes=", "") ?? "";
    const [start = 0, last = 0] = range.split("-").map(Number);
    return new Response(new Uint8Array(last - start + 1).fill(start), {
      status: 206,
      headers: { "content-range": `bytes ${range}/100` },
    });
  });

  beforeEach(() => {
    network.mockClear();
    vi.stubGlobal("fetch", network);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("are downloaded once, then read from the browser's storage", async () => {
    const stored = stubStorage();
    await fetchFilePart("a.bin?v=1", [10, 5], 100);
    await vi.waitFor(() => expect(stored.size).toBe(1));

    const again = await fetchFilePart("a.bin?v=1", [10, 5], 100);

    expect(again).toEqual(new Uint8Array(5).fill(10));
    expect(network).toHaveBeenCalledTimes(1);
  });

  it("of a former release are thrown away, and not those of the other files", async () => {
    const stored = stubStorage();
    await fetchFilePart("a.bin?v=1", [10, 5], 100);
    await fetchFilePart("b.bin?v=1", [10, 5], 100);
    await vi.waitFor(() => expect(stored.size).toBe(2));

    await fetchFilePart("a.bin?v=2", [10, 5], 100);

    await vi.waitFor(() =>
      expect([...stored.keys()].sort()).toEqual([
        "https://game.test/a.bin?v=2&part=10-14",
        "https://game.test/b.bin?v=1&part=10-14",
      ]),
    );
  });

  it("come from the network when the browser gives no storage", async () => {
    expect(await fetchFilePart("a.bin?v=1", [10, 5], 100)).toEqual(new Uint8Array(5).fill(10));
  });
});
