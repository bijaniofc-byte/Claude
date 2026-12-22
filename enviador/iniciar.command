#!/bin/sh
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Instale o Node.js em https://nodejs.org e abra de novo."; read x; exit 1; }
[ -d node_modules ] || npm install --omit=dev --ignore-scripts
node enviador.mjs
read x
