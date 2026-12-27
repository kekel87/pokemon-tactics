// Le visualiseur des objets voxel. Les remarques vont dans ~/.cache/pokemon-tactics-brouillons/objets-voxel/remarques.json.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const HERE = import.meta.dirname;
const APP = resolve(HERE, "../../packages/app");
const PORT = Number(process.env.PORT ?? 5296);
const KEPT =
  process.env.REMARQUES ??
  resolve(homedir(), ".cache/pokemon-tactics-brouillons/objets-voxel/remarques.json");
mkdirSync(resolve(KEPT, ".."), { recursive: true });
const { createServer } = await import(
  pathToFileURL(createRequire(resolve(APP, "package.json")).resolve("vite")).href
);

const server = http.createServer();
const vite = await createServer({
  root: APP,
  configFile: false,
  appType: "custom",
  cacheDir: resolve(APP, "node_modules/.vite-objets"),
  server: {
    middlewareMode: { server },
    hmr: false,
    watch: null,
    fs: { allow: [resolve(HERE, "../..")] },
  },
});

server.on("request", async (request, response) => {
  const path = new URL(request.url, "http://x").pathname;
  const send = (code, type, body) => {
    response.writeHead(code, { "content-type": type, "cache-control": "no-store" });
    response.end(body);
  };
  try {
    if (path === "/") {
      const page = readFileSync(`${HERE}/page.html`, "utf8").replaceAll(
        "%RACINE%",
        resolve(HERE, "../.."),
      );
      return send(200, "text/html; charset=utf-8", await vite.transformIndexHtml("/", page));
    }
    if (path === "/remarques" && request.method === "GET") {
      return send(200, "application/json", existsSync(KEPT) ? readFileSync(KEPT) : "{}");
    }
    if (
      path === "/remarques" &&
      request.method === "PUT" &&
      request.headers["content-type"]?.startsWith("application/json")
    ) {
      let body = "";
      for await (const part of request) {
        body += part;
        if (body.length > 1e6) {
          return send(413, "text/plain", "trop long");
        }
      }
      writeFileSync(`${KEPT}.tmp`, JSON.stringify(JSON.parse(body), null, 1));
      renameSync(`${KEPT}.tmp`, KEPT);
      return send(200, "text/plain", "ok");
    }
    if (/^\/modeles\/[a-z0-9-]+\.(glb|json)$/.test(path)) {
      const file = HERE + path;
      return existsSync(file)
        ? send(
            200,
            path.endsWith("json") ? "application/json" : "model/gltf-binary",
            readFileSync(file),
          )
        : send(404, "text/plain", "absent");
    }
    vite.middlewares(request, response, () => send(404, "text/plain", "absent"));
  } catch (error) {
    process.stderr.write(`${error}\n`);
    send(500, "text/plain", "erreur");
  }
});
server.listen(PORT, "127.0.0.1", () => process.stdout.write(`http://localhost:${PORT}/\n`));
