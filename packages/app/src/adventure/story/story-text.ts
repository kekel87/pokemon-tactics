import type { HeldItemId } from "@pokemon-tactic/core";
import { loadData, personIdOf } from "@pokemon-tactic/data";
import { readableNumber } from "@pokemon-tactic/ui-dom";
import { getLanguage, Language } from "../../i18n";
import { elideBeforeParam } from "../../i18n/french-elision";
import { ALOLA_EN, ALOLA_ES, ALOLA_FR } from "./alola-text";
import { GALAR_EN, GALAR_ES, GALAR_FR } from "./galar-text";
import { HOENN_EN, HOENN_ES, HOENN_FR } from "./hoenn-text";
import { JOHTO_EN, JOHTO_ES, JOHTO_FR } from "./johto-text";
import { KALOS_EN, KALOS_ES, KALOS_FR } from "./kalos-text";
import { PALDEA_EN, PALDEA_ES, PALDEA_FR } from "./paldea-text";
import { SINNOH_EN, SINNOH_ES, SINNOH_FR } from "./sinnoh-text";
import { UNOVA_EN, UNOVA_ES, UNOVA_FR } from "./unova-text";

/**
 * Les textes de la trame de l'Aventure (plan 255) : dialogues, bilans, menus propres au solo.
 * Tenus à part des locales du jeu (`i18n/locales`) parce qu'ils forment un script qui grossit à
 * chaque région (`johto-text.ts`) ; même règle de repli : l'anglais quand une langue n'a pas la clé.
 */
const FR = {
  ...JOHTO_FR,
  ...HOENN_FR,
  ...SINNOH_FR,
  ...UNOVA_FR,
  ...KALOS_FR,
  ...ALOLA_FR,
  ...GALAR_FR,
  ...PALDEA_FR,
  "region.choose": "Dans quelle région commence ton aventure ?",
  "menu.travel": "Partir pour {region}",
  "travel.first":
    "Partir pour {region} ? Tes Pokémon, ton sac, ton argent et tes badges te suivent, et un nouveau starter t'attend là-bas. Sans les badges de là-bas, tes Pokémon de haut niveau n'obéiront pas toujours. Tu pourras revenir.",
  "travel.back": "Partir pour {region} ? Tu y reprendras ton aventure là où tu l'as laissée.",
  "travel.go": "Partir",
  "travel.stay": "Rester",
  "panel.disobeys": "Il n'obéit pas toujours : il te faut le {badge}.",
  "panel.disobeysBadges": "Il n'obéit pas toujours : il te faut {count} badge(s) de la région.",
  "panel.disobeysLeague": "Il n'obéit pas toujours : il te faut gagner la Ligue.",
  "travel.open": "Depuis la Ligue Pokémon, tu peux maintenant partir pour une autre région.",
  "starter.choose": "{name}, lequel de ces trois Pokémon choisis-tu ?",
  "starter.confirm": "{pokemon} ? Très bon choix !",
  "starter.lesson":
    "Sur le terrain, tu es là toi aussi : tu peux te déplacer, soigner tes Pokémon avec un objet et lancer des Poké Balls. Mais tu peux aussi être mis K.O. !",
  "pokedex.got": "Tu obtiens le Pokédex !",
  "balls.got": "Tu obtiens 5 Poké Balls !",
  "starter.toBox": "Ton équipe est au complet : {pokemon} t'attend au PC.",
  "region.kanto": "Kanto",
  "region.johto": "Johto",
  "region.hoenn": "Hoenn",
  "region.sinnoh": "Sinnoh",
  "person.oak": "Prof. Chen",
  "person.blue": "Blue",
  "person.bill": "Léo",
  "oak.hello": "Bonjour ! Bienvenue dans le monde des Pokémon !",
  "oak.me": "Je m'appelle Chen. Les gens m'appellent le Prof Pokémon.",
  "oak.world":
    "Ce monde est peuplé de créatures appelées Pokémon. Ici, on les dirige sur le terrain, case par case, comme des soldats d'élite.",
  "oak.askName": "Mais dis-moi d'abord… comment t'appelles-tu ?",
  "oak.rival":
    "{name}, c'est ça ! Et voici mon petit-fils, Blue. Vous êtes rivaux depuis toujours.",
  "oak.champion":
    "{name}, qui a gagné la Ligue Pokémon, à Bourg Palette ! Voici mon petit-fils, Blue.",
  "blue.hey": "Grand-père ! J'en ai marre d'attendre ! Il est où, mon Pokémon ?",
  "oak.choose":
    "Patience, Blue ! {name}, à toi l'honneur. Il y a trois Poké Balls sur cette table. Lequel choisis-tu ?",
  "oak.confirm": "Tu choisis {pokemon} ? Excellent choix !",
  "blue.pick": "Alors moi, je prends celui-là ! {pokemon}, il est bien plus fort que le tien.",
  "blue.challenge": "Attends, {name} ! On va voir ce qu'ils valent. Viens te battre !",
  "blue.wonLab": "Quoi ?! J'ai perdu ? Pfff… Je vais l'entraîner, tu vas voir !",
  "blue.lostLab": "Ha ! J'ai gagné ! Mon Pokémon est le meilleur !",
  "oak.afterLab":
    "Bien joué, tous les deux. Va à Jadielle, au nord, par la Route 1. Et repasse me voir, j'aurai peut-être une course à te confier.",
  "clerk.parcel":
    "Tu viens de Bourg Palette ? Tu connais le Prof. Chen ? Il a commandé ce colis. Tu peux le lui apporter ?",
  "parcel.got": "Tu obtiens le Colis de Chen.",
  "oak.parcel":
    "Ah, mon colis ! Merci, {name}. Tiens, en échange : un Pokédex, et cinq Poké Balls pour attraper des Pokémon sauvages.",
  "oak.parcelOwned":
    "Ah, mon colis ! Merci, {name}. Tu as déjà un Pokédex ? Alors voici cinq Poké Balls pour continuer à le remplir.",
  "parcel.reward": "Tu obtiens le Pokédex et 5 Poké Balls !",
  "oak.go":
    "Le monde t'attend ! Les Pokémon sauvages vivent dans les hautes herbes : cherche-les sur les routes.",
  "lock.north":
    "Un vieil homme bloque le passage : « On ne passe pas ! J'ai pas encore pris mon café. »",
  "lock.parcel": "Tu as une course à faire pour le Prof. Chen avant de t'éloigner.",
  "lock.badge":
    "Un garçon t'arrête : « Les dresseurs sans Badge Roche n'ont rien à faire sur la Route 3. Va voir Pierre à l'Arène ! »",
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
  "lock.snorlaxFlute": "Un Ronflex endormi barre la route. Et si tu jouais de la Pokéflûte ?",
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
  "site.nextGroup": "Plus loin, d'autres dresseurs t'attendent.",
  "site.fight": "L'affronter",
  "site.fightGroup": "Les affronter",
  "site.leave": "Sortir",
  "trial.next": "L'épreuve n'est pas finie : un Pokémon approche.",
  "trial.continue": "Continuer",
  "trial.totemName": "{pokemon} Dominant",
  "trial.titanName": "{pokemon} Dominant",
  "trial.appears": "{pokemon} surgit !",
  "trial.totem": "{pokemon} surgit ! Son aura le rend plus fort.",
  "reward.cut": "Le Capitaine, remis de son mal de mer, te donne la CS Coupe !",
  "reward.silphScope": "Giovanni s'enfuit en laissant le Scope Sylphe. Tu le ramasses !",
  "reward.pokeFlute": "M. Fuji est libre. Pour te remercier, il te donne la Pokéflûte !",
  "reward.pokeFluteOwned":
    "M. Fuji est libre. Il voulait t'offrir sa Pokéflûte, mais tu en as déjà une : il te donne cinq Poké Balls !",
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
  "snorlax.action": "Jouer de la Pokéflûte",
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
  "league.lost": "La Ligue reprendra depuis le premier membre du Conseil des 4.",
  "rival.route22Late":
    "{name} ! Toi aussi, tu as les 8 badges ? Voyons qui de nous deux ira à la Ligue !",
  "rival.site": "{name} ! Encore toi ? Pousse-toi, j'ai à faire ici !",
  "rival.champion":
    "{name} ! Je suis le nouveau Maître de la Ligue ! Tu arrives trop tard… à moins de me battre !",
  "champion.won": "Non… J'ai perdu ? Je suis resté Maître si peu de temps…",
  "oak.hallOfFame": "Bravo, {name} ! La Ligue Pokémon est à toi !",
  "item.ss-ticket": "Passe Bateau",
  "item.hm-cut": "CS Coupe",
  "item.silph-scope": "Scope Sylphe",
  "item.poke-flute": "Pokéflûte",
  "item.hm-surf": "CS Surf",
  "item.hm-strength": "CS Force",
  "item.secret-key": "Clé Secrète",
  "item.mega-ring": "Méga-Anneau",
  "megaRing.steven.hello":
    "Te voilà Maître de la Ligue, {name} ! Je cours le monde à la recherche de pierres rares, et la nouvelle est arrivée jusqu'à moi.",
  "megaRing.steven.gift":
    "Tes Pokémon et toi, vous êtes liés pour de bon : ça se voit. Ce Méga-Anneau est serti d'une Gemme Sésame. Il te revient.",
  "megaRing.got":
    "Tu obtiens le Méga-Anneau ! Un Pokémon qui porte sa Méga-Gemme peut maintenant méga-évoluer en combat.",
  "megaRing.steven.stones":
    "Il lui faut des Méga-Gemmes. Cherche là où vivent les Pokémon : dans bien des régions, l'une d'elles brille pour qui porte l'anneau.",
  "megaStone.pickUp": "Ramasser la Méga-Gemme",
  "megaStone.shines": "Une pierre brille par terre. Le Méga-Anneau lui répond.",
  "megaStone.got": "Tu obtiens une {item} !",
  "leader.brock.intro":
    "Je suis Pierre, champion de l'Arène d'Argenta. Ma volonté est dure comme la roche !",
  "leader.brock.won": "J'ai sous-estimé ta force. Voici le Badge Roche, la preuve de ta victoire.",
  "leader.misty.intro":
    "Je suis Ondine, championne de l'Arène d'Azuria. Mes Pokémon Eau vont te noyer !",
  "leader.misty.won": "Quelle force… Voici le Badge Cascade.",
  "leader.lt-surge.intro":
    "Hé, bleusaille ! Je suis Major Bob. Mes Pokémon Électrik m'ont sauvé à la guerre : ils vont te griller !",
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
  "leader.giovanni-rocket-hideout.intro":
    "Ainsi, tu as trouvé cet endroit ? Impressionnant. La Team Rocket capture des Pokémon du monde entier : ce sont nos outils. Je suis son chef, Giovanni. Ton insolence va te coûter cher !",
  "leader.giovanni-rocket-hideout.won":
    "Quoi ?! C'est impossible ! … Tu élèves tes Pokémon avec grand soin. À ton âge, tu ne peux pas comprendre mes projets. Je m'efface, pour cette fois.",
  "leader.giovanni-silph-co.intro":
    "Ah, {name} ! Nous revoilà face à face. Le président et moi parlons affaires. Ne te mêle pas de ça, ou il t'en cuira !",
  "leader.giovanni-silph-co.won":
    "Argh ! Encore perdu ?! Tu ruines nos plans pour Sylphe… Mais la Team Rocket ne tombera jamais !",
  "leader.giovanni.intro":
    "Te voilà donc… Je suis Giovanni, chef de la Team Rocket et champion de Jadielle. Fini de jouer.",
  "leader.giovanni.won":
    "Ha ! Une vraie défaite… Prends le Badge Terre. La Team Rocket est dissoute.",
  "leader.lorelei.intro":
    "Je suis Olga, du Conseil des 4. Personne ne résiste à mes Pokémon Glace !",
  "leader.lorelei.won": "Quelle force… Va, le suivant t'attend.",
  "leader.bruno.intro":
    "Je suis Aldo, du Conseil des 4 ! Mes Pokémon et moi nous entraînons chaque jour. Hoo hah !",
  "leader.bruno.won": "Je ne regrette rien. Passe !",
  "leader.agatha.intro":
    "Je suis Agatha, du Conseil des 4. Chen m'a parlé de toi… Mes spectres vont te montrer qui commande !",
  "leader.agatha.won": "Tu as gagné… Je comprends pourquoi Chen t'apprécie.",
  "leader.lance.intro":
    "Je suis Peter, le dernier du Conseil des 4. Les dragons sont des Pokémon mythiques : tu vas voir leur puissance !",
  "leader.lance.won": "Tu m'as battu… Mais un dernier défi t'attend : le Maître de la Ligue.",
  "trainer.spotted": "{trainer} te repère !",
  "trainer.challenge": "{trainer} veut se battre !",
  "trainer.joins": "{trainer} se joint au combat !",
  "trainer.rematch": "{trainer} veut sa revanche, avec des Pokémon bien plus forts !",
  "trainer.spottedPlural": "{trainer} te repèrent !",
  "trainer.challengePlural": "{trainer} veulent se battre !",
  "trainer.joinsPlural": "{trainer} se joignent au combat !",
  "trainer.rematchPlural": "{trainer} veulent leur revanche, avec des Pokémon bien plus forts !",
  "wild.appears": "Des Pokémon sauvages te surprennent !",
  "wild.flee": "Fuir",
  "wild.fled": "Tu prends la fuite.",
  "wild.sighted": "Pokémon sauvage en vue : {pokemon}. Rien ne t'oblige à combattre.",
  "wild.fight": "Combattre",
  "wild.pass": "Passer son chemin",
  "wild.none": "Rien ne bouge par ici.",
  "team.fainted":
    "Tous tes Pokémon sont K.O. ! Tu ne peux pas combattre. Repose-toi dans un Centre Pokémon.",
  "rival.route22": "Hé, {name} ! Tu vas à la Ligue ? Pas sans m'avoir battu !",
  "rival.cerulean": "Yo, {name} ! Toujours en vie ? Montre-moi un peu tes progrès !",
  "rival.won": "Tch… Tu as eu de la chance.",
  "rival.lost": "Ha ! Comme d'habitude, je suis le plus fort.",
  "badge.got": "Tu obtiens le {badge} !",
  "gym.trainer": "Avant de défier le champion, il faudra battre ses élèves !",
  "nurse.hello": "Bienvenue au Centre Pokémon ! Nous allons soigner tes Pokémon.",
  "nurse.heal": "Voilà ! Tes Pokémon sont en pleine forme. À bientôt !",
  "mom.hello": "Quelle petite mine ! Repose-toi un peu…",
  "mom.heal": "Tes Pokémon sont en pleine forme ! Fais attention à toi.",
  "clerk.hello": "Bienvenue à la Boutique Pokémon ! Que désires-tu ?",
  "clerk.thanks": "Merci !",
  "clerk.broke": "Tu n'as pas assez d'argent.",
  "outcome.won": "Tu as gagné !",
  "outcome.lost": "Tu as perdu…",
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
  "outcome.defeat": "Tu cours au dernier Centre Pokémon visité…",
  "outcome.defeatRival": "Tes Pokémon sont soignés.",
  "menu.team": "Équipe",
  "menu.bag": "Sac",
  "menu.center": "Centre Pokémon",
  "menu.home": "Maison",
  "menu.lab": "Labo du Prof. Chen",
  "menu.shop": "Boutique",
  "menu.gym": "Arène",
  "menu.fightWild": "Combattre {pokemon}",
  "menu.search": "Chercher des Pokémon",
  "menu.challenge": "Défier {trainer}",
  "menu.rematch": "Revanche : {trainer}",
  "fanClub.place": "Fan Club Pokémon",
  "fanClub.chairman":
    "Le président du Fan Club te parle longuement de ses Pokémon, et tu l'écoutes jusqu'au bout.",
  "fanClub.voucher":
    "Tu reçois un bon pour une Bicyclette, à échanger au magasin de vélos d'Azuria !",
  "menu.bikeShop": "Magasin de vélos",
  "item.bicycle": "Bicyclette",
  "ride.kantoShop": "Le patron regarde ton bon, puis va chercher un vélo au fond du magasin.",
  "ride.got": "Tu reçois une Bicyclette !",
  "ride.howTo":
    "Sur un chemin où tu es déjà passé, elle va deux fois plus vite qu'à pied. Pour monter ou descendre : le bouton à côté du Menu.",
  "ride.bicycle.on": "Prendre le vélo",
  "ride.bicycle.off": "Descendre du vélo",
  "ride.mount.on": "Prendre la monture",
  "ride.mount.off": "Descendre de la monture",
  "menu.export": "Exporter la sauvegarde",
  "menu.main": "Menu",
  "panel.close": "Fermer",
  "panel.money": "Argent : {amount} ₽",
  "panel.pokedex": "{seen} vus, {caught} capturés sur {total}",
  "panel.caught": "Capturé",
  "menu.pokedex": "Pokédex",
  "panel.toTeam": "Dans l'équipe",
  "panel.toBox": "Au PC",
  "panel.box": "PC",
  "panel.empty": "Vide",
  "panel.level": "N. {level}",
  "panel.buy": "Acheter ({price} ₽)",
  "panel.keyItems": "Objets rares",
  "panel.megaStones": "Méga-Gemmes",
  "panel.takeStone": "Prendre la {item}",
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
  "adventure.importSure": "Remplacer la partie par ce fichier",
  "loadFailure.retry": "Réessayer",
  "loadFailure.leave": "Retour au menu",
  "adventure.export": "Exporter la sauvegarde",
  "adventure.unsaved":
    "Ta partie ne s'enregistre plus : le stockage du navigateur est plein ou refusé. Tu peux continuer, mais garde-la avec « {export} », dans le menu.",
  "adventure.unreadable":
    "Une partie n'a pas pu être ouverte. Une copie est gardée sur cet appareil.",
  "adventure.unreadableSeveral":
    "{count} parties n'ont pas pu être ouvertes. Une copie de chacune est gardée sur cet appareil.",
  "adventure.exportUnreadable": "Exporter la partie illisible",
  "adventure.exportUnreadableNumbered": "Exporter la partie illisible n° {number}",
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
  ...JOHTO_EN,
  ...HOENN_EN,
  ...SINNOH_EN,
  ...UNOVA_EN,
  ...KALOS_EN,
  ...ALOLA_EN,
  ...GALAR_EN,
  ...PALDEA_EN,
  "region.choose": "In which region does your adventure begin?",
  "menu.travel": "Leave for {region}",
  "travel.first":
    "Leave for {region}? Your Pokémon, bag, money and Badges come with you, and a new starter awaits you there. Without that region's Badges, your high-level Pokémon won't always obey. You can come back.",
  "travel.back": "Leave for {region}? You will pick up your adventure where you left it.",
  "travel.go": "Leave",
  "travel.stay": "Stay",
  "panel.disobeys": "It won't always obey: you need the {badge}.",
  "panel.disobeysBadges": "It won't always obey: you need {count} badge(s) from this region.",
  "panel.disobeysLeague": "It won't always obey: you need to win the League.",
  "travel.open": "From the Pokémon League, you can now leave for another region.",
  "starter.choose": "{name}, which of these three Pokémon do you choose?",
  "starter.confirm": "{pokemon}? A fine choice!",
  "starter.lesson":
    "You are on the field too: you can move, heal your Pokémon with an item and throw Poké Balls. But you can be knocked out as well!",
  "pokedex.got": "You obtained the Pokédex!",
  "balls.got": "You obtained 5 Poké Balls!",
  "starter.toBox": "Your team is full: {pokemon} is waiting for you in the PC.",
  "person.oak": "Prof. Oak",
  "person.bill": "Bill",
  "oak.hello": "Hello there! Welcome to the world of Pokémon!",
  "oak.me": "My name is Oak. People call me the Pokémon Prof.",
  "oak.world":
    "This world is inhabited by creatures called Pokémon. Here, you lead them on the field, tile by tile, like an elite squad.",
  "oak.askName": "But first, tell me… what is your name?",
  "oak.rival": "{name}, right! And this is my grandson, Blue. You two have been rivals forever.",
  "oak.champion": "{name}, the League Champion, here in Pallet Town! This is my grandson, Blue.",
  "blue.hey": "Gramps! I'm sick of waiting! Where's my Pokémon?",
  "oak.choose":
    "Be patient, Blue! {name}, you go first. There are three Poké Balls on this table. Which one do you choose?",
  "oak.confirm": "You choose {pokemon}? Excellent choice!",
  "blue.pick": "Then I'll take this one! {pokemon} is way stronger than yours.",
  "blue.challenge": "Wait, {name}! Let's check out our Pokémon. Come on, I'll take you on!",
  "blue.wonLab": "What?! I lost? Hmph… I'll train it hard, you'll see!",
  "blue.lostLab": "Yeah! I won! My Pokémon is the best!",
  "oak.afterLab":
    "Well done, both of you. Head north to Viridian City along Route 1. And come back to see me, I might have an errand for you.",
  "clerk.parcel":
    "You came from Pallet Town? You know Prof. Oak? His order came in. Could you take it to him?",
  "parcel.got": "You obtained Oak's Parcel.",
  "oak.parcel":
    "Ah, my parcel! Thank you, {name}. Here, in exchange: a Pokédex, and five Poké Balls to catch wild Pokémon.",
  "oak.parcelOwned":
    "Ah, my parcel! Thank you, {name}. You already have a Pokédex? Then here are five Poké Balls to keep filling it.",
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
  "lock.snorlaxFlute": "A sleeping Snorlax blocks the road. Why not play the Poké Flute?",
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
  "site.nextGroup": "Further in, more trainers are waiting.",
  "site.fight": "Face them",
  "site.fightGroup": "Face them all",
  "site.leave": "Leave",
  "trial.next": "The trial isn't over: a Pokémon draws near.",
  "trial.continue": "Continue",
  "trial.totemName": "Totem {pokemon}",
  "trial.titanName": "Titan {pokemon}",
  "trial.appears": "{pokemon} appears!",
  "trial.totem": "{pokemon} appears! Its aura makes it stronger.",
  "reward.cut": "The Captain, over his seasickness, gives you HM Cut!",
  "reward.silphScope": "Giovanni flees, leaving the Silph Scope behind. You pick it up!",
  "reward.pokeFlute": "Mr. Fuji is free. To thank you, he gives you the Poké Flute!",
  "reward.pokeFluteOwned":
    "Mr. Fuji is free. He wanted to give you his Poké Flute, but you already have one: he gives you five Poké Balls!",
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
  "snorlax.action": "Play the Poké Flute",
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
  "league.lost": "The League will start over from the first Elite Four member.",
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
  "item.mega-ring": "Mega Ring",
  "megaRing.steven.hello":
    "So you're the new Pokémon League Champion, {name}! I travel the world looking for rare stones, and the news reached even me.",
  "megaRing.steven.gift":
    "You and your Pokémon share a true bond. Anyone can see it. This Mega Ring is set with a Key Stone. It belongs with you.",
  "megaRing.got":
    "You got the Mega Ring! A Pokémon holding its Mega Stone can now Mega Evolve in battle.",
  "megaRing.steven.stones":
    "It needs Mega Stones. Look where Pokémon live: in many regions, one of them shines for whoever wears the ring.",
  "megaStone.pickUp": "Pick up the Mega Stone",
  "megaStone.shines": "A stone shines on the ground. Your Mega Ring responds to it.",
  "megaStone.got": "You obtained the {item}!",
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
  "leader.giovanni-rocket-hideout.intro":
    "So! I must say, I'm impressed you got here. Team Rocket captures Pokémon from all over the world: they're our tools. I am its leader, Giovanni. You'll pay for your insolence!",
  "leader.giovanni-rocket-hideout.won":
    "What?! This can't be! … I see you raise your Pokémon with the utmost care. At your age, you could never understand my plans. I'll step aside, this time.",
  "leader.giovanni-silph-co.intro":
    "Ah, {name}! So we meet again. The president and I are talking business. Keep out of it, or you'll be sorry!",
  "leader.giovanni-silph-co.won":
    "Argh! I lost again?! You've ruined our plans for Silph… But Team Rocket will never fall!",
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
  "trainer.joins": "{trainer} joins the battle!",
  "trainer.rematch": "{trainer} has trained since your last battle. Rematch!",
  "trainer.spottedPlural": "{trainer} spotted you!",
  "trainer.challengePlural": "{trainer} want to battle!",
  "trainer.joinsPlural": "{trainer} join the battle!",
  "trainer.rematchPlural": "{trainer} have trained since your last battle. Rematch!",
  "wild.appears": "Wild Pokémon catch you by surprise!",
  "wild.flee": "Run",
  "wild.fled": "You got away safely.",
  "wild.sighted": "Wild Pokémon in sight: {pokemon}. You don't have to battle.",
  "wild.fight": "Fight",
  "wild.pass": "Walk on by",
  "wild.none": "Nothing stirs around here.",
  "team.fainted": "All your Pokémon have fainted! You can't battle. Rest at a Pokémon Center.",
  "rival.route22": "Hey, {name}! Off to the League? Not before you beat me!",
  "rival.cerulean": "Yo, {name}! Still alive? Let's see how far you've come!",
  "rival.won": "Tch… You got lucky.",
  "rival.lost": "Ha! As usual, I'm the strongest.",
  "badge.got": "You obtained the {badge}!",
  "gym.trainer": "Before facing the Leader, you'll have to beat the Gym trainers!",
  "nurse.hello": "Welcome to the Pokémon Center! We'll restore your Pokémon.",
  "nurse.heal": "There! Your Pokémon are fighting fit. We hope to see you again!",
  "mom.hello": "You look tired. Take a rest…",
  "mom.heal": "Your Pokémon are fighting fit! Take care of yourself.",
  "clerk.hello": "Welcome to the Poké Mart! What would you like?",
  "clerk.thanks": "Thank you!",
  "clerk.broke": "You don't have enough money.",
  "outcome.won": "You won!",
  "outcome.lost": "You lost…",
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
  "outcome.defeat": "You rushed to the last Pokémon Center you visited…",
  "outcome.defeatRival": "Your Pokémon were healed.",
  "menu.team": "Team",
  "menu.bag": "Bag",
  "menu.center": "Pokémon Center",
  "menu.home": "Home",
  "menu.lab": "Prof. Oak's Lab",
  "menu.shop": "Poké Mart",
  "menu.gym": "Gym",
  "menu.fightWild": "Battle {pokemon}",
  "menu.search": "Look for Pokémon",
  "menu.challenge": "Challenge {trainer}",
  "menu.rematch": "Rematch: {trainer}",
  "fanClub.place": "Pokémon Fan Club",
  "fanClub.chairman":
    "The Fan Club chairman talks about his Pokémon at length, and you listen to the very end.",
  "fanClub.voucher": "You received a Bike Voucher! Trade it at the bike shop in Cerulean City.",
  "menu.bikeShop": "Bike Shop",
  "item.bicycle": "Bicycle",
  "ride.kantoShop":
    "The owner looks at your voucher, then fetches a bike from the back of the shop.",
  "ride.got": "You received a Bicycle!",
  "ride.howTo":
    "On a path you've already travelled, it goes twice as fast as walking. To get on or off: the button next to Menu.",
  "ride.bicycle.on": "Get on the bike",
  "ride.bicycle.off": "Get off the bike",
  "ride.mount.on": "Get on the mount",
  "ride.mount.off": "Get off the mount",
  "menu.export": "Export save",
  "menu.main": "Menu",
  "panel.close": "Close",
  "panel.money": "Money: {amount} ₽",
  "panel.pokedex": "{seen} seen, {caught} caught out of {total}",
  "panel.caught": "Caught",
  "menu.pokedex": "Pokédex",
  "panel.toTeam": "To team",
  "panel.toBox": "To PC",
  "panel.box": "PC",
  "panel.empty": "Empty",
  "panel.level": "Lv. {level}",
  "panel.buy": "Buy ({price} ₽)",
  "panel.keyItems": "Key items",
  "panel.megaStones": "Mega Stones",
  "panel.takeStone": "Take the {item}",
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
  "adventure.importSure": "Replace the game with this file",
  "loadFailure.retry": "Try again",
  "loadFailure.leave": "Back to the menu",
  "adventure.export": "Export the save",
  "adventure.unsaved":
    "Your game is no longer being saved: the browser's storage is full or blocked. You can go on, but keep it with “{export}” in the menu.",
  "adventure.unreadable": "A game could not be opened. A copy is kept on this device.",
  "adventure.unreadableSeveral":
    "{count} games could not be opened. A copy of each is kept on this device.",
  "adventure.exportUnreadable": "Export the unreadable game",
  "adventure.exportUnreadableNumbered": "Export unreadable game no. {number}",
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

const ES: Record<StoryKey, string> = {
  ...JOHTO_ES,
  ...HOENN_ES,
  ...SINNOH_ES,
  ...UNOVA_ES,
  ...KALOS_ES,
  ...ALOLA_ES,
  ...GALAR_ES,
  ...PALDEA_ES,
  "region.choose": "¿En qué región empieza tu aventura?",
  "menu.travel": "Partir hacia {region}",
  "travel.first":
    "¿Partir hacia {region}? Tus Pokémon, tu mochila, tu dinero y tus medallas te acompañan, y allí te espera un nuevo inicial. Sin las medallas de allí, tus Pokémon de nivel alto no siempre obedecerán. Podrás volver.",
  "travel.back": "¿Partir hacia {region}? Retomarás tu aventura donde la dejaste.",
  "travel.go": "Partir",
  "travel.stay": "Quedarse",
  "panel.disobeys": "No siempre obedece: necesitas la {badge}.",
  "panel.disobeysBadges": "No siempre obedece: necesitas {count} medalla(s) de esta región.",
  "panel.disobeysLeague": "No siempre obedece: necesitas ganar la Liga.",
  "travel.open": "Desde la Liga Pokémon, ahora puedes partir hacia otra región.",
  "starter.choose": "{name}, ¿cuál de estos tres Pokémon eliges?",
  "starter.confirm": "¿{pokemon}? ¡Buena elección!",
  "starter.lesson":
    "En el terreno también estás tú: puedes moverte, curar a tus Pokémon con un objeto y lanzar Poké Balls. ¡Pero también pueden dejarte fuera de combate!",
  "pokedex.got": "¡Has obtenido la Pokédex!",
  "balls.got": "¡Has obtenido 5 Poké Balls!",
  "site.elite-four": "Liga Pokémon",
  "starter.toBox": "Tu equipo está completo: {pokemon} te espera en el PC.",
  "person.oak": "Prof. Oak",
  "person.bill": "Bill",
  "site.next": "Más adelante te espera otro entrenador.",
  "site.nextGroup": "Más adelante te esperan más entrenadores.",
  "site.fight": "Aceptar el combate",
  "site.fightGroup": "Luchar contra todos",
  "site.leave": "Salir",
  "trial.next": "La prueba no ha terminado: se acerca un Pokémon.",
  "trial.continue": "Continuar",
  "trial.totemName": "{pokemon} dominante",
  "trial.titanName": "{pokemon} dominante",
  "trial.appears": "¡Aparece {pokemon}!",
  "trial.totem": "¡Aparece {pokemon}! Su aura lo hace más fuerte.",
  "trainer.spotted": "¡{trainer} te ha visto!",
  "trainer.challenge": "¡{trainer} quiere luchar!",
  "trainer.joins": "¡{trainer} se une al combate!",
  "trainer.rematch": "¡{trainer} quiere la revancha, con Pokémon mucho más fuertes!",
  "trainer.spottedPlural": "¡{trainer} te han visto!",
  "trainer.challengePlural": "¡{trainer} quieren luchar!",
  "trainer.joinsPlural": "¡{trainer} se unen al combate!",
  "trainer.rematchPlural": "¡{trainer} quieren la revancha, con Pokémon mucho más fuertes!",
  "gym.trainer": "¡Antes de desafiar al líder, tendrás que vencer a los entrenadores del Gimnasio!",
  "lock.gymTree": "Un arbolito bloquea la entrada del Gimnasio. Haría falta la MO Corte.",
  "lock.gymRocket": "El Gimnasio está cerrado mientras el Team Rocket ocupe la ciudad.",
  "lock.gymKey":
    "La puerta del Gimnasio está cerrada con llave. La llave debe de estar en algún lugar de la isla…",
  "lock.gymAway": "El Gimnasio de Ciudad Verde está cerrado. Su líder nunca está…",
  "team.fainted":
    "¡Todos tus Pokémon están debilitados! No puedes luchar. Descansa en un Centro Pokémon.",
  "badge.got": "¡Has conseguido la {badge}!",
  "outcome.won": "¡Has ganado!",
  "outcome.lost": "Has perdido…",
  "outcome.learned": "¡{pokemon} ha aprendido {move}!",
  "outcome.defeat": "Corres al último Centro Pokémon que visitaste…",
  "menu.challenge": "Desafiar a {trainer}",
  "menu.rematch": "Revancha: {trainer}",
  "oak.hello": "¡Hola! ¡Te doy la bienvenida al mundo de los Pokémon!",
  "oak.me": "Me llamo Oak. La gente me llama el Profesor Pokémon.",
  "oak.askName": "Pero antes dime… ¿cómo te llamas?",
  "oak.champion": "¡{name}, quien ganó la Liga Pokémon, en Pueblo Paleta! Este es mi nieto, Azul.",
  "blue.hey": "¡Abuelo! ¡Estoy harto de esperar! ¿Dónde está mi Pokémon?",
  "wild.fight": "Luchar",
  "wild.appears": "¡Unos Pokémon salvajes te sorprenden!",
  "wild.flee": "Huir",
  "wild.fled": "Has escapado sin problemas.",
  "wild.sighted": "Pokémon salvaje a la vista: {pokemon}. No tienes por qué luchar.",
  "wild.pass": "Seguir adelante",
  "menu.team": "Equipo",
  "menu.bag": "Mochila",
  "menu.main": "Menú",
  "menu.center": "Centro Pokémon",
  "menu.shop": "Tienda",
  "menu.gym": "Gimnasio",
  "menu.fightWild": "Luchar contra {pokemon}",
  "menu.search": "Buscar Pokémon",
  "panel.close": "Cerrar",
  "panel.pokedex": "{seen} vistos, {caught} capturados de {total}",
  "panel.caught": "Capturado",
  "menu.pokedex": "Pokédex",
  "adventure.continue": "Continuar",
  "adventure.importSure": "Reemplazar la partida por este archivo",
  "loadFailure.retry": "Reintentar",
  "loadFailure.leave": "Volver al menú",
  "adventure.unsaved":
    "Tu partida ya no se guarda: el almacenamiento del navegador está lleno o bloqueado. Puedes seguir, pero consérvala con «{export}», en el menú.",
  "adventure.unreadable":
    "No se ha podido abrir una partida. Se guarda una copia en este dispositivo.",
  "adventure.unreadableSeveral":
    "No se han podido abrir {count} partidas. Se guarda una copia de cada una en este dispositivo.",
  "adventure.exportUnreadable": "Exportar la partida ilegible",
  "adventure.exportUnreadableNumbered": "Exportar la partida ilegible n.º {number}",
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
  "region.kanto": "Kanto",
  "region.johto": "Johto",
  "region.hoenn": "Hoenn",
  "region.sinnoh": "Sinnoh",
  "person.blue": "Azul",
  "oak.world":
    "Este mundo está habitado por unas criaturas llamadas Pokémon. Aquí se las dirige en el terreno, casilla a casilla, como a un comando de élite.",
  "oak.rival": "¡{name}, eso es! Y este es mi nieto, Azul. Sois rivales desde siempre.",
  "oak.choose":
    "¡Paciencia, Azul! {name}, tú primero. Hay tres Poké Balls en esta mesa. ¿Cuál eliges?",
  "oak.confirm": "¿Eliges a {pokemon}? ¡Una elección excelente!",
  "blue.pick": "¡Pues yo me quedo con este! {pokemon} es mucho más fuerte que el tuyo.",
  "blue.challenge": "¡Espera, {name}! Vamos a ver lo que valen. ¡Ven a luchar!",
  "blue.wonLab": "¡¿Qué?! ¿He perdido? Bah… Lo voy a entrenar, ¡ya lo verás!",
  "blue.lostLab": "¡Ja! ¡He ganado! ¡Mi Pokémon es el mejor!",
  "oak.afterLab":
    "Bien hecho, los dos. Id a Ciudad Verde, al norte, por la Ruta 1. Y vuelve a verme: puede que tenga un recado para ti.",
  "clerk.parcel":
    "¿Vienes de Pueblo Paleta? ¿Conoces al Prof. Oak? Ha llegado el pedido que hizo. ¿Puedes llevárselo?",
  "parcel.got": "¡Has obtenido el Paquete de Oak!",
  "oak.parcel":
    "¡Ah, mi paquete! Gracias, {name}. Toma, a cambio: una Pokédex y cinco Poké Balls para capturar Pokémon salvajes.",
  "oak.parcelOwned":
    "¡Ah, mi paquete! Gracias, {name}. ¿Ya tienes una Pokédex? Entonces toma cinco Poké Balls para seguir completándola.",
  "parcel.reward": "¡Has obtenido la Pokédex y 5 Poké Balls!",
  "oak.go":
    "¡El mundo te espera! Los Pokémon salvajes viven en la hierba alta: búscalos en las rutas.",
  "lock.north":
    "Un anciano bloquea el paso: «¡Por aquí no se pasa! Todavía no me he tomado el café».",
  "lock.parcel": "Tienes un recado que hacer para el Prof. Oak antes de alejarte.",
  "lock.badge":
    "Un chico te detiene: «Los entrenadores sin la Medalla Roca no pintan nada en la Ruta 3. ¡Ve a ver a Brock al Gimnasio!».",
  "lock.unreachable": "Todavía no puedes llegar hasta allí.",
  "lock.cut":
    "Un arbolito bloquea el camino. Con la MO Corte y la Medalla Cascada, se podría cortar.",
  "lock.surf":
    "El mar corta el paso. Con la MO Surf y la Medalla Alma, un Pokémon podría llevarte.",
  "lock.strength":
    "Unas rocas enormes bloquean la entrada. Con la MO Fuerza y la Medalla Arcoíris, se podrían empujar.",
  "lock.ghosts":
    "Hay fantasmas en la Torre Pokémon. Sin el Visor Silph, es imposible ver nada claro.",
  "lock.snorlax": "Un Snorlax dormido bloquea el camino. Haría falta algo para despertarlo…",
  "lock.snorlaxFlute": "Un Snorlax dormido bloquea el camino. ¿Y si tocas la Pokéflauta?",
  "lock.badges":
    "Un guardia: «Solo pueden pasar los entrenadores que tengan las 8 medallas de Kanto».",
  "lock.cave":
    "Un guardia: «Esta cueva es demasiado peligrosa. Solo puede entrar quien haya ganado la Liga».",
  "lock.ssTicket": "Un marinero: «¡Sin Ticket del Barco no se sube al S. S. Anne!».",
  "lock.silph":
    "El Team Rocket ha ocupado Silph S. A. Un recluta vigila la puerta: «¡Aquí no entra nadie!».",
  "site.ss-anne": "Subir a bordo del S. S. Anne",
  "site.rocket-hideout": "Guarida Rocket",
  "site.pokemon-tower": "Subir a la Torre",
  "site.silph-co": "Silph S. A.",
  "site.pokemon-mansion": "Explorar la Mansión",
  "reward.cut": "El Capitán, ya recuperado del mareo, ¡te da la MO Corte!",
  "reward.silphScope": "Giovanni huye y se deja el Visor Silph. ¡Lo recoges!",
  "reward.pokeFlute": "El Sr. Fuji está libre. Para darte las gracias, ¡te regala la Pokéflauta!",
  "reward.pokeFluteOwned":
    "El Sr. Fuji está libre. Quería regalarte su Pokéflauta, pero ya tienes una: ¡te da cinco Poké Balls!",
  "reward.silph":
    "Giovanni huye: ¡Silph S. A. es libre! Para darte las gracias, el presidente te regala una Master Ball.",
  "reward.secretKey":
    "Al fondo de la Mansión, ¡encuentras la Llave Secreta del Gimnasio de Isla Canela!",
  "reward.hallOfFame": "Tu equipo entra en el Hall de la Fama: {team}.",
  "bill.place": "Casa del Mar",
  "bill.thanks":
    "¡Uf, gracias! Soy Bill, el Pokémaníaco. ¡Toma este Ticket del Barco para el S. S. Anne, en Ciudad Carmín!",
  "bill.done": "Bill: «¡Vuelve cuando quieras!».",
  "bill.busy": "Unos entrenadores rondan la Casa del Mar.",
  "safari.place": "Explorar la Zona Safari",
  "safari.reward":
    "Al fondo de la Zona, encuentras la MO Surf y la Dentadura de Oro del guarda. Para darte las gracias, ¡te da la MO Fuerza!",
  "snorlax.wake": "Tocas la Pokéflauta… ¡Snorlax se despierta de mal humor!",
  "snorlax.action": "Tocar la Pokéflauta",
  "legend.action": "Acercarse a {pokemon}",
  "legend.appears": "¡Aparece {pokemon}! Es tu única oportunidad.",
  "gift.eevee.place": "Edificio Azulona",
  "gift.eevee.text":
    "En la última planta del Edificio Azulona hay una Poké Ball sobre una mesa: ¡es un {pokemon}!",
  "gift.dojo.place": "Dojo Karate",
  "gift.dojo.text":
    "El Maestro Karateka hace una reverencia: «¡Llévate a uno de mis dos discípulos!».",
  "gift.lapras.place": "Silph S. A., 7.ª planta",
  "gift.lapras.text": "Un empleado de Silph te confía un {pokemon} para darte las gracias.",
  "gift.fossil.place": "Laboratorio Pokémon",
  "gift.fossil.text": "El científico revive el fósil hallado en el Monte Moon. ¿Cuál?",
  "gift.amber.place": "Ámbar Viejo",
  "gift.amber.text":
    "El científico revive el Ámbar Viejo del Museo de la Ciencia de Ciudad Plateada: ¡es un {pokemon}!",
  "gift.received": "¡{pokemon} se une a tu equipo!",
  "league.lost": "La Liga volverá a empezar desde el primer miembro del Alto Mando.",
  "rival.route22Late":
    "¡{name}! ¿Tú también tienes las 8 medallas? ¡A ver quién de los dos va a la Liga!",
  "rival.site": "¡{name}! ¿Otra vez tú? ¡Aparta, que tengo cosas que hacer aquí!",
  "rival.champion":
    "¡{name}! ¡Soy el nuevo Campeón de la Liga! Llegas tarde… ¡a menos que me ganes!",
  "champion.won": "No… ¿He perdido? Qué poco me ha durado el título…",
  "oak.hallOfFame": "¡Bravo, {name}! ¡La Liga Pokémon ya es tuya!",
  "item.ss-ticket": "Ticket del Barco",
  "item.hm-cut": "MO Corte",
  "item.silph-scope": "Visor Silph",
  "item.poke-flute": "Pokéflauta",
  "item.hm-surf": "MO Surf",
  "item.hm-strength": "MO Fuerza",
  "item.secret-key": "Llave Secreta",
  "item.mega-ring": "Mega-Aro",
  "megaRing.steven.hello":
    "¡Así que has ganado la Liga Pokémon, {name}! Recorro el mundo en busca de piedras raras, y la noticia ha llegado hasta mí.",
  "megaRing.steven.gift":
    "Tus Pokémon y tú tenéis un lazo de verdad: salta a la vista. Este Mega-Aro lleva engarzada una Piedra Activadora. Es para ti.",
  "megaRing.got":
    "¡Has obtenido el Mega-Aro! Un Pokémon que lleve su megapiedra ya puede megaevolucionar en combate.",
  "megaRing.steven.stones":
    "Necesita megapiedras. Busca donde viven los Pokémon: en muchas regiones, alguna brilla para quien lleva el aro.",
  "megaStone.pickUp": "Recoger la megapiedra",
  "megaStone.shines": "Una piedra brilla en el suelo. El Mega-Aro le responde.",
  "megaStone.got": "¡Has obtenido una {item}!",
  "leader.brock.intro":
    "Soy Brock, el líder del Gimnasio de Ciudad Plateada. ¡Mi voluntad es dura como una roca!",
  "leader.brock.won": "He subestimado tu fuerza. Toma la Medalla Roca, la prueba de tu victoria.",
  "leader.misty.intro":
    "Soy Misty, la líder del Gimnasio de Ciudad Celeste. ¡Mis Pokémon de tipo Agua te van a ahogar!",
  "leader.misty.won": "Eres muy fuerte… Toma la Medalla Cascada.",
  "leader.lt-surge.intro":
    "¡Eh, recluta! Soy el Teniente Surge. Mis Pokémon Eléctricos me salvaron en la guerra: ¡te van a freír!",
  "leader.lt-surge.won": "¡Guau! ¡Eres electrizante! Toma la Medalla Trueno.",
  "leader.erika.intro":
    "Hola… Soy Erika, la líder del Gimnasio de Ciudad Azulona. Me gustan las flores y los Pokémon de tipo Planta. No perderé.",
  "leader.erika.won": "Oh… He perdido. Toma la Medalla Arcoíris.",
  "leader.koga.intro":
    "¡Fuajajaja! Soy Koga, maestro ninja. ¡El veneno y la astucia te van a desbordar!",
  "leader.koga.won": "¡Mmm! Has demostrado lo que vales. ¡Toma la Medalla Alma!",
  "leader.sabrina.intro": "Soy Sabrina. Había previsto tu llegada… y tu derrota.",
  "leader.sabrina.won": "No había previsto esto… Toma la Medalla Pantano.",
  "leader.blaine.intro": "¡Ja! ¡Soy Blaine, el líder más ardiente! ¡Espero que lleves Antiquemar!",
  "leader.blaine.won": "¡Me has dejado hecho cenizas! Toma la Medalla Volcán.",
  "leader.giovanni-rocket-hideout.intro":
    "¡Vaya! Me impresiona que hayas llegado hasta aquí. El Team Rocket captura Pokémon de todo el mundo: son nuestras herramientas. Yo soy su jefe, Giovanni. ¡Pagarás cara tu insolencia!",
  "leader.giovanni-rocket-hideout.won":
    "¡¿Qué?! ¡No puede ser! … Crías a tus Pokémon con mucho esmero. A tu edad, no puedes entender mis planes. Me retiro, por esta vez.",
  "leader.giovanni-silph-co.intro":
    "¡Ah, {name}! Volvemos a vernos. El presidente y yo hablamos de negocios. ¡No te metas en esto o lo lamentarás!",
  "leader.giovanni-silph-co.won":
    "¡Agh! ¡¿He vuelto a perder?! Has arruinado nuestros planes para Silph… ¡Pero el Team Rocket nunca caerá!",
  "leader.giovanni.intro":
    "Así que has venido… Soy Giovanni, jefe del Team Rocket y líder de Ciudad Verde. Se acabó el juego.",
  "leader.giovanni.won":
    "¡Ja! Una derrota en toda regla… Toma la Medalla Tierra. El Team Rocket queda disuelto.",
  "leader.lorelei.intro":
    "Soy Lorelei, del Alto Mando. ¡Nadie resiste a mis Pokémon de tipo Hielo!",
  "leader.lorelei.won": "Eres fuerte… Adelante, te espera el siguiente.",
  "leader.bruno.intro":
    "¡Soy Bruno, del Alto Mando! Mis Pokémon y yo entrenamos cada día. ¡Uh, ja!",
  "leader.bruno.won": "No me arrepiento de nada. ¡Pasa!",
  "leader.agatha.intro":
    "Soy Agatha, del Alto Mando. Oak me ha hablado de ti… ¡Mis fantasmas te enseñarán quién manda!",
  "leader.agatha.won": "Has ganado… Ya entiendo por qué Oak te aprecia.",
  "leader.lance.intro":
    "Soy Lance, el último del Alto Mando. Los dragones son Pokémon míticos: ¡vas a ver su poder!",
  "leader.lance.won": "Me has vencido… Pero te espera un último reto: el Campeón de la Liga.",
  "wild.none": "Por aquí no se mueve nada.",
  "rival.route22": "¡Eh, {name}! ¿Vas a la Liga? ¡No sin haberme ganado antes!",
  "rival.cerulean": "¡Eh, {name}! ¿Aún en pie? ¡A ver cuánto has mejorado!",
  "rival.won": "Bah… Has tenido suerte.",
  "rival.lost": "¡Ja! Como siempre, soy el más fuerte.",
  "nurse.hello": "¡Te damos la bienvenida al Centro Pokémon! Vamos a curar a tus Pokémon.",
  "nurse.heal": "¡Listo! Tus Pokémon están en plena forma. ¡Hasta pronto!",
  "mom.hello": "Qué mala cara traes. Descansa un poco…",
  "mom.heal": "¡Tus Pokémon están en plena forma! Cuídate mucho.",
  "clerk.hello": "¡Te damos la bienvenida a la Tienda Pokémon! ¿Qué deseas?",
  "clerk.thanks": "¡Gracias!",
  "clerk.broke": "No tienes suficiente dinero.",
  "outcome.forgot": "¡{pokemon} olvida {old} y aprende {move}!",
  "outcome.evolving": "¿Qué? ¡{from} está evolucionando!",
  "outcome.evolved": "¡Enhorabuena! ¡{from} ha evolucionado a {to}!",
  "panel.evolutionItems": "Objetos evolutivos",
  "panel.use": "Usar",
  "panel.useOn": "¿En quién usar: {item}?",
  "panel.noEffect": "No tiene efecto",
  "panel.evolves": "Hace evolucionar a ciertos Pokémon",
  "panel.back": "Volver",
  "outcome.wantsToLearn":
    "{pokemon} quiere aprender {move}, pero ya conoce cuatro movimientos. ¿Cuál debe olvidar?",
  "outcome.dontLearn": "No aprender",
  "outcome.didNotLearn": "{pokemon} no aprende {move}.",
  "outcome.captured": "¡{pokemon} se une a tu equipo!",
  "outcome.capturedBox": "{pokemon} ha sido enviado al PC.",
  "outcome.defeatRival": "Tus Pokémon han sido curados.",
  "menu.home": "Casa",
  "menu.lab": "Laboratorio del Prof. Oak",
  "fanClub.place": "Club de Fans de Pokémon",
  "fanClub.chairman":
    "El presidente del Club de Fans te habla largo rato de sus Pokémon, y tú lo escuchas hasta el final.",
  "fanClub.voucher":
    "¡Has recibido un Bono Bici! Cámbialo en la tienda de bicis de Ciudad Celeste.",
  "menu.bikeShop": "Tienda de bicis",
  "item.bicycle": "Bici",
  "ride.kantoShop": "El dueño mira tu bono y va a buscar una bici al fondo de la tienda.",
  "ride.got": "¡Has recibido una Bici!",
  "ride.howTo":
    "Por un camino que ya has recorrido, va el doble de rápido que a pie. Para subir o bajar: el botón junto al Menú.",
  "ride.bicycle.on": "Subir a la bici",
  "ride.bicycle.off": "Bajar de la bici",
  "ride.mount.on": "Subir a la montura",
  "ride.mount.off": "Bajar de la montura",
  "menu.export": "Exportar la partida",
  "panel.money": "Dinero: {amount} ₽",
  "panel.toTeam": "Al equipo",
  "panel.toBox": "Al PC",
  "panel.box": "PC",
  "panel.empty": "Vacío",
  "panel.level": "Nv. {level}",
  "panel.buy": "Comprar ({price} ₽)",
  "panel.keyItems": "Objetos clave",
  "panel.megaStones": "Megapiedras",
  "panel.takeStone": "Coger la {item}",
  "panel.healItems": "Medicinas",
  "panel.balls": "Poké Balls",
  "panel.badgeCase": "Medallas",
  "panel.heals": "Restaura {hp} PS",
  "panel.cures.poison": "Cura el envenenamiento",
  "panel.cures.paralysis": "Cura la parálisis",
  "panel.cures.burn": "Cura las quemaduras",
  "panel.cures.freeze": "Descongela",
  "panel.cures.sleep": "Despierta",
  "panel.cures.all": "Cura todos los problemas de estado",
  "panel.catchRate": "Captura ×{bonus}",
  "panel.fainted": "Debilitado",
  "panel.toNext": "Faltan {amount} Exp. para el siguiente nivel",
  "adventure.newConfirm": "Nueva partida (borra la guardada)",
  "adventure.import": "Importar una partida",
  "adventure.importError": "Este archivo no es una partida de Aventura legible.",
  "adventure.newSure": "¿Borrar la partida actual? Confirmar",
  "adventure.export": "Exportar la partida",
  "adventure.saveSummary": "{name} · {badges} medalla(s) · {team} Pokémon",
  "item.ultra-ball": "Ultra Ball",
  "item.master-ball": "Master Ball",
  "item.parcel": "Paquete de Oak",
  "item.pokedex": "Pokédex",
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
    typeof value === "number" ? readableNumber(value, language) : value;
  const elided =
    language === Language.French
      ? Object.entries(params).reduce(
          (text, [name, value]) => elideBeforeParam(text, name, String(value)),
          template,
        )
      : template;
  return elided.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : format(value);
  });
}

/** « Gamin Ben, Scout Colton et Fillette Janice », selon la langue. */
export function nameList(names: readonly string[]): string {
  return new Intl.ListFormat(getLanguage(), { type: "conjunction" }).format(names);
}

function isStoryKey(key: string): key is StoryKey {
  return Object.hasOwn(FR, key);
}

/** Nom d'un objet du sac, d'un objet rare ou d'une Méga-Gemme ; l'id brut si le jeu ne le connaît pas. */
export function itemName(itemId: string): string {
  const key = `item.${itemId}`;
  return isStoryKey(key)
    ? story(key)
    : (loadData().itemRegistry.get(itemId as HeldItemId)?.name[getLanguage()] ?? itemId);
}

export function badgeName(badgeId: string): string {
  const key = `badge.${badgeId}`;
  return isStoryKey(key) ? story(key) : badgeId;
}

/**
 * La réplique d'un champion ou d'un membre du Conseil, avant (`intro`) ou après sa défaite (`won`) : celle
 * de ce combat (`leader.johto-elite-four-koga`), sinon celle de la personne (`leader.koga`).
 */
export function leaderLine(
  trainerId: string,
  part: "intro" | "won",
  params: Record<string, string | number> = {},
): string | null {
  const key = [trainerId, personIdOf(trainerId)]
    .map((speaker) => `leader.${speaker}.${part}`)
    .find(isStoryKey);
  return key === undefined ? null : story(key, params);
}
