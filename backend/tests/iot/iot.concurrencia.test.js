// 019 CA20 · Dos validaciones simultáneas del mismo QR: solo una se aprueba (T039).
jest.mock('../../src/modules/iot/iot.repository');
const repo = require('../../src/modules/iot/iot.repository');
const repoReal = jest.requireActual('../../src/modules/iot/iot.repository');
const servicio = require('../../src/modules/iot/iot.service');

const AHORA = new Date('2026-02-10T15:00:00Z');
const QR = `consultorio:v1:${'b'.repeat(43)}`;

/**
 * Base simulada con bloqueo de fila: `buscarCitaPorTokenParaActualizar` espera a que la otra
 * transacción termine (commit o rollback), como hace `SELECT … FOR UPDATE` en InnoDB.
 */
function baseConBloqueo() {
  const fila = { id_cita: 5, fecha: '2026-02-10', hora: '09:00', estado: 'pendiente', etapa_iot: null, nombre_usuario: 'Luis', apellido: 'Soto' };
  let candado = Promise.resolve();
  let soltar = null;
  repo.conexion.mockImplementation(async () => {
    const conn = {
      pendiente: null,
      beginTransaction: jest.fn(),
      commit: jest.fn(async () => { if (conn.pendiente) Object.assign(fila, conn.pendiente); conn.soltar?.(); }),
      rollback: jest.fn(async () => conn.soltar?.()),
      release: jest.fn(),
    };
    return conn;
  });
  repo.buscarCitaPorTokenParaActualizar.mockImplementation(async (conn) => {
    const anterior = candado;
    candado = new Promise((r) => { soltar = r; });
    conn.soltar = soltar;
    await anterior; // espera a la transacción que tiene la fila
    return { ...fila };
  });
  repo.cambiarEtapa.mockImplementation(async (conn, _id, etapa) => { conn.pendiente = { etapa_iot: etapa }; });
  repo.contarEnSala.mockResolvedValue(0);
  repo.contarAsientosHabilitados.mockResolvedValue(6);
  repo.dispositivoActivo.mockResolvedValue(1);
}

test('019 CA20 · con dos escaneos a la vez, uno se aprueba y el otro es ya_usado', async () => {
  baseConBloqueo();
  const resultados = await Promise.all([servicio.validarQr(QR, 1, AHORA), servicio.validarQr(QR, 2, AHORA)]);
  expect(resultados.map((r) => r.motivo).sort()).toEqual([null, 'ya_usado'].sort());
  expect(repo.crearComando).toHaveBeenCalledTimes(1);
});

test('019 CA20 · la búsqueda de la cita usa FOR UPDATE sobre la conexión de la transacción', async () => {
  const sql = [];
  const conn = { query: jest.fn(async (texto) => { sql.push(texto); return [[]]; }) };
  await repoReal.buscarCitaPorTokenParaActualizar(conn, 'x');
  expect(conn.query).toHaveBeenCalledTimes(1);
  expect(sql[0]).toMatch(/FOR UPDATE/);
  expect(sql[0]).toMatch(/qr_token = \?/);
});
