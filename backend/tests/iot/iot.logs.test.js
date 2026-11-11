// 019 · Los logs de /iot no llevan token, clave ni JWT, y sí el requestId de su petición (T046; P14, P15).
const request = require('supertest');

jest.mock('google-auth-library', () => ({ OAuth2Client: jest.fn(() => ({ verifyIdToken: jest.fn() })) }));
jest.mock('../../src/modules/iot/iot.repository');

const db = require('../../src/config/db');
const JWTFactory = require('../../src/utils/JWTFactory');
const repo = require('../../src/modules/iot/iot.repository');
const { createApp } = require('../../src/config/app');
const f = require('../support/fixtures');

const app = createApp();
const TOKEN_QR = 'S3cr3tTokenDeLaCitaQueNoDebeSalir_123456789';
const CLAVE = 'clave-secreta-del-esp32-que-no-debe-salir-01';

let salida;
let jwt;
beforeEach(() => {
  db.reiniciar();
  jest.resetAllMocks();
  salida = [];
  for (const nivel of ['log', 'info', 'warn', 'error', 'debug']) {
    jest.spyOn(console, nivel).mockImplementation((...args) => salida.push(args.map(String).join(' ')));
  }
  const u = db.agregarUsuario({ correo: f.CORREO_PERSONAL, nombre_usuario: f.NOMBRE });
  jwt = new JWTFactory().createToken({ id: u.id_usuario, rol: 'Asistente' });
});
afterEach(() => jest.restoreAllMocks());

const todo = () => salida.join('\n');

test('019 P15 · un error de la base con el token en su mensaje no lo escribe en el log', async () => {
  const conn = { beginTransaction: jest.fn(), commit: jest.fn(), rollback: jest.fn(), release: jest.fn() };
  repo.conexion.mockResolvedValue(conn);
  repo.buscarCitaPorTokenParaActualizar.mockRejectedValue(
    Object.assign(new Error(`Duplicate entry '${TOKEN_QR}' for key 'uq_citas_qr_token'`), { code: 'ER_DUP_ENTRY' }),
  );
  const r = await request(app).post('/api/v1/iot/qr/validar').set('Authorization', `Bearer ${jwt}`)
    .set('X-Request-Id', 'prueba-logs-0001').send({ qr: `consultorio:v1:${TOKEN_QR}` });
  expect(r.status).toBe(500);
  expect(JSON.stringify(r.body)).not.toContain(TOKEN_QR);
  expect(salida).toHaveLength(1);
  expect(salida[0]).toContain('prueba-logs-0001');
  expect(salida[0]).toContain('ER_DUP_ENTRY');
  expect(todo()).not.toContain(TOKEN_QR);
});

test('019 P15 · una clave de dispositivo rechazada no aparece en el log', async () => {
  repo.buscarDispositivoPorHash.mockResolvedValue(null);
  const r = await request(app).post('/api/v1/iot/dispositivo/latido').set('X-Device-Key', CLAVE).send({});
  expect(r.status).toBe(401);
  expect(todo()).not.toContain(CLAVE);
  expect(salida.every((l) => l.includes(r.headers['x-request-id']))).toBe(true);
});

test('019 P15 · un JWT inválido o vencido no aparece en el log', async () => {
  const roto = `${jwt.slice(0, -4)}abcd`;
  const r = await request(app).get('/api/v1/iot/sala').set('Authorization', `Bearer ${roto}`);
  expect(r.status).toBe(401);
  expect(todo()).not.toContain(roto);
  expect(todo()).not.toContain(jwt.split('.')[2]);
  expect(salida.every((l) => l.includes(r.headers['x-request-id']))).toBe(true);
});

test('019 P14 · cada log de /iot lleva el requestId de su petición', async () => {
  const r1 = await request(app).get('/api/v1/iot/citas/abc/recorrido').set('Authorization', `Bearer ${jwt}`).set('X-Request-Id', 'peticion-uno-111');
  const r2 = await request(app).get('/api/v1/iot/sala').set('X-Request-Id', 'peticion-dos-222');
  expect([r1.status, r2.status]).toEqual([400, 401]);
  expect(salida).toHaveLength(2);
  expect(salida[0]).toContain('peticion-uno-111');
  expect(salida[1]).toContain('peticion-dos-222');
});
