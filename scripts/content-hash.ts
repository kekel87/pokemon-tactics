import { createHash } from "node:crypto";

const HASH_LENGTH = 8;

/**
 * Short content hash of a shipped file read by offset or by position. Its index carries the hash and
 * the runtime puts it in the file's URL (`?v=<hash>`), so a rebuilt file never comes out of the
 * browser's cache of the former one, whose offsets differ.
 */
export function contentHash(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex").slice(0, HASH_LENGTH);
}
