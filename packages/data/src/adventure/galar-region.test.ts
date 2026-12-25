import { describeRegion } from "../testing/describe-region";
import { GALAR_REGION } from "./adventure-region";

await describeRegion(GALAR_REGION, {
  nodes: 73,
  links: 74,
  towns: 11,
  placesCrossed: 3,
  beyondTheSea: "galar-route-9-5",
  sharedNodes: [],
  rivalFights: 16,
  stepsWithoutWilds: [],
  neverOpened: [],
  openAtStart: ["postwick", "slumbering-weald"],
});
