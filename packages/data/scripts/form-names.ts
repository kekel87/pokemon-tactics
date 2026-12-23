/**
 * Names of the alternate forms picked in the team builder (plan 314). A form listed here (or regional)
 * is written complete in `reference/pokemon.json`: names, learnset, gender, evolution. The others (item and
 * battle forms) show their species' name and borrow its data.
 *
 * Source: PokeAPI `pokemon-form` names, corrected against the games; Spanish completed from WikiDex.
 */

export interface FormNames {
  en: string;
  fr: string;
  es: string;
}

/** Region of a regional form, by the prefix of its Showdown `forme`. */
const REGIONS: Readonly<Record<string, FormNames>> = {
  Alola: { en: "Alolan", fr: "d'Alola", es: "de Alola" },
  Galar: { en: "Galarian", fr: "de Galar", es: "de Galar" },
  Hisui: { en: "Hisuian", fr: "de Hisui", es: "de Hisui" },
  Paldea: { en: "Paldean", fr: "de Paldea", es: "de Paldea" },
};

const FORM_NAMES: Readonly<Record<string, FormNames>> = {
  "tauros-paldea-combat": {
    en: "Paldean Tauros (Combat Breed)",
    fr: "Tauros de Paldea, Race Combative",
    es: "Tauros de Paldea, Variedad Combatiente",
  },
  "tauros-paldea-blaze": {
    en: "Paldean Tauros (Blaze Breed)",
    fr: "Tauros de Paldea, Race Flamboyante",
    es: "Tauros de Paldea, Variedad Ardiente",
  },
  "tauros-paldea-aqua": {
    en: "Paldean Tauros (Aqua Breed)",
    fr: "Tauros de Paldea, Race Aquatique",
    es: "Tauros de Paldea, Variedad Acuática",
  },
  "deoxys-attack": {
    en: "Attack Deoxys",
    fr: "Deoxys Forme Attaque",
    es: "Deoxys Forma Ataque",
  },
  "deoxys-defense": {
    en: "Defense Deoxys",
    fr: "Deoxys Forme Défense",
    es: "Deoxys Forma Defensa",
  },
  "deoxys-speed": {
    en: "Speed Deoxys",
    fr: "Deoxys Forme Vitesse",
    es: "Deoxys Forma Velocidad",
  },
  "wormadam-sandy": {
    en: "Sandy Wormadam",
    fr: "Cheniselle Cape Sable",
    es: "Wormadam Tronco Arena",
  },
  "wormadam-trash": {
    en: "Trash Wormadam",
    fr: "Cheniselle Cape Déchet",
    es: "Wormadam Tronco Basura",
  },
  "rotom-heat": { en: "Heat Rotom", fr: "Motisma Chaleur", es: "Rotom Calor" },
  "rotom-wash": { en: "Wash Rotom", fr: "Motisma Lavage", es: "Rotom Lavado" },
  "rotom-frost": { en: "Frost Rotom", fr: "Motisma Froid", es: "Rotom Frío" },
  "rotom-fan": { en: "Fan Rotom", fr: "Motisma Hélice", es: "Rotom Ventilador" },
  "rotom-mow": { en: "Mow Rotom", fr: "Motisma Tonte", es: "Rotom Corte" },
  "shaymin-sky": {
    en: "Sky Shaymin",
    fr: "Shaymin Forme Céleste",
    es: "Shaymin Forma Cielo",
  },
  "basculin-blue-striped": {
    en: "Blue-Striped Basculin",
    fr: "Bargantua Motif Bleu",
    es: "Basculin Raya Azul",
  },
  "basculin-white-striped": {
    en: "White-Striped Basculin",
    fr: "Bargantua Motif Blanc",
    es: "Basculin Raya Blanca",
  },
  "tornadus-therian": {
    en: "Therian Tornadus",
    fr: "Boréas Forme Totémique",
    es: "Tornadus Forma Tótem",
  },
  "thundurus-therian": {
    en: "Therian Thundurus",
    fr: "Fulguris Forme Totémique",
    es: "Thundurus Forma Tótem",
  },
  "landorus-therian": {
    en: "Therian Landorus",
    fr: "Démétéros Forme Totémique",
    es: "Landorus Forma Tótem",
  },
  "enamorus-therian": {
    en: "Therian Enamorus",
    fr: "Amovénus Forme Totémique",
    es: "Enamorus Forma Tótem",
  },
  "kyurem-black": { en: "Black Kyurem", fr: "Kyurem Noir", es: "Kyurem Negro" },
  "kyurem-white": { en: "White Kyurem", fr: "Kyurem Blanc", es: "Kyurem Blanco" },
  "floette-eternal": {
    en: "Eternal Floette",
    fr: "Floette Fleur Éternelle",
    es: "Floette Flor Eterna",
  },
  "meowstic-f": { en: "Female Meowstic", fr: "Mistigrix Femelle", es: "Meowstic Hembra" },
  "pumpkaboo-small": {
    en: "Small Pumpkaboo",
    fr: "Pitrouille Taille Mini",
    es: "Pumpkaboo Tamaño Pequeño",
  },
  "pumpkaboo-large": {
    en: "Large Pumpkaboo",
    fr: "Pitrouille Taille Maxi",
    es: "Pumpkaboo Tamaño Grande",
  },
  "pumpkaboo-super": {
    en: "Super Pumpkaboo",
    fr: "Pitrouille Taille Ultra",
    es: "Pumpkaboo Tamaño Extragrande",
  },
  "gourgeist-small": {
    en: "Small Gourgeist",
    fr: "Banshitrouye Taille Mini",
    es: "Gourgeist Tamaño Pequeño",
  },
  "gourgeist-large": {
    en: "Large Gourgeist",
    fr: "Banshitrouye Taille Maxi",
    es: "Gourgeist Tamaño Grande",
  },
  "gourgeist-super": {
    en: "Super Gourgeist",
    fr: "Banshitrouye Taille Ultra",
    es: "Gourgeist Tamaño Extragrande",
  },
  "zygarde-10": { en: "10% Zygarde", fr: "Zygarde Forme 10 %", es: "Zygarde Forma 10 %" },
  "hoopa-unbound": { en: "Hoopa Unbound", fr: "Hoopa Déchaîné", es: "Hoopa Desatado" },
  "oricorio-pom-pom": {
    en: "Pom-Pom Oricorio",
    fr: "Plumeline Style Pom-Pom",
    es: "Oricorio Estilo Animado",
  },
  "oricorio-pau": {
    en: "Pa'u Oricorio",
    fr: "Plumeline Style Hula",
    es: "Oricorio Estilo Plácido",
  },
  "oricorio-sensu": {
    en: "Sensu Oricorio",
    fr: "Plumeline Style Buyō",
    es: "Oricorio Estilo Refinado",
  },
  "lycanroc-midnight": {
    en: "Midnight Lycanroc",
    fr: "Lougaroc Forme Nocturne",
    es: "Lycanroc Forma Nocturna",
  },
  "lycanroc-dusk": {
    en: "Dusk Lycanroc",
    fr: "Lougaroc Forme Crépusculaire",
    es: "Lycanroc Forma Crepuscular",
  },
  "necrozma-dusk-mane": {
    en: "Dusk Mane Necrozma",
    fr: "Necrozma Crinière du Couchant",
    es: "Necrozma Melena Crepuscular",
  },
  "necrozma-dawn-wings": {
    en: "Dawn Wings Necrozma",
    fr: "Necrozma Ailes de l'Aurore",
    es: "Necrozma Alas del Alba",
  },
  "toxtricity-low-key": {
    en: "Low Key Toxtricity",
    fr: "Salarsen Forme Grave",
    es: "Toxtricity Forma Grave",
  },
  "indeedee-f": { en: "Female Indeedee", fr: "Wimessir Femelle", es: "Indeedee Hembra" },
  "urshifu-rapid-strike": {
    en: "Rapid Strike Urshifu",
    fr: "Shifours Style Mille Poings",
    es: "Urshifu Estilo Fluido",
  },
  "calyrex-ice": {
    en: "Ice Rider Calyrex",
    fr: "Sylveroy Cavalier du Froid",
    es: "Calyrex Jinete Glacial",
  },
  "calyrex-shadow": {
    en: "Shadow Rider Calyrex",
    fr: "Sylveroy Cavalier d'Effroi",
    es: "Calyrex Jinete Espectral",
  },
  "basculegion-f": {
    en: "Female Basculegion",
    fr: "Paragruel Femelle",
    es: "Basculegion Hembra",
  },
  "ursaluna-bloodmoon": {
    en: "Bloodmoon Ursaluna",
    fr: "Ursaking Lune Vermeille",
    es: "Ursaluna Luna Carmesí",
  },
  "oinkologne-f": {
    en: "Female Oinkologne",
    fr: "Fragroin Femelle",
    es: "Oinkologne Hembra",
  },
  "squawkabilly-blue": {
    en: "Blue Plumage Squawkabilly",
    fr: "Tapatoès Plumage Bleu",
    es: "Squawkabilly Plumaje Azul",
  },
  "squawkabilly-yellow": {
    en: "Yellow Plumage Squawkabilly",
    fr: "Tapatoès Plumage Jaune",
    es: "Squawkabilly Plumaje Amarillo",
  },
  "squawkabilly-white": {
    en: "White Plumage Squawkabilly",
    fr: "Tapatoès Plumage Blanc",
    es: "Squawkabilly Plumaje Blanco",
  },
  "gimmighoul-roaming": {
    en: "Roaming Gimmighoul",
    fr: "Mordudor Forme Marche",
    es: "Gimmighoul Forma Andante",
  },
};

/** The names of a form chosen in the team builder, `undefined` for an item, battle or cosmetic form. */
export function resolveFormNames(
  formId: string,
  forme: string,
  speciesNames: FormNames,
): FormNames | undefined {
  const names = FORM_NAMES[formId];
  if (names) {
    return names;
  }
  // Exactly the region: not Darumacho de Galar's Zen Mode (battle form) nor Pikachu's Alola cap.
  const region = REGIONS[forme];
  if (!region || formId === "pikachu-alola") {
    return undefined;
  }
  return {
    en: `${region.en} ${speciesNames.en}`,
    fr: `${speciesNames.fr} ${region.fr}`,
    es: `${speciesNames.es} ${region.es}`,
  };
}
