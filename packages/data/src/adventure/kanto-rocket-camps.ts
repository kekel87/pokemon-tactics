import type { AdventureTrainer, AdventureTrainerMember } from "./adventure-trainer";
import type { VillainCamp } from "./region-story";

/** Prime d'un sbire par niveau de son dernier Pokémon. */
const REWARD_PER_LEVEL = 32;

/** Les sbires d'un camp, numérotés ; chaque équipe est une liste d'espèces et de niveaux. */
function grunts(
  camp: string,
  nodeId: string,
  teams: readonly (readonly AdventureTrainerMember[])[],
): AdventureTrainer[] {
  return teams.map((team, index) => ({
    id: `rocket-grunt-${camp}-${index + 1}`,
    kind: "rocket",
    classId: "rocket-grunt",
    name: "Sbire de la Team Rocket",
    nodeId,
    team,
    reward: REWARD_PER_LEVEL * (team.at(-1)?.level ?? 0),
  }));
}

/**
 * La Team Rocket posée sur la carte (plan 337). Les équipes sont celles de sbires de Rouge Feu que notre trame
 * n'a pas (`src/data/trainer_parties.h`, pret/pokefirered `ce6406d8`) ; les lieux sont choisis, sauf le Pont Pépite.
 * Le moment où chacun s'installe est dans la trame (`KANTO_STORY.villains`).
 */
export const KANTO_ROCKET_CAMPS = {
  // Le Pont Pépite, comme dans le jeu.
  nuggetBridge: {
    id: "rocket-nugget-bridge",
    nodeId: "route-24-2",
    trainers: grunts("nugget-bridge", "route-24-2", [
      [
        { species: "ekans", level: 15 },
        { species: "zubat", level: 15 },
      ],
    ]),
  },
  // Au sud d'Azuria, où Rouge Feu poste un sbire (`TRAINER_TEAM_ROCKET_GRUNT_5`).
  route5: {
    id: "rocket-route-5",
    nodeId: "route-5-1",
    trainers: grunts("route-5", "route-5-1", [
      [
        { species: "machop", level: 17 },
        { species: "drowzee", level: 17 },
      ],
      [
        { species: "raticate", level: 20 },
        { species: "zubat", level: 20 },
      ],
    ]),
  },
  // Le raccourci entre Carmin sur Mer et Argenta ; la Route 5 et la Route 4 restent ouvertes.
  diglettsCave: {
    id: "rocket-digletts-cave",
    nodeId: "digletts-cave-2",
    holds: "digletts-cave-3",
    trainers: grunts("digletts-cave", "digletts-cave-2", [
      [
        { species: "raticate", level: 21 },
        { species: "raticate", level: 21 },
      ],
      [
        { species: "grimer", level: 20 },
        { species: "koffing", level: 20 },
        { species: "koffing", level: 20 },
      ],
      [
        { species: "koffing", level: 21 },
        { species: "zubat", level: 21 },
      ],
    ]),
  },
  // Le bas de la Piste Cyclable ; Parmanie reste ouverte par les Routes 12 à 15.
  cyclingRoad: {
    id: "rocket-cycling-road",
    nodeId: "route-18-4",
    holds: "route-18-5",
    trainers: grunts("cycling-road", "route-18-4", [
      [
        { species: "cubone", level: 29 },
        { species: "zubat", level: 29 },
      ],
      [
        { species: "machop", level: 29 },
        { species: "drowzee", level: 29 },
      ],
      [
        { species: "zubat", level: 28 },
        { species: "zubat", level: 28 },
        { species: "golbat", level: 28 },
      ],
      [
        { species: "weezing", level: 28 },
        { species: "golbat", level: 28 },
        { species: "koffing", level: 28 },
      ],
    ]),
  },
  // Chassés de la Sylphe SARL, aux portes de Safrania.
  route7: {
    id: "rocket-route-7",
    nodeId: "route-7-2",
    trainers: grunts("route-7", "route-7-2", [
      [{ species: "arbok", level: 33 }],
      [{ species: "hypno", level: 33 }],
      [
        { species: "cubone", level: 32 },
        { species: "drowzee", level: 32 },
        { species: "marowak", level: 32 },
      ],
      [
        { species: "drowzee", level: 28 },
        { species: "grimer", level: 28 },
        { species: "machop", level: 28 },
      ],
      [
        { species: "golbat", level: 28 },
        { species: "drowzee", level: 28 },
        { species: "hypno", level: 28 },
      ],
    ]),
  },
  // Devant Jadielle, où leur chef les attend dans l'Arène.
  route1: {
    id: "rocket-route-1",
    nodeId: "route-1-2",
    trainers: grunts("route-1", "route-1-2", [
      [
        { species: "cubone", level: 37 },
        { species: "marowak", level: 37 },
      ],
      [
        { species: "rattata", level: 35 },
        { species: "raticate", level: 35 },
        { species: "sandshrew", level: 35 },
        { species: "sandslash", level: 35 },
      ],
      [
        { species: "zubat", level: 38 },
        { species: "zubat", level: 38 },
        { species: "golbat", level: 38 },
      ],
      [
        { species: "muk", level: 48 },
        { species: "golbat", level: 48 },
        { species: "raticate", level: 48 },
      ],
      [
        { species: "machop", level: 48 },
        { species: "machop", level: 48 },
        { species: "machoke", level: 48 },
      ],
    ]),
  },
} as const satisfies Record<string, Omit<VillainCamp, "needs">>;
