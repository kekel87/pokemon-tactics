import { getLanguage, Language } from "../../i18n";

/**
 * Les textes de la trame de l'Aventure (plan 255) : dialogues, bilans, menus propres au solo.
 * Tenus à part des locales du jeu (`i18n/locales`) parce qu'ils forment un script qui grossira à
 * chaque région ; même règle de repli : l'anglais quand une langue n'a pas la clé.
 */
const FR = {
  "oak.hello": "Bonjour ! Bienvenue dans le monde des Pokémon !",
  "oak.me": "Je m'appelle Chen. Les gens m'appellent le Prof Pokémon.",
  "oak.world":
    "Ce monde est peuplé de créatures appelées Pokémon. Ici, on les dirige sur le terrain, case par case, comme des soldats d'élite.",
  "oak.askName": "Mais dis-moi d'abord… comment t'appelles-tu ?",
  "oak.rival":
    "{name}, c'est ça ! Et voici mon petit-fils, Blue. Vous êtes rivaux depuis toujours.",
  "blue.hey": "Grand-père ! J'en ai marre d'attendre ! Il est où, mon Pokémon ?",
  "oak.choose":
    "Patience, Blue ! {name}, à toi l'honneur. Il y a trois Poké Balls sur cette table. Lequel choisis-tu ?",
  "oak.confirm": "Tu choisis {pokemon} ? Excellent choix !",
  "blue.pick": "Alors moi, je prends celui-là ! {pokemon}, il est bien plus fort que le tien.",
  "blue.challenge": "Attends, {name} ! On va voir ce qu'ils valent. Viens te battre !",
  "oak.trainer":
    "Sur le terrain, tu es là toi aussi : tu peux te déplacer, soigner tes Pokémon avec un objet et lancer des Poké Balls. Mais tu peux aussi être mis K.O. !",
  "blue.wonLab": "Quoi ?! J'ai perdu ? Pfff… Je vais l'entraîner, tu vas voir !",
  "blue.lostLab": "Ha ! J'ai gagné ! Mon Pokémon est le meilleur !",
  "oak.afterLab":
    "Bien joué, tous les deux. Va à Jadielle, au nord, par la Route 1. Et repasse me voir, j'aurai peut-être une course à te confier.",
  "clerk.parcel":
    "Tu viens de Bourg Palette ? Tu connais le Prof. Chen ? Il a commandé ce colis. Tu peux le lui apporter ?",
  "parcel.got": "Tu obtiens le Colis de Chen.",
  "oak.parcel":
    "Ah, mon colis ! Merci, {name}. Tiens, en échange : un Pokédex, et cinq Poké Balls pour attraper des Pokémon sauvages.",
  "parcel.reward": "Tu obtiens le Pokédex et 5 Poké Balls !",
  "oak.go":
    "Le monde t'attend ! Les Pokémon sauvages vivent dans les hautes herbes : cherche-les sur les routes.",
  "lock.north":
    "Un vieil homme bloque le passage : « On ne passe pas ! J'ai pas encore pris mon café. »",
  "lock.parcel": "Tu as une course à faire pour le Prof. Chen avant de t'éloigner.",
  "lock.badge":
    "Un garçon t'arrête : « Les dresseurs sans Badge de Pierre n'ont rien à faire sur la Route 3. Va voir Pierre à l'Arène ! »",
  "lock.later":
    "La suite de l'aventure n'est pas encore prête. Reviens dans une prochaine version !",
  "trainer.spotted": "{trainer} t'a repéré !",
  "trainer.challenge": "{trainer} veut se battre !",
  "wild.appears": "Des Pokémon sauvages surgissent des hautes herbes !",
  "wild.fight": "Combattre",
  "wild.flee": "Fuir",
  "wild.fled": "Tu prends la fuite.",
  "wild.none": "Rien ne bouge par ici.",
  "team.fainted":
    "Tous tes Pokémon sont K.O. ! Tu ne peux pas combattre. Repose-toi dans un Centre Pokémon.",
  "rival.route22": "Hé, {name} ! Tu vas à la Ligue ? Pas sans m'avoir battu !",
  "rival.cerulean": "Yo, {name} ! Toujours en vie ? Montre-moi un peu tes progrès !",
  "rival.won": "Tch… Tu as eu de la chance.",
  "rival.lost": "Ha ! Comme d'habitude, je suis le plus fort.",
  "brock.intro":
    "Je suis Pierre, champion de l'Arène d'Argenta. Ma volonté est aussi dure que la roche !",
  "brock.won": "J'ai sous-estimé ta force. Voici le Badge Roche, la preuve de ta victoire.",
  "misty.intro": "Je suis Ondine, championne de l'Arène d'Azuria. Mes Pokémon Eau vont te noyer !",
  "misty.won": "Tu es vraiment fort… Voici le Badge Cascade.",
  "badge.got": "Tu obtiens le {badge} !",
  "gym.trainer": "Avant de défier le champion, il faudra battre ses élèves !",
  "gym.done": "Tu as déjà battu le champion de cette Arène.",
  "nurse.heal":
    "Bienvenue au Centre Pokémon ! Nous allons soigner tes Pokémon… Voilà, ils sont en pleine forme !",
  "mom.heal": "Tu as l'air fatigué. Repose-toi un peu… Tes Pokémon sont en pleine forme !",
  "clerk.hello": "Bienvenue à la Boutique Pokémon ! Que désires-tu ?",
  "clerk.thanks": "Merci !",
  "clerk.broke": "Tu n'as pas assez d'argent.",
  "outcome.won": "Tu as gagné !",
  "outcome.lost": "Tu as perdu…",
  "outcome.experience": "Tes Pokémon gagnent {amount} points d'expérience.",
  "outcome.level": "{pokemon} monte au niveau {level} !",
  "outcome.learned": "{pokemon} apprend {move} !",
  "outcome.forgot": "{pokemon} oublie {old} et apprend {move} !",
  "outcome.evolved": "Quoi ? {from} évolue ! … {from} est devenu {to} !",
  "outcome.wantsToLearn":
    "{pokemon} veut apprendre {move}, mais il connaît déjà quatre capacités. Laquelle oublier ?",
  "outcome.dontLearn": "Ne pas apprendre",
  "outcome.didNotLearn": "{pokemon} n'apprend pas {move}.",
  "outcome.captured": "{pokemon} rejoint ton équipe !",
  "outcome.capturedBox": "{pokemon} est envoyé dans le PC.",
  "outcome.money": "Tu gagnes {amount} ₽.",
  "outcome.defeat": "Tu perds {amount} ₽ et tu cours au Centre Pokémon le plus proche…",
  "outcome.defeatRival": "Tes Pokémon sont soignés.",
  "menu.team": "Équipe",
  "menu.bag": "Sac",
  "menu.center": "Centre Pokémon",
  "menu.home": "Maison",
  "menu.lab": "Labo du Prof. Chen",
  "menu.shop": "Boutique",
  "menu.gym": "Arène",
  "menu.search": "Chercher des Pokémon",
  "menu.challenge": "Défier {trainer}",
  "menu.export": "Exporter la sauvegarde",
  "menu.main": "Menu",
  "panel.close": "Fermer",
  "panel.money": "Argent : {amount} ₽",
  "panel.badges": "Badges : {count}",
  "panel.toTeam": "Dans l'équipe",
  "panel.toBox": "Au PC",
  "panel.box": "PC",
  "panel.empty": "Vide",
  "panel.level": "N. {level}",
  "panel.buy": "Acheter ({price} ₽)",
  "panel.keyItems": "Objets rares",
  "panel.healItems": "Soins",
  "panel.balls": "Poké Balls",
  "panel.badgeCase": "Badges",
  "panel.heals": "Rend {hp} PV",
  "panel.curesPoison": "Soigne le poison",
  "panel.catchRate": "Capture ×{bonus}",
  "panel.fainted": "K.O.",
  "panel.toNext": "{amount} XP avant le niveau suivant",
  "adventure.continue": "Continuer",
  "adventure.newConfirm": "Nouvelle partie (efface la sauvegarde)",
  "adventure.import": "Importer une sauvegarde",
  "adventure.importError": "Ce fichier n'est pas une sauvegarde d'Aventure lisible.",
  "adventure.newSure": "Effacer la partie en cours ? Confirmer",
  "adventure.export": "Exporter la sauvegarde",
  "adventure.saveSummary": "{name} · {badges} badge(s) · {team} Pokémon",
  "item.poke-ball": "Poké Ball",
  "item.great-ball": "Super Ball",
  "item.potion": "Potion",
  "item.super-potion": "Super Potion",
  "item.antidote": "Antidote",
  "item.parcel": "Colis de Chen",
  "item.pokedex": "Pokédex",
  "badge.boulder-badge": "Badge Roche",
  "badge.cascade-badge": "Badge Cascade",
  "badge.thunder-badge": "Badge Foudre",
  "badge.rainbow-badge": "Badge Prisme",
  "badge.soul-badge": "Badge Âme",
  "badge.marsh-badge": "Badge Marais",
  "badge.volcano-badge": "Badge Volcan",
  "badge.earth-badge": "Badge Terre",
} as const;

export type StoryKey = keyof typeof FR;

const EN: Partial<Record<StoryKey, string>> = {
  "oak.hello": "Hello there! Welcome to the world of Pokémon!",
  "oak.me": "My name is Oak. People call me the Pokémon Prof.",
  "oak.world":
    "This world is inhabited by creatures called Pokémon. Here, you lead them on the field, tile by tile, like an elite squad.",
  "oak.askName": "But first, tell me… what is your name?",
  "oak.rival": "{name}, right! And this is my grandson, Blue. You two have been rivals forever.",
  "blue.hey": "Gramps! I'm sick of waiting! Where's my Pokémon?",
  "oak.choose":
    "Be patient, Blue! {name}, you go first. There are three Poké Balls on this table. Which one do you choose?",
  "oak.confirm": "You choose {pokemon}? Excellent choice!",
  "blue.pick": "Then I'll take this one! {pokemon} is way stronger than yours.",
  "blue.challenge": "Wait, {name}! Let's check out our Pokémon. Come on, I'll take you on!",
  "oak.trainer":
    "You are on the field too: you can move, heal your Pokémon with an item and throw Poké Balls. But you can be knocked out as well!",
  "blue.wonLab": "What?! I lost? Hmph… I'll train it hard, you'll see!",
  "blue.lostLab": "Yeah! I won! My Pokémon is the best!",
  "oak.afterLab":
    "Well done, both of you. Head north to Viridian City along Route 1. And come back to see me, I might have an errand for you.",
  "clerk.parcel":
    "You came from Pallet Town? You know Prof. Oak? His order came in. Could you take it to him?",
  "parcel.got": "You obtained Oak's Parcel.",
  "oak.parcel":
    "Ah, my parcel! Thank you, {name}. Here, in exchange: a Pokédex, and five Poké Balls to catch wild Pokémon.",
  "parcel.reward": "You obtained the Pokédex and 5 Poké Balls!",
  "oak.go": "The world awaits! Wild Pokémon live in tall grass: search for them along the routes.",
  "lock.north": "An old man blocks the way: \"You can't pass! I haven't had my coffee yet.\"",
  "lock.parcel": "You have an errand to run for Prof. Oak before going further.",
  "lock.badge":
    'A boy stops you: "Trainers without the Boulder Badge have no business on Route 3. Go see Brock at the Gym!"',
  "lock.later": "The rest of the adventure isn't ready yet. Come back in a future version!",
  "trainer.spotted": "{trainer} spotted you!",
  "trainer.challenge": "{trainer} wants to battle!",
  "wild.appears": "Wild Pokémon leap out of the tall grass!",
  "wild.fight": "Fight",
  "wild.flee": "Run",
  "wild.fled": "You got away safely.",
  "wild.none": "Nothing stirs around here.",
  "team.fainted": "All your Pokémon have fainted! You can't battle. Rest at a Pokémon Center.",
  "rival.route22": "Hey, {name}! Off to the League? Not before you beat me!",
  "rival.cerulean": "Yo, {name}! Still alive? Let's see how far you've come!",
  "rival.won": "Tch… You got lucky.",
  "rival.lost": "Ha! As usual, I'm the strongest.",
  "brock.intro": "I'm Brock, Pewter's Gym Leader. My will is as hard as rock!",
  "brock.won": "I underestimated you. Here, take the Boulder Badge as proof of your victory.",
  "misty.intro": "I'm Misty, Cerulean's Gym Leader. My Water Pokémon will wash you away!",
  "misty.won": "You really are strong… Here's the Cascade Badge.",
  "badge.got": "You obtained the {badge}!",
  "gym.trainer": "Before facing the Leader, you'll have to beat the Gym trainers!",
  "gym.done": "You already beat this Gym's Leader.",
  "nurse.heal":
    "Welcome to the Pokémon Center! We'll restore your Pokémon… There, they're fighting fit!",
  "mom.heal": "You look tired. Take a rest… Your Pokémon are fighting fit!",
  "clerk.hello": "Welcome to the Poké Mart! What would you like?",
  "clerk.thanks": "Thank you!",
  "clerk.broke": "You don't have enough money.",
  "outcome.won": "You won!",
  "outcome.lost": "You lost…",
  "outcome.experience": "Your Pokémon gained {amount} Exp. Points.",
  "outcome.level": "{pokemon} grew to level {level}!",
  "outcome.learned": "{pokemon} learned {move}!",
  "outcome.forgot": "{pokemon} forgot {old} and learned {move}!",
  "outcome.evolved": "What? {from} is evolving! … {from} evolved into {to}!",
  "outcome.wantsToLearn":
    "{pokemon} wants to learn {move}, but it already knows four moves. Which one should it forget?",
  "outcome.dontLearn": "Don't learn",
  "outcome.didNotLearn": "{pokemon} did not learn {move}.",
  "outcome.captured": "{pokemon} joined your team!",
  "outcome.capturedBox": "{pokemon} was sent to the PC.",
  "outcome.money": "You got {amount} ₽.",
  "outcome.defeat": "You lost {amount} ₽ and rushed to the nearest Pokémon Center…",
  "outcome.defeatRival": "Your Pokémon were healed.",
  "menu.team": "Team",
  "menu.bag": "Bag",
  "menu.center": "Pokémon Center",
  "menu.home": "Home",
  "menu.lab": "Prof. Oak's Lab",
  "menu.shop": "Poké Mart",
  "menu.gym": "Gym",
  "menu.search": "Look for Pokémon",
  "menu.challenge": "Challenge {trainer}",
  "menu.export": "Export save",
  "menu.main": "Menu",
  "panel.close": "Close",
  "panel.money": "Money: {amount} ₽",
  "panel.badges": "Badges: {count}",
  "panel.toTeam": "To team",
  "panel.toBox": "To PC",
  "panel.box": "PC",
  "panel.empty": "Empty",
  "panel.level": "Lv. {level}",
  "panel.buy": "Buy ({price} ₽)",
  "panel.keyItems": "Key items",
  "panel.healItems": "Medicine",
  "panel.balls": "Poké Balls",
  "panel.badgeCase": "Badges",
  "panel.heals": "Restores {hp} HP",
  "panel.curesPoison": "Cures poison",
  "panel.catchRate": "Catch ×{bonus}",
  "panel.fainted": "Fainted",
  "panel.toNext": "{amount} XP to the next level",
  "adventure.continue": "Continue",
  "adventure.newConfirm": "New game (erases the save)",
  "adventure.import": "Import a save",
  "adventure.importError": "This file is not a readable Adventure save.",
  "adventure.newSure": "Erase the current game? Confirm",
  "adventure.export": "Export the save",
  "adventure.saveSummary": "{name} · {badges} badge(s) · {team} Pokémon",
  "item.poke-ball": "Poké Ball",
  "item.great-ball": "Great Ball",
  "item.potion": "Potion",
  "item.super-potion": "Super Potion",
  "item.antidote": "Antidote",
  "item.parcel": "Oak's Parcel",
  "item.pokedex": "Pokédex",
  "badge.boulder-badge": "Boulder Badge",
  "badge.cascade-badge": "Cascade Badge",
  "badge.thunder-badge": "Thunder Badge",
  "badge.rainbow-badge": "Rainbow Badge",
  "badge.soul-badge": "Soul Badge",
  "badge.marsh-badge": "Marsh Badge",
  "badge.volcano-badge": "Volcano Badge",
  "badge.earth-badge": "Earth Badge",
};

const ES: Partial<Record<StoryKey, string>> = {
  "oak.hello": "¡Hola! ¡Bienvenido al mundo de los Pokémon!",
  "oak.me": "Me llamo Oak. La gente me llama el Profesor Pokémon.",
  "oak.askName": "Pero antes dime… ¿cómo te llamas?",
  "blue.hey": "¡Abuelo! ¡Estoy harto de esperar! ¿Dónde está mi Pokémon?",
  "wild.fight": "Luchar",
  "wild.flee": "Huir",
  "menu.team": "Equipo",
  "menu.bag": "Mochila",
  "menu.main": "Menú",
  "menu.center": "Centro Pokémon",
  "menu.shop": "Tienda",
  "menu.gym": "Gimnasio",
  "menu.search": "Buscar Pokémon",
  "panel.close": "Cerrar",
  "adventure.continue": "Continuar",
  "item.poke-ball": "Poké Ball",
  "item.great-ball": "Super Ball",
  "item.potion": "Poción",
  "item.super-potion": "Superpoción",
  "item.antidote": "Antídoto",
  "badge.boulder-badge": "Medalla Roca",
  "badge.cascade-badge": "Medalla Cascada",
  "badge.thunder-badge": "Medalla Trueno",
  "badge.rainbow-badge": "Medalla Arcoíris",
  "badge.soul-badge": "Medalla Alma",
  "badge.marsh-badge": "Medalla Pantano",
  "badge.volcano-badge": "Medalla Volcán",
  "badge.earth-badge": "Medalla Tierra",
};

export function story(key: StoryKey, params: Record<string, string | number> = {}): string {
  const language = getLanguage();
  const template =
    (language === Language.French ? FR[key] : undefined) ??
    (language === Language.Spanish ? ES[key] : undefined) ??
    EN[key] ??
    FR[key];
  return template.replace(/\{(\w+)\}/g, (match, name: string) => String(params[name] ?? match));
}

function isStoryKey(key: string): key is StoryKey {
  return Object.hasOwn(FR, key);
}

/** Nom d'un objet du sac ou d'un objet rare ; l'id brut si le script ne le connaît pas. */
export function itemName(itemId: string): string {
  const key = `item.${itemId}`;
  return isStoryKey(key) ? story(key) : itemId;
}

export function badgeName(badgeId: string): string {
  const key = `badge.${badgeId}`;
  return isStoryKey(key) ? story(key) : badgeId;
}
