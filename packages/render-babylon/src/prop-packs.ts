/** Per pack file, the models it holds in order, each with its length in bytes. */
export type PropPackList = Readonly<Record<string, readonly (readonly [string, number])[]>>;

interface PackedModel {
  readonly path: string;
  readonly start: number;
  readonly end: number;
}

const packedModels = new Map<string, PackedModel>();
/** The packs being read. Forgotten once read: the browser's cache keeps them for the next battle. */
const reading = new Map<string, Promise<ArrayBuffer>>();

/** Says which models the build shipped packed; the others are files of their own. */
export function usePropPacks(list: PropPackList): void {
  packedModels.clear();
  for (const [path, models] of Object.entries(list)) {
    let start = 0;
    for (const [name, length] of models) {
      packedModels.set(name, { path, start, end: start + length });
      start += length;
    }
  }
}

async function readPack(path: string): Promise<ArrayBuffer> {
  const response = await fetch(path);
  if (!response.ok || response.body === null) {
    throw new Error(`Failed to fetch prop pack ${path}: ${response.status}`);
  }
  const inflated = response.body.pipeThrough(new DecompressionStream("gzip"));
  return new Response(inflated).arrayBuffer();
}

/** The bytes of a packed model, or null when it has its own file. Models asked together share one read. */
export async function readPackedProp(name: string): Promise<Uint8Array | null> {
  const model = packedModels.get(name);
  if (model === undefined) {
    return null;
  }
  const { path, start, end } = model;
  let pack = reading.get(path);
  if (pack === undefined) {
    pack = readPack(path).finally(() => reading.delete(path));
    reading.set(path, pack);
  }
  return new Uint8Array((await pack).slice(start, end));
}
