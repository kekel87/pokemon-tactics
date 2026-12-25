import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createPrng } from "@pokemon-tactic/core";
import { AdventureRegionId, badgesOf } from "@pokemon-tactic/data";
import { migrateSave } from "../../adventure/campaign/adventure-save";
import { requireAdventure } from "../../adventure/campaign/adventure-store";
import { BALANCES, isBalanceName, useBalance } from "../../adventure/campaign/balance";
import { ALL_REGIONS } from "../../adventure/story/regions";
import { createLocalStorageStub } from "../local-storage-stub";
import { AdventureRobot } from "./adventure-robot";
import { formatRun, type RunReport, runGoal } from "./robot-report";
import { EXPERIENCE_TRIALS, FOE_TRIALS, LEVELS_ABOVE_LEADER, OBEDIENCE_TRIALS } from "./rule-trial";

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
      region: { type: "string", default: AdventureRegionId.Kanto },
      starters: { type: "string" },
      until: { type: "string" },
      routes: { type: "string" },
      sweep: { type: "boolean", default: false },
      save: { type: "string" },
      "fresh-team": { type: "boolean", default: false },
      "with-starter": { type: "boolean", default: false },
      "no-potions": { type: "boolean", default: false },
      equilibre: { type: "string", default: "actuel" },
      "trial-obedience": { type: "string", default: "kept" },
      "trial-foes": { type: "string", default: "canon" },
      "trial-experience": { type: "string", default: "raised" },
      "trial-starter": { type: "boolean", default: false },
      "trial-above-leader": { type: "string", default: String(LEVELS_ABOVE_LEADER) },
      "training-limit": { type: "string" },
      fights: { type: "string" },
      "write-saves": { type: "string" },
      seeds: { type: "string", default: "1" },
      "max-battles": { type: "string", default: "2500" },
      verbose: { type: "boolean", default: false },
    },
  });
  const region = ALL_REGIONS.find(({ id }) => id === values.region);
  if (region === undefined) {
    throw new Error(`Usage : --region ${ALL_REGIONS.map(({ id }) => id).join("|")}`);
  }
  const { story } = region;
  const asked = values.starters?.split(",") ?? story.starters;
  const starters = story.starters.filter((starter) => asked.includes(starter));
  const { until } = values;
  const goals = [
    ...badgesOf(story),
    ...story.questSteps.flatMap(({ goal }) => (goal.kind === "flag" ? goal.flag : [])),
  ];
  if (until !== undefined && !goals.includes(until)) {
    throw new Error(`Usage : --until ${goals.join("|")}`);
  }
  const seeds = values.seeds.split(",").map(Number);
  const maxBattles = Number(values["max-battles"]);
  if (starters.length === 0 || !seeds.every(Number.isInteger) || !Number.isInteger(maxBattles)) {
    throw new Error(
      `Usage : --starters ${story.starters.join(",")} --seeds 1,2 --max-battles 2500`,
    );
  }
  const obedience = OBEDIENCE_TRIALS.find((name) => name === values["trial-obedience"]);
  const foes = FOE_TRIALS.find((name) => name === values["trial-foes"]);
  const experience = EXPERIENCE_TRIALS.find((name) => name === values["trial-experience"]);
  if (obedience === undefined || foes === undefined || experience === undefined) {
    throw new Error(
      `Usage : --trial-obedience ${OBEDIENCE_TRIALS.join("|")} --trial-foes ${FOE_TRIALS.join("|")} --trial-experience ${EXPERIENCE_TRIALS.join("|")}`,
    );
  }
  if (!isBalanceName(values.equilibre)) {
    throw new Error(`Usage : --equilibre ${Object.keys(BALANCES).join("|")}`);
  }
  useBalance(values.equilibre);
  const map = await region.loadWorldMap();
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
          region: region.id,
          ...(until === undefined ? {} : { until }),
          sweep: values.sweep,
          ...(values.routes === undefined ? {} : { routes: values.routes.split(",") }),
          ...(values.save === undefined
            ? {}
            : { save: migrateSave(JSON.parse(readFileSync(values.save, "utf8"))) }),
          freshTeam: values["fresh-team"],
          withStarter: values["with-starter"],
          trial: {
            obedience,
            foes,
            experience,
            risenStarter: values["trial-starter"],
            aboveLeader: Number(values["trial-above-leader"]),
          },
          ...(values["training-limit"] === undefined
            ? {}
            : { trainingLimit: Number(values["training-limit"]) }),
          noPotions: values["no-potions"],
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
        if (values.fights !== undefined) {
          const { finished, stop, battles, team, fights, findings } = run;
          const line = {
            region: region.id,
            starter,
            seed,
            finished,
            stop,
            battles,
            team,
            findings: Object.fromEntries(findings),
            fights,
          };
          appendFileSync(values.fights, `${JSON.stringify(line)}\n`);
        }
        if (values["write-saves"] !== undefined) {
          writeFileSync(
            `${values["write-saves"]}/${region.id}-${starter}-${seed}.json`,
            JSON.stringify(requireAdventure()),
          );
        }
        print(`${formatRun(run)}\n`);
      } finally {
        Math.random = random;
        console.error = error;
      }
    }
  }
  const finished = runs.filter((run) => run.finished).length;
  print(
    `${finished} partie(s) sur ${runs.length} jusqu'à ${runGoal({ region, ...(until === undefined ? {} : { until }) })}.`,
  );
}
