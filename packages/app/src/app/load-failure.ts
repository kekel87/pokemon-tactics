import { SpriteFilesOutdatedError } from "@pokemon-tactic/view-core";
import type { TranslationKey } from "../i18n/types";

/** Why a battle's files could not be loaded, told to the player back in the menu. */
export const LoadFailure = {
  /** The network, or a server that does not answer: worth another try. */
  Network: "network",
  /** A release went out while the page was open: only reloading it helps. */
  Outdated: "outdated",
} as const;
export type LoadFailure = (typeof LoadFailure)[keyof typeof LoadFailure];

export const LOAD_FAILURE_KEYS: Record<LoadFailure, TranslationKey> = {
  [LoadFailure.Network]: "battle.error.loadFailed",
  [LoadFailure.Outdated]: "battle.error.outdated",
};

export function loadFailureOf(error: unknown): LoadFailure {
  return error instanceof SpriteFilesOutdatedError ? LoadFailure.Outdated : LoadFailure.Network;
}
