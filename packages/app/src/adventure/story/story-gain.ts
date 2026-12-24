import { isAdventureItemId } from "@pokemon-tactic/core";
import type { StoryGain } from "@pokemon-tactic/data";
import { healTeam } from "../campaign/adventure-combat";
import type { AdventureSave } from "../campaign/adventure-save";
import { addItem, setFlag } from "../campaign/adventure-store";

/** Ce qu'une visite donne et reprend ; un objet clé déjà en poche n'y entre pas deux fois. */
export function receiveGain(save: AdventureSave, gain: StoryGain): void {
  save.keyItems = save.keyItems.filter((item) => item !== gain.takes);
  for (const item of gain.keyItems ?? []) {
    if (!save.keyItems.includes(item)) {
      save.keyItems.push(item);
    }
  }
  for (const [item, count] of Object.entries(gain.items ?? {})) {
    if (isAdventureItemId(item)) {
      addItem(save, item, count);
    }
  }
  if (gain.flag !== undefined) {
    setFlag(save, gain.flag);
  }
  if (gain.heals === true) {
    healTeam(save);
  }
}
