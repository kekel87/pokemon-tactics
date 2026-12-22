# Plan 285 : prévision des dégâts vérifiée contre les vrais coups

Statut : codé, recette à faire. Branche `previsions-verifiees`, partie de `parties-synchronisees`. Carte TACHE-1.

## Ce que tu verras à l'écran

- Une attaque de zone compte la hauteur de chaque cible. Avant, toutes prenaient le bonus ou le malus de la case visée,
  et la prévision annonçait autre chose que le coup.
- La prévision tient compte de Poursuite dans le dos, d'une cible en l'air, sous terre ou sous l'eau (Tornade, Séisme,
  Surf), et de la montée en puissance d'Écho.
- Écho monte par équipe : jouer Écho ne renforce plus celui d'en face. Appelé par Métronome, il part de la puissance de
  base, sauf si l'équipe vient de jouer Écho.
- L'IA ne se replie plus sur une case mortelle après Demi-Tour, Change Éclair ou Eau Revoir.

## Comment

- `exposureModifier` (orientation, Poursuite, cible semi-invulnérable) et `nextEchoStreak` servent au coup et à la
  prévision. Les bonus d'allié passent par une seule liste (`postRollMultipliers`), arrondie bonus par bonus.
- L'IA lit `estimateDamage` : son bonus à part pour Poursuite dans le dos est retiré, il compterait deux fois.

## Vérification

`damage-forecast.integration.test.ts` : dans 60 combats tirés au hasard et 60 autres où
Poursuite, Vol, Tunnel et leurs contres sont imposés, chaque coup tombe dans la fourchette annoncée.
Hors du test : coup critique, Clone, Abri, confusion, K.O. en un coup, Tout ou Rien, statistique changée entre deux coups.

## À tester

Sur une carte à relief, une attaque de zone sur deux cibles à des hauteurs différentes : chaque prévision correspond aux
dégâts reçus.
