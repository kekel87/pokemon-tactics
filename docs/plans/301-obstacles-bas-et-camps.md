# Plan 301 : obstacles bas et combats au hasard à plusieurs camps

Statut : codé, recette à faire. Branche `petits-ecarts`, partie de `protections-de-zone`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Une ruée s'arrête devant un obstacle posé au ras du sol (Grotte, Désert, Toundra), sans dégâts. Avant, le lanceur
  finissait dessus. Un Pokémon volant le survole toujours.

## Comment

- `resolveDash` traite un obstacle comme un mur, quelle que soit sa hauteur. Les dégâts de choc restent réservés aux murs.
- `buildRandomBattle` accepte 2, 3 ou 6 camps ; les combats au hasard couvrent les trois.

## Vérification

- `dash-past-ally.integration.test.ts` : obstacle bas, au sol puis en vol.
- À 3 et 6 camps : 400 combats sans anomalie ; synchronisation entre pairs, prévisions et IA vérifiées sur 288 cas.

## Laissé de côté

- Ruée dans la lave ou l'eau profonde : question TACHE-44.
