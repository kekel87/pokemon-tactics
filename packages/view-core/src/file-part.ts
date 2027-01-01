/**
 * One byte range of a file `size` bytes long, or null when the host did not serve that very range of
 * that very file: it ignores ranges, cuts a compressed copy, or holds another version of the file. The
 * caller then downloads the whole file.
 */
export async function fetchFilePart(
  url: string,
  [offset, length]: readonly [offset: number, length: number],
  size: number,
  init?: RequestInit,
): Promise<Uint8Array<ArrayBuffer> | null> {
  const last = offset + length - 1;
  // Its own URL: a browser makes two requests for the same one wait for each other.
  const response = await fetch(`${url}&part=${offset}-${last}`, {
    ...init,
    headers: { Range: `bytes=${offset}-${last}` },
  });
  if (
    response.status !== 206 ||
    response.headers.get("content-range") !== `bytes ${offset}-${last}/${size}`
  ) {
    await response.body?.cancel();
    return null;
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  return bytes.length === length ? bytes : null;
}
