import { gotStones } from "./habitat-mega-stones";
import { MEGA_RING, type StoryCondition, type StoryPerson, type StoryVisit } from "./region-story";
import { TRAINER_CHARACTERS } from "./trainer-characters";

/**
 * Les Méga-Gemmes de Kalos (plan 334) : lieux de Pokémon X et Y, relevés sur Bulbapedia le 2026-12-25. Celles que le
 * jeu réserve à une version se prennent ensemble, au même endroit.
 */

/** Posé quand le Prof. Platane améliore l'anneau : les gemmes cachées brillent alors. */
const RING_UPGRADED = "kalos-mega-ring-upgraded";

const SYCAMORE = {
  portrait: TRAINER_CHARACTERS.sycamore.portrait,
  name: "person.sycamore",
} as const;
const KORRINA = { portrait: TRAINER_CHARACTERS.korrina.portrait, name: "person.korrina" } as const;
const SERENA = { portrait: TRAINER_CHARACTERS.serena.portrait, name: "person.serena" } as const;
const DIANTHA = { portrait: TRAINER_CHARACTERS.diantha.portrait, name: "person.diantha" } as const;

/** Une visite qui donne ces gemmes, faite dès qu'elles sont au Sac. */
const stones = <const Text extends string>({
  gives,
  nodeId,
  label,
  by,
  text,
  needs,
}: {
  readonly gives: readonly [string, ...string[]];
  readonly nodeId: string;
  readonly label: Text;
  readonly by?: StoryPerson<Text>;
  readonly text: Text;
  readonly needs: StoryCondition;
}) =>
  ({
    id: `kalos-${gives[0]}`,
    nodeId,
    label,
    needs,
    before: [{ ...(by === undefined ? {} : { by }), text }],
    gives: { keyItems: gives },
    after: gotStones(gives),
  }) as const satisfies StoryVisit<string>;

/** Une gemme cachée : dans le jeu, elle ne brille que de 20 h à 21 h ; ici, à toute heure. */
const hidden = (nodeId: string, ...gives: readonly [string, ...string[]]) =>
  stones({
    gives,
    nodeId,
    label: "megaStone.pickUp",
    text: "megaStone.shines",
    needs: { flag: RING_UPGRADED },
  });

/** Le Prof. Platane remet celle du starter de Kanto qu'on lui montre ; le jeu vend les deux autres à Illumis. */
const kantoStarter = (
  line: readonly string[],
  sycamoreFought: string,
  ...gives: readonly [string, ...string[]]
) =>
  stones({
    gives,
    nodeId: "lumiose-city",
    label: "kalos.visit.sycamoreStone",
    by: SYCAMORE,
    text: "kalos.sycamore.stone",
    needs: { rivalFought: sycamoreFought, caught: line },
  });

/** Les moments de la trame qui ouvrent les gemmes : `kalos-story.ts` les connaît. */
interface StoryMoments {
  readonly sycamoreFought: string;
  readonly serenaFought: string;
  readonly glitteringFreed: string;
  readonly megaScene: string;
  readonly frostCavernFreed: string;
  readonly champion: string;
}

export const kalosStoneVisits = (moments: StoryMoments) =>
  [
    kantoStarter(["bulbasaur", "ivysaur", "venusaur"], moments.sycamoreFought, "venusaurite"),
    kantoStarter(
      ["charmander", "charmeleon", "charizard"],
      moments.sycamoreFought,
      "charizardite-x",
      "charizardite-y",
    ),
    kantoStarter(["squirtle", "wartortle", "blastoise"], moments.sycamoreFought, "blastoisinite"),
    stones({
      gives: ["aerodactylite"],
      nodeId: "ambrette-town",
      label: "kalos.visit.fossilScientist",
      text: "kalos.scientist.stone",
      needs: { flag: moments.glitteringFreed },
    }),
    stones({
      gives: ["lucarionite"],
      nodeId: "tower-of-mastery",
      label: "kalos.visit.korrinaStone",
      by: KORRINA,
      text: "kalos.korrina.stone",
      needs: { flag: moments.megaScene },
    }),
    stones({
      gives: ["ampharosite"],
      nodeId: "azure-bay",
      label: "kalos.visit.oldMan",
      text: "kalos.oldMan.stone",
      needs: {},
    }),
    stones({
      gives: ["gengarite"],
      nodeId: "laverre-city",
      label: "kalos.visit.hexManiac",
      text: "kalos.hexManiac.stone",
      needs: { seen: ["gastly", "haunter", "gengar"] },
    }),
    stones({
      gives: ["abomasite"],
      nodeId: "frost-cavern",
      label: "kalos.visit.abomasnow",
      text: "kalos.abomasnow.stone",
      needs: { flag: moments.frostCavernFreed },
    }),
    // Dans le jeu, elle l'échange, sur un Tarsal, contre un Pokémon du joueur.
    stones({
      gives: ["gardevoirite"],
      nodeId: "lumiose-city",
      label: "kalos.visit.diantha",
      by: DIANTHA,
      text: "kalos.diantha.stone",
      needs: { flag: moments.champion },
    }),
    stones({
      gives: ["mewtwonite-x", "mewtwonite-y"],
      nodeId: "unknown-dungeon",
      label: "megaStone.pickUp",
      text: "kalos.mewtwo.stone",
      needs: { caught: ["mewtwo"] },
    }),
    stones({
      gives: ["absolite"],
      nodeId: "kiloude-city",
      label: "kalos.visit.serenaStone",
      by: SERENA,
      text: "kalos.serena.stone",
      needs: { rivalFought: moments.serenaFought },
    }),
    {
      id: "kalos-mega-ring-upgrade",
      nodeId: "anistar-city",
      label: "kalos.visit.sundial",
      needs: { rivalFought: moments.serenaFought, keyItem: MEGA_RING },
      before: [{ by: SYCAMORE, text: "kalos.sycamore.sundial" }],
      gives: { flag: RING_UPGRADED },
      after: [{ text: "kalos.megaRing.upgraded", obtained: true }],
    },
    hidden("santalune-forest-south", "pinsirite", "heracronite"),
    // La Chambre Néant, sur la Route 22, n'est pas sur la carte.
    hidden("kalos-route-22-2", "banettite"),
    hidden("shabboneau-castle", "mawilite"),
    hidden("glittering-cave", "kangaskhanite"),
    // Séparées : celle de Tyranocif se réveille plus tard.
    hidden("cyllage-city", "aggronite"),
    hidden("cyllage-city", "tyranitarite"),
    hidden("reflection-cave-3", "alakazite"),
    hidden("laverre-city", "medichamite"),
    hidden("kalos-route-16-3", "manectite", "houndoominite"),
    hidden("frost-cavern", "scizorite"),
    hidden("couriway-town", "gyaradosite"),
    hidden("victory-road-2", "garchompite"),
  ] as const;
