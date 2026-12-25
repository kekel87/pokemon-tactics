import type { WorldMap } from "@pokemon-tactic/core";
import type { QuestGoal, RegionStory, StoryCondition } from "../adventure/region-story";

/** Ce que la trame a déjà fait gagner. */
export class RegionProgress {
  private readonly badges = new Set<string>();
  private readonly flags = new Set<string>();
  private readonly rivals = new Set<string>();
  private readonly keyItems = new Set<string>();

  constructor(
    private readonly map: WorldMap,
    private readonly story: RegionStory<string>,
  ) {}

  reach(goal: QuestGoal): void {
    if (goal.kind === "badge") {
      this.badges.add(this.story.badgeOfLeader[goal.leaderId] ?? "");
    } else if (goal.kind === "flag") {
      this.flags.add(goal.flag);
      const visit = this.story.visits.find(({ gives }) => gives.flag === goal.flag);
      const site = this.story.sites.find(({ reward }) => reward.flag === goal.flag);
      for (const item of [visit?.gives.keyItems ?? [], site?.reward.keyItem ?? []].flat()) {
        this.keyItems.add(item);
      }
    } else if (goal.kind === "rival") {
      this.rivals.add(goal.trainerPrefix);
    } else {
      this.keyItems.add(goal.item);
    }
  }

  meets(needs: StoryCondition | undefined): boolean {
    return (
      (needs?.badge === undefined || this.badges.has(needs.badge)) &&
      (needs?.badgeCount === undefined || this.badges.size >= needs.badgeCount) &&
      (needs?.flag === undefined || this.flags.has(needs.flag)) &&
      (needs?.flags ?? []).every((flag) => this.flags.has(flag)) &&
      (needs?.rivalFought === undefined || this.rivals.has(needs.rivalFought)) &&
      (needs?.keyItem === undefined || this.keyItems.has(needs.keyItem))
    );
  }

  /** Cette étape est-elle déjà faite ? */
  isDone(goal: QuestGoal): boolean {
    switch (goal.kind) {
      case "badge":
        return this.badges.has(this.story.badgeOfLeader[goal.leaderId] ?? "");
      case "key":
        return this.keyItems.has(goal.item);
      case "flag":
        return this.flags.has(goal.flag);
      case "rival":
        return this.rivals.has(goal.trainerPrefix);
    }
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
        const needs = lock?.sleeper ? { keyItem: lock.sleeper.wakeItem } : lock?.needs;
        const open = this.meets(needs);
        if (next !== undefined && open && !seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    return seen;
  }
}
