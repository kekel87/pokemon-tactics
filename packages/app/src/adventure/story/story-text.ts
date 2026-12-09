import { personIdOf } from "@pokemon-tactic/data";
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
  "lock.unreachable": "Tu ne peux pas encore aller jusque-là.",
  "lock.cut":
    "Un petit arbre barre le chemin. Avec la CS Coupe et le Badge Cascade, on pourrait le couper.",
  "lock.surf":
    "La mer barre la route. Avec la CS Surf et le Badge Âme, un Pokémon pourrait te porter.",
  "lock.strength":
    "De gros rochers bloquent l'entrée. Avec la CS Force et le Badge Prisme, on pourrait les pousser.",
  "lock.ghosts":
    "Des fantômes hantent la Tour Pokémon. Sans Scope Sylphe, impossible d'y voir clair.",
  "lock.snorlax": "Un Ronflex endormi barre la route. Il faudrait de quoi le réveiller…",
  "lock.badges": "Un garde : « Seuls les dresseurs qui ont les 8 badges de Kanto peuvent passer. »",
  "lock.cave":
    "Un garde : « Cette caverne est bien trop dangereuse. Seul un Maître de la Ligue peut y entrer. »",
  "lock.ssTicket": "Un marin : « Pas de Passe Bateau, pas d'Océane ! »",
  "lock.silph":
    "La Team Rocket occupe Sylphe SARL. Un sbire garde la porte : « Personne n'entre ! »",
  "lock.gymTree": "Un petit arbre barre l'entrée de l'Arène. Il faudrait la CS Coupe.",
  "lock.gymRocket": "L'Arène est fermée tant que la Team Rocket occupe la ville.",
  "lock.gymKey": "La porte de l'Arène est verrouillée. La clé doit être quelque part sur l'île…",
  "lock.gymAway": "L'Arène de Jadielle est fermée. Son champion n'est jamais là…",
  "site.ss-anne": "Monter à bord de l'Océane",
  "site.rocket-hideout": "Repaire Rocket",
  "site.pokemon-tower": "Monter dans la Tour",
  "site.silph-co": "Sylphe SARL",
  "site.pokemon-mansion": "Explorer le Manoir",
  "site.elite-four": "Ligue Pokémon",
  "site.next": "Plus loin, un autre dresseur t'attend.",
  "reward.cut": "Le Capitaine, remis de son mal de mer, te donne la CS Coupe !",
  "reward.silphScope": "Giovanni s'enfuit en laissant le Scope Sylphe. Tu le ramasses !",
  "reward.pokeFlute": "M. Fuji est libre. Pour te remercier, il te donne la Pokéflûte !",
  "reward.silph":
    "Giovanni s'enfuit : Sylphe SARL est libérée ! Pour te remercier, le président te donne une Master Ball.",
  "reward.secretKey": "Au fond du Manoir, tu trouves la Clé Secrète de l'Arène de Cramois'Île !",
  "reward.hallOfFame": "Ton équipe entre au Hall d'Honneur : {team}.",
  "bill.place": "Villa de Léo",
  "bill.thanks":
    "Ouf, merci ! Je suis Léo, le Maniaque Pokémon. Prends ce Passe Bateau pour l'Océane, à Carmin sur Mer !",
  "bill.done": "Léo : « Repasse quand tu veux ! »",
  "bill.busy": "Des dresseurs traînent devant la Villa de Léo.",
  "safari.place": "Fouiller le Parc Safari",
  "safari.reward":
    "Au fond du Parc, tu trouves la CS Surf et la Dent d'Or du Gardien. Pour te remercier, il te donne la CS Force !",
  "snorlax.wake": "Tu joues de la Pokéflûte… Ronflex se réveille, de mauvaise humeur !",
  "legend.action": "S'approcher de {pokemon}",
  "legend.appears": "{pokemon} apparaît ! C'est ta seule chance.",
  "gift.eevee.place": "Manoir Céladon",
  "gift.eevee.text":
    "Au dernier étage du Manoir Céladon, une Poké Ball attend sur une table : c'est un {pokemon} !",
  "gift.dojo.place": "Dojo de Safrania",
  "gift.dojo.text": "Le Karatéka en chef s'incline : « Prends l'un de mes deux élèves ! »",
  "gift.lapras.place": "Sylphe SARL, 7e étage",
  "gift.lapras.text": "Un employé de Sylphe te confie un {pokemon} pour te remercier.",
  "gift.fossil.place": "Laboratoire Pokémon",
  "gift.fossil.text": "Le scientifique ranime le fossile trouvé au Mont Sélénite. Lequel ?",
  "gift.amber.place": "Vieil Ambre",
  "gift.amber.text":
    "Le scientifique ranime le Vieil Ambre du Musée d'Argenta : c'est un {pokemon} !",
  "gift.received": "{pokemon} rejoint ton équipe !",
  "gift.toBox": "{pokemon} part dans le PC de Léo.",
  "league.lost": "Tu as perdu… La Ligue reprendra depuis le premier membre du Conseil des 4.",
  "rival.route22Late":
    "{name} ! Toi aussi, tu as les 8 badges ? Voyons qui de nous deux ira à la Ligue !",
  "rival.site": "{name} ! Encore toi ? Pousse-toi, j'ai à faire ici !",
  "rival.champion":
    "{name} ! Je suis le nouveau Maître de la Ligue ! Tu arrives trop tard… à moins de me battre !",
  "champion.won": "Non… J'ai perdu ? Je suis resté Maître si peu de temps…",
  "oak.hallOfFame": "Bravo, {name} ! Tu es le nouveau Maître de la Ligue Pokémon !",
  "item.ss-ticket": "Passe Bateau",
  "item.hm-cut": "CS Coupe",
  "item.silph-scope": "Scope Sylphe",
  "item.poke-flute": "Pokéflûte",
  "item.hm-surf": "CS Surf",
  "item.hm-strength": "CS Force",
  "item.secret-key": "Clé Secrète",
  "leader.brock.intro":
    "Je suis Pierre, champion de l'Arène d'Argenta. Ma volonté est dure comme la roche !",
  "leader.brock.won": "J'ai sous-estimé ta force. Voici le Badge Roche, la preuve de ta victoire.",
  "leader.misty.intro":
    "Je suis Ondine, championne de l'Arène d'Azuria. Mes Pokémon Eau vont te noyer !",
  "leader.misty.won": "Tu es vraiment fort… Voici le Badge Cascade.",
  "leader.lt-surge.intro":
    "Hé, le bleu ! Je suis Major Bob. Mes Pokémon Électrik m'ont sauvé à la guerre : ils vont te griller !",
  "leader.lt-surge.won": "Wow ! Tu es électrisant ! Prends le Badge Foudre.",
  "leader.erika.intro":
    "Bonjour… Je suis Érika, championne de Céladopole. J'aime les fleurs et les Pokémon Plante. Je ne perdrai pas.",
  "leader.erika.won": "Oh… J'ai perdu. Voici le Badge Prisme.",
  "leader.koga.intro":
    "Fwahahaha ! Je suis Koga, maître ninja. Le poison et la ruse vont te déborder !",
  "leader.koga.won": "Hmm ! Tu as fait tes preuves. Voici le Badge Âme !",
  "leader.sabrina.intro": "Je suis Morgane. J'ai prévu ta venue… et ta défaite.",
  "leader.sabrina.won": "Je n'avais pas prévu ça… Voici le Badge Marais.",
  "leader.blaine.intro":
    "Hah ! Je suis Auguste, le champion brûlant ! J'espère que tu as de l'Anti-Brûle !",
  "leader.blaine.won": "Je suis réduit en cendres ! Voici le Badge Volcan.",
  "leader.giovanni.intro":
    "Te voilà donc… Je suis Giovanni, chef de la Team Rocket et champion de Jadielle. Fini de jouer.",
  "leader.giovanni.won":
    "Ha ! Une vraie défaite… Prends le Badge Terre. La Team Rocket est dissoute.",
  "leader.lorelei.intro":
    "Je suis Olga, du Conseil des 4. Personne ne résiste à mes Pokémon Glace !",
  "leader.lorelei.won": "Tu es fort… Va, le suivant t'attend.",
  "leader.bruno.intro":
    "Je suis Aldo, du Conseil des 4 ! Mes Pokémon et moi nous entraînons chaque jour. Hoo hah !",
  "leader.bruno.won": "Je ne regrette rien. Passe !",
  "leader.agatha.intro":
    "Je suis Agatha, du Conseil des 4. Chen m'a parlé de toi… Mes spectres vont te montrer qui commande !",
  "leader.agatha.won": "Tu as gagné… Je comprends pourquoi Chen t'apprécie.",
  "leader.lance.intro":
    "Je suis Peter, le dernier du Conseil des 4. Les dragons sont des Pokémon mythiques : tu vas voir leur puissance !",
  "leader.lance.won": "Tu m'as battu… Mais un dernier défi t'attend : le Maître de la Ligue.",
  "trainer.spotted": "{trainer} t'a repéré !",
  "trainer.challenge": "{trainer} veut se battre !",
  "trainer.rematch": "{trainer} veut sa revanche, avec des Pokémon bien plus forts !",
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
  "badge.got": "Tu obtiens le {badge} !",
  "gym.trainer": "Avant de défier le champion, il faudra battre ses élèves !",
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
  "outcome.evolving": "Quoi ? {from} évolue !",
  "outcome.evolved": "Félicitations ! {from} a évolué en {to} !",
  "panel.evolutionItems": "Objets d'évolution",
  "panel.use": "Utiliser",
  "panel.useOn": "Sur qui utiliser : {item} ?",
  "panel.noEffect": "Sans effet",
  "panel.evolves": "Fait évoluer certains Pokémon",
  "panel.back": "Retour",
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
  "menu.rematch": "Revanche : {trainer}",
  "menu.export": "Exporter la sauvegarde",
  "menu.main": "Menu",
  "panel.close": "Fermer",
  "panel.money": "Argent : {amount} ₽",
  "panel.pokedex": "Pokédex : {seen} vus, {caught} capturés sur {total}",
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
  "panel.cures.poison": "Soigne le poison",
  "panel.cures.paralysis": "Soigne la paralysie",
  "panel.cures.burn": "Soigne la brûlure",
  "panel.cures.freeze": "Dégèle",
  "panel.cures.sleep": "Réveille",
  "panel.cures.all": "Soigne tous les statuts",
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
  "item.ultra-ball": "Hyper Ball",
  "item.master-ball": "Master Ball",
  "item.potion": "Potion",
  "item.super-potion": "Super Potion",
  "item.antidote": "Antidote",
  "item.hyper-potion": "Hyper Potion",
  "item.paralyze-heal": "Anti-Para",
  "item.burn-heal": "Anti-Brûle",
  "item.ice-heal": "Antigel",
  "item.awakening": "Réveil",
  "item.full-heal": "Total Soin",
  "item.fire-stone": "Pierre Feu",
  "item.thunder-stone": "Pierre Foudre",
  "item.water-stone": "Pierre Eau",
  "item.leaf-stone": "Pierre Plante",
  "item.moon-stone": "Pierre Lune",
  "item.linking-cord": "Fil de Liaison",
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
  "lock.unreachable": "You can't get there yet.",
  "lock.cut":
    "A small tree blocks the path. With HM Cut and the Cascade Badge, it could be cut down.",
  "lock.surf":
    "The sea blocks the way. With HM Surf and the Soul Badge, a Pokémon could carry you.",
  "lock.strength":
    "Big boulders block the entrance. With HM Strength and the Rainbow Badge, they could be pushed.",
  "lock.ghosts": "Ghosts haunt the Pokémon Tower. Without a Silph Scope, you can't see a thing.",
  "lock.snorlax": "A sleeping Snorlax blocks the road. You'd need something to wake it up…",
  "lock.badges": 'A guard: "Only trainers with all 8 Kanto badges may pass."',
  "lock.cave": 'A guard: "This cave is far too dangerous. Only a League Champion may enter."',
  "lock.ssTicket": 'A sailor: "No S.S. Ticket, no S.S. Anne!"',
  "lock.silph": 'Team Rocket has taken over Silph Co. A grunt guards the door: "Nobody gets in!"',
  "lock.gymTree": "A small tree blocks the Gym entrance. You'd need HM Cut.",
  "lock.gymRocket": "The Gym is closed while Team Rocket occupies the city.",
  "lock.gymKey": "The Gym door is locked. The key must be somewhere on the island…",
  "lock.gymAway": "Viridian Gym is closed. Its leader is never around…",
  "site.ss-anne": "Board the S.S. Anne",
  "site.rocket-hideout": "Rocket Hideout",
  "site.pokemon-tower": "Climb the Tower",
  "site.silph-co": "Silph Co.",
  "site.pokemon-mansion": "Explore the Mansion",
  "site.elite-four": "Pokémon League",
  "site.next": "Further in, another trainer is waiting.",
  "reward.cut": "The Captain, over his seasickness, gives you HM Cut!",
  "reward.silphScope": "Giovanni flees, leaving the Silph Scope behind. You pick it up!",
  "reward.pokeFlute": "Mr. Fuji is free. To thank you, he gives you the Poké Flute!",
  "reward.silph":
    "Giovanni flees: Silph Co. is free! To thank you, the president gives you a Master Ball.",
  "reward.secretKey": "Deep in the Mansion, you find the Secret Key to Cinnabar Gym!",
  "reward.hallOfFame": "Your team enters the Hall of Fame: {team}.",
  "bill.place": "Bill's Sea Cottage",
  "bill.thanks":
    "Phew, thanks! I'm Bill, the Pokémaniac. Take this S.S. Ticket for the S.S. Anne, in Vermilion City!",
  "bill.done": 'Bill: "Drop by anytime!"',
  "bill.busy": "Trainers are hanging around Bill's cottage.",
  "safari.place": "Search the Safari Zone",
  "safari.reward":
    "Deep in the Zone, you find HM Surf and the Warden's Gold Teeth. To thank you, he gives you HM Strength!",
  "snorlax.wake": "You play the Poké Flute… Snorlax wakes up in a bad mood!",
  "legend.action": "Approach {pokemon}",
  "legend.appears": "{pokemon} appears! This is your only chance.",
  "gift.eevee.place": "Celadon Mansion",
  "gift.eevee.text":
    "On the top floor of Celadon Mansion, a Poké Ball waits on a table: it's an {pokemon}!",
  "gift.dojo.place": "Saffron Dojo",
  "gift.dojo.text": 'The Karate Master bows: "Take one of my two students!"',
  "gift.lapras.place": "Silph Co., 7F",
  "gift.lapras.text": "A Silph employee gives you a {pokemon} to thank you.",
  "gift.fossil.place": "Pokémon Lab",
  "gift.fossil.text": "The scientist revives the fossil found in Mt. Moon. Which one?",
  "gift.amber.place": "Old Amber",
  "gift.amber.text":
    "The scientist revives the Old Amber from the Pewter Museum: it's an {pokemon}!",
  "gift.received": "{pokemon} joins your team!",
  "gift.toBox": "{pokemon} was sent to Bill's PC.",
  "league.lost": "You lost… The League will start over from the first Elite Four member.",
  "rival.route22Late":
    "{name}! You've got all 8 badges too? Let's see which of us goes to the League!",
  "rival.site": "{name}! You again? Out of my way, I've got business here!",
  "rival.champion": "{name}! I'm the new League Champion! You're too late… unless you beat me!",
  "champion.won": "No… I lost? I was Champion for such a short time…",
  "oak.hallOfFame": "Well done, {name}! You're the new Pokémon League Champion!",
  "item.ss-ticket": "S.S. Ticket",
  "item.hm-cut": "HM Cut",
  "item.silph-scope": "Silph Scope",
  "item.poke-flute": "Poké Flute",
  "item.hm-surf": "HM Surf",
  "item.hm-strength": "HM Strength",
  "item.secret-key": "Secret Key",
  "leader.brock.intro": "I'm Brock, Pewter's Gym Leader. My will is as hard as rock!",
  "leader.brock.won":
    "I underestimated you. Here, take the Boulder Badge as proof of your victory.",
  "leader.misty.intro": "I'm Misty, Cerulean's Gym Leader. My Water Pokémon will wash you away!",
  "leader.misty.won": "You really are strong… Here's the Cascade Badge.",
  "leader.lt-surge.intro":
    "Hey, kid! I'm Lt. Surge. My Electric Pokémon saved me in the war: they'll fry you!",
  "leader.lt-surge.won": "Whoa! You're electrifying! Take the Thunder Badge.",
  "leader.erika.intro":
    "Hello… I'm Erika, Celadon's Gym Leader. I love flowers and Grass Pokémon. I shall not lose.",
  "leader.erika.won": "Oh… I lost. Here is the Rainbow Badge.",
  "leader.koga.intro": "Fwahahaha! I'm Koga, ninja master. Poison and cunning will overwhelm you!",
  "leader.koga.won": "Humph! You've proven your worth. Here's the Soul Badge!",
  "leader.sabrina.intro": "I'm Sabrina. I foresaw your arrival… and your defeat.",
  "leader.sabrina.won": "I didn't foresee this… Here is the Marsh Badge.",
  "leader.blaine.intro": "Hah! I'm Blaine, the hotheaded Gym Leader! I hope you brought Burn Heal!",
  "leader.blaine.won": "I've burned down to ashes! Here's the Volcano Badge.",
  "leader.giovanni.intro":
    "So, you've come… I'm Giovanni, Team Rocket's boss and Viridian's Gym Leader. Playtime is over.",
  "leader.giovanni.won": "Ha! A true defeat… Take the Earth Badge. Team Rocket is disbanded.",
  "leader.lorelei.intro": "I'm Lorelei of the Elite Four. No one can withstand my Ice Pokémon!",
  "leader.lorelei.won": "You're strong… Go on, the next one awaits.",
  "leader.bruno.intro": "I'm Bruno of the Elite Four! My Pokémon and I train every day. Hoo hah!",
  "leader.bruno.won": "I have no regrets. Go on!",
  "leader.agatha.intro":
    "I'm Agatha of the Elite Four. Oak told me about you… My ghosts will show you who's boss!",
  "leader.agatha.won": "You win… I see why Oak likes you.",
  "leader.lance.intro":
    "I'm Lance, the last of the Elite Four. Dragons are mythical Pokémon: behold their power!",
  "leader.lance.won": "You beat me… But one last challenge awaits: the League Champion.",
  "trainer.spotted": "{trainer} spotted you!",
  "trainer.challenge": "{trainer} wants to battle!",
  "trainer.rematch": "{trainer} has trained since your last battle. Rematch!",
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
  "badge.got": "You obtained the {badge}!",
  "gym.trainer": "Before facing the Leader, you'll have to beat the Gym trainers!",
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
  "outcome.evolving": "What? {from} is evolving!",
  "outcome.evolved": "Congratulations! {from} evolved into {to}!",
  "panel.evolutionItems": "Evolution items",
  "panel.use": "Use",
  "panel.useOn": "Use {item} on whom?",
  "panel.noEffect": "No effect",
  "panel.evolves": "Makes certain Pokémon evolve",
  "panel.back": "Back",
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
  "menu.rematch": "Rematch: {trainer}",
  "menu.export": "Export save",
  "menu.main": "Menu",
  "panel.close": "Close",
  "panel.money": "Money: {amount} ₽",
  "panel.pokedex": "Pokédex: {seen} seen, {caught} caught out of {total}",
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
  "panel.cures.poison": "Cures poison",
  "panel.cures.paralysis": "Cures paralysis",
  "panel.cures.burn": "Heals a burn",
  "panel.cures.freeze": "Thaws out",
  "panel.cures.sleep": "Wakes up",
  "panel.cures.all": "Cures every status",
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
  "item.ultra-ball": "Ultra Ball",
  "item.master-ball": "Master Ball",
  "item.potion": "Potion",
  "item.super-potion": "Super Potion",
  "item.antidote": "Antidote",
  "item.hyper-potion": "Hyper Potion",
  "item.paralyze-heal": "Paralyze Heal",
  "item.burn-heal": "Burn Heal",
  "item.ice-heal": "Ice Heal",
  "item.awakening": "Awakening",
  "item.full-heal": "Full Heal",
  "item.fire-stone": "Fire Stone",
  "item.thunder-stone": "Thunder Stone",
  "item.water-stone": "Water Stone",
  "item.leaf-stone": "Leaf Stone",
  "item.moon-stone": "Moon Stone",
  "item.linking-cord": "Linking Cord",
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
  "item.hyper-potion": "Hiperpoción",
  "item.paralyze-heal": "Antiparalizador",
  "item.burn-heal": "Antiquemar",
  "item.ice-heal": "Antihielo",
  "item.awakening": "Despertar",
  "item.full-heal": "Cura Total",
  "item.fire-stone": "Piedra Fuego",
  "item.thunder-stone": "Piedra Trueno",
  "item.water-stone": "Piedra Agua",
  "item.leaf-stone": "Piedra Hoja",
  "item.moon-stone": "Piedra Lunar",
  "item.linking-cord": "Cordón Unión",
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
  // Les nombres suivent la langue : « 15 000 ₽ », « 15,000 ₽ ».
  const format = (value: string | number): string =>
    typeof value === "number" ? value.toLocaleString(language) : value;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : format(value);
  });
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

/** Champions et Conseil des 4 : la personne se lit dans l'id (`leader-misty`, `elite-four-lance`). */
/** La réplique d'un champion ou d'un membre du Conseil, avant (`intro`) ou après sa défaite (`won`). */
export function leaderLine(trainerId: string, part: "intro" | "won"): string | null {
  const person = personIdOf(trainerId);
  const key = person === null ? "" : `leader.${person}.${part}`;
  return isStoryKey(key) ? story(key) : null;
}
