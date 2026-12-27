import type { AdventureBattleOutcome, AdventureReturn } from "../campaign/adventure-combat";
import {
  abandonLabels,
  beginEncounter,
  foeAiProfile,
  readAdventureOutcome,
  renameFoeTrainers,
  victoryMusicOf,
} from "../campaign/adventure-combat";
import { DialogueBox } from "../dialogue/dialogue-box";
import { AfterBattle } from "./after-battle";

export {
  abandonLabels,
  beginEncounter,
  foeAiProfile,
  readAdventureOutcome,
  renameFoeTrainers,
  victoryMusicOf,
};

/** Pose la boîte de dialogue de l'Aventure sur l'écran de combat et rend l'après-combat qui la mène. */
export function mountAfterBattle(options: {
  host: HTMLElement;
  signal: AbortSignal;
  readOutcome: () => AdventureBattleOutcome;
  leave: (result: AdventureReturn) => void;
}): AfterBattle {
  const layer = document.createElement("div");
  layer.className = "adv-after-battle";
  layer.dataset.testid = "adventure-after-battle";
  options.host.append(layer);
  const dialogue = new DialogueBox(layer);
  options.signal.addEventListener(
    "abort",
    () => {
      dialogue.close();
      layer.remove();
    },
    { once: true },
  );
  return new AfterBattle({
    dialogue,
    readOutcome: options.readOutcome,
    leave: options.leave,
  });
}
