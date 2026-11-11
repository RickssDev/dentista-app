// 020 · Control manual de la sala: PUT /sala/modo y PUT /sala/dispositivos/:codigo (T021).
// Recorre ruta → validación → servicio con un repositorio simulado que guarda el estado en memoria.
const request = require('supertest');

jest.mock('google-auth-library', () => ({ OAuth2Client: jest.fn(() => ({ verifyIdToken: jest.fn() })) }));
jest.mock('../../src/modules/iot/iot.repository');

const db = require('../../src/config/db');
const JWTFactory = require('../../src/utils/JWTFactory');
const repo = require('../../src/modules/iot/iot.repository');
const { createApp } = require('../../src/config/app');
const f = require('../support/fixtures');

const app = createApp();
const MOMENTO = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;

// Sala de la maqueta: A1 (V1) ocupado con luz, A2 libre, A5 sin sensor; V2 existe pero no está instalado
let sala;
let conn;
const sesion = (rol) => {
  const u = db.agregarUsuario({ correo: f.CORREO_PERSONAL, nombre_usuario: f.NOMBRE });
  return { id: u.id_usuario, cabecera: `Bearer ${new JWTFactory().createToken({ id: u.id_usuario, rol })}` };
};

beforeEach(() => {
  db.reiniciar();
  jest.resetAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  sala = { modo: 'automatico' };
  conn = { beginTransaction: jest.fn(), commit: jest.fn(), rollback: jest.fn(), release: jest.fn() };
  repo.conexion.mockResolvedValue(conn);
  repo.dispositivoActivo.mockResolvedValue(7);
  repo.modoSalaParaActualizar.mockImplementation(async () => ({ id_consultorio: 1, modo: sala.modo }));
  repo.modoSala.mockImplementation(async () => sala.modo);
  repo.guardarModo.mockImplementation(async (_c, _id, modo) => { sala.modo = modo; });
  repo.dispositivoDeSala.mockImplementation(async (_c, codigo) => (
    { A1: { tipo: 'luz' }, A2: { tipo: 'luz' }, V1: { tipo: 'ventilador' } }[codigo] ?? null));
  repo.asientosDeSala.mockResolvedValue([
    { codigo: 'A1', habilitado: 1, ocupado: 1, luz_encendida: 1, ventilador: 'V1', encendido: 1 },
    { codigo: 'A2', habilitado: 1, ocupado: 0, luz_encendida: 0, ventilador: null, encendido: null },
  ]);
  repo.citasEnCurso.mockResolvedValue([]);
  repo.estadoDispositivo.mockResolvedValue(null);
});

const modo = (s, valor) => request(app).put('/api/v1/iot/sala/modo').set('Authorization', s.cabecera).send({ modo: valor });
const dispositivo = (s, codigo, cuerpo) => request(app).put(`/api/v1/iot/sala/dispositivos/${codigo}`).set('Authorization', s.cabecera).send(cuerpo);
const nadaCambio = () => {
  for (const fn of ['guardarModo', 'anotarLuzManual', 'anotarVentiladorManual', 'insertarRegistroModo', 'crearComando', 'recalcularAutomatico']) {
    expect([fn, repo[fn].mock.calls.length]).toEqual([fn, 0]);
  }
};

describe('020 CA10 · (abuso) permisos', () => {
  test.each([
    ['put', '/api/v1/iot/sala/modo', { modo: 'manual' }],
    ['put', '/api/v1/iot/sala/dispositivos/A1', { encendido: true }],
  ])('%s %s: sin sesión 401 y Paciente 403, sin cambios', async (metodo, ruta, cuerpo) => {
    expect((await request(app)[metodo](ruta).send(cuerpo)).status).toBe(401);
    const r = await request(app)[metodo](ruta).set('Authorization', sesion('Paciente').cabecera).send(cuerpo);
    expect(r.status).toBe(403);
    nadaCambio();
  });

  test.each(['Administrador', 'Asistente'])('%s puede cambiar el modo', async (rol) => {
    expect((await modo(sesion(rol), 'manual')).status).toBe(200);
  });
});

describe('020 CA3, CA4, CA5, CA12 · modo de la sala', () => {
  test('a manual: guarda el modo, lo registra con quién, ordena MODO y no toca luces ni ventiladores', async () => {
    const ana = sesion('Asistente');
    const r = await modo(ana, 'manual');
    expect(r.status).toBe(200);
    expect(r.body.payload.modo).toBe('manual');
    expect(r.body.payload.asientos[0]).toMatchObject({ codigo: 'A1', luz: true });
    expect(repo.insertarRegistroModo).toHaveBeenCalledWith(conn, 'manual', ana.id, expect.stringMatching(MOMENTO));
    expect(repo.crearComando).toHaveBeenCalledWith(conn, expect.objectContaining({ idDispositivo: 7, tipo: 'MODO', modo: 'manual' }));
    expect(repo.recalcularAutomatico).not.toHaveBeenCalled();
    expect(conn.commit).toHaveBeenCalled();
  });

  test('a automático: recalcula luces y ventiladores desde los asientos y ordena MODO', async () => {
    sala.modo = 'manual';
    const r = await modo(sesion('Administrador'), 'automatico');
    expect(r.status).toBe(200);
    expect(repo.recalcularAutomatico).toHaveBeenCalledWith(conn, expect.stringMatching(MOMENTO));
    expect(repo.crearComando).toHaveBeenCalledWith(conn, expect.objectContaining({ tipo: 'MODO', modo: 'automatico' }));
  });

  test('el mismo modo no registra nada ni manda orden', async () => {
    expect((await modo(sesion('Asistente'), 'automatico')).status).toBe(200);
    nadaCambio();
  });

  test('el modo es de la sala: otro miembro del personal lo ve igual (CA5)', async () => {
    await modo(sesion('Asistente'), 'manual');
    const r = await request(app).get('/api/v1/iot/sala').set('Authorization', sesion('Administrador').cabecera);
    expect(r.body.payload.modo).toBe('manual');
  });

  test.each([['turbo'], [''], [true]])('(abuso) modo %p → 400 sin cambios (CA11)', async (valor) => {
    expect((await modo(sesion('Asistente'), valor)).status).toBe(400);
    nadaCambio();
  });

  test('(abuso) campos de más → 400', async () => {
    const r = await request(app).put('/api/v1/iot/sala/modo').set('Authorization', sesion('Asistente').cabecera).send({ modo: 'manual', puerta: 1 });
    expect(r.status).toBe(400);
    nadaCambio();
  });
});

describe('020 CA7, CA9, CA11, CA12 · dispositivos', () => {
  test('en automático se rechaza con "La sala está en automático" (CA9)', async () => {
    const r = await dispositivo(sesion('Asistente'), 'A2', { encendido: true });
    expect(r.status).toBe(409);
    expect(r.body.message).toBe('La sala está en automático');
    nadaCambio();
  });

  test('en manual enciende una luz: estado, registro con quién y orden DISPOSITIVO', async () => {
    sala.modo = 'manual';
    const ana = sesion('Asistente');
    const r = await dispositivo(ana, 'A2', { encendido: true });
    expect(r.status).toBe(200);
    expect(repo.anotarLuzManual).toHaveBeenCalledWith(conn, 'A2', true, ana.id, expect.stringMatching(MOMENTO));
    expect(repo.crearComando).toHaveBeenCalledWith(conn, expect.objectContaining({ tipo: 'DISPOSITIVO', codigo: 'A2', encendido: true }));
  });

  test('en manual apaga un ventilador instalado', async () => {
    sala.modo = 'manual';
    const ana = sesion('Administrador');
    expect((await dispositivo(ana, 'V1', { encendido: false })).status).toBe(200);
    expect(repo.anotarVentiladorManual).toHaveBeenCalledWith(conn, 'V1', false, ana.id, expect.stringMatching(MOMENTO));
    expect(repo.crearComando).toHaveBeenCalledWith(conn, expect.objectContaining({ tipo: 'DISPOSITIVO', codigo: 'V1', encendido: false }));
  });

  test('sin dispositivo registrado se guarda igual y la orden queda para cuando haya uno', async () => {
    sala.modo = 'manual';
    repo.dispositivoActivo.mockResolvedValue(null);
    expect((await dispositivo(sesion('Asistente'), 'A1', { encendido: false })).status).toBe(200);
    expect(repo.anotarLuzManual).toHaveBeenCalled();
    expect(repo.crearComando).not.toHaveBeenCalled();
  });

  test.each([
    ['una puerta', 'P1'], ['un código inexistente', 'A9'], ['un ventilador no instalado', 'V2'], ['un asiento sin sensor', 'A5'], ['texto raro', 'A1;DROP'],
  ])('(abuso) %s → 404 sin cambios (CA11)', async (_n, codigo) => {
    sala.modo = 'manual';
    expect((await dispositivo(sesion('Asistente'), codigo, { encendido: true })).status).toBe(404);
    nadaCambio();
  });

  test.each([[{ encendido: 'si' }], [{}], [{ encendido: true, velocidad: 3 }]])('(abuso) cuerpo %p → 400 sin cambios (CA11)', async (cuerpo) => {
    sala.modo = 'manual';
    expect((await dispositivo(sesion('Asistente'), 'A1', cuerpo)).status).toBe(400);
    nadaCambio();
  });
});
