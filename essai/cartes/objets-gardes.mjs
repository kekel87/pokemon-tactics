/** Les objets notés « Je garde » le 27 décembre et pas redessinés depuis : les seuls permis ici. */
export const GARDES = [
  "arbre-rond",
  "arbre-large",
  "arbre-petit",
  "sapin",
  "sapin-neige",
  "arbre-fleurs",
  "palmier",
  "arbre-baies",
  "bambou",
  "saule",
  "arbre-mort",
  "buisson",
  "buisson-baies",
  "rochers-tas",
  "rocher-mousse",
  "orgues",
  "stalagmites",
  "cristaux",
  "glace",
  "tente",
  "puits",
  "lampadaire",
  "banc",
  "statue",
  "faux-arbre",
];

if (import.meta.main) {
  process.stdout.write(`${GARDES.join(" ")}\n`);
}
