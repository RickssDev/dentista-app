// 019 · Config, órdenes, confirmación, eventos y latido del dispositivo (T042; CA4, CA7, CA10, CA11).
jest.mock('../../src/modules/iot/iot.repository');
const repo = require('../../src/modules/iot/iot.repository');
const servicio = require('../../src/modules/iot/iot.service');

const AHORA = new Date('2026-02-10T15:00:00Z'); // 9:00 en México
const DISPOSITIVO = { id: 7, idConsultorio: 1 };
const evento = (secuencia, extra = {}) => ({ secuencia, tipo: 'asiento', codigo: 'A1', estado: 'ocupado', ocurridoEn: secuencia * 10, ...extra });

let conn;
beforeEach(() => {
  jest.resetAllMocks();
  conn = { beginTransaction: jest.fn(), commit: jest.fn(), rollback: jest.fn(), release: jest.fn() };
  repo.conexion.mockResolvedValue(conn);
  repo.anotarAsiento.mockResolvedValue(true);
  repo.anotarVentilador.mockResolvedValue(true);
});

test('019 · config con la relación asiento–ventilador de la base, la secuencia y las constantes', async () => {
  repo.asientosConfig.mockResolvedValue([
    { codigo: 'A1', habilitado: 1, ventilador: 'V1' }, { codigo: 'A2', habilitado: 0, ventilador: null },
  ]);
  repo.ultimaSecuencia.mockResolvedValue(42);
  expect(await servicio.configDispositivo(DISPOSITIVO)).toEqual({
    consultorio: 'C1',
    ultimaSecuencia: 42,
    modo: 'automatico',
    asientos: [{ codigo: 'A1', habilitado: true, ventilador: 'V1' }, { codigo: 'A2', habilitado: false, ventilador: null }],
    constantes: { PUERTA_ABIERTA_MS: 5000, CONSULTA_COMANDOS_MS: 2000, LATIDO_MS: 30000, ANTIRREBOTE_MS: 500 },
  });
  expect(repo.ultimaSecuencia).toHaveBeenCalledWith(7);
});

test('019 CA4 · solo las órdenes vigentes del dispositivo, con su vencimiento', async () => {
  repo.comandosPendientes.mockResolvedValue([{ id_comando: 12, tipo: 'ABRIR_PUERTA_1', vence_en: '2026-02-10T09:00:40' }]);
  expect(await servicio.comandos(DISPOSITIVO, AHORA)).toEqual([{ id: 12, tipo: 'ABRIR_PUERTA_1', venceEn: '2026-02-10T09:00:40-06:00' }]);
  expect(repo.comandosPendientes).toHaveBeenCalledWith(7, '2026-02-10 09:00:00');
});

describe('019 CA7 · confirmar una orden', () => {
  test('marca la orden como ejecutada', async () => {
    repo.comandoParaActualizar.mockResolvedValue({ id_comando: 12, vence_en: '2026-02-10 09:00:40', ejecutado_en: null });
    await servicio.confirmarComando(DISPOSITIVO, 12, AHORA);
    expect(repo.comandoParaActualizar).toHaveBeenCalledWith(conn, 12, 7);
    expect(repo.marcarComandoEjecutado).toHaveBeenCalledWith(conn, 12, '2026-02-10 09:00:00');
  });

  test.each([
    ['de otro dispositivo o inexistente', 404, null],
    ['ya confirmada', 409, { id_comando: 12, vence_en: '2026-02-10 09:00:40', ejecutado_en: '2026-02-10 08:59:59' }],
    ['vencida', 409, { id_comando: 12, vence_en: '2026-02-10 08:59:59', ejecutado_en: null }],
  ])('%s → %i', async (_n, status, comando) => {
    repo.comandoParaActualizar.mockResolvedValue(comando);
    await expect(servicio.confirmarComando(DISPOSITIVO, 12, AHORA)).rejects.toMatchObject({ statusCode: status });
    expect(repo.marcarComandoEjecutado).not.toHaveBeenCalled();
  });
});

describe('019 CA10, CA11 · eventos del dispositivo', () => {
  test('aplica en orden de secuencia y guarda la última', async () => {
    repo.ultimaSecuenciaParaActualizar.mockResolvedValue(40);
    const r = await servicio.recibirEventos(DISPOSITIVO, [
      evento(42, { tipo: 'ventilador', codigo: 'V1', estado: 'encendido' }), evento(41),
    ], AHORA);
    expect(r).toEqual({ ultimaSecuencia: 42 });
    expect(repo.anotarAsiento).toHaveBeenCalledWith(conn, 'A1', true, '2026-02-10 09:00:00');
    expect(repo.anotarVentilador).toHaveBeenCalledWith(conn, 'V1', true, '2026-02-10 09:00:00');
    expect(repo.anotarAsiento.mock.invocationCallOrder[0]).toBeLessThan(repo.anotarVentilador.mock.invocationCallOrder[0]);
    expect(repo.guardarSecuencia).toHaveBeenCalledWith(conn, 7, 42);
  });

  test('las secuencias repetidas (reintentos) se ignoran', async () => {
    repo.ultimaSecuenciaParaActualizar.mockResolvedValue(42);
    expect(await servicio.recibirEventos(DISPOSITIVO, [evento(41), evento(42)], AHORA)).toEqual({ ultimaSecuencia: 42 });
    expect(repo.anotarAsiento).not.toHaveBeenCalled();
    expect(repo.guardarSecuencia).not.toHaveBeenCalled();
  });

  test('un código que no existe en la base anula todo el lote (400 y rollback)', async () => {
    repo.ultimaSecuenciaParaActualizar.mockResolvedValue(0);
    repo.anotarAsiento.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    await expect(servicio.recibirEventos(DISPOSITIVO, [evento(1), evento(2, { codigo: 'A6' })], AHORA)).rejects.toMatchObject({ statusCode: 400 });
    expect(conn.rollback).toHaveBeenCalled();
    expect(conn.commit).not.toHaveBeenCalled();
    expect(repo.guardarSecuencia).not.toHaveBeenCalled();
  });

  test('un asiento libre se registra como libre y un ventilador apagado como apagado', async () => {
    repo.ultimaSecuenciaParaActualizar.mockResolvedValue(0);
    await servicio.recibirEventos(DISPOSITIVO, [evento(1, { estado: 'libre' }), evento(2, { tipo: 'ventilador', codigo: 'V3', estado: 'apagado' })], AHORA);
    expect(repo.anotarAsiento).toHaveBeenCalledWith(conn, 'A1', false, expect.any(String));
    expect(repo.anotarVentilador).toHaveBeenCalledWith(conn, 'V3', false, expect.any(String));
  });
});

test('019 CA12 · el latido guarda la hora de México', async () => {
  await servicio.latido(DISPOSITIVO, AHORA);
  expect(repo.registrarLatido).toHaveBeenCalledWith(7, '2026-02-10 09:00:00');
});

describe('020 · control manual desde el lado del dispositivo', () => {
  test('la config incluye el modo de la sala', async () => {
    repo.asientosConfig.mockResolvedValue([]);
    repo.ultimaSecuencia.mockResolvedValue(0);
    repo.modoSala.mockResolvedValue('manual');
    expect((await servicio.configDispositivo(DISPOSITIVO)).modo).toBe('manual');
  });

  test('las órdenes MODO y DISPOSITIVO llevan sus datos', async () => {
    repo.comandosPendientes.mockResolvedValue([
      { id_comando: 20, tipo: 'MODO', vence_en: '2026-02-10T09:00:40', modo: 'manual', codigo: null, encendido: null },
      { id_comando: 21, tipo: 'DISPOSITIVO', vence_en: '2026-02-10T09:00:40', modo: null, codigo: 'A2', encendido: 1 },
    ]);
    expect(await servicio.comandos(DISPOSITIVO, AHORA)).toEqual([
      { id: 20, tipo: 'MODO', venceEn: '2026-02-10T09:00:40-06:00', modo: 'manual' },
      { id: 21, tipo: 'DISPOSITIVO', venceEn: '2026-02-10T09:00:40-06:00', codigo: 'A2', encendido: true },
    ]);
  });

  test('el evento luz guarda el estado real de la luz', async () => {
    repo.ultimaSecuenciaParaActualizar.mockResolvedValue(0);
    repo.actualizarLuz.mockResolvedValue(true);
    await servicio.recibirEventos(DISPOSITIVO, [evento(1, { tipo: 'luz', codigo: 'A2', estado: 'encendido' })], AHORA);
    expect(repo.actualizarLuz).toHaveBeenCalledWith(conn, 'A2', true, '2026-02-10 09:00:00');
    expect(repo.anotarAsiento).not.toHaveBeenCalled();
  });

  test('CA8 · un evento de asiento solo registra la ocupación: el servidor no cambia luz ni ventilador', async () => {
    repo.ultimaSecuenciaParaActualizar.mockResolvedValue(0);
    await servicio.recibirEventos(DISPOSITIVO, [evento(1, { codigo: 'A1', estado: 'ocupado' })], AHORA);
    expect(repo.anotarAsiento).toHaveBeenCalledTimes(1);
    for (const fn of ['actualizarLuz', 'anotarLuzManual', 'anotarVentilador', 'anotarVentiladorManual', 'recalcularAutomatico']) {
      expect([fn, repo[fn].mock.calls.length]).toEqual([fn, 0]);
    }
  });
});
