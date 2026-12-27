#!/usr/bin/env bash
# Les cartes de lieux à juger : dessine les objets gardés, puis sert http://localhost:5294/. Ctrl+C arrête.
set -e
here="$(dirname "$(readlink -f "$0")")"
cd "$here/../.."
./node_modules/.bin/tsx scripts/build-voxel-lot.ts $(node "$here/objets-gardes.mjs") > /dev/null
exec node "$here/serveur.mjs"
