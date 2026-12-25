# Plan 329 : Aventure, Unys en solo

**Statut : en cours** · Branche `aventure-unys`, partie de `revue-aventure`, facile à jeter · Suite des plans 326 et
328, même méthode et même socle · Décisions relues : `decision-1212`, `1217`, `1222`, `1228`, `1234`,
`journal-iterations-carte-du-monde`, `question-ouverte-carte-souterrains-vol-bicyclette-etapes`.

## Ce que tu verras à l'écran

- « Nouvelle partie » propose Unys : la Professeure Keteleeria donne Vipélierre, Gruikui ou Moustillon, et tu pars de
  Renouet avec Bianca et Tcheren.
- La carte d'Unys a le style des quatre autres, zoomée sur New York : Volucité en grande ville, de vraies montagnes au
  nord-ouest, le Désert Délassant en sable.
- Une partie qui a gagné une Ligue peut partir pour Unys, et revenir.
- L'histoire est celle de Pokémon Noir, tranche par tranche (plus bas).

## Sources

| Source | Version | Sert à |
|---|---|---|
| Bulbapedia (API MediaWiki) | relevé du 2026-12-25 | dresseurs, équipes, primes, dans l'ordre des pages ; noms espagnols |
| PokeAPI (CSV) | relevé du 2026-12-25 | rencontres de Noir (version 17), évolutions, noms français des lieux |
| Poképédia (API MediaWiki) | relevé du 2026-12-25 | noms français des personnages, badges, liens vers l'anglais et l'espagnol |
| Esquisse P07c (hors git) | 2026-11-10 | côte de la carte |
| Terrarium (AWS Open Data) | zoom 9 | altitude |
| MODIS, classes IGBP (NASA GIBS) | 2022 | où poussent les arbres |

**La décompilation `squiddonaut/pokeblack` est écartée** (commit `67d91a78`) : son code est de l'assembleur, et ses
données sont des fichiers binaires extraits de la ROM (`files/`), que nous ne prenons pas.

`pnpm fetch-unova-sources --out <dossier>` relève les pages, `pnpm build-unova-data --sources <dossier>` écrit les
sauvages et les dresseurs. Bulbapedia refuse les demandes page par page : le script passe par son API, vingt pages par
appel.

**Noir ou Blanc** : Noir est la base. Blanc change des sauvages, donne Zekrom au joueur et Reshiram à N, remplace la
Ville Noire par la Forêt Blanche, et Watson par Iris à l'Arène de Janusia.

## La carte

Le prototype P10 s'arrête au Japon. `pnpm build-unova-terrain` peint les deux calques qui manquent avec les règles du
P10 (`world-map-relief.ts`), puis `build-world-map` et `pack-world-map` travaillent comme ailleurs. Aucune image
générée : la côte vient de l'esquisse, l'altitude et les forêts de mesures réelles. New York n'a ni désert ni haute
montagne au nord de Janusia : le Désert Délassant et la montagne de la Route Victoire sont peints à leur place du jeu.

## Tranches

1. **De Renouet au badge Basique.** Carte et données de toute la région ; Bianca et Tcheren, Pokédex, N à Arabelle,
   Ogoesse et ses trois champions, Vestiges du Rêve, Veine Souterraine, Maillard et Aloé.
2. **Jusqu'au badge Volt.** Forêt d'Empoigne, Volucité et Artie, Désert Délassant, Méanville et Inezia.
3. **Jusqu'au badge Jet.** Port Yoneuve et Bardane, Hangar Frigorifique, Grotte Électrolithe, Parsemille et Carolina.
4. **Jusqu'au badge Mythe.** Mont Foré, Flocombe et Zhu, Tour Dragospire, Château Enfoui, Janusia et Watson.
5. **La Ligue et la suite.** Route Victoire, Conseil des 4, Palais de N, Reshiram, Ghetis ; puis l'est, Goyah.

Chaque tranche se vérifie au robot, graines 1 et 2, trois starters ; les quatre autres régions rendent le même rapport.

## Choix pris par défaut, à relire en recette

- **La carte suit les trois pistes laissées sans réponse** sur Unys : Volucité en vraie ville, les ponts, plus de relief.
- **L'altitude réelle est exagérée** ×2,4, car les collines de New York sont basses à cette échelle.
- **Pas de saisons** : les lieux et les sauvages sont ceux que toutes les saisons partagent, à parts égales.
