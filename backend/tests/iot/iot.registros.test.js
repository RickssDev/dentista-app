// 019 · Registros históricos del Administrador (T043, CA17).
jest.mock('../../src/modules/iot/iot.repository');
const repo = require('../../src/modules/iot/iot.repository');
const servicio = require('../../src/modules/iot/iot.service');
const validacion = require('../../src/modules/iot/iot.validacion');

beforeEach(() => jest.resetAllMocks());

const personal = { usuario_nombre: 'Ana María', usuario_apellido: 'Ruiz' };

test('019 CA17 · entradas con folio, paciente corto, resultado, motivo y quién escaneó', async () => {
  repo.registrosDelDia.mockResolvedValue({
    total: 2,
    filas: [
      { en: '2026-02-10T08:58:00', id_cita: 5, nombre_usuario: 'Sandra', apellido: 'Martínez', resultado: 'aprobado', motivo: null, ...personal },
      { en: '2026-02-10T08:20:00', id_cita: null, nombre_usuario: null, apellido: null, resultado: 'rechazado', motivo: 'formato_invalido', ...personal },
    ],
  });
  const r = await servicio.registros({ tipo: 'entradas', fecha: '2026-02-10', pagina: 1 });
  expect(r).toEqual({
    pagina: 1, total: 2,
    registros: [
      { en: '2026-02-10T08:58:00-06:00', folio: 'C005', paciente: 'Sandra M.', resultado: 'aprobado', motivo: null, usuario: 'Ana R.' },
      { en: '2026-02-10T08:20:00-06:00', folio: null, paciente: null, resultado: 'rechazado', motivo: 'formato_invalido', usuario: 'Ana R.' },
    ],
  });
});

test('019 CA17 · filtra por el día [00:00, día siguiente) y pagina de 20 en 20', async () => {
  repo.registrosDelDia.mockResolvedValue({ total: 45, filas: [] });
  await servicio.registros({ tipo: 'asientos', fecha: '2026-02-28', pagina: 3 });
  expect(repo.registrosDelDia).toHaveBeenCalledWith('asientos', '2026-02-28 00:00:00', '2026-03-01 00:00:00', 20, 40);
});

test('019 CA17 · asientos, ventiladores y consultorio con las llaves del contrato', async () => {
  repo.registrosDelDia.mockResolvedValueOnce({ total: 1, filas: [{ en: '2026-02-10T08:06:00', asiento: 'A1', estado: 'ocupado' }] });
  repo.registrosDelDia.mockResolvedValueOnce({ total: 1, filas: [{ en: '2026-02-10T08:06:00', ventilador: 'V1', estado: 'encendido' }] });
  repo.registrosDelDia.mockResolvedValueOnce({
    total: 1, filas: [{ en: '2026-02-10T09:05:00', id_cita: 1, nombre_usuario: 'Juan', apellido: 'Pérez', tipo: 'entrada', ...personal }],
  });
  const dia = { fecha: '2026-02-10', pagina: 1 };
  expect((await servicio.registros({ tipo: 'asientos', ...dia })).registros).toEqual([{ en: '2026-02-10T08:06:00-06:00', asiento: 'A1', estado: 'ocupado', usuario: null }]);
  expect((await servicio.registros({ tipo: 'ventiladores', ...dia })).registros).toEqual([{ en: '2026-02-10T08:06:00-06:00', ventilador: 'V1', estado: 'encendido', usuario: null }]);
  expect((await servicio.registros({ tipo: 'consultorio', ...dia })).registros).toEqual([
    { en: '2026-02-10T09:05:00-06:00', folio: 'C001', paciente: 'Juan P.', tipo: 'entrada', usuario: 'Ana R.' },
  ]);
});

test('019 CA17 · un tipo desconocido es 400 antes de consultar', () => {
  expect(() => validacion.consultaRegistros('puertas', { fecha: '2026-02-10' })).toThrow(expect.objectContaining({ statusCode: 400 }));
  expect(repo.registrosDelDia).not.toHaveBeenCalled();
});

test('019 CA24 · el repositorio no tiene consultas de edición ni borrado de registros', () => {
  const fuente = require('fs').readFileSync(require.resolve('../../src/modules/iot/iot.repository.js'), 'utf8');
  expect(fuente).not.toMatch(/(UPDATE|DELETE\s+FROM)\s+registro_/i);
});

test('020 CA12 · los cambios manuales de luz, modo y ventilador dicen quién los hizo', async () => {
  repo.registrosDelDia.mockResolvedValueOnce({ total: 2, filas: [
    { en: '2026-02-10T09:01:00', asiento: 'A2', estado: 'luz_encendida', ...personal },
    { en: '2026-02-10T09:00:00', asiento: null, estado: 'modo_manual', ...personal },
  ] });
  repo.registrosDelDia.mockResolvedValueOnce({ total: 1, filas: [{ en: '2026-02-10T09:02:00', ventilador: 'V1', estado: 'apagado', ...personal }] });
  const dia = { fecha: '2026-02-10', pagina: 1 };
  expect((await servicio.registros({ tipo: 'asientos', ...dia })).registros).toEqual([
    { en: '2026-02-10T09:01:00-06:00', asiento: 'A2', estado: 'luz_encendida', usuario: 'Ana R.' },
    { en: '2026-02-10T09:00:00-06:00', asiento: null, estado: 'modo_manual', usuario: 'Ana R.' },
  ]);
  expect((await servicio.registros({ tipo: 'ventiladores', ...dia })).registros[0]).toMatchObject({ ventilador: 'V1', usuario: 'Ana R.' });
});
