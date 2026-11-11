// Repositorio del módulo maqueta IoT: todo el SQL del módulo, siempre con parámetros `?` (P9).
// Las fechas se leen como texto con DATE_FORMAT y se escriben ya en hora de México (iot.hora.js).
const { pool } = require('../../config/db');

/** Dispositivo por el SHA-256 de su clave (verificarDispositivo). */
async function buscarDispositivoPorHash(hash) {
  const [filas] = await pool.query(
    'SELECT id_dispositivo, id_consultorio, clave_hash, activo FROM dispositivo WHERE clave_hash = ? LIMIT 1',
    [hash],
  );
  if (filas.length === 0) return null;
  const d = filas[0];
  return { idDispositivo: d.id_dispositivo, idConsultorio: d.id_consultorio, claveHash: d.clave_hash, activo: Boolean(d.activo) };
}

module.exports = { buscarDispositivoPorHash };
