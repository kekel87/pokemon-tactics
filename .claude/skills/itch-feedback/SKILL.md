---
name: itch-feedback
description: Review automatique des commentaires + devlog reactions itch.io. Scrape la page jeu et classe chaque retour dans le tour.
user-invocable: true
---

But : récupérer les retours joueurs itch.io sans connexion humain.

## Procédure

1. **Fetch page jeu** : `https://kekel87.itch.io/pokemon-tactics`
   - Utiliser `WebFetch` avec un prompt qui extrait : commentaires (auteur, date, texte), rating (étoiles + count), ratings recents, devlog posts récents
2. **Fetch devlog RSS** si devlog existe : `https://kekel87.itch.io/pokemon-tactics/devlog.rss`
3. **Croiser avec le tableau** (`scripts/backlog task list -l retour --plain`, `scripts/backlog search "<mots>" --plain`) et l'histoire du graphe (`retour-traité`, `backlog-résolu`) pour détecter doublons (bug déjà signalé, demande déjà en carte)
4. **Classer chaque item dans le tour** : bug / feature / feedback / spam / doublon (d'une carte ou d'une entité trouvée à l'étape 3, nommée). Lire `docs/roadmap.md` pour dire si une demande est déjà prévue.
5. **Rapport sortie** :
   - Nb commentaires nouveaux depuis dernière exec (timestamp dans `$(git rev-parse --show-toplevel)/.itch-feedback-last-run` — toujours ancré à la racine repo, gitignored)
   - Tableau par item : type, résumé, action proposée (ignorer / consigner en retour / fix urgent / répondre)
   - Drafts de réponses optionnelles (humain copie si veut répondre — ne JAMAIS poster auto)
6. **Proposer les retours à consigner** : `AskUserQuestion` multi-select ; chaque item coché → une carte `scripts/backlog task create "…" -l retour`, dont la description dit `itch.io, <pseudo>` et la date. Rien au tableau sans que l'humain ait coché.

## Limitations

- **Pas d'API officielle itch** : scraping HTML fragile. Si DOM itch change, skill renvoie 0 résultat silencieusement. Mitigation : log "X commentaires trouvés" pour détecter régression.
- **Pas de notification push** : humain doit lancer manuellement (ou `/loop 1d /itch-feedback` pour daily).
- **Pas de réponse auto** : skill génère draft, humain colle dans dashboard itch s'il veut répondre.

## Tests manuels

- Lancer skill quand page itch a 0 commentaire → output "rien à reviewer" propre.
- Après 1 commentaire test (humain en poste un bidon) → skill l'identifie, classe correctement.
- Forcer DOM cassé (URL invalide) → skill log warning explicit, n'envoie pas faux positifs.
