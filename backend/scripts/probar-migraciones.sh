#!/usr/bin/env sh
# Prueba de migraciones (P7, ADR 0005): crea una base temporal en el contenedor MySQL local,
# aplica schema.sql y todas las migraciones dos veces, y la borra. Solo para la BD de Docker local.
# Uso (desde backend/): sh scripts/probar-migraciones.sh
set -eu
cd "$(dirname "$0")/.."
BASE="dentissa_prueba_migraciones"
mysql_db() { docker compose exec -T db mysql -uroot "$@"; }

limpiar() { mysql_db -e "DROP DATABASE IF EXISTS \`$BASE\`" >/dev/null 2>&1 || true; }
trap limpiar EXIT

limpiar
mysql_db -e "CREATE DATABASE \`$BASE\` CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci"
mysql_db "$BASE" < db/schema.sql
echo "schema.sql aplicado"
for pasada in 1 2; do
  for archivo in db/migrations/*.sql; do
    mysql_db "$BASE" < "$archivo"
    echo "pasada $pasada · $(basename "$archivo") OK"
  done
done
tablas=$(mysql_db -N -e "SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = '$BASE'")
echo "tablas en la base de prueba: $tablas"
echo "migraciones OK"
