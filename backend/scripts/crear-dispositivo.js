// Registra un dispositivo de la maqueta (ESP32 o simulador) y muestra su clave UNA sola vez
// (spec 019, ADR 0006). La base guarda solo el SHA-256 de la clave. Solo para la BD local:
//   docker compose exec backend node scripts/crear-dispositivo.js "Maqueta ESP32"
// Copia la clave a maqueta-iot/firmware/include/secrets.h (o al .env del simulador); no la subas al repo.
// Para revocarla: UPDATE dispositivo SET activo = 0 WHERE id_dispositivo = <id>.
require('dotenv').config();
const crypto = require('crypto');
const { pool } = require('../src/config/db');

async function main() {
  const nombre = (process.argv[2] ?? 'Maqueta ESP32').slice(0, 50);
  const clave = crypto.randomBytes(32).toString('base64url');
  const hash = crypto.createHash('sha256').update(clave, 'utf8').digest('hex');

  const [consultorio] = await pool.query('SELECT id_consultorio FROM consultorio WHERE codigo = ?', ['C1']);
  if (consultorio.length === 0) throw new Error('No existe el consultorio C1: aplica primero las migraciones 001–003');

  const [r] = await pool.query(
    'INSERT INTO dispositivo (nombre, clave_hash, id_consultorio) VALUES (?, ?, ?)',
    [nombre, hash, consultorio[0].id_consultorio],
  );
  process.stdout.write(`Dispositivo ${r.insertId} registrado: ${nombre}\n`);
  process.stdout.write(`Clave (se muestra solo esta vez): ${clave}\n`);
}

main()
  .catch((error) => {
    process.stderr.write(`No se pudo registrar el dispositivo: ${error.code ?? error.message}\n`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
