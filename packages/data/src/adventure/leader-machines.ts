/**
 * La CT que laisse chaque champion, par badge (plan 347) : celle qu'il donne dans le jeu de sa région
 * (Rouge Feu, HeartGold, Émeraude, Platine, Noir, X, Épée, Écarlate). Trois écarts : Cornélia et Zhu donnaient
 * une attaque que presque personne n'apprend, les doyens d'Alola n'en donnent pas ; ils laissent une attaque
 * courante de leur type.
 */
export const MACHINE_OF_BADGE: Readonly<Record<string, string>> = {
  "boulder-badge": "rock-tomb",
  "cascade-badge": "water-pulse",
  "thunder-badge": "shock-wave",
  "rainbow-badge": "giga-drain",
  "soul-badge": "toxic",
  "marsh-badge": "calm-mind",
  "volcano-badge": "fire-blast",
  "earth-badge": "earthquake",

  "zephyr-badge": "roost",
  "hive-badge": "u-turn",
  "plain-badge": "attract",
  "fog-badge": "shadow-ball",
  "storm-badge": "focus-punch",
  "mineral-badge": "iron-tail",
  "glacier-badge": "hail",
  "rising-badge": "dragon-pulse",

  "stone-badge": "rock-tomb",
  "knuckle-badge": "bulk-up",
  "dynamo-badge": "shock-wave",
  "heat-badge": "overheat",
  "balance-badge": "facade",
  "feather-badge": "aerial-ace",
  "mind-badge": "calm-mind",
  "rain-badge": "water-pulse",

  "coal-badge": "stealth-rock",
  "forest-badge": "grass-knot",
  "relic-badge": "shadow-claw",
  "cobble-badge": "drain-punch",
  "fen-badge": "brine",
  "mine-badge": "flash-cannon",
  "icicle-badge": "avalanche",
  "beacon-badge": "charge-beam",

  "trio-badge": "work-up",
  "basic-badge": "retaliate",
  "insect-badge": "struggle-bug",
  "bolt-badge": "volt-switch",
  "quake-badge": "bulldoze",
  "jet-badge": "acrobatics",
  "freeze-badge": "icy-wind",
  "legend-badge": "dragon-tail",

  "bug-badge": "infestation",
  "cliff-badge": "rock-tomb",
  "rumble-badge": "brick-break",
  "plant-badge": "grass-knot",
  "voltage-badge": "thunderbolt",
  "fairy-badge": "dazzling-gleam",
  "psychic-badge": "calm-mind",
  "iceberg-badge": "ice-beam",

  "melemele-stamp": "low-sweep",
  "akala-stamp": "rock-slide",
  "ulaula-stamp": "dark-pulse",
  "poni-stamp": "earth-power",

  "galar-grass-badge": "magical-leaf",
  "galar-water-badge": "whirlpool",
  "galar-fire-badge": "will-o-wisp",
  "galar-fighting-badge": "revenge",
  "galar-fairy-badge": "draining-kiss",
  "galar-rock-badge": "rock-tomb",
  "galar-dark-badge": "snarl",
  "galar-dragon-badge": "breaking-swipe",

  "paldea-bug-badge": "pounce",
  "paldea-grass-badge": "trailblaze",
  "paldea-electric-badge": "volt-switch",
  "paldea-water-badge": "chilling-water",
  "paldea-normal-badge": "facade",
  "paldea-ghost-badge": "shadow-ball",
  "paldea-psychic-badge": "psychic",
  "paldea-ice-badge": "ice-spinner",
};
