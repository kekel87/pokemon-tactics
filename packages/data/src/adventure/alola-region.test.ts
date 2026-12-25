import { describeRegion } from "../testing/describe-region";
import { ALOLA_REGION } from "./adventure-region";

await describeRegion(ALOLA_REGION, {
  nodes: 116,
  links: 117,
  towns: 10,
  placesCrossed: 2,
  beyondTheSea: "melemele-sea",
  sharedNodes: ["pokemon-league"],
  rivalFights: 21,
  stepsWithoutWilds: [
    "alola-route-9-1",
    "alola-route-13-1",
    "alola-route-13-2",
    "alola-route-13-3",
  ],
  neverOpened: [],
  openAtStart: ["iki-town"],
});
