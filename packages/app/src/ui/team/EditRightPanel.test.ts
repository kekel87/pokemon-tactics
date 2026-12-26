import { describe, expect, it } from "vitest";
import { Language, translateIn } from "../../i18n";
import { STAT_ROWS } from "./EditRightPanel";

const labelsIn = (language: Language) =>
  STAT_ROWS.map(({ labelKey }) => translateIn(language, labelKey));

describe("stats du constructeur d'équipe", () => {
  it("portent les mêmes abréviations que les natures, dans la langue du joueur", () => {
    expect(labelsIn(Language.French)).toEqual(["PV", "Atk", "Def", "SpA", "SpD", "Vit"]);
    expect(labelsIn(Language.English)).toEqual(["HP", "Atk", "Def", "SpA", "SpD", "Spd"]);
    expect(labelsIn(Language.Spanish)).toEqual(["PS", "Atq", "Def", "AtE", "DfE", "Vel"]);
  });
});
