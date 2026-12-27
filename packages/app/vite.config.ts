import { execSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { visualizer } from "rollup-plugin-visualizer";
import sharp from "sharp";
import type { Plugin, PluginOption } from "vite";
import { defineConfig } from "vite";
import { mapWorkshopPlugin } from "./map-workshop-plugin";
import spriteManifest from "./public/assets/sprites/sprites-manifest.json" with { type: "json" };
import {
  NARROW_SCREEN_BUCKET,
  SCREEN_BUCKETS,
  TELEMETRY_ENDPOINT,
  TELEMETRY_PLATFORM_HOSTS,
  VISIT_BEACON_FLAG,
} from "./src/analytics/telemetry-contract";
import { LANGUAGE_STORAGE_KEY } from "./src/i18n/storage-key";

// Dev server port. Lets N parallel worktree sessions run `pnpm dev` without
// clashing on 5173: each worktree gets a deterministic port via `PT_PORT` env
// or a `.worktree-port` file at the repo root (written by worktree.sh).
// Climb from cwd (the renderer package dir when pnpm runs vite) up to the file,
// rather than from import.meta.dirname — Vite bundles this config to a temp
// location, so its dirname is unreliable. Main checkout has no file → 5173.
function resolveDevPort(): number | undefined {
  const fromEnv = process.env.PT_PORT;
  const fromEnvPort = Number(fromEnv);
  if (fromEnv && Number.isFinite(fromEnvPort)) {
    return fromEnvPort;
  }
  let dir = process.cwd();
  for (let depth = 0; depth < 5; depth++) {
    const portFile = resolve(dir, ".worktree-port");
    if (existsSync(portFile)) {
      const parsed = Number(readFileSync(portFile, "utf8").trim());
      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
    const parent = dirname(dir);
    if (parent === dir) {
      break;
    }
    dir = parent;
  }
  return undefined;
}

function resolveAppVersion(): string {
  try {
    const version = execSync("git describe --tags --always --dirty", {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    /*
     * Un build de CI part d'un `checkout` propre : `-dirty` y est donc anormal, et pollue
     * l'étiquette de version qui sert justement à ne pas mélanger deux versions du jeu (#748).
     * Observé le 2026-09-02 sur les lignes de télémétrie de production, cause inconnue — alors on
     * dit CE QUI est sale plutôt que de deviner. Un build qui estampille `-dirty` doit se justifier.
     */
    if (version.endsWith("-dirty")) {
      const changed = execSync("git status --porcelain", {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim();
      console.warn(`[version] arbre sale, version estampillée ${version}. Fichiers :\n${changed}`);
    }
    return version;
  } catch {
    return "dev";
  }
}

/** itch.io refuses an HTML5 zip of more than `ITCH_FILE_LIMIT` files; warn ahead of it. */
const ITCH_FILE_LIMIT = 1000;
const ITCH_FILE_WARNING = 900;

/**
 * Dev maps (sandbox, atelier, debug) are the only folder of `public/` that must NOT ship: they serve
 * the sandbox studio, the move workshop and the e2e suite (plan 235), and the e2e build loads them
 * through `?sandbox=` / `?config=`. Asset sources (sprites, item icons, effects) live in
 * `assets-src/`, outside `public/`, so Vite never copies them (plan 237) — keep it that way.
 */
const DEV_MAPS_DIR = "assets/maps/dev";

/**
 * Former homes of the sprite sources (non-free, CC BY-NC, hundreds of files), moved to
 * `assets-src/sprites/` by plan 237. An older clone or worktree may still have them under
 * `public/`: the build refuses to ship them rather than letting them through silently.
 */
const FORMER_SOURCE_DIRS = ["assets/sprites/pokemon", "assets/sprites/item-icons"];

/**
 * Refuse any former sprite-source folder, on every build. Then, on a production build, strip the
 * dev maps from the resolved output directory and enforce the itch.io file cap: a warning from
 * `ITCH_FILE_WARNING`, a failed build past `ITCH_FILE_LIMIT` — so the itch deploy stops before
 * `butler` runs. The e2e build is never published: it keeps the dev maps and has no cap.
 */
function stripNonShippedAssetsPlugin(): Plugin {
  let outDir = "";
  return {
    name: "strip-non-shipped-assets",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const leftovers = FORMER_SOURCE_DIRS.filter((path) => existsSync(resolve(outDir, path)));
      if (leftovers.length > 0) {
        throw new Error(
          `Sources de sprites dans le build (${leftovers.join(", ")}) : déplace-les de public/ vers assets-src/sprites/ (plan 237).`,
        );
      }
      if (process.env.VITE_E2E === "true") {
        return;
      }
      rmSync(resolve(outDir, DEV_MAPS_DIR), { recursive: true, force: true });
      const fileCount = readdirSync(outDir, { recursive: true, withFileTypes: true }).filter(
        (entry) => entry.isFile(),
      ).length;
      console.log(`${fileCount} fichiers dans le build (plafond itch.io : ${ITCH_FILE_LIMIT})`);
      if (fileCount > ITCH_FILE_LIMIT) {
        throw new Error(
          `Build de ${fileCount} fichiers : itch.io refuse un zip HTML5 de plus de ${ITCH_FILE_LIMIT} fichiers.`,
        );
      }
      if (fileCount >= ITCH_FILE_WARNING) {
        console.warn(
          `⚠️ ${fileCount} fichiers dans le build : plafond itch.io (${ITCH_FILE_LIMIT}) proche.`,
        );
      }
    },
  };
}

// Bundle audit (Jalon 1 DoD): `BUNDLE_VISUALIZE=1 pnpm build` writes
// `dist/stats.html` (treemap) to track the Babylon bundle vs the 180-220 kB gzip target.
function bundleAuditPlugins(): PluginOption[] {
  if (!process.env.BUNDLE_VISUALIZE) {
    return [];
  }
  return [
    visualizer({
      filename: "dist/stats.html",
      gzipSize: true,
      brotliSize: true,
    }) as PluginOption,
  ];
}

/**
 * Balise de visite, injectée dans `index.html` avant tout le reste (plan 196, décision #889).
 *
 * 🔴 Elle existe parce que `initTelemetry()`, dans le bundle, arrive TROP TARD pour une catégorie
 * entière de joueurs. `index.html` ne charge qu'un module, `babylon-boot.ts`, dont le graphe
 * d'imports statiques inclut Babylon : en ESM, tout ce graphe est téléchargé et évalué avant la
 * première instruction du corps du module. Un joueur qui referme pendant ces 4,3 Mo n'exécute donc
 * jamais une ligne de télémétrie — alors qu'itch.io a déjà compté son « Browser Play » (incident du
 * 2026-09-03 : 2 plays comptés par itch, zéro ligne en base).
 *
 * Elle ne sait faire qu'une chose : envoyer la ligne `first`, celle qui porte le comptage des
 * visites. Tous les compteurs d'écrans et d'actions restent au bundle.
 *
 * Le code est GÉNÉRÉ à partir de `src/analytics/telemetry-contract.ts` — endpoint, hôtes de
 * publication, paliers d'écran et nom du drapeau viennent tous de là. Il n'y a donc pas deux
 * sources de vérité, seulement deux émetteurs.
 */
function visitBeaconPlugin(): Plugin {
  const beacon = `(function(){try{
var host=location.hostname,platform=null,hosts=${JSON.stringify(TELEMETRY_PLATFORM_HOSTS)};
for(var i=0;i<hosts.length;i++){if(host.indexOf(hosts[i][0])!==-1){platform=hosts[i][1];break;}}
if(!platform)return;
var width=screen.width,bucket=${JSON.stringify(NARROW_SCREEN_BUCKET)},buckets=${JSON.stringify(SCREEN_BUCKETS)};
for(var j=0;j<buckets.length;j++){if(width>=buckets[j][0]){bucket=buckets[j][1];break;}}
var language=null;try{language=localStorage.getItem(${JSON.stringify(LANGUAGE_STORAGE_KEY)});}catch(e){}
var body=JSON.stringify({kind:"session",build:${JSON.stringify(resolveAppVersion())},platform:platform,payload:{uiLanguage:language,inputSource:null,screen:bucket,referrer:document.referrer||null,screens:{},actions:{},first:true}});
if(navigator.sendBeacon&&navigator.sendBeacon(${JSON.stringify(TELEMETRY_ENDPOINT)},body)){window[${JSON.stringify(VISIT_BEACON_FLAG)}]=true;}
}catch(e){}})();`;

  return {
    name: "visit-beacon",
    transformIndexHtml() {
      return [{ tag: "script", children: beacon, injectTo: "head" }];
    },
  };
}

/**
 * What the reference files hold and the game never reads: Pokédex texts, long descriptions, the notes
 * of the builds… They stay in the files, for the scripts and the tests; the players do not download
 * them. A field the game starts to read must leave this list, or it would be missing from the build.
 */
const UNREAD_REFERENCE_FIELDS: Readonly<Record<string, readonly string[]>> = {
  "packages/data/reference/pokemon.json": [
    "pokedexEntries",
    "genus",
    "cry",
    "evolutions",
    "evYields",
    "baseFriendship",
    "color",
    "shape",
    "habitat",
  ],
  "packages/data/reference/moves.json": [
    "longDescription",
    "secondary",
    "drain",
    "recoil",
    "maxPp",
    "isSignatureOf",
    "ignoresAbility",
  ],
  "packages/data/reference/items.json": ["longDescription", "price", "flingEffect", "naturalGift"],
  "packages/data/reference/abilities.json": ["longDescription"],
  "packages/data/op-sets/op-sets.json": ["notes", "source", "sourceUrl"],
};

function stripUnreadReferenceFieldsPlugin(): Plugin {
  return {
    name: "strip-unread-reference-fields",
    // Before Vite turns the JSON into a module.
    enforce: "pre",
    transform(code, id) {
      const file = Object.keys(UNREAD_REFERENCE_FIELDS).find((path) => id.endsWith(`/${path}`));
      if (file === undefined) {
        return null;
      }
      const unread = new Set(UNREAD_REFERENCE_FIELDS[file]);
      const stripped = JSON.parse(code, (key, value) => (unread.has(key) ? undefined : value));
      return { code: JSON.stringify(stripped), map: null };
    },
  };
}

/** The large sheets the build ships as lossless WebP. */
const WEBP_SHEETS =
  /^assets\/(world-map\/world-map[a-z-]*|effects\/move-effects|sprites\/(trainer-portraits|adventure-items|item-icons))\.png$/;

/**
 * Re-encodes the large PNG sheets of the build as lossless WebP: the same pixels, a third to a half
 * lighter. They keep their `.png` names, so that no address changes between the dev server and the
 * build: a browser reads an image by its bytes, not by its name. The repository keeps the PNG files
 * their scripts write.
 */
function losslessSheetsPlugin(): Plugin {
  let outDir = "";
  return {
    name: "lossless-sheets",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      const paths = readdirSync(outDir, { recursive: true, encoding: "utf8" })
        .map((path) => path.replaceAll("\\", "/"))
        .filter((path) => WEBP_SHEETS.test(path));
      await Promise.all(
        paths.map(async (path) => {
          const file = resolve(outDir, path);
          const png = readFileSync(file);
          const webp = await sharp(png).webp({ lossless: true, exact: true, effort: 6 }).toBuffer();
          if (webp.length < png.length) {
            writeFileSync(file, webp);
          }
        }),
      );
    },
  };
}

export default defineConfig({
  /*
   * `/pokemon-tactics/` est le chemin des GitHub Pages, déduit de `GITHUB_ACTIONS`. Mais cette
   * variable dit « je tourne sur un runner », pas « je construis pour les Pages » — et depuis que
   * le harnais e2e construit l'application au lieu de servir le serveur de développement, il
   * construit LUI AUSSI sur un runner, alors qu'il sert à la RACINE. La suite du 2026-09-05 l'a
   * montré : les pages se chargeaient (vite preview redirige) mais un `fetch` direct du manifeste
   * tombait en 404. `VITE_E2E` tranche donc en premier — le harnais n'est jamais publié.
   */
  base: process.env.ITCH_DEPLOY
    ? "./"
    : process.env.GITHUB_ACTIONS && process.env.VITE_E2E !== "true"
      ? "/pokemon-tactics/"
      : "/",
  resolve: {
    tsconfigPaths: true,
  },
  plugins: [
    visitBeaconPlugin(),
    stripUnreadReferenceFieldsPlugin(),
    stripNonShippedAssetsPlugin(),
    losslessSheetsPlugin(),
    ...(process.env.VITE_MAP_VIEWER ? [mapWorkshopPlugin()] : []),
    ...bundleAuditPlugins(),
  ],
  server: {
    port: resolveDevPort(),
    /*
     * Vite refuse par défaut les requêtes dont l'en-tête `Host` n'est pas local (protection
     * anti-DNS-rebinding) — donc un tunnel de dev reçoit un 403 « This host is not allowed ».
     * Ouvert uniquement sur `PT_TUNNEL=1`, jamais par défaut : accepter n'importe quel `Host` en
     * permanence exposerait le serveur de dev à une attaque par rebinding depuis un simple onglet.
     *
     * Restreint au domaine du fournisseur de tunnel plutôt que `true` : la protection reste
     * entière pour tout autre `Host`, y compris quand la variable est posée. `undefined` quand elle
     * ne l'est pas → Vite garde sa liste blanche locale, aucun changement de comportement.
     *
     * Usage et pièges : `docs/references/test-sur-telephone.md`.
     */
    allowedHosts: process.env.PT_TUNNEL === "1" ? [".trycloudflare.com"] : undefined,
  },
  define: {
    __APP_VERSION__: JSON.stringify(resolveAppVersion()),
    // Connue dès le build, elle laisse `sprites-base.bin` partir en même temps que le manifeste.
    __SPRITE_BASE_HASH__: JSON.stringify(spriteManifest.files.base.hash),
  },
  build: {
    target: "es2022",
    rollupOptions: {
      // Single-page app: `index.html` boots the Babylon renderer (`babylon-boot.ts`).
      // Relative to Vite `root` (the renderer package dir) — avoids the bundled-config
      // dirname unreliability noted in resolveDevPort above.
      input: {
        main: resolve(process.cwd(), "index.html"),
      },
      output: {
        // itch.io HTML5 zips cap at `ITCH_FILE_LIMIT` files. Babylon dynamically imports each
        // shader (`*.fragment.js` / `*.vertex.js`) as its own chunk → ~1000 tiny JS
        // files alone. Collapse all of @babylonjs into one vendor chunk so the deploy
        // stays well under the cap (shaders then load eagerly with the vendor bundle).
        codeSplitting: {
          // Apart, what Babylon imports on demand and the game never asks for: the WebGPU shaders (it
          // draws with WebGL) and the node graphs a glTF file may hold (none does). Their file is not
          // downloaded. Second, or it would take along the modules both groups share, and be
          // downloaded for them.
          groups: [
            {
              name: "babylon",
              test: /node_modules[\\/]@babylonjs[\\/](?!core[\\/](ShadersWGSL|FlowGraph[\\/]Blocks))/,
              priority: 1,
            },
            { name: "babylon-unused", test: /node_modules[\\/]@babylonjs/ },
          ],
        },
      },
    },
  },
});
