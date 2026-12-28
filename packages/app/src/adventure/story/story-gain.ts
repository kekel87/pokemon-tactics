import { isAdventureItemId } from "@pokemon-tactic/core";
import type { StoryGain, StorySite } from "@pokemon-tactic/data";
import { healTeam } from "../campaign/adventure-combat";
import type { AdventureSave } from "../campaign/adventure-save";
import { addItem, setFlag } from "../campaign/adventure-store";
import type { StoryKey } from "./story-text";

/** Ce qu'une visite donne et reprend ; un objet clé déjà en poche laisse la place à `ifOwned`. */
export function receiveGain(save: AdventureSave, gain: StoryGain): void {
  save.keyItems = save.keyItems.filter((item) => item !== gain.takes);
  for (const item of gain.keyItems ?? []) {
    if (!save.keyItems.includes(item)) {
      save.keyItems.push(item);
    } else if (gain.ifOwned !== undefined) {
      addItem(save, gain.ifOwned.item, gain.ifOwned.count);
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

/** La récompense d'un lieu à étapes ; sans drapeau à lui, le lieu se marque fait par son id. */
export function receiveSiteReward(
  save: AdventureSave,
  { id, reward: { keyItem, item, ifOwned, flag = id } }: StorySite<StoryKey>,
): void {
  receiveGain(save, {
    keyItems: keyItem === undefined ? [] : [keyItem],
    ...(ifOwned === undefined ? {} : { ifOwned }),
    items: item === undefined ? {} : { [item]: 1 },
    flag,
  });
}
