import { describeRegion } from "../testing/describe-region";
import { PALDEA_REGION } from "./adventure-region";

await describeRegion(PALDEA_REGION, {
  nodes: 106,
  links: 107,
  towns: 12,
  placesCrossed: 2,
  beyondTheSea: "casseroya-lake-6",
  sharedNodes: [],
  rivalFights: 8,
  stepsWithoutWilds: [],
  neverOpened: [],
  openAtStart: ["cabo-poco", "inlet-grotto", "poco-path-1"],
});
