import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { AiDifficulty, type MapDefinition, profileForDifficulty } from "@pokemon-tactic/core";
import { AiTeamController } from "@pokemon-tactic/view-core";
import { loadTiledMap } from "../../maps/load-tiled-map";
import { MAPS_REGISTRY } from "../../maps/maps-registry";
import { fetchPublicFile } from "../adventure-robot/run-adventure-robot";
import { type AiModule, type BattleRecord, playBattle } from "./balance-battle";
import {
  dealCarrierDeck,
  dealDeck,
  dealStatusDeck,
  dealTrial,
  type Pairing,
  type Trial,
} from "./balance-teams";

async function loadMaps(): Promise<Map<string, MapDefinition>> {
  globalThis.fetch = (url) => fetchPublicFile(String(url));
  return new Map(
    await Promise.all(
      MAPS_REGISTRY.map(async ({ id, url }) => [id, (await loadTiledMap(url)).map] as const),
    ),
  );
}

/** What is already in the file, so a stopped run goes on where it was. */
function keysPlayed(file: string): Set<string> {
  if (!existsSync(file)) {
    return new Set();
  }
  return new Set(
    readFileSync(file, "utf8")
      .split("\n")
      .filter((line) => line !== "")
      .map((line) => {
        const { key, firstTeam, ownTeam } = JSON.parse(line) as BattleRecord;
        return `${key}/${ownTeam ?? firstTeam}`;
      }),
  );
}

/** `pnpm balance:bench`: see `docs/plans/341-mesure-equilibre.md`. */
export async function runBalanceBench(args: readonly string[]): Promise<void> {
  const { values } = parseArgs({
    args: [...args],
    options: {
      series: { type: "string", default: "roster" },
      rounds: { type: "string", default: "1-1" },
      trials: { type: "string" },
      moves: { type: "string" },
      share: { type: "string", default: "1/1" },
      seconds: { type: "string", default: "60" },
      out: { type: "string" },
      replay: { type: "string" },
      rival: { type: "string" },
      difficulty: { type: "string", default: AiDifficulty.Hard },
    },
  });
  const [from = 1, to = from] = values.rounds.split("-").map(Number);
  const [part = 1, parts = 1] = values.share.split("/").map(Number);
  const print = (text: string): void => void process.stdout.write(`${text}\n`);
  const trials: Trial[] =
    values.trials === undefined ? [] : JSON.parse(readFileSync(values.trials, "utf8"));
  /** `a,b+c`: some carry a, others both b and c. */
  const moveSets = values.moves?.split(",").map((set) => set.split("+")) ?? [];
  const deal = (round: number): Pairing[] => {
    switch (values.series) {
      case "roster":
      case "varied":
        return dealDeck(round, values.series === "varied");
      case "status":
        return dealStatusDeck(round);
      case "carriers":
        return dealCarrierDeck(round, moveSets);
      case "trials":
        return trials.flatMap((trial) => dealTrial(trial, round));
      default:
        throw new Error("Usage : --series roster|varied|status|carriers|trials");
    }
  };
  const maps = await loadMaps();
  const mapOf = ({ mapId }: Pairing): MapDefinition => {
    const map = maps.get(mapId);
    if (map === undefined) {
      throw new Error(`Unknown map: ${mapId}`);
    }
    return map;
  };
  const difficulty = Object.values(AiDifficulty).find((level) => level === values.difficulty);
  if (difficulty === undefined) {
    throw new Error("Usage : --difficulty easy|medium|hard");
  }
  const rival: AiModule | undefined =
    values.rival === undefined ? undefined : await import(pathToFileURL(values.rival).href);
  const own: AiModule = { AiTeamController, profileForDifficulty };
  /** Against a rival, the teams keep their sides and the AIs swap teams: ours plays `team`. */
  const play = (pairing: Pairing, team: 0 | 1, onPlay?: (line: string) => void): BattleRecord => {
    const map = mapOf(pairing);
    const options = { difficulty, ...(onPlay === undefined ? {} : { onPlay }) };
    return rival === undefined
      ? playBattle(pairing, team, map, options)
      : {
          ...playBattle(pairing, pairing.seed % 2 === 0 ? 0 : 1, map, {
            ...options,
            ais: team === 0 ? [own, rival] : [rival, own],
          }),
          ownTeam: team,
        };
  };
  const rounds = Array.from({ length: to - from + 1 }, (_, index) => from + index);

  if (values.replay !== undefined) {
    const [key, side] = values.replay.split("/");
    const pairing = rounds.flatMap(deal).find((candidate) => candidate.key === key);
    if (pairing === undefined) {
      throw new Error(`No battle ${values.replay} in these rounds`);
    }
    const { mons, ...rest } = play(pairing, side === "1" ? 1 : 0, print);
    print(JSON.stringify(rest));
    return;
  }

  const { out } = values;
  if (out === undefined) {
    throw new Error("Usage : --out <file.jsonl>");
  }
  const played = keysPlayed(out);
  const started = Date.now();
  let count = 0;
  for (const round of rounds) {
    const pairings = deal(round).filter((_, index) => index % parts === part - 1);
    for (const pairing of pairings) {
      for (const firstTeam of [0, 1] as const) {
        if (played.has(`${pairing.key}/${firstTeam}`)) {
          continue;
        }
        if (Date.now() - started > Number(values.seconds) * 1000) {
          print(`${count} combats, à reprendre au tour ${round}`);
          return;
        }
        appendFileSync(out, `${JSON.stringify(play(pairing, firstTeam))}\n`);
        count += 1;
      }
    }
  }
  print(`${count} combats, terminé`);
}
