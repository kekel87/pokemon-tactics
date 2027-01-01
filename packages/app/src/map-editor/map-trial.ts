import {
  createPrng,
  DEFAULT_AI_DIFFICULTY,
  PlayerController,
  type TeamSelection,
} from "@pokemon-tactic/core";
import {
  type CustomMap,
  pokemonPerTeam,
  type SpawnTeamCount,
  stringifyCustomMap,
} from "@pokemon-tactic/data";
import type { BattleMoment, ScreenParamsById } from "../app/screens";
import { resolveMusicId } from "../audio/music-tracks";
import { getSettings } from "../settings";
import { generateRandomTeamSlots } from "../team/team-generator";
import { buildFormatKey } from "../ui/team-select/FormatPicker";
import { PLAYER_IDS, teamSelectionOf } from "../ui/team-select/slot-state";

const SEED_RANGE = 2 ** 32;

/** Kept while the trial is played: the battle may load its map again (« Recommencer »). */
let trialUrl: string | null = null;

/** Lets go of the last trial's map file. */
export function releaseTrialMap(): void {
  if (trialUrl !== null) {
    URL.revokeObjectURL(trialUrl);
    trialUrl = null;
  }
}

/**
 * A battle on a map that is on no server: its file is handed over by a `blob:` address, so the
 * battle loads it exactly as it loads any map. Random teams, the player against AIs.
 */
export function mapTrialParams(
  map: CustomMap,
  teamCount: SpawnTeamCount,
  moment?: BattleMoment,
): ScreenParamsById["combat"] {
  releaseTrialMap();
  trialUrl = URL.createObjectURL(new Blob([stringifyCustomMap(map)], { type: "application/json" }));
  const teams = PLAYER_IDS.slice(0, teamCount).map(
    (playerId, index): TeamSelection =>
      teamSelectionOf(
        {
          controller: index === 0 ? PlayerController.Human : PlayerController.Ai,
          aiDifficulty: DEFAULT_AI_DIFFICULTY,
        },
        playerId,
        generateRandomTeamSlots(createPrng(Math.floor(Math.random() * SEED_RANGE))),
      ),
  );
  const settings = getSettings();
  return {
    mapUrl: trialUrl,
    setup: {
      teams,
      formatKey: buildFormatKey({
        teamCount,
        maxPokemonPerTeam: pokemonPerTeam(teamCount),
        spawnZones: [],
      }),
      autoPlacement: false,
      damagePreview: settings.damagePreview,
      musicId: resolveMusicId(settings.lastMusicId),
      mapTrial: true,
      ...(moment === undefined ? {} : { moment }),
    },
  };
}
