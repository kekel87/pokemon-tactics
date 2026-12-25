import { describe, expect, it } from "vitest";
import {
  ALOLA_REGION,
  GALAR_REGION,
  HOENN_REGION,
  JOHTO_REGION,
  KALOS_REGION,
  KANTO_REGION,
  SINNOH_REGION,
  UNOVA_REGION,
} from "../adventure/adventure-region";
import type { AdventureTrainer } from "../adventure/adventure-trainer";
import { getTrainerName } from "./trainer-names";

const trainers: readonly AdventureTrainer[] = [
  KANTO_REGION,
  JOHTO_REGION,
  HOENN_REGION,
  SINNOH_REGION,
  UNOVA_REGION,
  KALOS_REGION,
  ALOLA_REGION,
  GALAR_REGION,
]
  .flatMap((region) => region.trainers)
  // Une épreuve porte le nom de son Pokémon.
  .filter((trainer) => trainer.kind !== "trial");

const nameOf = (id: string, language: string): string | undefined => {
  const trainer = trainers.find((entry) => entry.id === id);
  return trainer && getTrainerName(trainer, language);
};

/** Ce qui reste écrit comme en français : le titre d'un dresseur de route, le nom entier des autres. */
const sameAsFrench = (language: string): string[] => {
  const same = trainers.filter((trainer) => getTrainerName(trainer, language) === trainer.name);
  return [
    ...new Set(same.map(({ kind, name }) => (kind === "route" ? name.replace(/ \S+$/, "") : name))),
  ].sort();
};

describe("getTrainerName", () => {
  it("keeps every French name as the region data writes it", () => {
    expect(trainers.filter((trainer) => getTrainerName(trainer, "fr") !== trainer.name)).toEqual(
      [],
    );
  });

  it("leaves in French only the titles and people spelled alike in English", () => {
    expect(sameAsFrench("en")).toEqual([
      "Aaron",
      "Agatha",
      "Anabel",
      "Bianca",
      "Blue",
      "Chuck",
      "Cowgirl",
      "Cynthia",
      "Dexio",
      "Expert",
      "Gentleman",
      "Giovanni",
      "Glacia",
      "Guzma",
      "Jasmine",
      "Juan",
      "Kabu",
      "Kahili",
      "Kiawe",
      "Koga",
      "Lysandre",
      "Malva",
      "N",
      "Norman",
      "Pokémon Ranger",
      "Roxanne",
      "Sage",
      "Serena",
      "Silver",
      "Tierno",
    ]);
  });

  it("leaves in French only the titles and people spelled alike in Spanish", () => {
    expect(sameAsFrench("es")).toEqual([
      "Agatha",
      "Amaro",
      "Dexio",
      "Giovanni",
      "Gladio",
      "Kahili",
      "Kiawe",
      "Koga",
      "Lem",
      "Lino",
      "Malva",
      "N",
      "Norman",
      "Percy",
      "Pokéfan",
      "Pokémon Ranger",
      "Roy",
      "Sally",
      "Serena",
      "Silver",
      "Trovato",
    ]);
  });

  it.each([
    ["sinnoh-youngster-tristan", "Youngster Tristan", "Joven Tristan"],
    ["johto-twins-clea-and-gil", "Twins Clea and Gil", "Gemelas Clea y Gil"],
    ["hoenn-kim-and-iris", "Sr. and Jr. Kim and Iris", "Estudiantes Kim e Iris"],
    ["leader-tate-and-liza", "Tate and Liza", "Vito y Leti"],
    ["leader-brock", "Brock", "Brock"],
    ["galar-artist-duncan", "Artist Duncan", "Artista Duncan"],
    ["galar-worker-georgia", "Worker Georgia", "Operaria Georgia"],
    ["galar-poke-kid-shane", "Poké Kid Shane", "Pokéchico Shane"],
    ["galar-poke-kid-mia", "Poké Kid Mia", "Pokéchica Mia"],
    ["hoenn-elite-four-steven", "Steven Stone", "Máximo Peñas"],
  ])("%s: %s, %s", (id, english, spanish) => {
    expect(nameOf(id, "en")).toBe(english);
    expect(nameOf(id, "es")).toBe(spanish);
  });

  it("tells a title from a longer one that starts alike", () => {
    expect(getTrainerName({ id: "", name: "Fillette Anna" }, "en")).toBe("Lass Anna");
    expect(getTrainerName({ id: "", name: "Fillette de Conte Alice" }, "en")).toBe(
      "Fairy Tale Girl Alice",
    );
  });

  it("gives Spanish its feminine where French has a single form", () => {
    const women = trainers.filter(
      (trainer) =>
        /^(?:Entrenadora|Ornitóloga|Veterana|Científica)\b/.test(getTrainerName(trainer, "es")) &&
        /^(?:Topdresseur|Dresseur|Oiseleur|Vénérable|Scientifique) /.test(trainer.name),
    );

    expect(women).toHaveLength(81);
  });
});
