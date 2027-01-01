import type { LocalizedText } from "@pokemon-tactic/core";

export interface MapEntry {
  id: string;
  url: string;
  displayName: LocalizedText;
  description: LocalizedText;
  size: string;
  /** Étiquettes de terrain, traduites comme `displayName`/`description` : elles s'affichent
   *  telles quelles sous le nom de la carte, donc un `string[]` français fuitait en anglais. */
  tags: LocalizedText[];
}

/** Les cartes du choix de terrain et du tirage aléatoire du mode Combat. */
export const MAPS_REGISTRY: MapEntry[] = [
  {
    id: "simple-arena",
    url: "assets/maps/arene-simple.json",
    displayName: { fr: "Arène Simple", en: "Simple Arena", es: "Arena Sencilla" },
    description: {
      fr: "Terrain plat, idéal pour découvrir les mécaniques.",
      en: "Flat terrain, ideal for learning the mechanics.",
      es: "Terreno llano, ideal para descubrir las mecánicas.",
    },
    size: "18×14",
    tags: [],
  },
  {
    id: "forest",
    url: "assets/maps/foret-dense.json",
    displayName: { fr: "Forêt Dense", en: "Dense Forest", es: "Bosque Denso" },
    description: {
      fr: "Hautes herbes omniprésentes, clairières stratégiques, barrières d'arbres.",
      en: "Tall grass everywhere, strategic clearings, tree barriers.",
      es: "Hierba alta por todas partes, claros estratégicos, barreras de árboles.",
    },
    size: "20×18",
    tags: [
      { fr: "herbe haute", en: "tall grass", es: "hierba alta" },
      { fr: "dénivelé", en: "elevation", es: "desnivel" },
    ],
  },
  {
    id: "cramped-cave",
    url: "assets/maps/grotte-exigue.json",
    displayName: { fr: "Grotte Exiguë", en: "Cramped Cave", es: "Cueva Angosta" },
    description: {
      fr: "Des couloirs entre les rochers à cristaux, autour d'un bassin profond. Embuscades garanties.",
      en: "Corridors between crystal rocks, around a deep pool. Ambushes guaranteed.",
      es: "Pasillos entre rocas con cristales, alrededor de un estanque profundo. Emboscadas aseguradas.",
    },
    size: "18×18",
    tags: [
      { fr: "couloirs", en: "corridors", es: "pasillos" },
      { fr: "dénivelé", en: "elevation", es: "desnivel" },
    ],
  },
  {
    id: "volcano",
    url: "assets/maps/volcan-actif.json",
    displayName: { fr: "Volcan Actif", en: "Active Volcano", es: "Volcán Activo" },
    description: {
      fr: "La bouche d'un volcan : un lac de lave au milieu, deux failles, et deux ponts pour passer.",
      en: "The mouth of a volcano: a lava lake in the middle, two rifts, and two bridges to cross.",
      es: "La boca de un volcán: un lago de lava en el centro, dos grietas y dos puentes para cruzar.",
    },
    size: "20×20",
    tags: [
      { fr: "lave", en: "lava", es: "lava" },
      { fr: "magma", en: "magma", es: "magma" },
      { fr: "dénivelé", en: "elevation", es: "desnivel" },
    ],
  },
  {
    id: "swamp",
    url: "assets/maps/tourbiere.json",
    displayName: { fr: "Tourbière", en: "Swamp", es: "Turbera" },
    description: {
      fr: "Un ponton sûr mais à découvert, des îlots d'herbe, et une vase qui empoisonne.",
      en: "A safe but exposed boardwalk, grassy islets, and mud that poisons.",
      es: "Una pasarela segura pero expuesta, islotes de hierba y un lodo que envenena.",
    },
    size: "20×18",
    tags: [
      { fr: "poison", en: "poison", es: "veneno" },
      { fr: "eau", en: "water", es: "agua" },
      { fr: "herbe haute", en: "tall grass", es: "hierba alta" },
    ],
  },
  {
    id: "desert",
    url: "assets/maps/dunes-ruines.json",
    displayName: { fr: "Dunes et Ruines", en: "Dunes and Ruins", es: "Dunas y Ruinas" },
    description: {
      fr: "Dunes aux quatre coins, ruines centrales avec piliers bloquant la vue.",
      en: "Dunes in each corner, central ruins with line-of-sight pillars.",
      es: "Dunas en cada esquina, ruinas centrales con pilares que tapan la vista.",
    },
    size: "20×20",
    tags: [
      { fr: "dénivelé", en: "elevation", es: "desnivel" },
      { fr: "sable", en: "sand", es: "arena" },
    ],
  },
  {
    id: "naval-arena",
    url: "assets/maps/archipel-pontons.json",
    displayName: {
      fr: "Archipel des Pontons",
      en: "Pontoon Archipelago",
      es: "Archipiélago de los Pontones",
    },
    description: {
      fr: "Des pontons au-dessus de l'eau profonde, reliés par des passerelles. Chaque chute = KO.",
      en: "Piers above deep water, linked by walkways. Every fall = KO.",
      es: "Muelles sobre agua profunda, unidos por pasarelas. Cada caída = K.O.",
    },
    size: "24×20",
    tags: [
      { fr: "eau profonde", en: "deep water", es: "agua profunda" },
      { fr: "chutes", en: "falls", es: "caídas" },
    ],
  },
  {
    id: "toundra",
    url: "assets/maps/toundra.json",
    displayName: { fr: "Toundra", en: "Tundra", es: "Tundra" },
    description: {
      fr: "Plaine enneigée ouverte. Plaques de glace glissantes, rochers dispersés.",
      en: "Open snowy plain. Slippery ice patches, scattered rocks.",
      es: "Llanura nevada abierta. Placas de hielo resbaladizas, rocas dispersas.",
    },
    size: "24×16",
    tags: [
      { fr: "neige", en: "snow", es: "nieve" },
      { fr: "glace", en: "ice", es: "hielo" },
    ],
  },
  {
    id: "le-mur",
    url: "assets/maps/le-mur.json",
    displayName: { fr: "Le Mur", en: "The Wall", es: "El Muro" },
    description: {
      fr: "Un rempart de glace barre la carte, avec des marches aux deux bouts. En haut on glisse, et du milieu du mur la chute est mortelle.",
      en: "An ice rampart bars the map, with steps at both ends. Up there you slide, and from the middle of the wall the fall is lethal.",
      es: "Una muralla de hielo cierra el mapa, con escalones en ambos extremos. Arriba se resbala, y desde el centro del muro la caída es mortal.",
    },
    size: "18×18",
    tags: [
      { fr: "glace", en: "ice", es: "hielo" },
      { fr: "dénivelé", en: "elevation", es: "desnivel" },
      { fr: "chute", en: "fall", es: "caída" },
    ],
  },
];

/** Toutes les cartes du jeu, y compris celles que seule l'Aventure joue (plan 335). */
export const ALL_MAPS: readonly MapEntry[] = [
  ...MAPS_REGISTRY,
  {
    id: "route",
    url: "assets/maps/route-de-campagne.json",
    displayName: { fr: "Route", en: "Route", es: "Ruta" },
    description: {
      fr: "Un chemin de terre entre les hautes herbes, une mare et un rebord à sauter.",
      en: "A dirt path between tall grass, a pond and a ledge to jump down.",
      es: "Un camino de tierra entre hierba alta, una charca y un desnivel para saltar.",
    },
    size: "15×16",
    tags: [
      { fr: "herbe haute", en: "tall grass", es: "hierba alta" },
      { fr: "dénivelé", en: "elevation", es: "desnivel" },
    ],
  },
  {
    id: "gym",
    url: "assets/maps/arene-officielle.json",
    displayName: { fr: "Arène de champion", en: "Pokémon Gym", es: "Gimnasio Pokémon" },
    description: {
      fr: "Un terrain officiel tracé au sol, entre deux estrades et deux gradins pleins.",
      en: "An official court marked on the floor, between two platforms and two full stands.",
      es: "Una pista oficial marcada en el suelo, entre dos tarimas y dos gradas llenas.",
    },
    size: "14×16",
    tags: [
      { fr: "dénivelé", en: "elevation", es: "desnivel" },
      { fr: "symétrique", en: "symmetrical", es: "simétrico" },
      { fr: "gradins", en: "stands", es: "gradas" },
    ],
  },
  {
    id: "building",
    url: "assets/maps/grand-hall.json",
    displayName: {
      fr: "Intérieur de bâtiment",
      en: "Building Interior",
      es: "Interior de edificio",
    },
    description: {
      fr: "Une salle au long tapis, avec une mezzanine, des piliers et des caisses.",
      en: "A hall with a long carpet, a mezzanine, pillars and crates.",
      es: "Una sala con una larga alfombra, un altillo, pilares y cajas.",
    },
    size: "14×14",
    tags: [
      { fr: "abris", en: "cover", es: "coberturas" },
      { fr: "dénivelé", en: "elevation", es: "desnivel" },
    ],
  },
  {
    id: "town",
    url: "assets/maps/place-de-ville.json",
    displayName: { fr: "Place de ville", en: "Town Square", es: "Plaza de la ciudad" },
    description: {
      fr: "Une place pavée autour d'une fontaine, une terrasse et un jardin fleuri.",
      en: "A paved square around a fountain, with a terrace and a flower garden.",
      es: "Una plaza empedrada alrededor de una fuente, con una terraza y un jardín florido.",
    },
    size: "16×14",
    tags: [
      { fr: "fontaine", en: "fountain", es: "fuente" },
      { fr: "dénivelé", en: "elevation", es: "desnivel" },
    ],
  },
  {
    id: "bois-aux-chenes",
    url: "assets/maps/bois-aux-chenes.json",
    displayName: { fr: "Bois aux Chênes", en: "Ilex Forest", es: "Encinar" },
    description: {
      fr: "Un long bois en lacet, resserré par deux troncs couchés, devant un vieux sanctuaire.",
      en: "A long winding wood, narrowed by two fallen trunks, before an old shrine.",
      es: "Un largo bosque sinuoso, estrechado por dos troncos caídos, ante un viejo santuario.",
    },
    size: "28×15",
    tags: [
      { fr: "herbe haute", en: "tall grass", es: "hierba alta" },
      { fr: "dénivelé", en: "elevation", es: "desnivel" },
    ],
  },
  {
    id: "rue-ecorcia",
    url: "assets/maps/rue-ecorcia.json",
    displayName: { fr: "Rue d'Écorcia", en: "Azalea Street", es: "Calle de Azalea" },
    description: {
      fr: "Une rue de village : la place du puits au milieu, les jardins pour contourner.",
      en: "A village street: the well square in the middle, gardens to go around.",
      es: "Una calle de pueblo: la plaza del pozo en el centro y jardines para rodearla.",
    },
    size: "20×12",
    tags: [
      { fr: "abris", en: "cover", es: "coberturas" },
      { fr: "dénivelé", en: "elevation", es: "desnivel" },
    ],
  },
  {
    id: "port-poivressel",
    url: "assets/maps/port-poivressel.json",
    displayName: { fr: "Port de Poivressel", en: "Slateport Harbor", es: "Puerto de Portual" },
    description: {
      fr: "Le marché d'un côté, le débarcadère de l'autre, trois jetées entre les deux.",
      en: "The market on one side, the landing on the other, three piers in between.",
      es: "El mercado a un lado, el embarcadero al otro y tres muelles entre ambos.",
    },
    size: "22×16",
    tags: [
      { fr: "eau", en: "water", es: "agua" },
      { fr: "abris", en: "cover", es: "coberturas" },
    ],
  },
  {
    id: "plage-hano-hano",
    url: "assets/maps/plage-hano-hano.json",
    displayName: { fr: "Plage Hano-Hano", en: "Hano Beach", es: "Playa de Hanohano" },
    description: {
      fr: "Une baie en croissant sous le grand hôtel, une dune à palmiers et un ponton.",
      en: "A crescent bay below the grand hotel, a palm dune and a pier.",
      es: "Una bahía en media luna bajo el gran hotel, una duna con palmeras y un muelle.",
    },
    size: "28×17",
    tags: [
      { fr: "sable", en: "sand", es: "arena" },
      { fr: "eau profonde", en: "deep water", es: "agua profunda" },
    ],
  },
  {
    id: "lac-savoir",
    url: "assets/maps/lac-savoir.json",
    displayName: { fr: "Lac Savoir", en: "Lake Acuity", es: "Lago Agudeza" },
    description: {
      fr: "Un îlot au milieu d'un lac glacé : deux bras de glace glissants, ou des plaques qui flottent.",
      en: "An islet in a frozen lake: two slippery arms of ice, or drifting floes.",
      es: "Un islote en un lago helado: dos brazos de hielo resbaladizos o placas que flotan.",
    },
    size: "22×21",
    tags: [
      { fr: "glace", en: "ice", es: "hielo" },
      { fr: "eau profonde", en: "deep water", es: "agua profunda" },
    ],
  },
  {
    id: "grotte-miroitante",
    url: "assets/maps/grotte-miroitante.json",
    displayName: { fr: "Grotte Miroitante", en: "Reflection Cave", es: "Cueva Reflejos" },
    description: {
      fr: "Un long boyau de pierre où des miroirs de cristal barrent la vue.",
      en: "A long stone gallery where crystal mirrors block the view.",
      es: "Una larga galería de piedra donde espejos de cristal tapan la vista.",
    },
    size: "30×13",
    tags: [
      { fr: "glace", en: "ice", es: "hielo" },
      { fr: "dénivelé", en: "elevation", es: "desnivel" },
    ],
  },
  {
    id: "arene-roche",
    url: "assets/maps/arene-roche.json",
    displayName: { fr: "Arène Roche", en: "Rock Gym", es: "Gimnasio Roca" },
    description: {
      fr: "Un creux de terre battue entre deux gradins de roche.",
      en: "A dirt hollow between two tiers of rock.",
      es: "Una hondonada de tierra entre dos gradas de roca.",
    },
    size: "14×16",
    tags: [{ fr: "dénivelé", en: "elevation", es: "desnivel" }],
  },
  {
    id: "arene-eau",
    url: "assets/maps/arene-eau.json",
    displayName: { fr: "Arène Eau", en: "Water Gym", es: "Gimnasio Agua" },
    description: {
      fr: "Une piscine, une passerelle étroite et des plots pour la traverser.",
      en: "A pool, a narrow walkway and blocks to cross it.",
      es: "Una piscina, una pasarela estrecha y bloques para cruzarla.",
    },
    size: "14×16",
    tags: [{ fr: "eau", en: "water", es: "agua" }],
  },
  {
    id: "arene-electrik",
    url: "assets/maps/arene-electrik.json",
    displayName: { fr: "Arène Électrik", en: "Electric Gym", es: "Gimnasio Eléctrico" },
    description: {
      fr: "Deux barrières électriques décalées, et des brèches d'une seule case.",
      en: "Two staggered electric barriers, with gaps a single tile wide.",
      es: "Dos barreras eléctricas desplazadas, con huecos de una sola casilla.",
    },
    size: "14×16",
    tags: [{ fr: "abris", en: "cover", es: "coberturas" }],
  },
  {
    id: "arene-glace",
    url: "assets/maps/arene-glace.json",
    displayName: { fr: "Arène Glace", en: "Ice Gym", es: "Gimnasio Hielo" },
    description: {
      fr: "Une patinoire où un coup qui repousse fait glisser, et des allées sûres tout autour.",
      en: "An ice rink where a knockback sends you sliding, with safe alleys all around.",
      es: "Una pista de hielo donde un empujón hace resbalar, con pasillos seguros alrededor.",
    },
    size: "14×16",
    tags: [
      { fr: "glace", en: "ice", es: "hielo" },
      { fr: "abris", en: "cover", es: "coberturas" },
    ],
  },
  {
    id: "arene-combat",
    url: "assets/maps/arene-combat.json",
    displayName: { fr: "Arène Combat", en: "Fighting Gym", es: "Gimnasio Lucha" },
    description: {
      fr: "Un dojo autour d'une estrade de tatamis, des sacs de frappe pour s'abriter.",
      en: "A dojo around a raised tatami stage, with punching bags for cover.",
      es: "Un dojo en torno a una tarima de tatamis, con sacos de boxeo para cubrirse.",
    },
    size: "14×16",
    tags: [
      { fr: "dénivelé", en: "elevation", es: "desnivel" },
      { fr: "abris", en: "cover", es: "coberturas" },
    ],
  },
  {
    id: "arene-plante",
    url: "assets/maps/arene-plante.json",
    displayName: { fr: "Arène Plante", en: "Grass Gym", es: "Gimnasio Planta" },
    description: {
      fr: "Une serre, un vieil arbre au milieu et des massifs d'herbes hautes.",
      en: "A greenhouse, an old tree in the middle and beds of tall grass.",
      es: "Un invernadero, un viejo árbol en el centro y parterres de hierba alta.",
    },
    size: "14×16",
    tags: [
      { fr: "herbes hautes", en: "tall grass", es: "hierba alta" },
      { fr: "dénivelé", en: "elevation", es: "desnivel" },
    ],
  },
  {
    id: "arene-psy",
    url: "assets/maps/arene-psy.json",
    displayName: { fr: "Arène Psy", en: "Psychic Gym", es: "Gimnasio Psíquico" },
    description: {
      fr: "Des paravents autour d'un halo, et on ne sait pas qui attend derrière.",
      en: "Folding screens around a halo, and no telling who waits behind.",
      es: "Biombos alrededor de un halo, sin saber quién espera detrás.",
    },
    size: "14×16",
    tags: [{ fr: "abris", en: "cover", es: "coberturas" }],
  },
  {
    id: "arene-insecte",
    url: "assets/maps/arene-insecte.json",
    displayName: { fr: "Arène Insecte", en: "Bug Gym", es: "Gimnasio Bicho" },
    description: {
      fr: "Un sous-bois couvert : souches, troncs creux et passages d'une seule case.",
      en: "A covered undergrowth: stumps, hollow logs and single-tile gaps.",
      es: "Un sotobosque cubierto: tocones, troncos huecos y pasos de una sola casilla.",
    },
    size: "14×16",
    tags: [{ fr: "abris", en: "cover", es: "coberturas" }],
  },
  {
    id: "arene-vol",
    url: "assets/maps/arene-vol.json",
    displayName: { fr: "Arène Vol", en: "Flying Gym", es: "Gimnasio Volador" },
    description: {
      fr: "Deux grands perchoirs reliés par une passerelle : celui qui tient le haut voit tout.",
      en: "Two tall perches joined by a walkway: whoever holds the top sees it all.",
      es: "Dos grandes perchas unidas por una pasarela: quien domina lo alto lo ve todo.",
    },
    size: "14×16",
    tags: [{ fr: "dénivelé", en: "elevation", es: "desnivel" }],
  },
  {
    id: "arene-feu",
    url: "assets/maps/arene-feu.json",
    displayName: { fr: "Arène Feu", en: "Fire Gym", es: "Gimnasio Fuego" },
    description: {
      fr: "Une forge entre deux cuves de magma : la chaussée du milieu est courte mais risquée.",
      en: "A forge between two magma vats: the middle causeway is short but risky.",
      es: "Una forja entre dos cubas de magma: la calzada central es corta pero arriesgada.",
    },
    size: "14×16",
    tags: [
      { fr: "magma", en: "magma", es: "magma" },
      { fr: "abris", en: "cover", es: "coberturas" },
    ],
  },
  {
    id: "arene-spectre",
    url: "assets/maps/arene-spectre.json",
    displayName: { fr: "Arène Spectre", en: "Ghost Gym", es: "Gimnasio Fantasma" },
    description: {
      fr: "Une vieille salle coupée par des rideaux que seuls les Spectres traversent.",
      en: "An old hall split by curtains that only Ghosts pass through.",
      es: "Una vieja sala dividida por cortinas que solo los Fantasma atraviesan.",
    },
    size: "14×16",
    tags: [{ fr: "abris", en: "cover", es: "coberturas" }],
  },
  {
    id: "arene-dragon",
    url: "assets/maps/arene-dragon.json",
    displayName: { fr: "Arène Dragon", en: "Dragon Gym", es: "Gimnasio Dragón" },
    description: {
      fr: "Un sanctuaire, son escalier qui s'enroule autour du sommet et ses deux bassins.",
      en: "A shrine, its stairs winding around the summit and its two pools.",
      es: "Un santuario, su escalera enroscada en torno a la cima y sus dos estanques.",
    },
    size: "14×16",
    tags: [
      { fr: "dénivelé", en: "elevation", es: "desnivel" },
      { fr: "eau", en: "water", es: "agua" },
    ],
  },
  {
    id: "arene-acier",
    url: "assets/maps/arene-acier.json",
    displayName: { fr: "Arène Acier", en: "Steel Gym", es: "Gimnasio Acero" },
    description: {
      fr: "Un atelier coupé par une fosse : on y saute de partout, on en remonte par quatre rampes.",
      en: "A workshop split by a pit: jump in anywhere, climb out by four ramps.",
      es: "Un taller partido por un foso: se salta desde cualquier lado y se sale por cuatro rampas.",
    },
    size: "14×16",
    tags: [
      { fr: "dénivelé", en: "elevation", es: "desnivel" },
      { fr: "abris", en: "cover", es: "coberturas" },
    ],
  },
  {
    id: "repaire-rocket",
    url: "assets/maps/repaire-rocket.json",
    displayName: { fr: "Repaire Rocket", en: "Rocket Hideout", es: "Guarida Rocket" },
    description: {
      fr: "Un sous-sol blindé, des machines contre les murs et des caisses pour s'abriter.",
      en: "An armored basement, machines along the walls and crates for cover.",
      es: "Un sótano blindado, máquinas contra las paredes y cajas para cubrirse.",
    },
    size: "12×12",
    tags: [{ fr: "abris", en: "cover", es: "coberturas" }],
  },
  {
    id: "centre-pokemon",
    url: "assets/maps/centre-pokemon.json",
    displayName: { fr: "Centre Pokémon", en: "Pokémon Center", es: "Centro Pokémon" },
    description: {
      fr: "La grande salle à découvert, le comptoir à l'étroit, le salon un peu plus haut.",
      en: "The open hall, the narrow counter, the lounge slightly higher.",
      es: "La gran sala abierta, el mostrador estrecho y el salón algo más alto.",
    },
    size: "13×15",
    tags: [
      { fr: "abris", en: "cover", es: "coberturas" },
      { fr: "dénivelé", en: "elevation", es: "desnivel" },
    ],
  },
];
