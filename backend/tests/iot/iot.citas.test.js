// 019 · Citas de hoy y recorrido de una cita (T040; CA18, CA25, CA26).
jest.mock('../../src/modules/iot/iot.repository');
const repo = require('../../src/modules/iot/iot.repository');
const servicio = require('../../src/modules/iot/iot.service');

const AHORA = new Date('2026-02-10T15:00:00Z');
const fila = (id, horaCita, extra = {}) => ({
  id_cita: id, fecha: '2026-02-10', hora: horaCita, estado: 'pendiente', etapa_iot: null,
  nombre_usuario: 'Juan', apellido: 'Pérez', correo: 'no-debe-salir@example.test', ...extra,
});

beforeEach(() => jest.resetAllMocks());

test('019 CA25 · citas del día de México con su etapa calculada, en el orden del repositorio', async () => {
  repo.citasDelDia.mockResolvedValue([
    fila(1, '09:00', { etapa_iot: 'en_sala' }),
    fila(2, '09:30'),
    fila(4, '10:30', { estado: 'cancelada', etapa_iot: 'en_sala' }),
    fila(42, '11:00', { etapa_iot: 'atendida' }),
  ]);
  const citas = await servicio.citasHoy(null, AHORA);
  expect(repo.citasDelDia).toHaveBeenCalledWith('2026-02-10');
  expect(citas.map((c) => [c.folio, c.etapa])).toEqual([['C001', 'en_sala'], ['C002', 'programada'], ['C004', 'cancelada'], ['C042', 'atendida']]);
});

test('019 CA18 · el DTO solo trae las llaves del contrato (nombre + inicial, sin apellido ni correo)', async () => {
  repo.citasDelDia.mockResolvedValue([fila(1, '09:00')]);
  const [c] = await servicio.citasHoy(null, AHORA);
  expect(c).toEqual({ idCita: 1, folio: 'C001', paciente: 'Juan P.', hora: '09:00', etapa: 'programada' });
  expect(JSON.stringify(c)).not.toMatch(/Pérez|correo/);
});

test('019 CA25 · filtra por etapa', async () => {
  repo.citasDelDia.mockResolvedValue([fila(1, '09:00', { etapa_iot: 'en_sala' }), fila(2, '09:30')]);
  expect((await servicio.citasHoy('en_sala', AHORA)).map((c) => c.idCita)).toEqual([1]);
});

test('019 CA26 · recorrido con escaneos, entrada y salida, y los momentos en la cita', async () => {
  repo.citaPorId.mockResolvedValue(fila(1, '09:00', { etapa_iot: 'atendida' }));
  repo.eventosDeCita.mockResolvedValue([
    { tipo: 'escaneo', resultado: 'rechazado', motivo: 'fuera_de_ventana', en: '2026-02-10T08:20:00' },
    { tipo: 'escaneo', resultado: 'aprobado', motivo: null, en: '2026-02-10T08:58:00' },
    { tipo: 'consultorio_entrada', resultado: null, motivo: null, en: '2026-02-10T09:05:00' },
    { tipo: 'consultorio_salida', resultado: null, motivo: null, en: '2026-02-10T09:40:00' },
  ]);
  const r = await servicio.recorrido(1);
  expect(r.cita).toEqual({
    idCita: 1, folio: 'C001', paciente: 'Juan P.', fecha: '2026-02-10', hora: '09:00', etapa: 'atendida',
    entradaSala: '2026-02-10T08:58:00-06:00', entradaConsultorio: '2026-02-10T09:05:00-06:00', salidaConsultorio: '2026-02-10T09:40:00-06:00',
  });
  expect(r.eventos).toEqual([
    { tipo: 'escaneo', resultado: 'rechazado', motivo: 'fuera_de_ventana', en: '2026-02-10T08:20:00-06:00' },
    { tipo: 'escaneo', resultado: 'aprobado', motivo: null, en: '2026-02-10T08:58:00-06:00' },
    { tipo: 'consultorio_entrada', en: '2026-02-10T09:05:00-06:00' },
    { tipo: 'consultorio_salida', en: '2026-02-10T09:40:00-06:00' },
  ]);
});

test('019 CA26 · sin movimientos los momentos son null; una cita inexistente → 404', async () => {
  repo.citaPorId.mockResolvedValue(fila(3, '10:00'));
  repo.eventosDeCita.mockResolvedValue([]);
  const r = await servicio.recorrido(3);
  expect(r.eventos).toEqual([]);
  expect(r.cita).toMatchObject({ entradaSala: null, entradaConsultorio: null, salidaConsultorio: null, etapa: 'programada' });
  repo.citaPorId.mockResolvedValue(null);
  await expect(servicio.recorrido(99)).rejects.toMatchObject({ statusCode: 404 });
});

test('019 A34 · folio con ceros hasta 3 dígitos', () => {
  expect(['C001', 'C042', 'C1234']).toEqual([1, 42, 1234].map(servicio.folio));
});
