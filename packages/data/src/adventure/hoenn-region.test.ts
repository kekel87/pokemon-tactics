import { describeRegion } from "../testing/describe-region";
import { HOENN_REGION } from "./adventure-region";

await describeRegion(HOENN_REGION, {
  nodes: 120,
  links: 127,
  towns: 16,
  placesCrossed: 5,
  beyondTheSea: "sootopolis-city",
  sharedNodes: ["victory-road-2", "victory-road-north", "victory-road-south"],
  rivalFights: 5,
  stepsWithoutWilds: [],
  neverOpened: ["ancient-tomb", "desert-ruins", "island-cave"],
  openAtStart: ["littleroot-town", "oldale-town", "route-101-1", "route-103-1", "route-103-2"],
});
