// 019 · Permisos por ruta y rol del módulo IoT (T045; CA19, CA21, CA22, CA23, TM1).
// El servicio va simulado: aquí solo se prueba quién llega a él.
const request = require('supertest');

jest.mock('google-auth-library', () => ({ OAuth2Client: jest.fn(() => ({ verifyIdToken: jest.fn() })) }));
jest.mock('../../src/modules/iot/iot.service');
jest.mock('../../src/modules/iot/iot.repository');

const db = require('../../src/config/db');
const JWTFactory = require('../../src/utils/JWTFactory');
const servicio = require('../../src/modules/iot/iot.service');
const repo = require('../../src/modules/iot/iot.repository');
const { createApp } = require('../../src/config/app');
const f = require('../support/fixtures');

const app = createApp();
const BASE = '/api/v1/iot';

const PERSONAL = [
  ['post', '/qr/validar', { qr: 'consultorio:v1:x' }, 'validarQr'],
  ['get', '/citas-hoy', null, 'citasHoy'],
  ['get', '/citas/1/recorrido', null, 'recorrido'],
  ['get', '/sala', null, 'sala'],
  ['post', '/consultorio/llamar-siguiente', {}, 'llamarSiguiente'],
  ['post', '/consultorio/finalizar', {}, 'finalizar'],
];
const ADMIN = [['get', '/registros/entradas?fecha=2026-02-10', null, 'registros']];
const PACIENTE = [['get', '/mis-citas/1/qr', null, 'obtenerQr']];
const DISPOSITIVO = [
  ['get', '/dispositivo/config', null, 'configDispositivo'],
  ['get', '/dispositivo/comandos', null, 'comandos'],
  ['post', '/dispositivo/comandos/1/ack', {}, 'confirmarComando'],
  ['post', '/dispositivo/eventos', { eventos: [{ secuencia: 1, tipo: 'asiento', codigo: 'A1', estado: 'ocupado', ocurridoEn: 1 }] }, 'recibirEventos'],
  ['post', '/dispositivo/latido', {}, 'latido'],
];

const sesion = (rol) => {
  const usuario = db.agregarUsuario({ correo: f.CORREO_PERSONAL, nombre_usuario: f.NOMBRE });
  return { id: usuario.id_usuario, cabecera: `Bearer ${new JWTFactory().createToken({ id: usuario.id_usuario, rol })}` };
};

const pedir = (metodo, ruta, cuerpo) => {
  const p = request(app)[metodo](`${BASE}${ruta}`);
  return cuerpo ? p.send(cuerpo) : p;
};

beforeEach(() => {
  db.reiniciar();
  jest.resetAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  for (const nombre of Object.keys(servicio)) {
    if (typeof servicio[nombre] === 'function') servicio[nombre].mockResolvedValue({});
  }
  repo.buscarDispositivoPorHash.mockResolvedValue(null);
});

const nadieLlega = () => {
  for (const nombre of Object.keys(servicio)) {
    if (typeof servicio[nombre] === 'function') expect(servicio[nombre]).not.toHaveBeenCalled();
  }
};

describe.each([...PERSONAL, ...ADMIN, ...PACIENTE])('%s %s', (metodo, ruta, cuerpo) => {
  test('019 CA22 · (abuso) sin sesión → 401 y no se ejecuta nada', async () => {
    const r = await pedir(metodo, ruta, cuerpo);
    expect(r.status).toBe(401);
    expect(r.headers['x-request-id']).toBeTruthy();
    nadieLlega();
  });
});

describe.each(PERSONAL)('personal · %s %s', (metodo, ruta, cuerpo, accion) => {
  test('019 CA22 · (abuso) un Paciente recibe 403', async () => {
    const r = await pedir(metodo, ruta, cuerpo).set('Authorization', sesion('Paciente').cabecera);
    expect(r.status).toBe(403);
    nadieLlega();
  });

  test.each(['Administrador', 'Asistente'])('019 CA22 · %s llega al servicio', async (rol) => {
    const r = await pedir(metodo, ruta, cuerpo).set('Authorization', sesion(rol).cabecera);
    expect(r.status).toBe(200);
    expect(r.body.success).toBe(true);
    expect(servicio[accion]).toHaveBeenCalledTimes(1);
  });
});

test.each(['Asistente', 'Paciente'])('019 CA17 · (abuso) %s no ve los registros (403)', async (rol) => {
  const r = await pedir('get', '/registros/entradas?fecha=2026-02-10').set('Authorization', sesion(rol).cabecera);
  expect(r.status).toBe(403);
  nadieLlega();
});

test('019 CA17 · el Administrador ve los registros', async () => {
  const r = await pedir('get', '/registros/entradas?fecha=2026-02-10').set('Authorization', sesion('Administrador').cabecera);
  expect(r.status).toBe(200);
  expect(servicio.registros).toHaveBeenCalledWith({ tipo: 'entradas', fecha: '2026-02-10', pagina: 1 });
});

test('019 CA19 · el QR lo pide el Paciente con su propia identidad; el personal no (403)', async () => {
  const paciente = sesion('Paciente');
  expect((await pedir('get', '/mis-citas/1/qr').set('Authorization', paciente.cabecera)).status).toBe(200);
  expect(servicio.obtenerQr).toHaveBeenCalledWith(1, paciente.id);
  const r = await pedir('get', '/mis-citas/1/qr').set('Authorization', sesion('Administrador').cabecera);
  expect(r.status).toBe(403);
});

describe.each(DISPOSITIVO)('dispositivo · %s %s', (metodo, ruta, cuerpo) => {
  test('019 CA23 · (abuso) sin clave → 401 sin cambios', async () => {
    expect((await pedir(metodo, ruta, cuerpo)).status).toBe(401);
    nadieLlega();
  });

  test('019 CA23 · (abuso) con clave inválida → 401 sin cambios', async () => {
    const r = await pedir(metodo, ruta, cuerpo).set('X-Device-Key', 'clave-falsa-pero-bien-formada-1234567890ab');
    expect(r.status).toBe(401);
    nadieLlega();
  });

  test('019 CA23 · (abuso) un JWT del personal no sirve como dispositivo', async () => {
    const r = await pedir(metodo, ruta, cuerpo).set('Authorization', sesion('Administrador').cabecera);
    expect(r.status).toBe(401);
    nadieLlega();
  });
});

test('019 CA21 · (abuso) una entrada inválida es 400 y no llega al servicio', async () => {
  const cabecera = sesion('Asistente').cabecera;
  expect((await pedir('post', '/qr/validar', { qr: 5 }).set('Authorization', cabecera)).status).toBe(400);
  expect((await pedir('get', '/citas/abc/recorrido').set('Authorization', cabecera)).status).toBe(400);
  expect((await pedir('get', '/citas-hoy?etapa=volando').set('Authorization', cabecera)).status).toBe(400);
  nadieLlega();
});

test.each(['put', 'patch', 'delete'])('019 CA24 · (abuso) no existe %s sobre los registros', async (metodo) => {
  const r = await pedir(metodo, '/registros/entradas').set('Authorization', sesion('Administrador').cabecera);
  expect(r.status).toBe(404);
  nadieLlega();
});
