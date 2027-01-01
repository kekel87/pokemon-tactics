import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { homedir } from "node:os";
import { basename, dirname, resolve } from "node:path";
import type { Plugin, ViteDevServer } from "vite";
import type { BuiltMap, MapSheet } from "../../scripts/maps/map-kit";
import type { Prop } from "../../scripts/voxel-props/kit";
import {
  MAPS_CHANGED_EVENT,
  type MapRemark,
  type MapRemarks,
  WORKSHOP_URL,
  type WorkshopMap,
} from "./src/map-viewer/workshop-contract";

/** One file, out of the repository: the remarks belong to a person, not to a branch. */
const REMARKS_FILE =
  process.env.PT_MAP_REMARKS ??
  resolve(homedir(), ".cache/pokemon-tactics-brouillons/atelier-cartes/remarques.json");
const PROP_URL = /^\/assets\/decorations\/props\/([a-z0-9-]+)\.glb$/;
const MAX_BODY = 200_000;

interface DrawnMap {
  readonly sheet: MapSheet;
  readonly built: BuiltMap;
}

function readRemarks(): MapRemarks {
  let text: string;
  try {
    text = readFileSync(REMARKS_FILE, "utf8");
  } catch {
    return {};
  }
  return JSON.parse(text) as MapRemarks;
}

/** Written beside then renamed: a crash halfway never costs the remarks already there. */
function keepRemark(id: string, text: string): MapRemark {
  const remark = { text, updatedAt: new Date().toISOString() };
  const remarks = { ...readRemarks(), [id]: remark };
  mkdirSync(dirname(REMARKS_FILE), { recursive: true });
  const draft = `${REMARKS_FILE}.tmp`;
  writeFileSync(draft, `${JSON.stringify(remarks, null, 2)}\n`);
  renameSync(draft, REMARKS_FILE);
  return remark;
}

async function readBody(request: IncomingMessage): Promise<string> {
  let body = "";
  for await (const chunk of request) {
    body += String(chunk);
    if (body.length > MAX_BODY) {
      throw new Error("Remarque trop longue");
    }
  }
  return body;
}

function sendJson(response: ServerResponse, value: unknown): void {
  response.setHeader("Content-Type", "application/json");
  response.setHeader("Cache-Control", "no-store");
  response.end(typeof value === "string" ? value : JSON.stringify(value));
}

/**
 * The maps drawn by code, served as the game would load them, their objects made on demand. Only in
 * the map viewer (`pnpm dev:map`): nothing of it reaches a build.
 */
export function mapWorkshopPlugin(): Plugin {
  const scripts = resolve(process.cwd(), "../../scripts");
  /** A model is only built again when the file that draws it changed: its sheet is then a new object. */
  const models = new WeakMap<Prop, Buffer>();
  /** Likewise for a map: each of its objects is a request, and none may cost drawing every map. */
  const builds = new WeakMap<MapSheet, BuiltMap>();

  async function drawAll(
    server: ViteDevServer,
  ): Promise<{ drawn: DrawnMap[]; entries: WorkshopMap[] }> {
    const load = <Module>(file: string): Promise<Module> =>
      server.ssrLoadModule(file) as Promise<Module>;
    const { mapFiles } = await load<typeof import("../../scripts/maps/catalog")>(
      resolve(scripts, "maps/catalog.ts"),
    );
    const { buildMap } = await load<typeof import("../../scripts/maps/map-kit")>(
      resolve(scripts, "maps/map-kit.ts"),
    );
    const drawn: DrawnMap[] = [];
    const entries: WorkshopMap[] = [];
    for (const file of mapFiles()) {
      const id = basename(file, ".ts");
      try {
        const { sheet } = await load<{ sheet: MapSheet }>(file);
        const { draw: _, isShipped = false, cast = [], ...card } = sheet;
        const built = builds.get(sheet) ?? buildMap(sheet);
        builds.set(sheet, built);
        drawn.push({ sheet, built });
        entries.push({ ...card, isShipped, cast, fault: null });
      } catch (error) {
        // A map being written elsewhere must not take the others down with it.
        const fault = error instanceof Error ? error.message : String(error);
        entries.push({
          id,
          name: id,
          place: "",
          intent: "",
          isShipped: false,
          cast: [],
          fault,
        });
      }
    }
    return { drawn, entries };
  }

  async function answer(
    server: ViteDevServer,
    request: IncomingMessage,
    response: ServerResponse,
    path: string,
  ): Promise<boolean> {
    if (path === `${WORKSHOP_URL}/remarks`) {
      if (request.method === "PUT") {
        const { id, text } = JSON.parse(await readBody(request)) as { id: unknown; text: unknown };
        if (typeof id !== "string" || typeof text !== "string") {
          throw new Error("Remarque illisible");
        }
        sendJson(response, keepRemark(id, text));
      } else {
        sendJson(response, readRemarks());
      }
      return true;
    }
    const propName = PROP_URL.exec(path)?.[1];
    const mapId = path.startsWith(`${WORKSHOP_URL}/maps/`) ? basename(path, ".json") : undefined;
    if (propName === undefined && mapId === undefined && path !== `${WORKSHOP_URL}/maps`) {
      return false;
    }
    const { drawn, entries } = await drawAll(server);
    if (propName !== undefined) {
      const prop = drawn
        .map(({ built }) => built.props.get(`prop:${propName}`))
        .find((found) => found !== undefined);
      if (prop === undefined) {
        return false;
      }
      const model = models.get(prop) ?? prop.build(0).toGlb({ isSwaying: prop.wind !== undefined });
      models.set(prop, model);
      response.setHeader("Content-Type", "model/gltf-binary");
      response.setHeader("Cache-Control", "no-store");
      response.end(model);
      return true;
    }
    if (mapId === undefined) {
      sendJson(response, entries);
      return true;
    }
    const asked = drawn.find(({ sheet }) => sheet.id === mapId);
    if (asked === undefined) {
      return false;
    }
    const { stringifyCustomMap } = (await server.ssrLoadModule(
      resolve(scripts, "../packages/data/src/index.ts"),
    )) as typeof import("@pokemon-tactic/data");
    sendJson(response, stringifyCustomMap(asked.built.map));
    return true;
  }

  return {
    name: "map-workshop",
    apply: "serve",
    configureServer(server) {
      const watched = ["maps", "voxel-props"].map((folder) => resolve(scripts, folder));
      server.watcher.add(watched);
      server.watcher.on("all", (_event, file) => {
        if (watched.some((folder) => file.startsWith(folder))) {
          server.ws.send(MAPS_CHANGED_EVENT, {});
        }
      });
      server.middlewares.use((request, response, next) => {
        const path = new URL(request.url ?? "/", "http://localhost").pathname;
        answer(server, request, response, path).then((isAnswered) => {
          if (!isAnswered) {
            next();
          }
        }, next);
      });
    },
  };
}
