import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createPrng } from "@pokemon-tactic/core";
import { loadKantoWorldMap } from "@pokemon-tactic/data";
import { STARTERS } from "../../adventure/story/storyline";
import { createLocalStorageStub } from "../local-storage-stub";
import { AdventureRobot } from "./adventure-robot";
import { formatRun, type RunReport } from "./robot-report";

const PUBLIC_DIRECTORY = fileURLToPath(new URL("../../../public/", import.meta.url));

/** Les fichiers que la page irait chercher sur le serveur. */
export async function fetchPublicFile(url: string): Promise<Response> {
  return new Response(readFileSync(`${PUBLIC_DIRECTORY}${url}`));
}

/** `pnpm adventure:robot` : joue les parties demandées l'une après l'autre et rend leurs rapports. */
export async function runAdventureRobot(args: readonly string[]): Promise<void> {
  const { values } = parseArgs({
    args: [...args],
    options: {
      starters: { type: "string", default: STARTERS.join(",") },
      seeds: { type: "string", default: "1" },
      "max-battles": { type: "string", default: "2500" },
      verbose: { type: "boolean", default: false },
    },
  });
  const starters = STARTERS.filter((starter) => values.starters.split(",").includes(starter));
  const seeds = values.seeds.split(",").map(Number);
  const maxBattles = Number(values["max-battles"]);
  if (starters.length === 0 || !seeds.every(Number.isInteger) || !Number.isInteger(maxBattles)) {
    throw new Error(`Usage : --starters ${STARTERS.join(",")} --seeds 1,2 --max-battles 2500`);
  }
  const map = await loadKantoWorldMap();
  const print = (text: string): void => void process.stdout.write(`${text}\n`);
  const runs: RunReport[] = [];
  for (const starter of starters) {
    for (const seed of seeds) {
      Object.assign(globalThis, {
        localStorage: createLocalStorageStub().storage,
        fetch: fetchPublicFile,
      });
      const errors: string[] = [];
      const { random } = Math;
      const { error } = console;
      // Le jeu tire ses hasards de carte (sauvages, natures) sur `Math.random`.
      Math.random = createPrng(seed);
      console.error = (...parts: unknown[]) => void errors.push(parts.map(String).join(" "));
      try {
        const robot = new AdventureRobot(map, {
          starter,
          seed,
          maxBattles,
          log: values.verbose ? print : () => undefined,
        });
        const run = await robot.play();
        for (const text of errors) {
          run.findings.set(`erreur en console : ${text}`, 1);
        }
        runs.push(run);
        print(`${formatRun(run)}\n`);
      } finally {
        Math.random = random;
        console.error = error;
      }
    }
  }
  const finished = runs.filter((run) => run.stop === null).length;
  print(`${finished} partie(s) sur ${runs.length} jusqu'à Mewtwo.`);
}
