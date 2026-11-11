// 019 · QR del paciente y validación de entrada (T038; CA1, CA2, CA3, CA5, CA6, CA19, CA21).
jest.mock('../../src/modules/iot/iot.repository');
const repo = require('../../src/modules/iot/iot.repository');
const servicio = require('../../src/modules/iot/iot.service');

// 10 de febrero de 2026, 9:00 en Ciudad de México
const AHORA = new Date('2026-02-10T15:00:00Z');
const TOKEN = 'a'.repeat(43);
const QR = `consultorio:v1:${TOKEN}`;

const cita = (extra = {}) => ({
  id_cita: 5, fecha: '2026-02-10', hora: '09:10', estado: 'pendiente', etapa_iot: null,
  nombre_usuario: 'Sandra Elena', apellido: 'Martínez', qr_token: null, ...extra,
});

let conn;
beforeEach(() => {
  jest.resetAllMocks();
  conn = { beginTransaction: jest.fn(), commit: jest.fn(), rollback: jest.fn(), release: jest.fn() };
  repo.conexion.mockResolvedValue(conn);
  repo.buscarCitaPorTokenParaActualizar.mockResolvedValue(cita());
  repo.contarEnSala.mockResolvedValue(1);
  repo.contarAsientosHabilitados.mockResolvedValue(6);
  repo.dispositivoActivo.mockResolvedValue(7);
});

describe('019 · QR del paciente (CA1, CA2, CA19)', () => {
  test('genera el QR una sola vez y lo devuelve con fecha y hora', async () => {
    repo.citaDePaciente.mockResolvedValue(cita());
    repo.guardarQrToken.mockResolvedValue(true);
    const r = await servicio.obtenerQr(5, 33, AHORA);
    expect(r.qr).toMatch(/^consultorio:v1:[A-Za-z0-9_-]{43}$/);
    expect(r).toMatchObject({ fecha: '2026-02-10', hora: '09:10' });
    expect(repo.citaDePaciente).toHaveBeenCalledWith(5, 33);
    expect(repo.guardarQrToken).toHaveBeenCalledWith(5, r.qr.slice(15));
  });

  test('si ya tiene token devuelve el mismo', async () => {
    repo.citaDePaciente.mockResolvedValue(cita({ qr_token: TOKEN }));
    expect((await servicio.obtenerQr(5, 33, AHORA)).qr).toBe(QR);
    expect(repo.guardarQrToken).not.toHaveBeenCalled();
  });

  test('si otra petición lo guardó primero, devuelve el guardado', async () => {
    repo.citaDePaciente.mockResolvedValue(cita());
    repo.guardarQrToken.mockResolvedValue(false);
    repo.leerQrToken.mockResolvedValue(TOKEN);
    expect((await servicio.obtenerQr(5, 33, AHORA)).qr).toBe(QR);
  });

  test('cita ajena o inexistente → 404 con el mismo mensaje', async () => {
    repo.citaDePaciente.mockResolvedValue(null);
    await expect(servicio.obtenerQr(5, 99, AHORA)).rejects.toMatchObject({ statusCode: 404, message: 'Cita no encontrada' });
  });

  test.each([
    ['cancelada', cita({ estado: 'cancelada' })],
    ['completada', cita({ estado: 'completada' })],
    ['de un día pasado', cita({ fecha: '2026-02-09' })],
  ])('cita %s → 409', async (_n, c) => {
    repo.citaDePaciente.mockResolvedValue(c);
    await expect(servicio.obtenerQr(5, 33, AHORA)).rejects.toMatchObject({ statusCode: 409 });
  });
});

describe('019 · validación del QR (CA3, CA5, CA6, CA21)', () => {
  const registro = () => repo.insertarRegistroEntrada.mock.calls.map((c) => c[1]);

  test('aprueba dentro de la ventana: pasa a sala, ordena abrir la puerta 1 y lo registra', async () => {
    const r = await servicio.validarQr(QR, 2, AHORA);
    expect(r).toEqual({
      aprobado: true, motivo: null,
      cita: { idCita: 5, folio: 'C005', paciente: 'Sandra M.', fecha: '2026-02-10', hora: '09:10' },
    });
    expect(repo.cambiarEtapa).toHaveBeenCalledWith(conn, 5, 'en_sala');
    expect(repo.crearComando).toHaveBeenCalledWith(conn, {
      idDispositivo: 7, tipo: 'ABRIR_PUERTA_1', idCita: 5, creadoEn: '2026-02-10 09:00:00', venceEn: '2026-02-10 09:01:00',
    });
    expect(registro()).toEqual([{ idCita: 5, idUsuario: 2, resultado: 'aprobado', motivo: null, fechaHora: '2026-02-10 09:00:00' }]);
    expect(conn.commit).toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalled();
  });

  test.each([
    ['otro texto', 'https://no-es-una-cita'],
    ['prefijo con token corto', 'consultorio:v1:abc'],
    ['más de 200 caracteres', `consultorio:v1:${'a'.repeat(200)}`],
  ])('formato_invalido (%s): 200 con motivo, sin cita y registrado', async (_n, texto) => {
    const r = await servicio.validarQr(texto, 2, AHORA);
    expect(r).toEqual({ aprobado: false, motivo: 'formato_invalido', cita: null });
    expect(registro()[0]).toMatchObject({ idCita: null, resultado: 'rechazado', motivo: 'formato_invalido' });
    expect(repo.buscarCitaPorTokenParaActualizar).not.toHaveBeenCalled();
  });

  test('no_existe: sin cita y registrado', async () => {
    repo.buscarCitaPorTokenParaActualizar.mockResolvedValue(null);
    expect(await servicio.validarQr(QR, 2, AHORA)).toEqual({ aprobado: false, motivo: 'no_existe', cita: null });
    expect(registro()[0]).toMatchObject({ idCita: null, motivo: 'no_existe' });
  });

  // Cada caso rompe solo su regla y las anteriores se cumplen (orden de evaluación del contrato)
  test.each([
    ['cancelada', cita({ estado: 'cancelada', etapa_iot: 'en_sala', fecha: '2026-02-09' })],
    ['ya_usado', cita({ etapa_iot: 'en_sala', fecha: '2026-02-09' })],
    ['ya_usado', cita({ estado: 'completada' })],
    ['otra_fecha', cita({ fecha: '2026-02-11', hora: '23:00' })],
    ['fuera_de_ventana', cita({ hora: '09:31' })],
    ['fuera_de_ventana', cita({ hora: '08:29' })],
  ])('%s: rechazado con la cita y registrado, sin abrir la puerta', async (motivo, c) => {
    repo.buscarCitaPorTokenParaActualizar.mockResolvedValue(c);
    const r = await servicio.validarQr(QR, 2, AHORA);
    expect(r).toMatchObject({ aprobado: false, motivo, cita: { idCita: 5, folio: 'C005' } });
    expect(registro()[0]).toMatchObject({ idCita: 5, resultado: 'rechazado', motivo });
    expect(repo.crearComando).not.toHaveBeenCalled();
    expect(repo.cambiarEtapa).not.toHaveBeenCalled();
  });

  test('en el límite de la ventana (±30 min) se aprueba', async () => {
    for (const hora of ['09:30', '08:30']) {
      repo.buscarCitaPorTokenParaActualizar.mockResolvedValue(cita({ hora }));
      expect((await servicio.validarQr(QR, 2, AHORA)).aprobado).toBe(true);
    }
  });

  test('sala_llena cuando los habilitados están ocupados (CA6)', async () => {
    repo.contarEnSala.mockResolvedValue(6);
    expect(await servicio.validarQr(QR, 2, AHORA)).toMatchObject({ aprobado: false, motivo: 'sala_llena' });
    expect(repo.contarEnSala).toHaveBeenCalledWith(conn, '2026-02-10');
  });

  test('sin dispositivo registrado se aprueba igual y no crea la orden', async () => {
    repo.dispositivoActivo.mockResolvedValue(null);
    expect((await servicio.validarQr(QR, 2, AHORA)).aprobado).toBe(true);
    expect(repo.crearComando).not.toHaveBeenCalled();
  });

  test('un error de la base deshace la transacción y libera la conexión', async () => {
    repo.cambiarEtapa.mockRejectedValue(new Error('caída'));
    await expect(servicio.validarQr(QR, 2, AHORA)).rejects.toThrow('caída');
    expect(conn.rollback).toHaveBeenCalled();
    expect(conn.commit).not.toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalled();
  });
});

test('019 · folio y nombre corto', () => {
  expect(servicio.folio(1)).toBe('C001');
  expect(servicio.folio(42)).toBe('C042');
  expect(servicio.folio(1234)).toBe('C1234');
  expect(servicio.nombreCorto('Juan Carlos', 'Pérez López')).toBe('Juan P.');
  expect(servicio.nombreCorto('Ana', '')).toBe('Ana');
});
