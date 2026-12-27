import { type CustomMap, getDecoration, type MapFinding } from "@pokemon-tactic/data";
import { getLanguage, t } from "../i18n";

/**
 * A finding of the checker in one short sentence. Teams are counted from 1 on screen. The number of
 * teams is only told when the map is painted for several of them: "team 2" is then ambiguous.
 */
export function findingText(finding: MapFinding, map: CustomMap): string {
  const text = sentence(finding);
  return "teamCount" in finding && Object.keys(map.spawns).length > 1
    ? t("mapEditor.finding.format", { text, count: finding.teamCount })
    : text;
}

function sentence(finding: MapFinding): string {
  switch (finding.code) {
    case "missing-spawns":
      return t(
        finding.missing === 1
          ? "mapEditor.finding.missing-spawns.one"
          : "mapEditor.finding.missing-spawns",
        { team: finding.team + 1, count: finding.missing },
      );
    case "blocked-spawns":
    case "covered-spawns":
    case "stuck-spawns":
      return t(`mapEditor.finding.${finding.code}`, { team: finding.team + 1 });
    case "shared-spawns":
    case "no-path":
      return t(`mapEditor.finding.${finding.code}`, {
        team: finding.team + 1,
        other: finding.otherTeam + 1,
      });
    case "decoration-outside":
    case "decoration-overlap":
    case "decoration-ground":
    case "decoration-uneven":
      return t(`mapEditor.finding.${finding.code}`, {
        name: getDecoration(finding.kind).name[getLanguage()],
      });
    case "empty-cells":
    case "no-spawns":
    case "uneven-zones":
    case "height-jumps":
      return t(`mapEditor.finding.${finding.code}`);
  }
}
