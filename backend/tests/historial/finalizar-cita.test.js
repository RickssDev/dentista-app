// 019 CA16 · Una cita atendida en la maqueta (etapa_iot = 'atendida', estado 'pendiente') se completa
// cuando la doctora captura el expediente; la maqueta no cambia citas.estado (T059).
jest.mock('../../src/modules/historial/historial.repository');
jest.mock('../../src/config/db', () => {
  const conn = { beginTransaction: jest.fn(), commit: jest.fn(), rollback: jest.fn(), release: jest.fn() };
  return { pool: { getConnection: jest.fn(async () => conn) }, conn };
});

const repo = require('../../src/modules/historial/historial.repository');
const { conn } = require('../../src/config/db');
const servicio = require('../../src/modules/historial/historial.service');

beforeEach(() => jest.clearAllMocks());

test('019 CA16 · el expediente completa una cita pendiente que la maqueta dejó atendida', async () => {
  repo.getCitaPendiente.mockResolvedValue({
    id_cita: 8, estado: 'pendiente', etapa_iot: 'atendida', id_paciente: 3, fecha_agendada: '2026-02-10', servicio_realizado: 'Limpieza',
  });
  repo.crearHistorial.mockResolvedValue({ id_historial: 1 });
  await servicio.crearDesdeCita(8, { diagnostico: 'Sin caries' });
  expect(repo.finalizarCita).toHaveBeenCalledWith(conn, 8);
  expect(conn.commit).toHaveBeenCalled();
});
