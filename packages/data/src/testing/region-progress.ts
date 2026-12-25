import type { WorldMap } from "@pokemon-tactic/core";
import type { RegionStory, StoryCondition } from "../adventure/region-story";

/** Ce que la trame a déjà fait gagner. */
export class RegionProgress {
  private readonly badges = new Set<string>();
  private readonly flags = new Set<string>();
  private readonly rivals = new Set<string>();

  constructor(
    private readonly map: WorldMap,
    private readonly story: RegionStory<string>,
  ) {}

  reach(goal: RegionStory<string>["questSteps"][number]["goal"]): void {
    if (goal.kind === "badge") {
      this.badges.add(this.story.badgeOfLeader[goal.leaderId] ?? "");
    } else if (goal.kind === "flag") {
      this.flags.add(goal.flag);
    } else if (goal.kind === "rival") {
      this.rivals.add(goal.trainerPrefix);
    }
  }

  meets(needs: StoryCondition | undefined): boolean {
    return (
      (needs?.badge === undefined || this.badges.has(needs.badge)) &&
      (needs?.badgeCount === undefined || this.badges.size >= needs.badgeCount) &&
      (needs?.flag === undefined || this.flags.has(needs.flag)) &&
      (needs?.rivalFought === undefined || this.rivals.has(needs.rivalFought)) &&
      needs?.keyItem === undefined
    );
  }

  /** Les étapes où l'on peut aller depuis le départ, verrous compris. */
  reachable(): Set<string> {
    const seen = new Set([this.map.start]);
    const queue = [this.map.start];
    for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
      for (const edge of this.map.edges) {
        const next = edge.from === id ? edge.to : edge.to === id ? edge.from : undefined;
        const lock = this.story.edgeLocks.find(
          ({ between }) => between.includes(edge.from) && between.includes(edge.to),
        );
        const closed = this.story.unfinished?.between.some(
          (between) => between.includes(edge.from) && between.includes(edge.to),
        );
        const open =
          closed !== true &&
          (lock === undefined || (lock.sleeper === undefined && this.meets(lock.needs)));
        if (next !== undefined && open && !seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    return seen;
  }
}
