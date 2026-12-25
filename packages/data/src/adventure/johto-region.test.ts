import { describeRegion } from "../testing/describe-region";
import { JOHTO_REGION } from "./adventure-region";

await describeRegion(JOHTO_REGION, {
  nodes: 107,
  links: 109,
  towns: 11,
  placesCrossed: 7,
  beyondTheSea: "cianwood-city",
  sharedNodes: ["indigo-plateau", "victory-road-2", "victory-road-north", "victory-road-south"],
  rivalFights: 5,
  stepsWithoutWilds: ["route-40-1"],
  neverOpened: [],
  openAtStart: [
    "cherrygrove-city",
    "new-bark-town",
    "route-29-1",
    "route-29-2",
    "route-29-3",
    "route-29-4",
    "route-30-1",
    "route-30-2",
    "route-30-3",
    "route-46-1",
  ],
});
