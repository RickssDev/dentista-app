// Repositorio del módulo maqueta IoT: todo el SQL del módulo, siempre con parámetros `?` (P9).
// Las fechas se leen como texto con DATE_FORMAT y se escriben ya en hora de México (iot.hora.js).
// Las consultas que forman parte de una transacción reciben la conexión `conn` de esa transacción.
const { pool } = require('../../config/db');

// Columnas comunes de una cita para el módulo (nombre del paciente se recorta en el servicio)
const COLUMNAS_CITA = `
  c.id_cita, DATE_FORMAT(c.fecha_agendada, '%Y-%m-%d') AS fecha, TIME_FORMAT(c.hora, '%H:%i') AS hora,
  c.estado, c.etapa_iot, u.nombre_usuario, u.apellido`;

const DESDE_CITA = `
  FROM citas c
  JOIN paciente p ON c.id_paciente = p.id_paciente
  JOIN usuarios u ON p.id_usuario = u.id_usuario`;

/** Conexión para una transacción; quien la pide la libera. */
const conexion = () => pool.getConnection();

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

// ---- QR del paciente ----

/** Cita del paciente dueño (por su usuario); null si no existe o no es suya. */
async function citaDePaciente(idCita, idUsuario) {
  const [filas] = await pool.query(
    `SELECT ${COLUMNAS_CITA}, c.qr_token ${DESDE_CITA} WHERE c.id_cita = ? AND p.id_usuario = ? LIMIT 1`,
    [idCita, idUsuario],
  );
  return filas[0] ?? null;
}

/** Guarda el token solo si la cita aún no tiene uno; devuelve si lo guardó. */
async function guardarQrToken(idCita, token) {
  const [r] = await pool.query('UPDATE citas SET qr_token = ? WHERE id_cita = ? AND qr_token IS NULL', [token, idCita]);
  return r.affectedRows === 1;
}

async function leerQrToken(idCita) {
  const [filas] = await pool.query('SELECT qr_token FROM citas WHERE id_cita = ?', [idCita]);
  return filas[0]?.qr_token ?? null;
}

// ---- Validación del QR (en transacción) ----

/** Cita por token, bloqueando su fila hasta terminar la transacción (CA20). */
async function buscarCitaPorTokenParaActualizar(conn, token) {
  const [filas] = await conn.query(`SELECT ${COLUMNAS_CITA} ${DESDE_CITA} WHERE c.qr_token = ? LIMIT 1 FOR UPDATE`, [token]);
  return filas[0] ?? null;
}

/** Pacientes en sala de un día (una cita cancelada no cuenta, CA27). */
async function contarEnSala(conn, dia) {
  const [filas] = await conn.query(
    "SELECT COUNT(*) AS n FROM citas WHERE etapa_iot = 'en_sala' AND estado <> 'cancelada' AND fecha_agendada = ?",
    [dia],
  );
  return Number(filas[0].n);
}

/** Capacidad de la sala = asientos habilitados. */
async function contarAsientosHabilitados(conn = pool) {
  const [filas] = await conn.query('SELECT COUNT(*) AS n FROM asiento WHERE habilitado = 1');
  return Number(filas[0].n);
}

async function cambiarEtapa(conn, idCita, etapa) {
  await conn.query('UPDATE citas SET etapa_iot = ? WHERE id_cita = ?', [etapa, idCita]);
}

async function insertarRegistroEntrada(conn, { idCita, idUsuario, resultado, motivo, fechaHora }) {
  await conn.query(
    'INSERT INTO registro_entrada (id_cita, id_usuario, resultado, motivo, fecha_hora) VALUES (?, ?, ?, ?, ?)',
    [idCita, idUsuario, resultado, motivo, fechaHora],
  );
}

/** Primer dispositivo activo (la maqueta tiene uno); null si no hay ninguno registrado. */
async function dispositivoActivo(conn = pool) {
  const [filas] = await conn.query('SELECT id_dispositivo FROM dispositivo WHERE activo = 1 ORDER BY id_dispositivo LIMIT 1');
  return filas[0]?.id_dispositivo ?? null;
}

async function crearComando(conn, { idDispositivo, tipo, idCita, creadoEn, venceEn }) {
  await conn.query(
    'INSERT INTO comando_iot (id_dispositivo, tipo, id_cita, creado_en, vence_en) VALUES (?, ?, ?, ?, ?)',
    [idDispositivo, tipo, idCita, creadoEn, venceEn],
  );
}

// ---- Citas de hoy y recorrido ----

/** Citas de un día en orden de hora (y de id para empatar). */
async function citasDelDia(dia) {
  const [filas] = await pool.query(`SELECT ${COLUMNAS_CITA} ${DESDE_CITA} WHERE c.fecha_agendada = ? ORDER BY c.hora, c.id_cita`, [dia]);
  return filas;
}

async function citaPorId(idCita) {
  const [filas] = await pool.query(`SELECT ${COLUMNAS_CITA} ${DESDE_CITA} WHERE c.id_cita = ? LIMIT 1`, [idCita]);
  return filas[0] ?? null;
}

/** Escaneos y movimientos del consultorio de una cita, en orden (instantes como texto). */
async function eventosDeCita(idCita) {
  const [filas] = await pool.query(
    `SELECT 'escaneo' AS tipo, resultado, motivo, DATE_FORMAT(fecha_hora, '%Y-%m-%dT%H:%i:%s') AS en, id_registro_entrada AS orden
       FROM registro_entrada WHERE id_cita = ?
     UNION ALL
     SELECT CONCAT('consultorio_', tipo) AS tipo, NULL, NULL, DATE_FORMAT(fecha_hora, '%Y-%m-%dT%H:%i:%s'), id_registro_consultorio
       FROM registro_consultorio WHERE id_cita = ?
     ORDER BY en, orden`,
    [idCita, idCita],
  );
  return filas;
}

module.exports = {
  conexion,
  buscarDispositivoPorHash,
  citaDePaciente,
  guardarQrToken,
  leerQrToken,
  buscarCitaPorTokenParaActualizar,
  contarEnSala,
  contarAsientosHabilitados,
  cambiarEtapa,
  insertarRegistroEntrada,
  dispositivoActivo,
  crearComando,
  citasDelDia,
  citaPorId,
  eventosDeCita,
};
