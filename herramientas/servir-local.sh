#!/bin/sh
# Vista previa local: lee valores de PRUEBA de .env.local (no se publica ni se sube).
cd "$(dirname "$0")/.." || exit 1
set -a; . ./.env.local; set +a
exec node herramientas/servir.mjs "${1:-4331}"
