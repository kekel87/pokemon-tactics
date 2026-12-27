// Les cartes de lieux à juger. Les remarques vont dans ~/.cache/pokemon-tactics-brouillons/cartes-essai/remarques.json.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { cartes } from "./cartes.mjs";
import { greffeObjets } from "./greffe.mjs";
import { GARDES } from "./objets-gardes.mjs";

const HERE = import.meta.dirname;
const ROOT = resolve(HERE, "../..");
const APP = resolve(ROOT, "packages/app");
const MODELES = resolve(ROOT, "essai/objets/modeles");
const PORT = Number(process.env.PORT ?? 5294);
const KEPT =
  process.env.REMARQUES ??
  resolve(homedir(), ".cache/pokemon-tactics-brouillons/cartes-essai/remarques.json");
mkdirSync(resolve(KEPT, ".."), { recursive: true });
const objets = JSON.parse(readFileSync(resolve(MODELES, "liste.json"), "utf8")).filter(({ id }) =>
  GARDES.includes(id),
);
const vitePath = createRequire(resolve(APP, "package.json")).resolve("vite");
const { createServer } = await import(pathToFileURL(vitePath).href);

const server = http.createServer();
const vite = await createServer({
  root: APP,
  configFile: resolve(APP, "vite.config.ts"),
  appType: "custom",
  cacheDir: resolve(APP, "node_modules/.vite-cartes"),
  plugins: [greffeObjets(objets)],
  // Tout trouver avant la première page : sans canal de rechargement, un paquet découvert en route la fige.
  optimizeDeps: {
    entries: ["index.html", resolve(ROOT, "packages/render-babylon/src/place-stage.ts")],
  },
  server: { middlewareMode: { server }, hmr: false, watch: null, fs: { allow: [ROOT] } },
});

server.on("request", async (request, response) => {
  const path = new URL(request.url, "http://x").pathname;
  const send = (code, type, body) => {
    response.writeHead(code, { "content-type": type, "cache-control": "no-store" });
    response.end(body);
  };
  const page = async (file) =>
    send(
      200,
      "text/html; charset=utf-8",
      await vite.transformIndexHtml(path, readFileSync(file, "utf8").replaceAll("%RACINE%", ROOT)),
    );
  try {
    if (path === "/") {
      return await page(`${HERE}/page.html`);
    }
    if (path === "/combat") {
      return await page(`${APP}/index.html`);
    }
    if (path === "/cartes.json") {
      return send(200, "application/json", JSON.stringify(cartes));
    }
    const voulue = cartes.find(({ id }) => path === `/cartes/${id}.json`);
    if (voulue !== undefined) {
      return send(200, "application/json", JSON.stringify(voulue.carte));
    }
    const objet = objets.find(({ id }) => path === `/assets/decorations/${id}.glb`);
    if (objet !== undefined) {
      return send(200, "model/gltf-binary", readFileSync(`${MODELES}/${objet.id}.glb`));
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
    vite.middlewares(request, response, () => send(404, "text/plain", "absent"));
  } catch (error) {
    process.stderr.write(`${error.stack}\n`);
    send(500, "text/plain", "erreur");
  }
});
server.listen(PORT, "127.0.0.1", () => process.stdout.write(`http://localhost:${PORT}/\n`));
