import { describeRegion } from "../testing/describe-region";
import { PALDEA_REGION } from "./adventure-region";

await describeRegion(PALDEA_REGION, {
  nodes: 106,
  links: 107,
  towns: 12,
  placesCrossed: 2,
  beyondTheSea: "casseroya-lake-6",
  sharedNodes: [],
  rivalFights: 3,
  stepsWithoutWilds: [],
  // La suite de l'histoire (plan 333) les ouvrira.
  neverOpened: [
    "area-zero-1",
    "area-zero-2",
    "area-zero-3",
    "casseroya-lake-5",
    "casseroya-lake-6",
    "casseroya-lake-7",
    "socarrat-trail-1",
    "socarrat-trail-2",
    "socarrat-trail-3",
  ],
  openAtStart: ["cabo-poco", "inlet-grotto", "poco-path-1"],
});
