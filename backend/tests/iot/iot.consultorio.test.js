// 019 · Sala, llamar siguiente y finalizar (T041; CA11–CA16, CA24, CA27).
jest.mock('../../src/modules/iot/iot.repository');
const repo = require('../../src/modules/iot/iot.repository');
const servicio = require('../../src/modules/iot/iot.service');

const AHORA = new Date('2026-02-10T15:00:00Z'); // 9:00 en México
const cita = (id, horaCita, extra = {}) => ({
  id_cita: id, fecha: '2026-02-10', hora: horaCita, estado: 'pendiente', etapa_iot: 'en_sala',
  nombre_usuario: 'Paciente', apellido: `Apellido${id}`, entrada_sala: '2026-02-10T08:50:00', entrada_consultorio: null, ...extra,
});
const asiento = (codigo, extra = {}) => ({ codigo, habilitado: 1, ocupado: 0, ventilador: null, encendido: null, ...extra });

let conn;
beforeEach(() => {
  jest.resetAllMocks();
  conn = { beginTransaction: jest.fn(), commit: jest.fn(), rollback: jest.fn(), release: jest.fn() };
  repo.conexion.mockResolvedValue(conn);
  repo.idConsultorio.mockResolvedValue(1);
  repo.dispositivoActivo.mockResolvedValue(7);
  repo.asientosDeSala.mockResolvedValue([
    asiento('A1', { ocupado: 1, luz_encendida: 1, ventilador: 'V1', encendido: 1 }), asiento('A2'), asiento('A3', { ventilador: 'V3', encendido: 0 }),
    asiento('A4'), asiento('A5', { habilitado: 0 }), asiento('A6', { habilitado: 0 }),
  ]);
  repo.estadoDispositivo.mockResolvedValue({ ultimo_latido: '2026-02-10T08:59:30', pendientes: 1 });
  repo.citasEnCurso.mockResolvedValue([]);
  repo.modoSala.mockResolvedValue('manual');
});

describe('019 · sala (CA11, CA12, CA27)', () => {
  test('capacidad = habilitados, asientos con ventilador y dispositivo en línea', async () => {
    const s = await servicio.sala(AHORA);
    expect(s).toMatchObject({ consultorio: 'C1', capacidad: 4, ocupacion: 0, enConsulta: null });
    expect(s.asientos[0]).toEqual({ codigo: 'A1', habilitado: true, ocupado: true, luz: true, ventilador: { codigo: 'V1', encendido: true } });
    expect(s.modo).toBe('manual');
    expect(s.asientos[1].ventilador).toBeNull();
    expect(s.dispositivo).toEqual({ enLinea: true, ultimoLatido: '2026-02-10T08:59:30-06:00', comandosPendientes: 1 });
  });

  test('sin latido en SIN_SENAL_S el dispositivo está sin conexión; sin dispositivo también', async () => {
    repo.estadoDispositivo.mockResolvedValue({ ultimo_latido: '2026-02-10T08:58:29', pendientes: 0 });
    expect((await servicio.sala(AHORA)).dispositivo.enLinea).toBe(false);
    repo.estadoDispositivo.mockResolvedValue({ ultimo_latido: '2026-02-10T08:58:30', pendientes: 0 });
    expect((await servicio.sala(AHORA)).dispositivo.enLinea).toBe(true);
    repo.estadoDispositivo.mockResolvedValue(null);
    expect((await servicio.sala(AHORA)).dispositivo).toEqual({ enLinea: false, ultimoLatido: null, comandosPendientes: 0 });
  });

  test('una cita cancelada en sala no cuenta ni aparece; las de otro día tampoco', async () => {
    repo.citasEnCurso.mockResolvedValue([
      cita(1, '09:00'), cita(4, '08:30', { estado: 'cancelada' }), cita(9, '08:00', { fecha: '2026-02-09' }),
      cita(5, '10:00', { etapa_iot: 'en_consulta', entrada_consultorio: '2026-02-10T08:55:00' }),
    ]);
    const s = await servicio.sala(AHORA);
    expect(s.ocupacion).toBe(1);
    expect(s.enEspera).toEqual([{ idCita: 1, folio: 'C001', paciente: 'Paciente A.', hora: '09:00' }]);
    expect(s.enConsulta).toMatchObject({ idCita: 5, etapa: 'en_consulta', entradaConsultorio: '2026-02-10T08:55:00-06:00' });
  });
});

describe('019 · llamar siguiente (CA13, CA14, CA24)', () => {
  test('elige la hora más temprana y, a igual hora, quien llegó antes; abre la puerta 2 y lo registra', async () => {
    repo.citasEnCursoParaActualizar.mockResolvedValue([
      cita(3, '09:30'), cita(2, '09:00', { entrada_sala: '2026-02-10T08:55:00' }), cita(1, '09:00', { entrada_sala: '2026-02-10T08:56:00' }),
      cita(4, '08:00', { estado: 'cancelada' }),
    ]);
    const { cita: llamada } = await servicio.llamarSiguiente(11, AHORA);
    expect(llamada).toMatchObject({ idCita: 2, etapa: 'en_consulta', entradaSala: '2026-02-10T08:55:00-06:00', entradaConsultorio: '2026-02-10T09:00:00-06:00' });
    expect(repo.cambiarEtapa).toHaveBeenCalledWith(conn, 2, 'en_consulta');
    expect(repo.insertarRegistroConsultorio).toHaveBeenCalledWith(conn, { idConsultorio: 1, idCita: 2, idUsuario: 11, tipo: 'entrada', fechaHora: '2026-02-10 09:00:00' });
    expect(repo.crearComando).toHaveBeenCalledWith(conn, expect.objectContaining({ tipo: 'ABRIR_PUERTA_2', idCita: 2 }));
    expect(conn.commit).toHaveBeenCalled();
  });

  test('409 si hay alguien en consulta (aunque su cita se haya cancelado, A27)', async () => {
    repo.citasEnCursoParaActualizar.mockResolvedValue([cita(1, '09:00'), cita(5, '08:00', { etapa_iot: 'en_consulta', estado: 'cancelada' })]);
    await expect(servicio.llamarSiguiente(11, AHORA)).rejects.toMatchObject({ statusCode: 409, message: 'Hay un paciente en consulta' });
    expect(repo.cambiarEtapa).not.toHaveBeenCalled();
    expect(conn.rollback).toHaveBeenCalled();
  });

  test('409 si nadie espera (solo una cancelada en sala, CA27)', async () => {
    repo.citasEnCursoParaActualizar.mockResolvedValue([cita(4, '08:00', { estado: 'cancelada' })]);
    await expect(servicio.llamarSiguiente(11, AHORA)).rejects.toMatchObject({ statusCode: 409, message: 'No hay pacientes en sala' });
    expect(repo.crearComando).not.toHaveBeenCalled();
  });
});

describe('019 · finalizar (CA15, CA16, CA24)', () => {
  test('registra la salida y deja la cita atendida sin tocar citas.estado', async () => {
    repo.citasEnCursoParaActualizar.mockResolvedValue([cita(5, '08:00', { etapa_iot: 'en_consulta', entrada_consultorio: '2026-02-10T08:40:00' })]);
    const { cita: fin } = await servicio.finalizar(11, AHORA);
    expect(fin).toMatchObject({ idCita: 5, etapa: 'atendida', salidaConsultorio: '2026-02-10T09:00:00-06:00' });
    expect(repo.cambiarEtapa).toHaveBeenCalledWith(conn, 5, 'atendida');
    expect(repo.insertarRegistroConsultorio).toHaveBeenCalledWith(conn, { idConsultorio: 1, idCita: 5, idUsuario: 11, tipo: 'salida', fechaHora: '2026-02-10 09:00:00' });
    expect(repo.crearComando).not.toHaveBeenCalled();
  });

  test('una cita cancelada en consulta se puede finalizar (A27)', async () => {
    repo.citasEnCursoParaActualizar.mockResolvedValue([cita(5, '08:00', { etapa_iot: 'en_consulta', estado: 'cancelada' })]);
    expect((await servicio.finalizar(11, AHORA)).cita.etapa).toBe('cancelada');
    expect(repo.cambiarEtapa).toHaveBeenCalledWith(conn, 5, 'atendida');
  });

  test('409 si no hay nadie en consulta', async () => {
    repo.citasEnCursoParaActualizar.mockResolvedValue([cita(1, '09:00')]);
    await expect(servicio.finalizar(11, AHORA)).rejects.toMatchObject({ statusCode: 409 });
  });
});

test('019 CA16 · el servicio nunca cambia citas.estado (el repositorio no tiene esa consulta)', () => {
  const fuente = require('fs').readFileSync(require.resolve('../../src/modules/iot/iot.repository.js'), 'utf8');
  expect(fuente).not.toMatch(/SET\s+estado\s*=/i);
});
