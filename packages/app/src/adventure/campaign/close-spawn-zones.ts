import {
  getTerrainStatusOnStop,
  isTerrainPassable,
  type MapDefinition,
  type MapFormat,
  type Position,
  type TeamSelection,
} from "@pokemon-tactic/core";

/** Cases entre les fronts des deux camps en Aventure (plan 255 : 6 à 8). */
const ADVENTURE_FRONT_GAP = 7;

/**
 * Le format joué : celui demandé, sinon le premier de la carte. Les équipes ne se donnent qu'en
 * Aventure : le format s'adapte alors à elles.
 */
export function battleFormat(
  map: MapDefinition,
  formatKey: string,
  adventureTeams?: readonly TeamSelection[],
): MapFormat | undefined {
  const format = findMapFormat(map, formatKey) ?? map.formats[0];
  return format === undefined || adventureTeams === undefined
    ? format
    : adventureFormat(format, map, adventureTeams);
}

/** Le format « camps v Pokémon par camp » d'une carte. */
export function findMapFormat(map: MapDefinition, formatKey: string): MapFormat | undefined {
  return map.formats.find(
    (candidate) => `${candidate.teamCount}v${candidate.maxPokemonPerTeam}` === formatKey,
  );
}

/**
 * Le format d'un combat d'Aventure : deux camps rapprochés, et de la place pour chaque unité. Un combat
 * groupé (plan 313) aligne jusqu'à six Pokémon et leurs dresseurs, plus que les formats des cartes.
 */
export function adventureFormat(
  format: MapFormat,
  map: MapDefinition,
  teams: readonly TeamSelection[],
): MapFormat {
  const maxPokemonPerTeam = Math.max(
    format.maxPokemonPerTeam,
    ...teams.map((team) => team.pokemonDefinitionIds.length),
  );
  return closeSpawnZones({ ...format, maxPokemonPerTeam }, map);
}

/**
 * Rapproche les deux zones de départ d'un combat d'Aventure : chacune glisse vers l'autre sur l'axe
 * qui les sépare, jusqu'à `ADVENTURE_FRONT_GAP` cases entre les fronts. Une case hors carte,
 * impraticable, prise par l'autre camp ou qui brûle ou empoisonne qui s'y tient (magma, marais) est
 * écartée ; s'il en reste moins que le format n'aligne de Pokémon, le décalage recule d'un cran, et la
 * zone d'origine reste au pire.
 */
export function closeSpawnZones(format: MapFormat, map: MapDefinition): MapFormat {
  const [first, second] = format.spawnZones;
  if (format.spawnZones.length !== 2 || first === undefined || second === undefined) {
    return format;
  }
  const centerOf = (positions: readonly Position[]) => ({
    x: positions.reduce((sum, position) => sum + position.x, 0) / positions.length,
    y: positions.reduce((sum, position) => sum + position.y, 0) / positions.length,
  });
  const firstCenter = centerOf(first.positions);
  const secondCenter = centerOf(second.positions);
  const alongY =
    Math.abs(secondCenter.y - firstCenter.y) >= Math.abs(secondCenter.x - firstCenter.x);
  const coordinate = (position: Position) => (alongY ? position.y : position.x);
  const direction = Math.sign(
    alongY ? secondCenter.y - firstCenter.y : secondCenter.x - firstCenter.x,
  );
  if (direction === 0) {
    return format;
  }
  // Front = la rangée la plus proche de l'adversaire.
  const firstFront =
    direction > 0
      ? Math.max(...first.positions.map(coordinate))
      : Math.min(...first.positions.map(coordinate));
  const secondFront =
    direction > 0
      ? Math.min(...second.positions.map(coordinate))
      : Math.max(...second.positions.map(coordinate));
  const gap = Math.abs(secondFront - firstFront);

  const safe = (position: Position) => {
    if (position.x < 0 || position.y < 0 || position.x >= map.width || position.y >= map.height) {
      return false;
    }
    const tile = map.tiles[position.y]?.[position.x];
    return (
      tile !== undefined &&
      isTerrainPassable(tile.terrain) &&
      getTerrainStatusOnStop(tile.terrain, []) === null
    );
  };
  const shift = (positions: readonly Position[], step: number): Position[] =>
    positions.map((position) =>
      alongY ? { x: position.x, y: position.y + step } : { x: position.x + step, y: position.y },
    );

  for (let offset = Math.ceil(Math.max(0, gap - ADVENTURE_FRONT_GAP) / 2); offset > 0; offset--) {
    const movedFirst = shift(first.positions, offset * direction).filter(safe);
    const taken = new Set(movedFirst.map((position) => `${position.x},${position.y}`));
    const movedSecond = shift(second.positions, -offset * direction).filter(
      (position) => safe(position) && !taken.has(`${position.x},${position.y}`),
    );
    if (
      movedFirst.length >= format.maxPokemonPerTeam &&
      movedSecond.length >= format.maxPokemonPerTeam
    ) {
      return { ...format, spawnZones: [{ positions: movedFirst }, { positions: movedSecond }] };
    }
  }
  return format;
}
