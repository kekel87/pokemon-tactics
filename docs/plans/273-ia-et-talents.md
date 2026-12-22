# Plan 273 : l'IA tient compte des talents qui annulent ses coups

Statut : codé, recette à faire. Branche `ia-talents`, partie de `ecarts-de-regles`.

## Ce que tu verras à l'écran

- En Difficile, l'IA ne lance plus de Plante sur Herbivore, d'Eau sur Absorbe-Eau, de statut sur Miroir Magik,
  ni de coup non super efficace sur Garde Mystik.
- En Moyenne, elle se trompe une fois, tant que le talent n'est pas révélé, puis elle change de cible ou de capacité.
- En Facile, rien ne change : elle ne lit pas les tables, son erreur reste visible.
- Elle accepte de toucher un allié Télépathe avec une attaque de zone.
- Elle préfère une attaque sans contact contre Peau Dure ou un Casque Brut qu'elle connaît.
- Un porteur de Farceur joue plus volontiers ses capacités de statut, puisqu'elles lui coûtent moins de CT.

## Choix par défaut

- Le talent d'un adversaire suit la règle existante du brouillard (`ai/hidden-info.ts`) ; celui d'un allié est connu.
- Le moteur répond (`BattleEngine.isMoveWastedOn`), l'IA ne recopie aucune liste de talents.
- Le recul de contact pèse comme les dégâts qu'il coûte ; un contact qui la mettrait K.O. coûte un K.O.,
  la moitié s'il en vaut un en échange.

- `NETWORK_VERSION` à monter à l'intégration : une décision d'IA change.

## Vérification

`packages/core/src/ai/known-abilities.test.ts`, puis le gate complet.
