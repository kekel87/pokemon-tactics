export type DescriptionOverride = { readonly en: string; readonly fr: string; readonly es: string };

/**
 * Descriptions written for the game when our mechanic deliberately departs from both PokeAPI and
 * Champions — usually a grid adaptation of "adjacent". Applied last, after the Champions overrides, to
 * the short AND long description in every language (plan 223).
 */
export const ABILITY_DESCRIPTION_OVERRIDES: Readonly<Record<string, DescriptionOverride>> = {
  // Champions rolls 50% for adjacent allies; on a grid we keep a radius of 2 tiles.
  healer: {
    en: "At the end of each turn, 50% chance to cure the major status of each ally within 2 tiles.",
    fr: "En fin de tour, 50 % de chances de soigner le statut majeur de chaque allié à 2 cases ou moins.",
    es: "Al final de cada turno, 50 % de probabilidad de curar el problema de estado de cada aliado a 2 casillas o menos.",
  },
  // PokeAPI leaves out what the recent games added, or has it in French only (plan 340).
  "keen-eye": {
    en: "The Pokémon ignores its target's evasion boosts, and other Pokémon can't lower its accuracy.",
    fr: "Le Pokémon ignore l'Esquive de sa cible, et les autres Pokémon ne peuvent pas baisser sa Précision.",
    es: "El Pokémon ignora la Evasión de su objetivo y los demás Pokémon no pueden bajar su Precisión.",
  },
  illuminate: {
    en: "The Pokémon ignores its target's evasion boosts, and other Pokémon can't lower its accuracy.",
    fr: "Le Pokémon ignore l'Esquive de sa cible, et les autres Pokémon ne peuvent pas baisser sa Précision.",
    es: "El Pokémon ignora la Evasión de su objetivo y los demás Pokémon no pueden bajar su Precisión.",
  },
  oblivious: {
    en: "The Pokémon can't be infatuated, taunted or intimidated.",
    fr: "Le Pokémon est immunisé contre l'attraction, la provocation et l'intimidation.",
    es: "El Pokémon es inmune al enamoramiento, a Mofa y a Intimidación.",
  },
  reckless: {
    en: "Moves with recoil or crash damage deal 1.2× damage.",
    fr: "Les capacités qui blessent leur lanceur par contrecoup ou quand elles ratent infligent 1,2 fois plus de dégâts.",
    es: "Los movimientos que dañan a quien los usa por retroceso o al fallar infligen 1,2 veces más daño.",
  },
  rattled: {
    en: "Raises Speed by one stage when hit by a Dark-, Ghost- or Bug-type move, or when intimidated.",
    fr: "Augmente la Vitesse d'un cran quand le Pokémon est touché par une capacité Ténèbres, Spectre ou Insecte, ou quand il est intimidé.",
    es: "Sube un nivel la Velocidad cuando recibe un movimiento de tipo Siniestro, Fantasma o Bicho, o cuando sufre Intimidación.",
  },
  overcoat: {
    en: "The Pokémon is immune to powder moves and to sandstorm damage.",
    fr: "Le Pokémon est immunisé contre les capacités à base de poudre et les dégâts de la tempête de sable.",
    es: "El Pokémon es inmune a los movimientos de polvo y al daño de la tormenta de arena.",
  },
  // The talents of Pokémon Champions: PokeAPI has their text in English only. The French one is the game's.
  dragonize: {
    en: "The Pokémon's Normal-type moves become Dragon-type moves and their power is boosted by 20%.",
    fr: "Les capacités de type Normal du Pokémon prennent le type Dragon et leur puissance est multipliée par 1,2.",
    es: "Los movimientos de tipo Normal del Pokémon pasan a ser de tipo Dragón y su potencia aumenta un 20 %.",
  },
  "aura-guard": {
    en: "The Pokémon takes half damage from moves that make contact.",
    fr: "Les dégâts des capacités à contact subis par le Pokémon sont réduits de moitié.",
    es: "Reduce a la mitad el daño que el Pokémon recibe de los movimientos de contacto.",
  },
  "spicy-spray": {
    en: "When the Pokémon takes damage from a move, it burns the attacker.",
    fr: "Quand le Pokémon subit des dégâts d'une capacité, il brûle l'adversaire.",
    es: "Cuando el Pokémon recibe daño de un movimiento, quema al atacante.",
  },
  "piercing-drill": {
    en: "The Pokémon's contact moves hit even targets that are protecting themselves, for a quarter of the damage.",
    fr: "Les capacités à contact du Pokémon ignorent les effets de protection des adversaires et leur infligent alors 1/4 des dégâts.",
    es: "Los movimientos de contacto del Pokémon alcanzan incluso a los objetivos que se protegen, pero con 1/4 del daño.",
  },
  "unseen-fist": {
    en: "The Pokémon's contact moves hit even targets that are protecting themselves, for a quarter of the damage.",
    fr: "Les capacités à contact du Pokémon ignorent les effets de protection des adversaires et leur infligent alors 1/4 des dégâts.",
    es: "Los movimientos de contacto del Pokémon alcanzan incluso a los objetivos que se protegen, pero con 1/4 del daño.",
  },
  "mega-sol": {
    en: "The Pokémon can use its moves as if the weather were harsh sunlight.",
    fr: "Le Pokémon peut utiliser ses capacités comme si le soleil brillait, même si ce n'est pas le cas.",
    es: "El Pokémon puede usar sus movimientos como si hiciera sol, aunque no sea así.",
  },
  eelevate: {
    en: "The Pokémon floats: it is immune to Ground-type moves, Spikes, Toxic Spikes and Sticky Web. When it knocks out a target with an attack, its highest stat is boosted by 1 stage.",
    fr: "Le Pokémon flotte au-dessus du sol, ce qui l'immunise contre les capacités de type Sol, Picots, Pics Toxik et Toile Gluante. Quand il met un adversaire K.O. avec une attaque, sa stat la plus élevée augmente de 1 cran.",
    es: "El Pokémon flota: es inmune a los movimientos de tipo Tierra, Púas, Púas Tóxicas y Red Viscosa. Si debilita a un objetivo con un ataque, su característica más alta sube 1 nivel.",
  },
  // Nobody enters a battle under way: Mega Evolving is its entry.
  trace: {
    en: "When the Pokémon enters the battle or Mega Evolves, it copies an opponent's Ability.",
    fr: "Quand le Pokémon entre au combat ou méga-évolue, il calque le talent d'un ennemi pour remplacer le sien.",
    es: "Cuando el Pokémon entra en combate o megaevoluciona, copia la habilidad de un rival.",
  },
  "special-order": {
    en: "When the Pokémon enters the battle or Mega Evolves, its Sp. Atk is boosted by 1 stage.",
    fr: "Quand le Pokémon entre au combat ou méga-évolue, son Attaque Spéciale augmente de 1 cran.",
    es: "Cuando el Pokémon entra en combate o megaevoluciona, su Ataque Especial sube 1 nivel.",
  },
  // The boost has been 1.2 since the 7th generation, and PokeAPI still says 1.3.
  aerilate: {
    en: "The Pokémon's Normal-type moves become Flying-type moves and their power is boosted by 20%.",
    fr: "Les capacités de type Normal deviennent de type Vol. Leur puissance augmente légèrement.",
    es: "Convierte los movimientos de tipo Normal en tipo Volador y aumenta ligeramente su potencia.",
  },
  // PokeAPI still gives the 6th generation's half power, and nothing says that a zone hits once.
  "parental-bond": {
    en: "Damaging moves aimed at a single target strike a second time, for a quarter of the damage.",
    fr: "Les capacités offensives qui ne visent qu'une cible frappent une seconde fois, avec un quart des dégâts.",
    es: "Los movimientos de daño que apuntan a un solo objetivo golpean una segunda vez, con un cuarto del daño.",
  },
  // Permanent positional aura (Chebyshev r1), restored when the enemy leaves or the holder faints.
  intimidate: {
    en: "Adjacent enemies have their Attack lowered by one stage while they stay next to the holder; it comes back as soon as they move away or the holder faints.",
    fr: "Les ennemis adjacents ont leur Attaque baissée d'un cran tant qu'ils restent à côté du porteur ; elle remonte dès qu'ils s'éloignent ou qu'il est K.O.",
    es: "Los enemigos adyacentes ven su Ataque reducido un nivel mientras sigan junto al portador; lo recuperan en cuanto se alejan o el portador se debilita.",
  },
  "magnet-pull": {
    en: "Adjacent Steel-type enemies cannot move while the holder stays next to them, but they can still attack.",
    fr: "Les ennemis de type Acier adjacents ne peuvent plus se déplacer tant que le porteur reste à côté d'eux, mais peuvent toujours attaquer.",
    es: "Los enemigos de tipo Acero adyacentes no pueden desplazarse mientras el portador siga junto a ellos, aunque aún pueden atacar.",
  },
  "arena-trap": {
    en: "Adjacent grounded enemies cannot move. Ghost types, Pokémon that fly or levitate, and those with Run Away escape it.",
    fr: "Les ennemis adjacents au sol ne peuvent plus se déplacer. Les Pokémon Spectre, ceux qui volent ou lévitent et ceux au talent Fuite y échappent.",
    es: "Los enemigos adyacentes que están en el suelo no pueden desplazarse. Los Pokémon de tipo Fantasma, los que vuelan o levitan y los que tienen Fuga se libran.",
  },
  // No switching (plan 256): same adjacency lock as Arena Trap, airborne mons included.
  "shadow-tag": {
    en: "Adjacent enemies cannot move, even if they fly or levitate. Ghost types and other Shadow Tag Pokémon escape it.",
    fr: "Les ennemis adjacents ne peuvent plus se déplacer, même s'ils volent ou lévitent. Les Pokémon Spectre et ceux au talent Marque Ombre y échappent.",
    es: "Los enemigos adyacentes no pueden desplazarse, aunque vuelen o leviten. Los Pokémon de tipo Fantasma y los que tienen Sombra Trampa se libran.",
  },
  // No switching (plan 256): the grid's forced switch-outs are knockback, phazing and Red Card.
  "suction-cups": {
    en: "Enemy moves and items cannot move the holder: it resists knockback, being sent back to its starting zone, and Red Card.",
    fr: "Les capacités et objets ennemis ne peuvent pas déplacer le porteur : il résiste aux reculs, au renvoi vers sa zone de départ et au Carton Rouge.",
    es: "Los movimientos y objetos enemigos no pueden desplazar al portador: resiste los empujones, el envío a su zona de inicio y la Tarjeta Roja.",
  },
  // No switching: reinterpreted as a small heal on the holder's own turns (plan 136).
  regenerator: {
    en: "At the end of each of its turns, the holder restores 1/16 of its max HP.",
    fr: "À la fin de chacun de ses tours, le porteur récupère 1/16 de ses PV max.",
    es: "Al final de cada uno de sus turnos, el portador recupera 1/16 de sus PS máximos.",
  },
  // Relational, not field-wide: only when the holder is among the explosion's targets.
  damp: {
    en: "Self-Destruct, Explosion and Misty Explosion fail if the holder is among their targets. The holder also takes no Aftermath recoil.",
    fr: "Destruction, Explosion et Explo-Brume échouent si le porteur fait partie de leurs cibles. Le porteur ne subit pas non plus le contrecoup de Boom Final.",
    es: "Autodestrucción, Explosión y Bruma Explosiva fallan si el portador está entre sus objetivos. Además, el portador no sufre el daño de Detonación.",
  },
  // No PP: the surcharge is billed in CT (+50 per Pressure target, offensive moves only).
  pressure: {
    en: "Every damaging move that targets the holder costs its user 50 more CT.",
    fr: "Chaque capacité offensive qui vise le porteur coûte 50 CT de plus à son lanceur.",
    es: "Cada movimiento ofensivo que apunta al portador le cuesta 50 CT más a su usuario.",
  },
  "friend-guard": {
    en: "Allies within 2 tiles of the holder take 25% less damage.",
    fr: "Les alliés à 2 cases ou moins du porteur subissent 25 % de dégâts en moins.",
    es: "Los aliados a 2 casillas o menos del portador reciben un 25 % menos de daño.",
  },
  "neutralizing-gas": {
    en: "Neutralizes the ability of every other Pokémon, ally or enemy, within 2 tiles of the holder.",
    fr: "Neutralise le talent de tous les autres Pokémon, alliés comme ennemis, à 2 cases ou moins du porteur.",
    es: "Anula la habilidad de todos los demás Pokémon, aliados o enemigos, a 2 casillas o menos del portador.",
  },
  // Only engine use: exemption from Arena Trap (BattleEngine.isArenaTrapped).
  "run-away": {
    en: "Immune to Arena Trap. No other effect in this game.",
    fr: "Immunise contre Piège Sable. Sans autre effet dans ce jeu.",
    es: "Inmune a Trampa Arena. Sin otro efecto en este juego.",
  },
  pickup: {
    en: "If it ends its turn without an item, the holder picks up the one an adjacent Pokémon has just used.",
    fr: "S'il finit son tour sans objet, le porteur ramasse celui qu'un Pokémon adjacent vient d'utiliser.",
    es: "Si termina su turno sin objeto, el portador recoge el que acaba de usar un Pokémon adyacente.",
  },
  // No priority on the grid (plan 256): the boost becomes a cheaper turn.
  prankster: {
    en: "The holder's status moves cost 25% less CT. They have no effect on Dark-type enemies.",
    fr: "Les capacités de statut du porteur coûtent 25 % de CT en moins. Elles sont sans effet sur les ennemis de type Ténèbres.",
    es: "Los movimientos de estado del portador cuestan un 25 % menos de CT. No afectan a los enemigos de tipo Siniestro.",
  },
  // "Ally on the field" becomes an ally within 2 tiles, the Magnetic Flux radius (plan 256).
  plus: {
    en: "Special moves deal 50% more damage while an ally with Plus or Minus stands within 2 tiles.",
    fr: "Les capacités spéciales infligent 50 % de dégâts en plus tant qu'un allié au talent Plus ou Moins se tient à 2 cases ou moins.",
    es: "Los movimientos especiales causan un 50 % más de daño mientras un aliado con Más o Menos esté a 2 casillas o menos.",
  },
  // Allies' zones are what hits a teammate on the grid (plan 256).
  telepathy: {
    en: "The holder is not hit by its allies' attacks, such as their area moves.",
    fr: "Le porteur n'est pas touché par les attaques de ses alliés, comme leurs capacités de zone.",
    es: "El portador no recibe los ataques de sus aliados, como sus movimientos de área.",
  },
  // Same partner rule as Plus (plan 257).
  minus: {
    en: "Special moves deal 50% more damage while an ally with Plus or Minus stands within 2 tiles.",
    fr: "Les capacités spéciales infligent 50 % de dégâts en plus tant qu'un allié au talent Plus ou Moins se tient à 2 cases ou moins.",
    es: "Los movimientos especiales causan un 50 % más de daño mientras un aliado con Más o Menos esté a 2 casillas o menos.",
  },
  // A grid turn is move + action: the loafing turn keeps the move (plan 257).
  truant: {
    en: "After each move it uses, the holder spends its next turn loafing: it can still walk, but not act.",
    fr: "Après chaque capacité, le porteur flemmarde au tour suivant : il peut encore se déplacer, mais pas agir.",
    es: "Tras cada movimiento, el portador holgazanea el turno siguiente: aún puede desplazarse, pero no actuar.",
  },
  // The weather forms change the look only (plan 260), the stats stay the base form's.
  forecast: {
    en: "The holder's type becomes Fire in harsh sunlight, Water in rain and Ice in snow.",
    fr: "Le type du porteur devient Feu au soleil, Eau sous la pluie et Glace sous la neige.",
    es: "El tipo del portador pasa a Fuego con sol, Agua con lluvia y Hielo con nieve.",
  },
  // No priority on the grid (plan 257): moving last becomes a dearer turn, mirror of Prankster.
  stall: {
    en: "Every move of the holder costs 25% more CT.",
    fr: "Chaque capacité du porteur coûte 25 % de CT en plus.",
    es: "Cada movimiento del portador cuesta un 25 % más de CT.",
  },
  // No switching (plan 257): the Gen 9 "once per switch-in" would mean once per battle.
  protean: {
    en: "Before each move it uses, the holder takes that move's type.",
    fr: "Avant chaque capacité, le porteur prend le type de cette capacité.",
    es: "Antes de cada movimiento, el portador adopta el tipo de ese movimiento.",
  },
  // PokeAPI's English text dates from the 5th generation, when this weather never ended.
  drought: {
    en: "When the Pokémon enters the battle or Mega Evolves, it summons strong sunlight for 5 turns.",
    fr: "Le Pokémon invoque le soleil pour 5 tours quand il entre au combat ou méga-évolue.",
    es: "Cuando el Pokémon entra en combate o megaevoluciona, el tiempo pasa a ser soleado durante 5 turnos.",
  },
  drizzle: {
    en: "Summons rain for 5 turns upon entering battle.",
    fr: "Le Pokémon invoque la pluie pour 5 tours quand il entre au combat.",
    es: "Hace que llueva durante 5 turnos al entrar en combate.",
  },
  "sand-stream": {
    en: "When the Pokémon enters the battle or Mega Evolves, it summons a sandstorm for 5 turns.",
    fr: "Le Pokémon invoque une tempête de sable pour 5 tours quand il entre au combat ou méga-évolue.",
    es: "Cuando el Pokémon entra en combate o megaevoluciona, crea una tormenta de arena durante 5 turnos.",
  },
  // Snow, not hail (Gen 9 rule), and 5 turns like Sable Volant on the grid (plan 260).
  "snow-warning": {
    en: "When the Pokémon enters the battle or Mega Evolves, it summons snow for 5 turns.",
    fr: "Le Pokémon invoque la neige pour 5 tours quand il entre au combat ou méga-évolue.",
    es: "Cuando el Pokémon entra en combate o megaevoluciona, invoca nieve durante 5 turnos.",
  },
  // "After each turn" becomes the holder's own turn end, with the grid's aura radius (plan 260).
  "bad-dreams": {
    en: "At the end of the holder's turn, each sleeping foe within 2 tiles loses 1/8 of its max HP.",
    fr: "À la fin du tour du porteur, chaque adversaire endormi à 2 cases ou moins perd 1/8 de ses PV max.",
    es: "Al final del turno del portador, cada rival dormido a 2 casillas o menos pierde 1/8 de sus PS máx.",
  },
  // "Friendly Pokémon" become the allies within 2 tiles; the Sunshine Form is a look only (plan 260).
  "flower-gift": {
    en: "In harsh sunlight, the holder and its allies within 2 tiles deal 1.5× damage with physical moves and take 1/1.5 damage from special ones.",
    fr: "Au soleil, le porteur et ses alliés à 2 cases ou moins infligent ×1,5 avec les capacités physiques et subissent ÷1,5 des spéciales.",
    es: "Con sol, el portador y sus aliados a 2 casillas o menos infligen ×1,5 con movimientos físicos y reciben ÷1,5 de los especiales.",
  },
  // Five turns of the holder, not of the battle (plan 260).
  "slow-start": {
    en: "For the holder's first 5 turns, its physical moves deal half damage and its Speed is halved.",
    fr: "Pendant les 5 premiers tours du porteur, ses capacités physiques infligent moitié moins et sa Vitesse est divisée par deux.",
    es: "Durante los 5 primeros turnos del portador, sus movimientos físicos infligen la mitad y su Velocidad se reduce a la mitad.",
  },
  // The type is fixed by the Plate held at battle start (plan 260).
  multitype: {
    en: "Arceus takes the type of the Plate it holds at the start of battle.",
    fr: "Arceus prend le type de la Plaque qu'il tient au début du combat.",
    es: "Arceus adopta el tipo de la Tabla que lleva al empezar el combate.",
  },
  // "Friendly Pokémon" become the allies within 2 tiles (plan 261).
  "victory-star": {
    en: "The holder and its allies within 2 tiles get 1.1× accuracy.",
    fr: "Le porteur et ses alliés à 2 cases ou moins gagnent ×1,1 en précision.",
    es: "El portador y sus aliados a 2 casillas o menos obtienen ×1,1 de precisión.",
  },
  // No bench to borrow an appearance from on the grid (plan 261).
  illusion: {
    en: "No effect for now: the disguise needs a party to borrow from, which the grid does not have yet.",
    fr: "Sans effet pour l'instant : le déguisement emprunte l'apparence d'un membre de l'équipe, ce que la grille ne gère pas encore.",
    es: "Sin efecto por ahora: el disfraz toma la apariencia de un miembro del equipo, algo que la cuadrícula aún no gestiona.",
  },
  // Snow, not hail (Gen 9 rule) (plan 261).
  "slush-rush": {
    en: "Doubles the holder's Speed in snow.",
    fr: "Double la Vitesse du porteur sous la neige.",
    es: "Duplica la Velocidad del portador con nieve.",
  },
  // The Zen form is not in the game yet (plan 261).
  "zen-mode": {
    en: "At the end of its turn, at half HP or less, Darmanitan takes its Zen Mode: other types, other stats. It goes back above half.",
    fr: "À la fin de son tour, à la moitié de ses PV ou moins, Darumacho passe en Mode Transe : autres types, autres statistiques. Il en sort au-dessus de la moitié.",
    es: "Al final de su turno, con la mitad de sus PS o menos, Darmanitan adopta el Modo Daruma: otros tipos y otras características. Lo abandona por encima de la mitad.",
  },
  // Plan 262: "the holder's side" read on the grid as the holder and its allies within 2 tiles.
  "flower-veil": {
    en: "The holder and its Grass-type allies within 2 tiles can't have their stats lowered by opponents, nor be given a status condition or made drowsy by others.",
    fr: "Le porteur et ses alliés de type Plante à 2 cases ou moins : l'adversaire ne peut pas baisser leurs stats, et nul autre ne peut leur donner un problème de statut ni les faire bâiller.",
    es: "Las estadísticas del portador y de sus aliados de tipo Planta a 2 casillas o menos no pueden ser reducidas por el rival, y nadie más puede causarles problemas de estado ni adormecerlos.",
  },
  "sweet-veil": {
    en: "The holder and its allies within 2 tiles can't fall asleep.",
    fr: "Le porteur et ses alliés à 2 cases ou moins ne peuvent pas s'endormir.",
    es: "El portador y sus aliados a 2 casillas o menos no pueden dormirse.",
  },
  // Plan 314: the canon has the whole field under the terrain, ours is a zone.
  "surge-surfer": {
    en: "The holder's Speed is doubled while it stands on Electric Terrain.",
    fr: "La Vitesse du porteur est doublée tant qu'il se tient sur un Champ Électrifié.",
    es: "La Velocidad del portador se duplica mientras esté sobre un Campo Eléctrico.",
  },
  "power-of-alchemy": {
    en: "When an ally within 2 tiles faints, the holder takes its Ability.",
    fr: "Quand un allié à 2 cases ou moins tombe K.O., le porteur prend son talent.",
    es: "Cuando un aliado a 2 casillas o menos se debilita, el portador adopta su habilidad.",
  },
  "pastel-veil": {
    en: "The holder and its allies within 2 tiles can't be poisoned, and are cured of poison.",
    fr: "Le porteur et ses alliés à 2 cases ou moins ne peuvent pas être empoisonnés, et guérissent du poison.",
    es: "El portador y sus aliados a 2 casillas o menos no pueden ser envenenados, y se curan del veneno.",
  },
  "quick-draw": {
    en: "When the holder ends a turn in which it attacked, 30% chance that the CT cost of that turn is halved.",
    fr: "Quand le porteur finit un tour où il a attaqué, 30 % de chances que le coût en CT de ce tour soit divisé par deux.",
    es: "Cuando el portador termina un turno en el que ha atacado, 30 % de probabilidad de que el coste en CT de ese turno se reduzca a la mitad.",
  },
  "minds-eye": {
    en: "The holder's Normal and Fighting moves hit Ghosts, it ignores the changes to its targets' evasion, and its Accuracy can't be lowered.",
    fr: "Les capacités Normal et Combat du porteur touchent les Spectre, il ignore les changements d'Esquive de ses cibles et sa Précision ne peut pas baisser.",
    es: "Los movimientos de tipo Normal y Lucha del portador alcanzan a los Fantasma, ignora los cambios de Evasión de sus objetivos y su Precisión no puede bajar.",
  },
  "curious-medicine": {
    en: "When the holder withdraws or returns to its starting zone, the stat changes of its allies within 2 tiles are removed.",
    fr: "Quand le porteur se replie ou revient sur sa zone de placement, il annule les changements de statistiques de ses alliés à 2 cases ou moins.",
    es: "Cuando el portador se retira o vuelve a su zona inicial, anula los cambios de características de sus aliados a 2 casillas o menos.",
  },
  // The Blade form is not in the game yet (plan 262).
  "stance-change": {
    en: "Aegislash takes its Blade Forme, strong and frail, before it attacks. King's Shield gives it back its Shield Forme.",
    fr: "Exagide prend sa Forme Assaut, puissante et fragile, avant d'attaquer. Bouclier Royal lui rend sa Forme Parade.",
    es: "Aegislash adopta su Forma Filo, fuerte y frágil, antes de atacar. Escudo Real le devuelve su Forma Escudo.",
  },
  // Plan 262: the canon +1 priority becomes a cheaper turn, like Farceur.
  "gale-wings": {
    en: "At full HP, the holder's Flying-type moves cost 25% less Charge Time.",
    fr: "Quand ses PV sont au maximum, les capacités Vol du porteur coûtent 25 % de temps de charge en moins.",
    es: "Con los PS al máximo, los movimientos de tipo Volador del portador cuestan un 25 % menos de tiempo de carga.",
  },
  "aroma-veil": {
    en: "The holder and its allies within 2 tiles are protected from Taunt, Encore, Disable, Heal Block and Attract.",
    fr: "Le porteur et ses alliés à 2 cases ou moins sont protégés de Provoc, Encore, Entrave, Anti-Soin et Attraction.",
    es: "El portador y sus aliados a 2 casillas o menos están protegidos de Mofa, Otra Vez, Anulación, Anticura y Atracción.",
  },
  "grass-pelt": {
    en: "Boosts the holder's Defense while it stands on Grassy Terrain.",
    fr: "Augmente la Défense du porteur quand il se tient sur un Champ Herbu.",
    es: "Aumenta la Defensa del portador cuando está sobre un Campo de Hierba.",
  },
  // Handing an item to an ally is not modelled yet (plan 262).
  symbiosis: {
    en: "Hands its held item to an ally within 2 tiles that has just used its own.",
    fr: "Donne son objet à un allié à 2 cases ou moins qui vient d'utiliser le sien.",
    es: "Entrega su objeto a un aliado a 2 casillas o menos que acaba de usar el suyo.",
  },
  // Plan 263: grid readings of Gen 7 abilities, and the ones with no effect yet.
  battery: {
    en: "Boosts the special moves of the holder's allies within 2 tiles by 30%.",
    fr: "Les capacités spéciales des alliés du porteur à 2 cases ou moins infligent 30 % de dégâts en plus.",
    es: "Los movimientos especiales de los aliados del portador a 2 casillas o menos causan un 30 % más de daño.",
  },
  disguise: {
    en: "The first damaging hit only breaks the disguise and costs the holder 1/8 of its max HP.",
    fr: "Le premier coup qui le touche ne fait que briser le déguisement et lui coûte 1/8 de ses PV max.",
    es: "El primer golpe solo rompe el disfraz y le cuesta al portador 1/8 de sus PS máximos.",
  },
  "shields-down": {
    en: "Above half HP, Minior is in its Meteor Form, tough and safe from major statuses. At the end of its turn, at half HP or less, its Core Form is fast and frail.",
    fr: "Au-dessus de la moitié de ses PV, Météno est en Forme Météore, solide et à l'abri des altérations de statut. À la fin de son tour, à la moitié ou moins, sa Forme Noyau est rapide et fragile.",
    es: "Con más de la mitad de sus PS, Minior está en Forma Meteorito, resistente y a salvo de los problemas de estado. Al final de su turno, con la mitad o menos, su Forma Núcleo es rápida y frágil.",
  },
  "electric-surge": {
    en: "When the Pokémon enters the battle or Mega Evolves, it creates Electric Terrain around itself.",
    fr: "Quand le Pokémon entre au combat ou méga-évolue, il crée un Champ Électrifié autour de lui.",
    es: "Cuando el Pokémon entra en combate o megaevoluciona, crea un Campo Eléctrico a su alrededor.",
  },
  "psychic-surge": {
    en: "At the start of battle, creates Psychic Terrain around the holder.",
    fr: "Au début du combat, crée un Champ Psychique autour du porteur.",
    es: "Al inicio del combate, crea un Campo Psíquico alrededor del portador.",
  },
  "grassy-surge": {
    en: "At the start of battle, creates Grassy Terrain around the holder.",
    fr: "Au début du combat, crée un Champ Herbu autour du porteur.",
    es: "Al inicio del combate, crea un Campo de Hierba alrededor del portador.",
  },
  "misty-surge": {
    en: "At the start of battle, creates Misty Terrain around the holder.",
    fr: "Au début du combat, crée un Champ Brumeux autour du porteur.",
    es: "Al inicio del combate, crea un Campo de Niebla alrededor del portador.",
  },
  schooling: {
    en: "From level 20, Wishiwashi fights in its mighty School Form. At the end of its turn, at a quarter of its HP or less, it goes back to its Solo Form.",
    fr: "À partir du niveau 20, Froussardine combat en Forme Banc, bien plus forte. À la fin de son tour, au quart de ses PV ou moins, elle reprend sa Forme Solitaire.",
    es: "Desde el nivel 20, Wishiwashi combate en su poderosa Forma Banco. Al final de su turno, con un cuarto de sus PS o menos, vuelve a su Forma Individual.",
  },
  "rks-system": {
    en: "Silvally takes the type of the Memory it holds at the start of battle.",
    fr: "Silvallié prend le type de la ROM qu'il tient au début du combat.",
    es: "Silvally adopta el tipo del Disco que lleva al empezar el combate.",
  },
  "wimp-out": {
    en: "When damage takes it to half its HP or less, the holder returns to its starting zone.",
    fr: "Quand des dégâts le font tomber à la moitié de ses PV ou moins, le porteur revient sur sa zone de placement.",
    es: "Cuando el daño baja sus PS a la mitad o menos, el portador vuelve a su zona inicial.",
  },
  "emergency-exit": {
    en: "When damage takes it to half its HP or less, the holder returns to its starting zone.",
    fr: "Quand des dégâts le font tomber à la moitié de ses PV ou moins, le porteur revient sur sa zone de placement.",
    es: "Cuando el daño baja sus PS a la mitad o menos, el portador vuelve a su zona inicial.",
  },
  stakeout: {
    en: "Doubles damage to a target that has withdrawn or returned to its starting zone since its last turn.",
    fr: "Double les dégâts sur une cible qui s'est repliée ou est revenue sur sa zone de placement depuis son dernier tour.",
    es: "Duplica el daño a un objetivo que se ha retirado o ha vuelto a su zona inicial desde su último turno.",
  },
  dancer: {
    en: "When a Pokémon within 3 tiles uses a dance move, the holder uses it right after.",
    fr: "Quand un Pokémon à 3 cases ou moins utilise une capacité de danse, le porteur la lance juste après.",
    es: "Cuando un Pokémon a 3 casillas o menos usa un movimiento de baile, el portador lo usa justo después.",
  },
  receiver: {
    en: "Takes the Ability of an ally within 2 tiles when it faints.",
    fr: "Prend le talent d'un allié à 2 cases ou moins quand il tombe K.O.",
    es: "Adquiere la habilidad de un aliado a 2 casillas o menos cuando se debilita.",
  },
  dazzling: {
    en: "Enemy priority moves (Quick Attack, Fake Out, Sucker Punch…) have no effect on the holder or its allies within 2 tiles.",
    fr: "Les capacités prioritaires adverses (Vive-Attaque, Bluff, Coup Bas…) n'ont aucun effet sur le porteur ni sur ses alliés à 2 cases ou moins.",
    es: "Los movimientos con prioridad rivales (Ataque Rápido, Sorpresa, Golpe Bajo…) no tienen efecto sobre el portador ni sobre sus aliados a 2 casillas o menos.",
  },
  // Plan 263: lot D grid readings.
  "long-reach": {
    en: "The holder's moves never trigger the target's contact effects.",
    fr: "Les capacités du porteur ne déclenchent jamais les effets de contact de la cible.",
    es: "Los movimientos del portador nunca activan los efectos de contacto del objetivo.",
  },
  triage: {
    en: "The holder's healing moves cost half the Charge Time.",
    fr: "Les capacités de soin du porteur coûtent deux fois moins de temps de charge.",
    es: "Los movimientos curativos del portador cuestan la mitad de tiempo de carga.",
  },
  "queenly-majesty": {
    en: "Enemy priority moves (Quick Attack, Fake Out, Sucker Punch…) have no effect on the holder or its allies within 2 tiles.",
    fr: "Les capacités prioritaires adverses (Vive-Attaque, Bluff, Coup Bas…) n'ont aucun effet sur le porteur ni sur ses alliés à 2 cases ou moins.",
    es: "Los movimientos con prioridad rivales (Ataque Rápido, Sorpresa, Golpe Bajo…) no tienen efecto sobre el portador ni sobre sus aliados a 2 casillas o menos.",
  },
  // Plan 264: grid readings of Gen 8 abilities, and the ones with no effect yet.
  "cotton-down": {
    en: "When hit, lowers the Speed of every other Pokémon within 2 tiles.",
    fr: "Touché par une attaque, baisse la Vitesse de tous les autres Pokémon à 2 cases ou moins.",
    es: "Al recibir un ataque, baja la Velocidad de los demás Pokémon a 2 casillas o menos.",
  },
  "power-spot": {
    en: "Boosts the moves of adjacent allies by 30%.",
    fr: "Les capacités des alliés adjacents infligent 30 % de dégâts en plus.",
    es: "Los movimientos de los aliados adyacentes causan un 30 % más de daño.",
  },
  "ice-face": {
    en: "The first physical hit only breaks the ice head and deals no damage; the bare head is fast and frail. The ice comes back when snow starts to fall.",
    fr: "Le premier coup physique ne fait que briser la tête de glace, sans dégâts ; la tête nue est rapide et fragile. La glace revient quand la neige se met à tomber.",
    es: "El primer golpe físico solo rompe la cabeza de hielo, sin daño; sin ella es rápido y frágil. El hielo vuelve cuando empieza a nevar.",
  },
  ripen: {
    en: "Berries it eats have twice the effect: healing, stat stages, damage dealt, softened hits.",
    fr: "Les baies qu'il mange ont un effet doublé : soin, crans gagnés, dégâts renvoyés, coups adoucis.",
    es: "Las bayas que come tienen el doble de efecto: curación, niveles ganados, daño devuelto, golpes suavizados.",
  },
  "hunger-switch": {
    en: "At the end of each of its turns, Morpeko changes mode: Full Belly or Hangry. Aura Wheel is Electric in the first, Dark in the other.",
    fr: "À la fin de chacun de ses tours, Morpeko change de mode : Rassasié ou Affamé. Roue Libre est de type Électrik dans le premier, Ténèbres dans l'autre.",
    es: "Al final de cada uno de sus turnos, Morpeko cambia de forma: Saciada o Voraz. Rueda Aural es de tipo Eléctrico en la primera y Siniestro en la otra.",
  },
  "gulp-missile": {
    en: "After Surf or Dive, Cramorant holds a prey and spits it at whoever hits it: 1/4 of their max HP, then Defense -1, or paralysis if it was at half HP or less when it caught it.",
    fr: "Après Surf ou Plongée, Nigosier garde une proie et la crache sur qui le frappe : 1/4 de ses PV max, puis Défense -1, ou la paralysie s'il était à la moitié de ses PV ou moins en l'attrapant.",
    es: "Tras Surf o Buceo, Cramorant guarda una presa y la escupe a quien lo golpee: 1/4 de sus PS máximos y Defensa -1, o parálisis si tenía la mitad de sus PS o menos al atraparla.",
  },
  "ball-fetch": {
    en: "No effect for now.",
    fr: "Sans effet pour l'instant.",
    es: "Sin efecto por ahora.",
  },
  // Plan 264: lot D grid readings.
  "steely-spirit": {
    en: "Boosts the Steel-type moves of the holder and its allies within 2 tiles by 50%.",
    fr: "Les capacités Acier du porteur et de ses alliés à 2 cases ou moins infligent 50 % de dégâts en plus.",
    es: "Los movimientos de tipo Acero del portador y de sus aliados a 2 casillas o menos causan un 50 % más de daño.",
  },
  "perish-body": {
    en: "When hit by a contact move, the holder and every Pokémon next to it faint after 3 turns unless they move away.",
    fr: "Touché par une capacité de contact, le porteur et les Pokémon à côté de lui sont mis K.O. au bout de 3 tours, sauf s'ils s'éloignent.",
    es: "Al recibir un movimiento de contacto, el portador y los Pokémon a su lado se debilitan en 3 turnos, salvo si se alejan.",
  },
  "propeller-tail": {
    en: "The holder is not turned around by Follow Me or Rage Powder.",
    fr: "Par Ici et Poudre Fureur ne font pas se retourner le porteur.",
    es: "Señuelo y Polvo Ira no hacen girarse al portador.",
  },
  stalwart: {
    en: "The holder's moves go past Substitute, and it is not turned around by Follow Me or Rage Powder.",
    fr: "Les capacités du porteur passent à travers Clonage. Par Ici et Poudre Fureur ne le font pas se retourner.",
    es: "Los movimientos del portador atraviesan Sustituto. Señuelo y Polvo Ira no lo hacen girarse.",
  },
  "flash-fire": {
    en: "Fire-type moves have no effect on the holder. Once one has touched it, its own Fire-type moves deal 1.5× damage until it faints, even if it Mega Evolves or loses this Ability.",
    fr: "Les capacités de type Feu n'ont pas d'effet sur le porteur. Dès que l'une l'a touché, ses propres capacités Feu infligent 1,5 fois plus de dégâts jusqu'à son K.O., même s'il méga-évolue ou perd ce talent.",
    es: "Los movimientos de tipo Fuego no afectan al portador. En cuanto uno lo alcanza, sus propios movimientos de tipo Fuego hacen 1,5 veces más daño hasta que se debilita, aunque megaevolucione o pierda esta habilidad.",
  },
  "toxic-boost": {
    en: "While the holder is poisoned, its physical moves deal twice the damage.",
    fr: "Quand le porteur est empoisonné, ses capacités physiques infligent deux fois plus de dégâts.",
    es: "Cuando el portador está envenenado, sus movimientos físicos hacen el doble de daño.",
  },
  "screen-cleaner": {
    en: "When the holder withdraws or returns to its starting zone, removes every Reflect, Light Screen and Aurora Veil.",
    fr: "Quand le porteur se replie ou revient sur sa zone de placement, il retire toutes les Protection, Mur Lumière et Voile Aurore.",
    es: "Cuando el portador se retira o vuelve a su zona inicial, elimina todos los Reflejo, Pantalla de Luz y Velo Aurora.",
  },
  "tablets-of-ruin": {
    en: "Lowers the Attack of every other Pokémon within 2 tiles by 25%, allies included.",
    fr: "Baisse de 25 % l'Attaque de tous les autres Pokémon à 2 cases ou moins, alliés compris.",
    es: "Reduce un 25 % el Ataque de los demás Pokémon a 2 casillas o menos, aliados incluidos.",
  },
  "vessel-of-ruin": {
    en: "Lowers the Sp. Atk of every other Pokémon within 2 tiles by 25%, allies included.",
    fr: "Baisse de 25 % l'Attaque Spéciale de tous les autres Pokémon à 2 cases ou moins, alliés compris.",
    es: "Reduce un 25 % el Ataque Especial de los demás Pokémon a 2 casillas o menos, aliados incluidos.",
  },
  "sword-of-ruin": {
    en: "Lowers the Defense of every other Pokémon within 2 tiles by 25%, allies included.",
    fr: "Baisse de 25 % la Défense de tous les autres Pokémon à 2 cases ou moins, alliés compris.",
    es: "Reduce un 25 % la Defensa de los demás Pokémon a 2 casillas o menos, aliados incluidos.",
  },
  "beads-of-ruin": {
    en: "Lowers the Sp. Def of every other Pokémon within 2 tiles by 25%, allies included.",
    fr: "Baisse de 25 % la Défense Spéciale de tous les autres Pokémon à 2 cases ou moins, alliés compris.",
    es: "Reduce un 25 % la Defensa Especial de los demás Pokémon a 2 casillas o menos, aliados incluidos.",
  },
  protosynthesis: {
    en: "Under sun, or while holding Booster Energy, boosts the holder's highest stat by 30%, or by 50% if it is Speed.",
    fr: "Sous le soleil, ou en tenant l'Énergie Booster, augmente de 30 % la stat la plus haute du porteur, ou de 50 % si c'est la Vitesse.",
    es: "Con sol, o llevando Energía potenciadora, aumenta un 30 % la característica más alta del portador, o un 50 % si es la Velocidad.",
  },
  "quark-drive": {
    en: "On Electric Terrain, or while holding Booster Energy, boosts the holder's highest stat by 30%, or by 50% if it is Speed.",
    fr: "Sur le Champ Électrifié, ou en tenant l'Énergie Booster, augmente de 30 % la stat la plus haute du porteur, ou de 50 % si c'est la Vitesse.",
    es: "En Campo Eléctrico, o llevando Energía potenciadora, aumenta un 30 % la característica más alta del portador, o un 50 % si es la Velocidad.",
  },
  "toxic-debris": {
    en: "When hit by a physical move, scatters Toxic Spikes under the attacker.",
    fr: "Touché par une capacité physique, pose des Pics Toxik sous l'attaquant.",
    es: "Al recibir un movimiento físico, esparce Púas Tóxicas bajo el atacante.",
  },
  "supersweet-syrup": {
    en: "Once per battle, lowers the evasion of the foes that first stand next to the holder.",
    fr: "Une fois par combat, baisse l'esquive des adversaires qui se tiennent pour la première fois à côté du porteur.",
    es: "Una vez por combate, baja la evasión de los rivales que se colocan por primera vez junto al portador.",
  },
  "seed-sower": {
    en: "When hit, turns the ground around the holder into Grassy Terrain.",
    fr: "Touché par une attaque, couvre le sol autour du porteur d'un Champ Herbu.",
    es: "Al recibir un ataque, cubre el suelo alrededor del portador con Campo de Hierba.",
  },
  "hadron-engine": {
    en: "Sets Electric Terrain at the start of the battle. On this terrain, the holder's Special Attack is boosted by a third.",
    fr: "Pose un Champ Électrifié au début du combat. Sur ce champ, l'Attaque Spéciale du porteur augmente d'un tiers.",
    es: "Crea un Campo Eléctrico al inicio del combate. En este campo, el Ataque Especial del portador aumenta un tercio.",
  },
  "armor-tail": {
    en: "Enemy priority moves (Quick Attack, Fake Out, Sucker Punch…) have no effect on the holder or its allies within 2 tiles.",
    fr: "Les capacités prioritaires adverses (Vive-Attaque, Bluff, Coup Bas…) n'ont aucun effet sur le porteur ni sur ses alliés à 2 cases ou moins.",
    es: "Los movimientos con prioridad rivales (Ataque Rápido, Sorpresa, Golpe Bajo…) no tienen efecto sobre el portador ni sobre sus aliados a 2 casillas o menos.",
  },
  "mycelium-might": {
    en: "Status moves cost 25% more CT, but ignore the target's Ability.",
    fr: "Les capacités de statut coûtent 25 % de CT en plus, mais ignorent le talent de la cible.",
    es: "Los movimientos de estado cuestan un 25 % más de CT, pero ignoran la habilidad del objetivo.",
  },
  hospitality: {
    en: "When the holder withdraws or returns to its starting zone, restores 1/4 of the HP of its allies within 2 tiles.",
    fr: "Quand le porteur se replie ou revient sur sa zone de placement, il rend 1/4 de leurs PV à ses alliés à 2 cases ou moins.",
    es: "Cuando el portador se retira o vuelve a su zona inicial, restaura 1/4 de los PS de sus aliados a 2 casillas o menos.",
  },
  costar: {
    en: "When the holder withdraws or returns to its starting zone, it copies the stat changes of its nearest ally within 2 tiles.",
    fr: "Quand le porteur se replie ou revient sur sa zone de placement, il copie les changements de stats de son allié le plus proche, à 2 cases ou moins.",
    es: "Cuando el portador se retira o vuelve a su zona inicial, copia los cambios de características de su aliado más cercano, a 2 casillas o menos.",
  },
  "cud-chew": {
    en: "Eats its Berry a second time at the end of its next turn.",
    fr: "Mange sa baie une seconde fois à la fin de son tour suivant.",
    es: "Se come su baya una segunda vez al final de su siguiente turno.",
  },
  opportunist: {
    en: "Copies the stat boosts of enemies within 3 tiles.",
    fr: "Copie les hausses de stats des adversaires à 3 cases ou moins.",
    es: "Copia las subidas de características de los rivales a 3 casillas o menos.",
  },
  "poison-puppeteer": {
    en: "Pokémon poisoned by the holder's moves are also confused.",
    fr: "Les Pokémon empoisonnés par les capacités du porteur sont aussi rendus confus.",
    es: "Los Pokémon envenenados por los movimientos del portador también quedan confusos.",
  },
  "poison-touch": {
    en: "Has a 30% chance of poisoning the target on contact.",
    fr: "A 30 % de chances d'empoisonner la cible par contact.",
    es: "Tiene un 30 % de probabilidad de envenenar al objetivo por contacto.",
  },
  "effect-spore": {
    en: "On contact, has an 11% chance of putting the attacker to sleep, 10% of paralyzing it and 9% of poisoning it.",
    fr: "Sur un contact, a 11 % de chances d'endormir l'attaquant, 10 % de le paralyser et 9 % de l'empoisonner.",
    es: "Al contacto, tiene un 11 % de probabilidad de dormir al atacante, un 10 % de paralizarlo y un 9 % de envenenarlo.",
  },
  "power-construct": {
    en: "At the end of its turn, at half HP or less, Zygarde takes its Complete Forme for the rest of the battle and gains the HP that come with it.",
    fr: "À la fin de son tour, à la moitié de ses PV ou moins, Zygarde prend sa Forme Parfaite pour le reste du combat, avec les PV qui vont avec.",
    es: "Al final de su turno, con la mitad de sus PS o menos, Zygarde adopta su Forma Completa para el resto del combate, con los PS que conlleva.",
  },
  "zero-to-hero": {
    en: "Palafin takes its Hero Form once it has withdrawn: Flip Turn, a forced return, or a turn ended on a starting tile of its team after a turn away.",
    fr: "Superdofin prend sa Forme Super dès qu'il s'est replié : Eau Revoir, renvoi forcé, ou tour fini sur une case de départ de son équipe après un tour passé ailleurs.",
    es: "Palafin adopta su Forma Heroica tras retirarse: Viraje, un regreso forzado o un turno terminado en una casilla inicial de su equipo tras otro lejos de ellas.",
  },
  "battle-bond": {
    en: "Its first knockout raises its Attack, Sp. Atk and Speed by one stage, once per battle.",
    fr: "Son premier K.O. augmente d'un cran son Attaque, son Attaque Spéciale et sa Vitesse, une fois par combat.",
    es: "Su primer K.O. sube un nivel su Ataque, At. Esp. y Velocidad, una vez por combate.",
  },
  // No fused pair, a count at each hit, and scouting that shows the talent itself.
  commander: {
    en: "No effect for now.",
    fr: "Sans effet pour l'instant.",
    es: "Sin efecto por ahora.",
  },
  "supreme-overlord": {
    en: "The holder's moves deal 10% more damage per fainted ally, up to 50%.",
    fr: "Les capacités du porteur infligent 10 % de dégâts en plus par allié K.O., jusqu'à 50 %.",
    es: "Los movimientos del portador causan un 10 % más de daño por cada aliado debilitado, hasta un 50 %.",
  },
  anticipation: {
    en: "Reveals the Ability of every opponent at the start of battle.",
    fr: "Révèle le talent de chaque adversaire au début du combat.",
    es: "Revela la habilidad de cada rival al empezar el combate.",
  },
  // Only the English text gives a strength, the one of an older generation.
  sniper: {
    en: "Critical hits deal 2.25× damage rather than 1.5×.",
    fr: "Lorsque le Pokémon porte un coup critique, les dégâts infligés augmentent encore plus que d’habitude.",
    es: "Potencia los golpes críticos que asesta aún más de lo normal.",
  },
  refrigerate: {
    en: "The Pokémon's Normal-type moves become Ice-type moves and their power is boosted by 20%.",
    fr: "Les capacités de type Normal deviennent de type Glace. Leur puissance augmente légèrement.",
    es: "Convierte los movimientos de tipo Normal en tipo Hielo y aumenta ligeramente su potencia.",
  },
  pixilate: {
    en: "The Pokémon's Normal-type moves become Fairy-type moves and their power is boosted by 20%.",
    fr: "Les capacités de type Normal deviennent de type Fée. Leur puissance augmente légèrement.",
    es: "Convierte los movimientos de tipo Normal en tipo Hada y aumenta ligeramente su potencia.",
  },
};

/**
 * Same contract as {@link ABILITY_DESCRIPTION_OVERRIDES}, for held items (plan 225): the official
 * text promises a rule our engine does not have (bench, switch-in, PP), or PokeAPI has no text at all
 * for the item.
 *
 * 🔴 The official text is the default (human, 2026-10-05, plan 226). An override needs a GAMEPLAY
 * difference: a duration counted in the holder's turns rather than the battle's is not one — the
 * weather rocks, Lumargile and Champ'Duit keep their official wording.
 */
export const ITEM_DESCRIPTION_OVERRIDES: Readonly<Record<string, DescriptionOverride>> = {
  // Grid ground included, and all that Grosse Racine feeds (plan 340).
  "big-root": {
    en: "The holder recovers 30% more HP from draining moves, Leech Seed, Ingrain, Aqua Ring and Strength Sap.",
    fr: "Le porteur récupère 30 % de PV en plus avec les capacités qui drainent, Vampigraine, Racines, Anneau Hydro et Vole-Force.",
    es: "El portador recupera un 30 % más de PS con los movimientos que drenan, Drenadoras, Arraigo, Acua Aro y Absorbefuerza.",
  },
  "heavy-duty-boots": {
    en: "The holder is unaffected by entry hazards and by harmful ground.",
    fr: "Le porteur ne craint ni les pièges posés au sol, ni les terrains dangereux.",
    es: "Al portador no le afectan ni las trampas del suelo ni los terrenos peligrosos.",
  },
  // No bench: the spawn-zone teleport is the analogue of the canonical switch-out.
  "eject-button": {
    en: "When the holder takes damage from a move, it is teleported to a free tile of its starting zone, then the item is consumed.",
    fr: "Quand le porteur subit des dégâts d'une attaque, il est téléporté sur une case libre de sa zone de placement, puis l'objet est consommé.",
    es: "Cuando el portador recibe daño de un ataque, se teletransporta a una casilla libre de su zona de colocación y el objeto se consume.",
  },
  "red-card": {
    en: "When the holder takes damage from a move, the attacker is teleported to a free tile of its own starting zone, then the card is consumed.",
    fr: "Quand le porteur subit des dégâts d'une attaque, l'attaquant est téléporté sur une case libre de sa propre zone de placement, puis le carton est consommé.",
    es: "Cuando el portador recibe daño de un ataque, el atacante se teletransporta a una casilla libre de su propia zona de colocación y la tarjeta se consume.",
  },
  "choice-scarf": {
    en: "The holder fills its CT gauge 50% faster, but stays locked into the first move it uses.",
    fr: "Le porteur remplit sa jauge de CT 50 % plus vite, mais reste bloqué sur la première capacité qu'il utilise.",
    es: "El portador llena su barra de CT un 50 % más rápido, pero queda bloqueado en el primer movimiento que usa.",
  },
  // Seeds: checked at the end of the holder's turn, grounded and standing inside the matching zone.
  "electric-seed": {
    en: "At the end of its turn, if the holder stands on the ground in an Electric Terrain, its Defense rises by one stage and the seed is consumed.",
    fr: "À la fin de son tour, si le porteur se tient au sol dans un Champ Électrifié, sa Défense monte d'un cran et la graine est consommée.",
    es: "Al final de su turno, si el portador está en el suelo dentro de un Campo Eléctrico, su Defensa sube un nivel y la semilla se consume.",
  },
  "grassy-seed": {
    en: "At the end of its turn, if the holder stands on the ground in a Grassy Terrain, its Defense rises by one stage and the seed is consumed.",
    fr: "À la fin de son tour, si le porteur se tient au sol dans un Champ Herbu, sa Défense monte d'un cran et la graine est consommée.",
    es: "Al final de su turno, si el portador está en el suelo dentro de un Campo de Hierba, su Defensa sube un nivel y la semilla se consume.",
  },
  "psychic-seed": {
    en: "At the end of its turn, if the holder stands on the ground in a Psychic Terrain, its Special Defense rises by one stage and the seed is consumed.",
    fr: "À la fin de son tour, si le porteur se tient au sol dans un Champ Psychique, sa Défense Spéciale monte d'un cran et la graine est consommée.",
    es: "Al final de su turno, si el portador está en el suelo dentro de un Campo Psíquico, su Defensa Especial sube un nivel y la semilla se consume.",
  },
  "misty-seed": {
    en: "At the end of its turn, if the holder stands on the ground in a Misty Terrain, its Special Defense rises by one stage and the seed is consumed.",
    fr: "À la fin de son tour, si le porteur se tient au sol dans un Champ Brumeux, sa Défense Spéciale monte d'un cran et la graine est consommée.",
    es: "Al final de su turno, si el portador está en el suelo dentro de un Campo de Niebla, su Defensa Especial sube un nivel y la semilla se consume.",
  },
  // Snow is extended whichever move set it — Hail or Snowscape — and the official text names Hail only.
  "icy-rock": {
    en: "An item to be held by a Pokémon. It extends the duration of the moves Hail and Snowscape used by the holder.",
    fr: "Objet à tenir. Prolonge la durée des capacités Grêle et Chute de Neige utilisées par le porteur.",
    es: "Objeto que se puede llevar. Prolonga la duración de los movimientos Granizo y Paisaje Nevado que usa el portador.",
  },
  "mental-herb": {
    en: "Instantly cures the holder of Taunt, Encore, Disable, Heal Block or infatuation, then the herb is consumed.",
    fr: "Guérit aussitôt le porteur de Provoc, Encore, Entrave, Anti-Soin ou du statut Charmé, puis l'herbe est consommée.",
    es: "Libera al instante al portador de Mofa, Otra Vez, Anulación, Anticura o del enamoramiento, y la hierba se consume.",
  },
  // The five items below have no FR/ES text in PokeAPI: written from the engine rule.
  "fairy-feather": {
    en: "Boosts the power of the holder's Fairy-type moves by 20%.",
    fr: "Augmente de 20 % la puissance des capacités de type Fée du porteur.",
    es: "Aumenta un 20 % la potencia de los movimientos de tipo Hada del portador.",
  },
  "clear-amulet": {
    en: "Other Pokémon's moves cannot lower the holder's stats.",
    fr: "Les capacités des autres Pokémon ne peuvent pas baisser les statistiques du porteur.",
    es: "Los movimientos de otros Pokémon no pueden reducir las características del portador.",
  },
  "punching-glove": {
    en: "Boosts the power of the holder's punching moves by 10%, and they no longer make contact.",
    fr: "Augmente de 10 % la puissance des capacités de poing du porteur, qui ne sont plus des capacités de contact.",
    es: "Aumenta un 10 % la potencia de los movimientos de puño del portador, que dejan de ser de contacto.",
  },
  "loaded-dice": {
    en: "The holder's multi-hit moves always strike the maximum number of times.",
    fr: "Les capacités à coups multiples du porteur frappent toujours le nombre maximal de fois.",
    es: "Los movimientos de golpes múltiples del portador siempre golpean el número máximo de veces.",
  },
  "covert-cloak": {
    en: "Protects the holder from the added effects of moves that hit it.",
    fr: "Protège le porteur des effets secondaires des capacités qui le touchent.",
    es: "Protege al portador de los efectos secundarios de los movimientos que lo alcanzan.",
  },
  // No priority on the grid (plan 256): the chance to move first becomes a quicker next turn.
  "quick-claw": {
    en: "When the holder ends its turn, 3 chances in 16 that the CT cost of that turn is halved.",
    fr: "Quand le porteur finit son tour, 3 chances sur 16 que le coût en CT de ce tour soit divisé par deux.",
    es: "Cuando el portador termina su turno, 3 probabilidades entre 16 de que el coste en CT de ese turno se reduzca a la mitad.",
  }, // The reference text is the Gen 3 rule; the engine follows Gen 7+ (plan 257).
  // No PP on the grid (recette of plan 257): they only weigh on the CT cost.
  "leppa-berry": {
    en: "Eaten when the holder ends a turn costing 700 CT or more: that turn costs 250 CT less.",
    fr: "Mangée quand le porteur finit un tour qui coûte 700 CT ou plus : ce tour coûte 250 CT de moins.",
    es: "Se come cuando el portador termina un turno que cuesta 700 CT o más: ese turno cuesta 250 CT menos.",
  },
  "figy-berry": {
    en: "At 1/4 max HP or less, restores 1/3 of max HP. Confuses the holder for 3 turns if its nature lowers Attack.",
    fr: "À un quart de ses PV max ou moins, rend un tiers des PV max. Rend le porteur confus 3 tours si sa nature baisse l'Attaque.",
    es: "Con 1/4 de sus PS máximos o menos, restaura 1/3 de los PS máximos. Confunde al portador 3 turnos si su naturaleza baja el Ataque.",
  },
  "wiki-berry": {
    en: "At 1/4 max HP or less, restores 1/3 of max HP. Confuses the holder for 3 turns if its nature lowers Sp. Atk.",
    fr: "À un quart de ses PV max ou moins, rend un tiers des PV max. Rend le porteur confus 3 tours si sa nature baisse l'Attaque Spéciale.",
    es: "Con 1/4 de sus PS máximos o menos, restaura 1/3 de los PS máximos. Confunde al portador 3 turnos si su naturaleza baja el Ataque Especial.",
  },
  "mago-berry": {
    en: "At 1/4 max HP or less, restores 1/3 of max HP. Confuses the holder for 3 turns if its nature lowers Speed.",
    fr: "À un quart de ses PV max ou moins, rend un tiers des PV max. Rend le porteur confus 3 tours si sa nature baisse la Vitesse.",
    es: "Con 1/4 de sus PS máximos o menos, restaura 1/3 de los PS máximos. Confunde al portador 3 turnos si su naturaleza baja la Velocidad.",
  },
  "aguav-berry": {
    en: "At 1/4 max HP or less, restores 1/3 of max HP. Confuses the holder for 3 turns if its nature lowers Sp. Def.",
    fr: "À un quart de ses PV max ou moins, rend un tiers des PV max. Rend le porteur confus 3 tours si sa nature baisse la Défense Spéciale.",
    es: "Con 1/4 de sus PS máximos o menos, restaura 1/3 de los PS máximos. Confunde al portador 3 turnos si su naturaleza baja la Defensa Especial.",
  },
  "iapapa-berry": {
    en: "At 1/4 max HP or less, restores 1/3 of max HP. Confuses the holder for 3 turns if its nature lowers Defense.",
    fr: "À un quart de ses PV max ou moins, rend un tiers des PV max. Rend le porteur confus 3 tours si sa nature baisse la Défense.",
    es: "Con 1/4 de sus PS máximos o menos, restaura 1/3 de los PS máximos. Confunde al portador 3 turnos si su naturaleza baja la Defensa.",
  },
  "soul-dew": {
    en: "Latias and Latios deal 20% more damage with Dragon- and Psychic-type moves.",
    fr: "Latias et Latios infligent 20 % de dégâts en plus avec leurs capacités Dragon et Psy.",
    es: "Latias y Latios causan un 20 % más de daño con sus movimientos de tipo Dragón y Psíquico.",
  },
  // Plan 260: no breeding in the game, the incenses keep their damage boost only.
  "odd-incense": {
    en: "Psychic-type moves of the holder deal 20% more damage.",
    fr: "Les capacités Psy du porteur infligent 20 % de dégâts en plus.",
    es: "Los movimientos de tipo Psíquico del portador causan un 20 % más de daño.",
  },
  "rose-incense": {
    en: "Grass-type moves of the holder deal 20% more damage.",
    fr: "Les capacités Plante du porteur infligent 20 % de dégâts en plus.",
    es: "Los movimientos de tipo Planta del portador causan un 20 % más de daño.",
  },
  "rock-incense": {
    en: "Rock-type moves of the holder deal 20% more damage.",
    fr: "Les capacités Roche du porteur infligent 20 % de dégâts en plus.",
    es: "Los movimientos de tipo Roca del portador causan un 20 % más de daño.",
  },
  "wave-incense": {
    en: "Water-type moves of the holder deal 20% more damage.",
    fr: "Les capacités Eau du porteur infligent 20 % de dégâts en plus.",
    es: "Los movimientos de tipo Agua del portador causan un 20 % más de daño.",
  },
  // Plan 260: the Plate fixes Arceus's form (type) at battle start and can't leave it.
  "sky-plate": {
    en: "Flying-type moves of the holder deal 20% more damage. Arceus holding it takes that type, and so does Judgment.",
    fr: "Les capacités Vol du porteur infligent 20 % de dégâts en plus. Arceus qui la tient prend ce type, son Jugement aussi.",
    es: "Los movimientos de tipo Volador del portador causan un 20 % más de daño. Arceus adopta ese tipo al llevarla, y también su Sentencia.",
  },
  "draco-plate": {
    en: "Dragon-type moves of the holder deal 20% more damage. Arceus holding it takes that type, and so does Judgment.",
    fr: "Les capacités Dragon du porteur infligent 20 % de dégâts en plus. Arceus qui la tient prend ce type, son Jugement aussi.",
    es: "Los movimientos de tipo Dragón del portador causan un 20 % más de daño. Arceus adopta ese tipo al llevarla, y también su Sentencia.",
  },
  "mind-plate": {
    en: "Psychic-type moves of the holder deal 20% more damage. Arceus holding it takes that type, and so does Judgment.",
    fr: "Les capacités Psy du porteur infligent 20 % de dégâts en plus. Arceus qui la tient prend ce type, son Jugement aussi.",
    es: "Los movimientos de tipo Psíquico del portador causan un 20 % más de daño. Arceus adopta ese tipo al llevarla, y también su Sentencia.",
  },
  "spooky-plate": {
    en: "Ghost-type moves of the holder deal 20% more damage. Arceus holding it takes that type, and so does Judgment.",
    fr: "Les capacités Spectre du porteur infligent 20 % de dégâts en plus. Arceus qui la tient prend ce type, son Jugement aussi.",
    es: "Los movimientos de tipo Fantasma del portador causan un 20 % más de daño. Arceus adopta ese tipo al llevarla, y también su Sentencia.",
  },
  "iron-plate": {
    en: "Steel-type moves of the holder deal 20% more damage. Arceus holding it takes that type, and so does Judgment.",
    fr: "Les capacités Acier du porteur infligent 20 % de dégâts en plus. Arceus qui la tient prend ce type, son Jugement aussi.",
    es: "Los movimientos de tipo Acero del portador causan un 20 % más de daño. Arceus adopta ese tipo al llevarla, y también su Sentencia.",
  },
  "flame-plate": {
    en: "Fire-type moves of the holder deal 20% more damage. Arceus holding it takes that type, and so does Judgment.",
    fr: "Les capacités Feu du porteur infligent 20 % de dégâts en plus. Arceus qui la tient prend ce type, son Jugement aussi.",
    es: "Los movimientos de tipo Fuego del portador causan un 20 % más de daño. Arceus adopta ese tipo al llevarla, y también su Sentencia.",
  },
  "icicle-plate": {
    en: "Ice-type moves of the holder deal 20% more damage. Arceus holding it takes that type, and so does Judgment.",
    fr: "Les capacités Glace du porteur infligent 20 % de dégâts en plus. Arceus qui la tient prend ce type, son Jugement aussi.",
    es: "Los movimientos de tipo Hielo del portador causan un 20 % más de daño. Arceus adopta ese tipo al llevarla, y también su Sentencia.",
  },
  "meadow-plate": {
    en: "Grass-type moves of the holder deal 20% more damage. Arceus holding it takes that type, and so does Judgment.",
    fr: "Les capacités Plante du porteur infligent 20 % de dégâts en plus. Arceus qui la tient prend ce type, son Jugement aussi.",
    es: "Los movimientos de tipo Planta del portador causan un 20 % más de daño. Arceus adopta ese tipo al llevarla, y también su Sentencia.",
  },
  "splash-plate": {
    en: "Water-type moves of the holder deal 20% more damage. Arceus holding it takes that type, and so does Judgment.",
    fr: "Les capacités Eau du porteur infligent 20 % de dégâts en plus. Arceus qui la tient prend ce type, son Jugement aussi.",
    es: "Los movimientos de tipo Agua del portador causan un 20 % más de daño. Arceus adopta ese tipo al llevarla, y también su Sentencia.",
  },
  "insect-plate": {
    en: "Bug-type moves of the holder deal 20% more damage. Arceus holding it takes that type, and so does Judgment.",
    fr: "Les capacités Insecte du porteur infligent 20 % de dégâts en plus. Arceus qui la tient prend ce type, son Jugement aussi.",
    es: "Los movimientos de tipo Bicho del portador causan un 20 % más de daño. Arceus adopta ese tipo al llevarla, y también su Sentencia.",
  },
  "dread-plate": {
    en: "Dark-type moves of the holder deal 20% more damage. Arceus holding it takes that type, and so does Judgment.",
    fr: "Les capacités Ténèbres du porteur infligent 20 % de dégâts en plus. Arceus qui la tient prend ce type, son Jugement aussi.",
    es: "Los movimientos de tipo Siniestro del portador causan un 20 % más de daño. Arceus adopta ese tipo al llevarla, y también su Sentencia.",
  },
  "fist-plate": {
    en: "Fighting-type moves of the holder deal 20% more damage. Arceus holding it takes that type, and so does Judgment.",
    fr: "Les capacités Combat du porteur infligent 20 % de dégâts en plus. Arceus qui la tient prend ce type, son Jugement aussi.",
    es: "Los movimientos de tipo Lucha del portador causan un 20 % más de daño. Arceus adopta ese tipo al llevarla, y también su Sentencia.",
  },
  "stone-plate": {
    en: "Rock-type moves of the holder deal 20% more damage. Arceus holding it takes that type, and so does Judgment.",
    fr: "Les capacités Roche du porteur infligent 20 % de dégâts en plus. Arceus qui la tient prend ce type, son Jugement aussi.",
    es: "Los movimientos de tipo Roca del portador causan un 20 % más de daño. Arceus adopta ese tipo al llevarla, y también su Sentencia.",
  },
  "earth-plate": {
    en: "Ground-type moves of the holder deal 20% more damage. Arceus holding it takes that type, and so does Judgment.",
    fr: "Les capacités Sol du porteur infligent 20 % de dégâts en plus. Arceus qui la tient prend ce type, son Jugement aussi.",
    es: "Los movimientos de tipo Tierra del portador causan un 20 % más de daño. Arceus adopta ese tipo al llevarla, y también su Sentencia.",
  },
  "toxic-plate": {
    en: "Poison-type moves of the holder deal 20% more damage. Arceus holding it takes that type, and so does Judgment.",
    fr: "Les capacités Poison du porteur infligent 20 % de dégâts en plus. Arceus qui la tient prend ce type, son Jugement aussi.",
    es: "Los movimientos de tipo Veneno del portador causan un 20 % más de daño. Arceus adopta ese tipo al llevarla, y también su Sentencia.",
  },
  "pixie-plate": {
    en: "Fairy-type moves of the holder deal 20% more damage. Arceus holding it takes that type, and so does Judgment.",
    fr: "Les capacités Fée du porteur infligent 20 % de dégâts en plus. Arceus qui la tient prend ce type, son Jugement aussi.",
    es: "Los movimientos de tipo Hada del portador causan un 20 % más de daño. Arceus adopta ese tipo al llevarla, y también su Sentencia.",
  },
  "zap-plate": {
    en: "Electric-type moves of the holder deal 20% more damage. Arceus holding it takes that type, and so does Judgment.",
    fr: "Les capacités Électrik du porteur infligent 20 % de dégâts en plus. Arceus qui la tient prend ce type, son Jugement aussi.",
    es: "Los movimientos de tipo Eléctrico del portador causan un 20 % más de daño. Arceus adopta ese tipo al llevarla, y también su Sentencia.",
  },
  // Plan 260: the orb fixes the Origin Forme at battle start and can't leave Giratina.
  "griseous-orb": {
    en: "Giratina holding it fights in its Origin Forme and deals 20% more damage with Dragon- and Ghost-type moves.",
    fr: "Giratina qui le tient combat sous sa Forme Originelle et inflige 20 % de dégâts en plus avec ses capacités Dragon et Spectre.",
    es: "Si Giratina lo lleva, combate en su Forma Origen y causa un 20 % más de daño con sus movimientos de tipo Dragón y Fantasma.",
  },
  // Plan 314: the items that fix a form at battle start and never leave their Pokémon.
  "adamant-crystal": {
    en: "Dialga holding it fights in its Origin Forme and deals 20% more damage with Dragon- and Steel-type moves.",
    fr: "Dialga qui le tient combat sous sa Forme Originelle et inflige 20 % de dégâts en plus avec ses capacités Dragon et Acier.",
    es: "Si Dialga lo lleva, combate en su Forma Origen y causa un 20 % más de daño con sus movimientos de tipo Dragón y Acero.",
  },
  "lustrous-globe": {
    en: "Palkia holding it fights in its Origin Forme and deals 20% more damage with Dragon- and Water-type moves.",
    fr: "Palkia qui le tient combat sous sa Forme Originelle et inflige 20 % de dégâts en plus avec ses capacités Dragon et Eau.",
    es: "Si Palkia lo lleva, combate en su Forma Origen y causa un 20 % más de daño con sus movimientos de tipo Dragón y Agua.",
  },
  "rusted-sword": {
    en: "Zacian holding it fights as Crowned Sword, Fairy and Steel type; its Iron Head becomes Behemoth Blade.",
    fr: "Zacian qui la tient combat sous sa forme Épée Suprême, de types Fée et Acier ; sa Tête de Fer devient Gladius Maximus.",
    es: "Si Zacian la lleva, combate como Espada Suprema, de tipo Hada y Acero; su Cabeza de Hierro pasa a ser Tajo Supremo.",
  },
  "rusted-shield": {
    en: "Zamazenta holding it fights as Crowned Shield, Fighting and Steel type; its Iron Head becomes Behemoth Bash.",
    fr: "Zamazenta qui le tient combat sous sa forme Bouclier Suprême, de types Combat et Acier ; sa Tête de Fer devient Aegis Maxima.",
    es: "Si Zamazenta lo lleva, combate como Escudo Supremo, de tipo Lucha y Acero; su Cabeza de Hierro pasa a ser Embate Supremo.",
  },
  "wellspring-mask": {
    en: "Ogerpon wearing it gains the Water type and the Water Absorb Ability. Its moves deal 20% more damage and Ivy Cudgel takes that type.",
    fr: "Ogerpon qui le porte gagne le type Eau et le talent Absorbe-Eau. Ses capacités infligent 20 % de dégâts en plus et sa Massue Liane prend ce type.",
    es: "Si Ogerpon la lleva, gana el tipo Agua y la habilidad Absorbe Agua. Sus movimientos causan un 20 % más de daño y su Garrote Liana adopta ese tipo.",
  },
  "hearthflame-mask": {
    en: "Ogerpon wearing it gains the Fire type and the Mold Breaker Ability. Its moves deal 20% more damage and Ivy Cudgel takes that type.",
    fr: "Ogerpon qui le porte gagne le type Feu et le talent Brise Moule. Ses capacités infligent 20 % de dégâts en plus et sa Massue Liane prend ce type.",
    es: "Si Ogerpon la lleva, gana el tipo Fuego y la habilidad Rompemoldes. Sus movimientos causan un 20 % más de daño y su Garrote Liana adopta ese tipo.",
  },
  "cornerstone-mask": {
    en: "Ogerpon wearing it gains the Rock type and the Sturdy Ability. Its moves deal 20% more damage and Ivy Cudgel takes that type.",
    fr: "Ogerpon qui le porte gagne le type Roche et le talent Fermeté. Ses capacités infligent 20 % de dégâts en plus et sa Massue Liane prend ce type.",
    es: "Si Ogerpon la lleva, gana el tipo Roca y la habilidad Robustez. Sus movimientos causan un 20 % más de daño y su Garrote Liana adopta ese tipo.",
  },
  "bug-memory": {
    en: "Silvally holding it becomes Bug type, and so does its Multi-Attack.",
    fr: "Silvallié qui la tient devient de type Insecte, son Coup Varia-Type aussi.",
    es: "Si Silvally lo lleva, pasa a ser de tipo Bicho, y también su Multiataque.",
  },
  "dark-memory": {
    en: "Silvally holding it becomes Dark type, and so does its Multi-Attack.",
    fr: "Silvallié qui la tient devient de type Ténèbres, son Coup Varia-Type aussi.",
    es: "Si Silvally lo lleva, pasa a ser de tipo Siniestro, y también su Multiataque.",
  },
  "dragon-memory": {
    en: "Silvally holding it becomes Dragon type, and so does its Multi-Attack.",
    fr: "Silvallié qui la tient devient de type Dragon, son Coup Varia-Type aussi.",
    es: "Si Silvally lo lleva, pasa a ser de tipo Dragón, y también su Multiataque.",
  },
  "electric-memory": {
    en: "Silvally holding it becomes Electric type, and so does its Multi-Attack.",
    fr: "Silvallié qui la tient devient de type Électrik, son Coup Varia-Type aussi.",
    es: "Si Silvally lo lleva, pasa a ser de tipo Eléctrico, y también su Multiataque.",
  },
  "fairy-memory": {
    en: "Silvally holding it becomes Fairy type, and so does its Multi-Attack.",
    fr: "Silvallié qui la tient devient de type Fée, son Coup Varia-Type aussi.",
    es: "Si Silvally lo lleva, pasa a ser de tipo Hada, y también su Multiataque.",
  },
  "fighting-memory": {
    en: "Silvally holding it becomes Fighting type, and so does its Multi-Attack.",
    fr: "Silvallié qui la tient devient de type Combat, son Coup Varia-Type aussi.",
    es: "Si Silvally lo lleva, pasa a ser de tipo Lucha, y también su Multiataque.",
  },
  "fire-memory": {
    en: "Silvally holding it becomes Fire type, and so does its Multi-Attack.",
    fr: "Silvallié qui la tient devient de type Feu, son Coup Varia-Type aussi.",
    es: "Si Silvally lo lleva, pasa a ser de tipo Fuego, y también su Multiataque.",
  },
  "flying-memory": {
    en: "Silvally holding it becomes Flying type, and so does its Multi-Attack.",
    fr: "Silvallié qui la tient devient de type Vol, son Coup Varia-Type aussi.",
    es: "Si Silvally lo lleva, pasa a ser de tipo Volador, y también su Multiataque.",
  },
  "ghost-memory": {
    en: "Silvally holding it becomes Ghost type, and so does its Multi-Attack.",
    fr: "Silvallié qui la tient devient de type Spectre, son Coup Varia-Type aussi.",
    es: "Si Silvally lo lleva, pasa a ser de tipo Fantasma, y también su Multiataque.",
  },
  "grass-memory": {
    en: "Silvally holding it becomes Grass type, and so does its Multi-Attack.",
    fr: "Silvallié qui la tient devient de type Plante, son Coup Varia-Type aussi.",
    es: "Si Silvally lo lleva, pasa a ser de tipo Planta, y también su Multiataque.",
  },
  "ground-memory": {
    en: "Silvally holding it becomes Ground type, and so does its Multi-Attack.",
    fr: "Silvallié qui la tient devient de type Sol, son Coup Varia-Type aussi.",
    es: "Si Silvally lo lleva, pasa a ser de tipo Tierra, y también su Multiataque.",
  },
  "ice-memory": {
    en: "Silvally holding it becomes Ice type, and so does its Multi-Attack.",
    fr: "Silvallié qui la tient devient de type Glace, son Coup Varia-Type aussi.",
    es: "Si Silvally lo lleva, pasa a ser de tipo Hielo, y también su Multiataque.",
  },
  "poison-memory": {
    en: "Silvally holding it becomes Poison type, and so does its Multi-Attack.",
    fr: "Silvallié qui la tient devient de type Poison, son Coup Varia-Type aussi.",
    es: "Si Silvally lo lleva, pasa a ser de tipo Veneno, y también su Multiataque.",
  },
  "psychic-memory": {
    en: "Silvally holding it becomes Psychic type, and so does its Multi-Attack.",
    fr: "Silvallié qui la tient devient de type Psy, son Coup Varia-Type aussi.",
    es: "Si Silvally lo lleva, pasa a ser de tipo Psíquico, y también su Multiataque.",
  },
  "rock-memory": {
    en: "Silvally holding it becomes Rock type, and so does its Multi-Attack.",
    fr: "Silvallié qui la tient devient de type Roche, son Coup Varia-Type aussi.",
    es: "Si Silvally lo lleva, pasa a ser de tipo Roca, y también su Multiataque.",
  },
  "steel-memory": {
    en: "Silvally holding it becomes Steel type, and so does its Multi-Attack.",
    fr: "Silvallié qui la tient devient de type Acier, son Coup Varia-Type aussi.",
    es: "Si Silvally lo lleva, pasa a ser de tipo Acero, y también su Multiataque.",
  },
  "water-memory": {
    en: "Silvally holding it becomes Water type, and so does its Multi-Attack.",
    fr: "Silvallié qui la tient devient de type Eau, son Coup Varia-Type aussi.",
    es: "Si Silvally lo lleva, pasa a ser de tipo Agua, y también su Multiataque.",
  },
  // Plan 260: Speed becomes the Charge Time gain on the grid.
  "iron-ball": {
    en: "The holder gains Charge Time at half speed and is grounded: Ground moves hit it, entry hazards affect it.",
    fr: "Le porteur gagne ses CT deux fois moins vite et reste au sol : les capacités Sol le touchent, les pièges au sol l'affectent.",
    es: "El portador gana CT a la mitad de velocidad y queda en el suelo: los movimientos de tipo Tierra le alcanzan y las trampas le afectan.",
  },
  // Plan 260: no priority on the grid, "moves last" becomes a slower turn (mirror of Frein).
  "full-incense": {
    en: "The holder gains Charge Time 20% slower.",
    fr: "Le porteur gagne ses CT 20 % moins vite.",
    es: "El portador gana CT un 20 % más despacio.",
  },
  "lagging-tail": {
    en: "The holder gains Charge Time 20% slower.",
    fr: "Le porteur gagne ses CT 20 % moins vite.",
    es: "El portador gana CT un 20 % más despacio.",
  },
  // Plan 260: "each turn" becomes the holder's own turn end.
  "sticky-barb": {
    en: "At the end of the holder's turn, it loses 1/8 of its max HP. An attacker without an item that hits it by contact takes the barb.",
    fr: "À la fin de son tour, le porteur perd 1/8 de ses PV max. Un attaquant sans objet qui le frappe au contact lui prend les Piquants.",
    es: "Al final de su turno, el portador pierde 1/8 de sus PS máx. Un atacante sin objeto que lo golpea por contacto se queda la Lapa.",
  },
  // Plan 261: the gems follow the Gen 6+ rule, ×1.3 instead of the Gen 5 ×1.5.
  "fighting-gem": {
    en: "The holder's first damaging Fighting-type move deals 30% more damage; the gem is then spent.",
    fr: "La première capacité offensive Combat du porteur inflige 30 % de dégâts en plus ; le joyau est alors consommé.",
    es: "El primer movimiento ofensivo de tipo Lucha del portador causa un 30 % más de daño; la gema se gasta.",
  },
  "flying-gem": {
    en: "The holder's first damaging Flying-type move deals 30% more damage; the gem is then spent.",
    fr: "La première capacité offensive Vol du porteur inflige 30 % de dégâts en plus ; le joyau est alors consommé.",
    es: "El primer movimiento ofensivo de tipo Volador del portador causa un 30 % más de daño; la gema se gasta.",
  },
  "poison-gem": {
    en: "The holder's first damaging Poison-type move deals 30% more damage; the gem is then spent.",
    fr: "La première capacité offensive Poison du porteur inflige 30 % de dégâts en plus ; le joyau est alors consommé.",
    es: "El primer movimiento ofensivo de tipo Veneno del portador causa un 30 % más de daño; la gema se gasta.",
  },
  "ground-gem": {
    en: "The holder's first damaging Ground-type move deals 30% more damage; the gem is then spent.",
    fr: "La première capacité offensive Sol du porteur inflige 30 % de dégâts en plus ; le joyau est alors consommé.",
    es: "El primer movimiento ofensivo de tipo Tierra del portador causa un 30 % más de daño; la gema se gasta.",
  },
  "rock-gem": {
    en: "The holder's first damaging Rock-type move deals 30% more damage; the gem is then spent.",
    fr: "La première capacité offensive Roche du porteur inflige 30 % de dégâts en plus ; le joyau est alors consommé.",
    es: "El primer movimiento ofensivo de tipo Roca del portador causa un 30 % más de daño; la gema se gasta.",
  },
  "bug-gem": {
    en: "The holder's first damaging Bug-type move deals 30% more damage; the gem is then spent.",
    fr: "La première capacité offensive Insecte du porteur inflige 30 % de dégâts en plus ; le joyau est alors consommé.",
    es: "El primer movimiento ofensivo de tipo Bicho del portador causa un 30 % más de daño; la gema se gasta.",
  },
  "ghost-gem": {
    en: "The holder's first damaging Ghost-type move deals 30% more damage; the gem is then spent.",
    fr: "La première capacité offensive Spectre du porteur inflige 30 % de dégâts en plus ; le joyau est alors consommé.",
    es: "El primer movimiento ofensivo de tipo Fantasma del portador causa un 30 % más de daño; la gema se gasta.",
  },
  "steel-gem": {
    en: "The holder's first damaging Steel-type move deals 30% more damage; the gem is then spent.",
    fr: "La première capacité offensive Acier du porteur inflige 30 % de dégâts en plus ; le joyau est alors consommé.",
    es: "El primer movimiento ofensivo de tipo Acero del portador causa un 30 % más de daño; la gema se gasta.",
  },
  "fire-gem": {
    en: "The holder's first damaging Fire-type move deals 30% more damage; the gem is then spent.",
    fr: "La première capacité offensive Feu du porteur inflige 30 % de dégâts en plus ; le joyau est alors consommé.",
    es: "El primer movimiento ofensivo de tipo Fuego del portador causa un 30 % más de daño; la gema se gasta.",
  },
  "water-gem": {
    en: "The holder's first damaging Water-type move deals 30% more damage; the gem is then spent.",
    fr: "La première capacité offensive Eau du porteur inflige 30 % de dégâts en plus ; le joyau est alors consommé.",
    es: "El primer movimiento ofensivo de tipo Agua del portador causa un 30 % más de daño; la gema se gasta.",
  },
  "grass-gem": {
    en: "The holder's first damaging Grass-type move deals 30% more damage; the gem is then spent.",
    fr: "La première capacité offensive Plante du porteur inflige 30 % de dégâts en plus ; le joyau est alors consommé.",
    es: "El primer movimiento ofensivo de tipo Planta del portador causa un 30 % más de daño; la gema se gasta.",
  },
  "electric-gem": {
    en: "The holder's first damaging Electric-type move deals 30% more damage; the gem is then spent.",
    fr: "La première capacité offensive Électrik du porteur inflige 30 % de dégâts en plus ; le joyau est alors consommé.",
    es: "El primer movimiento ofensivo de tipo Eléctrico del portador causa un 30 % más de daño; la gema se gasta.",
  },
  "psychic-gem": {
    en: "The holder's first damaging Psychic-type move deals 30% more damage; the gem is then spent.",
    fr: "La première capacité offensive Psy du porteur inflige 30 % de dégâts en plus ; le joyau est alors consommé.",
    es: "El primer movimiento ofensivo de tipo Psíquico del portador causa un 30 % más de daño; la gema se gasta.",
  },
  "ice-gem": {
    en: "The holder's first damaging Ice-type move deals 30% more damage; the gem is then spent.",
    fr: "La première capacité offensive Glace du porteur inflige 30 % de dégâts en plus ; le joyau est alors consommé.",
    es: "El primer movimiento ofensivo de tipo Hielo del portador causa un 30 % más de daño; la gema se gasta.",
  },
  "dragon-gem": {
    en: "The holder's first damaging Dragon-type move deals 30% more damage; the gem is then spent.",
    fr: "La première capacité offensive Dragon du porteur inflige 30 % de dégâts en plus ; le joyau est alors consommé.",
    es: "El primer movimiento ofensivo de tipo Dragón del portador causa un 30 % más de daño; la gema se gasta.",
  },
  "dark-gem": {
    en: "The holder's first damaging Dark-type move deals 30% more damage; the gem is then spent.",
    fr: "La première capacité offensive Ténèbres du porteur inflige 30 % de dégâts en plus ; le joyau est alors consommé.",
    es: "El primer movimiento ofensivo de tipo Siniestro del portador causa un 30 % más de daño; la gema se gasta.",
  },
  // Plan 262: same Gen 6+ rule as the other gems.
  "fairy-gem": {
    en: "The holder's first damaging Fairy-type move deals 30% more damage; the gem is then spent.",
    fr: "La première capacité offensive Fée du porteur inflige 30 % de dégâts en plus ; le joyau est alors consommé.",
    es: "El primer movimiento ofensivo de tipo Hada del portador causa un 30 % más de daño; la gema se gasta.",
  },
  // Plan 316.
  "ring-target": {
    en: "The holder's types no longer make it immune to anything: Ground moves hit a Flying type, Normal moves hit a Ghost type. Immunities from its Ability remain.",
    fr: "Les types du porteur ne l'immunisent plus contre rien : une capacité Sol touche un type Vol, une capacité Normal touche un type Spectre. Les immunités de son talent restent.",
    es: "Los tipos del portador ya no lo hacen inmune a nada: los movimientos de tipo Tierra alcanzan a un tipo Volador, los de tipo Normal a un tipo Fantasma. Las inmunidades de su habilidad se mantienen.",
  },
  "eject-pack": {
    en: "When one of the holder's stats is lowered, it is teleported to a free tile of its starting zone, then the item is consumed.",
    fr: "Quand une statistique du porteur baisse, il est téléporté sur une case libre de sa zone de placement, puis l'objet est consommé.",
    es: "Cuando baja una característica del portador, se teletransporta a una casilla libre de su zona de colocación y el objeto se consume.",
  },
  "room-service": {
    en: "When the holder stands in a Trick Room zone, its Speed drops by 1 stage, then the item is consumed.",
    fr: "Quand le porteur se trouve dans une zone de Distorsion, sa Vitesse baisse d'un cran, puis l'objet est consommé.",
    es: "Cuando el portador está en una zona de Espacio Raro, su Velocidad baja un nivel y el objeto se consume.",
  },
  "ability-shield": {
    en: "The holder's Ability can't be replaced, suppressed or ignored.",
    fr: "Le talent du porteur ne peut être ni remplacé, ni supprimé, ni ignoré.",
    es: "La habilidad del portador no se puede cambiar, anular ni ignorar.",
  },
  "mirror-herb": {
    en: "When a foe within 3 tiles raises its stats, the holder gains the same boosts, then the item is consumed.",
    fr: "Quand un adversaire à 3 cases ou moins augmente ses statistiques, le porteur gagne les mêmes hausses, puis l'objet est consommé.",
    es: "Cuando un rival a 3 casillas o menos sube sus características, el portador obtiene las mismas subidas y el objeto se consume.",
  },
  "macho-brace": {
    en: "The holder gains Charge Time at half speed.",
    fr: "Le porteur gagne ses CT deux fois moins vite.",
    es: "El portador gana CT a la mitad de velocidad.",
  },
  "power-weight": {
    en: "The holder gains Charge Time at half speed.",
    fr: "Le porteur gagne ses CT deux fois moins vite.",
    es: "El portador gana CT a la mitad de velocidad.",
  },
  "power-bracer": {
    en: "The holder gains Charge Time at half speed.",
    fr: "Le porteur gagne ses CT deux fois moins vite.",
    es: "El portador gana CT a la mitad de velocidad.",
  },
  "power-belt": {
    en: "The holder gains Charge Time at half speed.",
    fr: "Le porteur gagne ses CT deux fois moins vite.",
    es: "El portador gana CT a la mitad de velocidad.",
  },
  "power-lens": {
    en: "The holder gains Charge Time at half speed.",
    fr: "Le porteur gagne ses CT deux fois moins vite.",
    es: "El portador gana CT a la mitad de velocidad.",
  },
  "power-band": {
    en: "The holder gains Charge Time at half speed.",
    fr: "Le porteur gagne ses CT deux fois moins vite.",
    es: "El portador gana CT a la mitad de velocidad.",
  },
  "power-anklet": {
    en: "The holder gains Charge Time at half speed.",
    fr: "Le porteur gagne ses CT deux fois moins vite.",
    es: "El portador gana CT a la mitad de velocidad.",
  },
  // PokeAPI has no English text for these, and nothing for the last one.
  "blunder-policy": {
    en: "When the holder's move misses, its Speed rises by 2 stages, then the item is consumed.",
    fr: "Quand une capacité du porteur rate, sa Vitesse monte de 2 crans, puis l'objet est consommé.",
    es: "Cuando falla un movimiento del portador, su Velocidad sube 2 niveles y el objeto se consume.",
  },
  "throat-spray": {
    en: "When the holder uses a sound move, its Sp. Atk rises by 1 stage, then the item is consumed.",
    fr: "Quand le porteur utilise une capacité sonore, son Attaque Spéciale monte d'un cran, puis l'objet est consommé.",
    es: "Cuando el portador usa un movimiento de sonido, su Ataque Especial sube 1 nivel y el objeto se consume.",
  },
  "utility-umbrella": {
    en: "The holder is unaffected by the effects of sun and rain.",
    fr: "Le porteur ne subit pas les effets du soleil ni de la pluie.",
    es: "Al portador no le afectan ni el sol ni la lluvia.",
  },
  "booster-energy": {
    en: "Keeps the holder's Protosynthesis or Quark Drive active, without sun or Electric Terrain.",
    fr: "Garde actif le talent Paléosynthèse ou Charge Quantique du porteur, sans soleil ni Champ Électrifié.",
    es: "Mantiene activa la habilidad Paleosíntesis o Carga Cuark del portador, sin sol ni Campo Eléctrico.",
  },
  // No switching here: the trap itself never takes hold.
  "shed-shell": {
    en: "The holder can't be trapped: no move or Ability keeps it from moving.",
    fr: "Le porteur ne peut pas être piégé : ni capacité ni talent ne l'empêchent de se déplacer.",
    es: "El portador no puede quedar atrapado: ningún movimiento ni habilidad le impide desplazarse.",
  },
  // The English text goes on about evolving and breeding.
  "kings-rock": {
    en: "Held: Damaging moves gain a 10% chance to make their target flinch.",
    fr: "Objet à tenir. Peut apeurer l’ennemi lorsque le porteur lui inflige des dégâts.",
    es: "El Pokémon que la lleva puede amedrentar al Pokémon al que le inflige daño.",
  },
  "razor-fang": {
    en: "Held: Damaging moves gain a 10% chance to make their target flinch.",
    fr: "Objet à tenir. Peut apeurer l’ennemi quand le porteur lui inflige des dégâts.",
    es: "Si lo lleva un Pokémon, puede amedrentar al objetivo al infligirle daño.",
  },
  "sea-incense": {
    en: "Held: Water-Type moves from holder do 20% more damage.",
    fr: "Objet à tenir. Un encens au parfum curieux augmentant la puissance des capacités de type Eau.",
    es: "Tiene un curioso aroma que potencia los movimientos de tipo Agua. Debe llevarlo un Pokémon.",
  },
  "light-ball": {
    en: "Doubles Pikachu’s Attack and Special Attack.",
    fr: "Objet à faire tenir à Pikachu. Un orbe énigmatique qui augmente son Attaque et son Attaque Spéciale.",
    es: "Asombrosa esfera que debe llevar Pikachu y que aumenta su Ataque y su Ataque Especial.",
  },
  "metal-powder": {
    en: "Doubles Ditto’s Defense. The boost is lost after transforming.",
    fr: "Objet à faire tenir à Métamorph. Cette poudre étrange, très fine mais résistante, augmente sa Défense.",
    es: "Debe llevarlo Ditto. Es un polvo muy fino, pero a la vez poderoso, que aumenta su Defensa.",
  },
  "razor-claw": {
    en: "Held: Raises the holder’s critical hit ratio by one stage.",
    fr: "Objet à tenir. Une griffe crochue et pointue augmentant le taux de critiques.",
    es: "Aumenta la probabilidad de que el Pokémon que la lleve consiga un golpe crítico.",
  },
  "lax-incense": {
    en: "Held: Opponents' moves are 10% less accurate against the holder.",
    fr: "Objet à tenir. Le parfum trompeur de cet encens baisse la Précision de l’ennemi.",
    es: "Debe llevarlo un Pokémon. Su peculiar aroma reduce la Precisión del objetivo.",
  },
  "deep-sea-tooth": {
    en: "Doubles Clamperl’s Special Attack.",
    fr: "Objet à faire tenir à Coquiperl. Une dent de couleur argent qui augmente son Attaque Spéciale.",
    es: "Tiene el brillo afilado de la plata y debe llevarlo Clamperl. Sube el Ataque Especial.",
  },
  "deep-sea-scale": {
    en: "Doubles Clamperl’s Special Defense.",
    fr: "Objet à faire tenir à Coquiperl. Une écaille de couleur rose qui augmente sa Défense Spéciale.",
    es: "Tiene un débil brillo rosado y debe llevarla Clamperl. Sube la Defensa Especial.",
  },
};

/** Same contract, for moves: the official text tells of a mechanic the game does not have. */
export const MOVE_DESCRIPTION_OVERRIDES: Readonly<Record<string, DescriptionOverride>> = {
  // Moves the recent games dropped: their official French and Spanish texts only say so (plan 340).
  barrier: {
    en: "Raises the user's Defense by 2.",
    fr: "Monte la Défense du lanceur de 2 crans.",
    es: "Sube 2 niveles la Defensa del usuario.",
  },
  flash: {
    en: "Lowers the accuracy of nearby Pokémon by 1.",
    fr: "Baisse d'un cran la Précision des Pokémon alentour.",
    es: "Baja un nivel la Precisión de los Pokémon cercanos.",
  },
  "ice-ball": {
    en: "Power doubles with each hit in a row.",
    fr: "La puissance double à chaque coup réussi à la suite.",
    es: "La potencia se duplica con cada golpe acertado seguido.",
  },
  "karate-chop": {
    en: "High critical hit ratio.",
    fr: "Taux de critique élevé.",
    es: "Alta probabilidad de golpe crítico.",
  },
  magnitude: {
    en: "Hits nearby Pokémon. Power varies.",
    fr: "Frappe les Pokémon alentour avec une puissance tirée au hasard.",
    es: "Golpea a los Pokémon cercanos con una potencia al azar.",
  },
  "mud-bomb": {
    en: "30% chance to lower the target's accuracy by 1.",
    fr: "30 % de chances de baisser la Précision de la cible d'un cran.",
    es: "30 % de probabilidad de bajar un nivel la Precisión del objetivo.",
  },
  assist: {
    en: "Uses a random move known by a team member.",
    fr: "Utilise une capacité au hasard parmi celles des alliés.",
    es: "Usa al azar un movimiento de sus aliados.",
  },
  bide: {
    en: "Waits 2 turns; deals double the damage taken.",
    fr: "Attend en encaissant les coups, puis rend le double des dégâts subis.",
    es: "Espera mientras recibe golpes y luego devuelve el doble del daño recibido.",
  },
  camouflage: {
    en: "Changes user's type by terrain (default Normal).",
    fr: "Le lanceur prend un type qui dépend du terrain.",
    es: "El usuario adopta un tipo que depende del terreno.",
  },
  captivate: {
    en: "Lowers the foe(s) Sp. Atk by 2 if opposite gender.",
    fr: "Baisse de 2 crans l'Attaque Spéciale des cibles du sexe opposé.",
    es: "Baja 2 niveles el Ataque Especial de los objetivos del sexo opuesto.",
  },
  clamp: {
    en: "Traps and damages the target for 4-5 turns.",
    fr: "Piège la cible et la blesse à chaque tour.",
    es: "Atrapa al objetivo y lo daña cada turno.",
  },
  "comet-punch": {
    en: "Hits 2-5 times in one turn.",
    fr: "Frappe de 2 à 5 fois.",
    es: "Golpea de 2 a 5 veces.",
  },
  "dizzy-punch": {
    en: "20% chance to confuse the target.",
    fr: "20 % de chances de rendre la cible confuse.",
    es: "20 % de probabilidad de confundir al objetivo.",
  },
  "double-slap": {
    en: "Hits 2-5 times in one turn.",
    fr: "Frappe de 2 à 5 fois.",
    es: "Golpea de 2 a 5 veces.",
  },
  "feint-attack": {
    en: "This move does not check accuracy.",
    fr: "Touche toujours sa cible.",
    es: "Nunca falla.",
  },
  "flame-burst": {
    en: "Damages Pokemon next to the target as well.",
    fr: "Blesse aussi les Pokémon autour de la cible.",
    es: "También daña a los Pokémon que rodean al objetivo.",
  },
  foresight: {
    en: "Fighting, Normal hit Ghost. Evasiveness ignored.",
    fr: "Les capacités Normal et Combat touchent la cible même de type Spectre, et son Esquive augmentée est ignorée.",
    es: "Los movimientos de tipo Normal y Lucha alcanzan al objetivo aunque sea de tipo Fantasma, y se ignora su Evasión aumentada.",
  },
  frustration: {
    en: "Max 102 power at minimum Happiness.",
    fr: "Un coup d'autant plus fort que le Pokémon n'aime pas son Dresseur. Puissance maximale : 102.",
    es: "Un golpe más fuerte cuanto menos quiere el Pokémon a su Entrenador. Potencia máxima: 102.",
  },
  "heart-swap": {
    en: "Swaps all stat changes with target.",
    fr: "Échange tous les changements de stats avec la cible.",
    es: "Intercambia todos los cambios de características con el objetivo.",
  },
  "mirror-move": {
    en: "User uses the target's last used move against it.",
    fr: "Utilise la dernière capacité de la cible.",
    es: "Usa el último movimiento del objetivo.",
  },
  "mirror-shot": {
    en: "30% chance to lower the target's accuracy by 1.",
    fr: "30 % de chances de baisser la Précision de la cible d'un cran.",
    es: "30 % de probabilidad de bajar un nivel la Precisión del objetivo.",
  },
  "natural-gift": {
    en: "Power and type depends on the user's Berry.",
    fr: "Le type et la puissance dépendent de la Baie tenue, qui est consommée.",
    es: "El tipo y la potencia dependen de la baya que lleva, que se consume.",
  },
  "psycho-boost": {
    en: "Lowers the user's Sp. Atk by 2.",
    fr: "Baisse l'Attaque Spéciale du lanceur de 2 crans.",
    es: "Baja 2 niveles el Ataque Especial del usuario.",
  },
  pursuit: {
    en: "Doubles in power if it hits the target in the back.",
    fr: "Puissance doublée si le coup touche la cible dans le dos.",
    es: "La potencia se duplica si golpea al objetivo por la espalda.",
  },
  rage: {
    en: "Raises the user's Attack by one stage when it is hit after using it.",
    fr: "L'Attaque du lanceur monte d'un cran quand il est touché après l'avoir utilisée.",
    es: "El Ataque del usuario sube un nivel cuando recibe un golpe tras usarlo.",
  },
  "razor-wind": {
    en: "Charges, then hits foe(s) turn 2. High crit ratio.",
    fr: "Se charge, puis frappe au tour suivant. Taux de critique élevé.",
    es: "Se carga y golpea en el turno siguiente. Alta probabilidad de golpe crítico.",
  },
  return: {
    en: "Max 102 power at maximum Happiness.",
    fr: "Un coup d'autant plus fort que le Pokémon aime son Dresseur. Puissance maximale : 102.",
    es: "Un golpe más fuerte cuanto más quiere el Pokémon a su Entrenador. Potencia máxima: 102.",
  },
  rototiller: {
    en: "Raises Atk/Sp. Atk of grounded Grass types by 1.",
    fr: "Monte d'un cran l'Attaque et l'Attaque Spéciale des Pokémon Plante au sol.",
    es: "Sube un nivel el Ataque y el Ataque Especial de los Pokémon de tipo Planta que estén en el suelo.",
  },
  "signal-beam": {
    en: "10% chance to confuse the target.",
    fr: "10 % de chances de rendre la cible confuse.",
    es: "10 % de probabilidad de confundir al objetivo.",
  },
  "silver-wind": {
    en: "10% chance to raise all stats by 1 (not acc/eva).",
    fr: "10 % de chances de monter d'un cran toutes les stats du lanceur, sauf la Précision et l'Esquive.",
    es: "10 % de probabilidad de subir un nivel todas las características del usuario, salvo Precisión y Evasión.",
  },
  snatch: {
    en: "User steals certain support moves to use itself.",
    fr: "Vole la prochaine capacité de soutien d'un autre Pokémon pour en profiter.",
    es: "Roba el próximo movimiento de apoyo de otro Pokémon para aprovecharlo.",
  },
  synchronoise: {
    en: "Hits adjacent Pokemon sharing the user's type.",
    fr: "Touche les Pokémon alentour qui partagent un type avec le lanceur.",
    es: "Alcanza a los Pokémon cercanos que comparten algún tipo con el usuario.",
  },
  "tail-glow": {
    en: "Raises the user's Sp. Atk by 3.",
    fr: "Monte l'Attaque Spéciale du lanceur de 3 crans.",
    es: "Sube 3 niveles el Ataque Especial del usuario.",
  },
  telekinesis: {
    en: "For 3 turns, target floats but moves can't miss it.",
    fr: "Fait flotter la cible : pendant 3 tours, elle ne peut plus esquiver.",
    es: "Hace flotar al objetivo: durante 3 turnos no puede esquivar.",
  },
  twineedle: {
    en: "Hits 2 times. Each hit has 20% chance to poison.",
    fr: "Frappe 2 fois, avec 20 % de chances d'empoisonner à chaque coup.",
    es: "Golpea 2 veces, con un 20 % de probabilidad de envenenar en cada golpe.",
  },
  "wake-up-slap": {
    en: "Power doubles if target is asleep, and wakes it.",
    fr: "Puissance doublée sur une cible endormie, qui se réveille.",
    es: "La potencia se duplica si el objetivo está dormido, y lo despierta.",
  },
  "water-sport": {
    en: "For 5 turns, Fire-type attacks have 1/3 power.",
    fr: "Affaiblit les capacités de type Feu pendant 5 tours.",
    es: "Debilita los movimientos de tipo Fuego durante 5 turnos.",
  },
  "wring-out": {
    en: "More power the more HP the target has left.",
    fr: "Plus la cible a de PV, plus le coup est puissant.",
    es: "Cuantos más PS le quedan al objetivo, más potente es el golpe.",
  },
  "rock-slide": {
    en: "Large boulders are hurled at the target, with a 20% chance to make it flinch.",
    fr: "Envoie de gros rochers sur la cible, avec 20 % de chances de l'apeurer.",
    es: "Lanza grandes pedruscos al objetivo, con un 20 % de probabilidad de amedrentarlo.",
  },
  "freeze-dry": {
    en: "The user rapidly cools the target. Super effective on Water types.",
    fr: "Refroidit violemment la cible. Super efficace sur les Pokémon de type Eau.",
    es: "Enfría súbitamente al objetivo. Es supereficaz contra Pokémon de tipo Agua.",
  },
  "toxic-thread": {
    en: "Shoots poisonous threads at the target, poisoning it and harshly lowering its Speed.",
    fr: "Tisse un fil imprégné de venin. Empoisonne la cible et baisse beaucoup sa Vitesse.",
    es: "Ataca al objetivo con hilillos venenosos que lo envenenan y reducen mucho su Velocidad.",
  },
  "behemoth-blade": {
    en: "The user becomes a gigantic sword and cuts the target.",
    fr: "Le lanceur se transforme en une immense épée et pourfend son adversaire.",
    es: "El usuario se convierte en una espada gigante para rebanar al objetivo.",
  },
  "behemoth-bash": {
    en: "The user becomes a gigantic shield and slams into the target.",
    fr: "Le lanceur se transforme en un immense bouclier et charge son adversaire.",
    es: "El usuario se convierte en un escudo gigante para golpear al objetivo.",
  },
  "dynamax-cannon": {
    en: "The user unleashes a strong beam from its core.",
    fr: "Le lanceur attaque en émettant un laser depuis son noyau.",
    es: "El usuario ataca emitiendo un rayo desde su núcleo.",
  },
  "salt-cure": {
    en: "The user covers the target in salt, which takes 1/16 of its max HP each turn, or 1/8 if it is a Water or Steel type. One salted Pokémon per user.",
    fr: "Le lanceur couvre la cible de sel, ce qui lui ôte 1/16 de ses PV max à chaque tour, ou 1/8 si elle est de type Eau ou Acier. Un seul Pokémon salé par lanceur.",
    es: "El usuario cubre de sal al objetivo, que pierde 1/16 de sus PS máximos cada turno, o 1/8 si es de tipo Agua o Acero. Un solo Pokémon en salazón por usuario.",
  },
  "revival-blessing": {
    en: "With a compassionate prayer, the user revives a fainted ally next to it with half its max HP. Works once per battle.",
    fr: "Dans un élan de compassion, le lanceur ranime un allié K.O. à côté de lui, avec la moitié de ses PV max. Une seule fois par combat.",
    es: "Con una plegaria compasiva, el usuario revive a un aliado debilitado a su lado con la mitad de sus PS máximos. Solo una vez por combate.",
  },
  "upper-hand": {
    en: "The user reacts to the slightest movement and strikes with its palm, making the target flinch. Fails unless the target's last action was an attack.",
    fr: "Le lanceur réagit au moindre mouvement et donne un coup de paume qui apeure la cible. Échoue si la dernière action de la cible n'était pas une attaque.",
    es: "El usuario reacciona al menor movimiento y golpea con la palma, lo que amedrenta al objetivo. Falla si la última acción del objetivo no fue un ataque.",
  },
};

/** PokeAPI has no Spanish text for these talents: the one it leaves empty, and nothing else, is filled. */
export const SPANISH_ABILITY_DESCRIPTIONS: Readonly<Record<string, string>> = {
  "anger-shell":
    "Cuando un ataque deja al Pokémon con la mitad de sus PS o menos, bajan su Defensa y su Defensa Especial, pero suben su Ataque, su Ataque Especial y su Velocidad.",
  "earth-eater":
    "Si lo alcanza un movimiento de tipo Tierra, el Pokémon recupera PS en vez de recibir daño.",
  electromorphosis:
    "Cuando el Pokémon recibe daño, se carga de electricidad y potencia su siguiente movimiento de tipo Eléctrico.",
  "fire-mane": "Potencia los movimientos de tipo Fuego del Pokémon un 50 %.",
  "good-as-gold":
    "Su cuerpo de oro puro y macizo hace al Pokémon inmune a los movimientos de estado de los demás.",
  "guard-dog":
    "Si el Pokémon sufre los efectos de Intimidación, sube su Ataque. Además, no le afectan los movimientos ni los objetos que obligan a cambiar de Pokémon.",
  "lingering-aroma":
    "Cuando el Pokémon recibe un ataque de contacto, la habilidad del atacante pasa a ser Olor Persistente.",
  "orichalcum-pulse":
    "El Pokémon invoca el sol al entrar en combate. Además, su Ataque aumenta cuando hace sol.",
  "purifying-salt":
    "Su sal pura protege al Pokémon de los problemas de estado y reduce a la mitad el daño que recibe de los movimientos de tipo Fantasma.",
  "rocky-payload": "Potencia los movimientos de tipo Roca del Pokémon un 50 %.",
  sharpness: "Potencia los movimientos cortantes del Pokémon un 50 %.",
  "thermal-exchange":
    "Cuando lo alcanza un movimiento de tipo Fuego, sube el Ataque del Pokémon. Además, no puede sufrir quemaduras.",
  "toxic-chain":
    "Gracias al poder de su cadena impregnada de toxinas, el Pokémon puede envenenar gravemente al objetivo al que alcance con un movimiento.",
  "well-baked-body":
    "Si lo alcanza un movimiento de tipo Fuego, el Pokémon no recibe daño y su Defensa sube mucho.",
  "wind-power":
    "Cuando lo alcanza un movimiento de viento, el Pokémon se carga de electricidad y potencia su siguiente movimiento de tipo Eléctrico.",
  "wind-rider":
    "Si sopla Viento Afín o si lo alcanza un movimiento de viento, sube el Ataque del Pokémon. Además, los movimientos de viento no le hacen daño.",
};
