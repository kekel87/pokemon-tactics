/**
 * Where the parts are kept from one visit to the next. Firefox never caches the answer to a range:
 * without this, a returning player would download the Pokémon of every battle again.
 */
const KEPT_PARTS = "file-parts";

/** One byte range of a file `size` bytes long, kept for the next visits; null as `downloadPart`. */
export async function fetchFilePart(
  url: string,
  [offset, length]: readonly [offset: number, length: number],
  size: number,
): Promise<Uint8Array<ArrayBuffer> | null> {
  const last = offset + length - 1;
  // Its own URL: a browser makes two requests for the same one wait for each other.
  const partUrl = `${url}&part=${offset}-${last}`;
  const kept = await readKept(partUrl);
  if (kept?.length === length) {
    return kept;
  }
  const bytes = await downloadPart(partUrl, `${offset}-${last}`, size);
  if (bytes?.length !== length) {
    return null;
  }
  void keep(partUrl, bytes);
  return bytes;
}

/**
 * Null when the host did not serve that very range of that very file: it ignores ranges, cuts a
 * compressed copy, or holds another version of the file. The caller then downloads the whole file.
 */
async function downloadPart(
  partUrl: string,
  range: string,
  size: number,
): Promise<Uint8Array<ArrayBuffer> | null> {
  const response = await fetch(partUrl, { headers: { Range: `bytes=${range}` } });
  if (
    response.status !== 206 ||
    response.headers.get("content-range") !== `bytes ${range}/${size}`
  ) {
    await response.body?.cancel();
    return null;
  }
  return new Uint8Array(await response.arrayBuffer());
}

/** The storage may be missing (page served over http), full or refused: the network then answers. */
async function readKept(partUrl: string): Promise<Uint8Array<ArrayBuffer> | null> {
  try {
    const response = await (await caches.open(KEPT_PARTS)).match(partUrl);
    return response ? new Uint8Array(await response.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

async function keep(partUrl: string, bytes: Uint8Array<ArrayBuffer>): Promise<void> {
  try {
    const cache = await caches.open(KEPT_PARTS);
    await cache.put(partUrl, new Response(bytes));
    // The parts of the former releases of this file, which nothing will ask for again.
    const { pathname, searchParams } = new URL(partUrl, location.href);
    for (const request of await cache.keys()) {
      const other = new URL(request.url);
      if (other.pathname === pathname && other.searchParams.get("v") !== searchParams.get("v")) {
        await cache.delete(request);
      }
    }
  } catch {
    // Downloaded again at the next visit.
  }
}
