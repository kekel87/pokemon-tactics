import { describeRegion } from "../testing/describe-region";
import { KANTO_REGION } from "./adventure-region";

await describeRegion(KANTO_REGION, {
  nodes: 109,
  links: 113,
  towns: 11,
  placesCrossed: 6,
  beyondTheSea: "cinnabar-island",
  sharedNodes: ["indigo-plateau", "victory-road-2", "victory-road-north", "victory-road-south"],
  rivalFights: 7,
  stepsWithoutWilds: [],
  neverOpened: [],
  openAtStart: ["pallet-town", "route-1-1", "route-1-2", "viridian-city"],
});
