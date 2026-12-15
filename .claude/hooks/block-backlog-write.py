#!/usr/bin/env python3
"""PreToolUse : aucun reste-à-faire inscrit sans l'accord de Michaël (plan 268).

Le reste-à-faire vit dans le tableau Backlog.md (`scripts/backlog`). Y créer une carte ou un
brouillon, c'est décider à sa place que quelque chose sera fait : il faut son accord, déclaré
par le préfixe `PT_ACCORD=1` (un ralentisseur, pas un verrou : il force à nommer l'intention).
Libres sans préfixe : une carte « Question pour toi » (Claude lui pose une question) et une
carte étiquetée `retour` (il a relayé le retour d'un joueur).

Gardes voisines : l'ancien reste-à-faire du graphe (`--add backlog`, `--add agenda`) est
fermé ; les fichiers du tableau ne s'éditent qu'à la CLI (l'auteur de l'outil l'exige : elle
tient métadonnées et historique) ; `backlog init` recréerait un second tableau ; le MCP
« backlog » suit le dossier de la session et écrirait dans un worktree.
"""
import json
import re
import sys

APPEL_BACKLOG = r"(?:scripts/backlog|(?:^|(?<=[\s;&|(]))backlog)"
CREATION = re.compile(APPEL_BACKLOG + r"\s+(?:task\s+create|draft\s+create)\b")
INIT = re.compile(APPEL_BACKLOG + r"\s+init\b")
ACCORD = re.compile(r"\bPT_ACCORD=1\b")
QUESTION = re.compile(r"(?:-s|--status)[\s=]+[\"']?Question pour toi", re.IGNORECASE)
RETOUR = re.compile(r"(?:-l|--labels?)[\s=]+[\"']?[\w,-]*\bretour\b")
# `(?![-\w])` : `--add backlog-résolu` solde une dette, il ne l'inscrit pas.
GRAPHE = re.compile(r"query\.mjs\b.*--add\s+(?:backlog|agenda)(?![-\w])")
TYPE_ENTITE = re.compile(r'"entityType"\s*:\s*"([^"]*)"')
MCP_MEMOIRE_LECTURE = ("open_nodes", "search_nodes", "read_graph")
FICHIER_TABLEAU = re.compile(r"(?:^|/)(?:backlog|memory/sync/backlog)/(?!config\.yml$).+\.md$")

MESSAGE_CREATION = (
    "Création de carte ou de brouillon bloquée : le tableau est le reste-à-faire de Michaël, "
    "y ajouter une carte revient à décider à sa place.\n\n"
    "Le geste attendu, en chat, AVANT : « j'ai trouvé <le point> : je le traite maintenant, "
    "ou je crée une carte ? Tu choisis. »\n\n"
    "Accord déjà donné dans cette conversation : relancer la commande préfixée de "
    "`PT_ACCORD=1`. Libres sans préfixe : `-s \"Question pour toi\"` et `-l retour`."
)
MESSAGE_GRAPHE = (
    "Le reste-à-faire ne va plus au graphe (types `backlog` et `agenda` fermés, plan 268) : "
    "il va au tableau, `scripts/backlog task create …`, avec l'accord de Michaël."
)
MESSAGE_FICHIER = (
    "Les fichiers du tableau ne s'éditent pas à la main : passer par `scripts/backlog` "
    "(`task edit`, `draft edit`, `doc update`…), qui tient métadonnées et historique."
)
MESSAGE_INIT = "Le tableau existe déjà : `backlog init` en créerait un second. Utiliser `scripts/backlog`."
MESSAGE_MCP = (
    "Ce projet utilise la CLI, pas le MCP « backlog » : le MCP suit le dossier de la session "
    "et écrirait dans un worktree. Utiliser `scripts/backlog …`."
)


def refuse(message):
    print(json.dumps({"hookSpecificOutput": {
        "hookEventName": "PreToolUse",
        "permissionDecision": "deny",
        "permissionDecisionReason": message,
    }}))


def verifie_commande(commande):
    if GRAPHE.search(commande):
        return MESSAGE_GRAPHE
    if INIT.search(commande):
        return MESSAGE_INIT
    if CREATION.search(commande) and not (
        ACCORD.search(commande) or QUESTION.search(commande) or RETOUR.search(commande)
    ):
        return MESSAGE_CREATION
    return None


def inscrit_au_graphe(entree):
    charge = json.dumps(entree, ensure_ascii=False)
    types = TYPE_ENTITE.findall(charge)
    if types:
        return any(t.lower() in ("backlog", "agenda") for t in types)
    return "backlog" in charge.lower()


def main():
    charge = json.load(sys.stdin)
    outil = charge.get("tool_name") or ""
    entree = charge.get("tool_input") or {}

    if outil == "Bash":
        message = verifie_commande(str(entree.get("command", "")))
        if message:
            refuse(message)
        return
    if outil.startswith("mcp__backlog__"):
        refuse(MESSAGE_MCP)
        return
    if outil.startswith("mcp__memory__"):
        if not outil.endswith(MCP_MEMOIRE_LECTURE) and inscrit_au_graphe(entree):
            refuse(MESSAGE_GRAPHE)
        return
    chemins = [str(entree.get(c, "")) for c in ("file_path", "path", "notebook_path")]
    if any(FICHIER_TABLEAU.search(c) for c in chemins):
        refuse(MESSAGE_FICHIER)


try:
    main()
except Exception:
    pass          # un hook défaillant ne doit pas bloquer un outil légitime
sys.exit(0)
