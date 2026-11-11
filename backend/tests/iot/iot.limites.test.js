// 019 TM8 · Ráfagas a /qr/validar y a /dispositivo/* reciben 429 (T046).
const request = require('supertest');

jest.mock('google-auth-library', () => ({ OAuth2Client: jest.fn(() => ({ verifyIdToken: jest.fn() })) }));
jest.mock('../../src/modules/iot/iot.repository');

const { createApp } = require('../../src/config/app');

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

const rafaga = async (app, n, pedir) => {
  const estados = [];
  for (let i = 0; i < n; i += 1) estados.push((await pedir(app)).status);
  return estados;
};

test('019 TM8 · más de 30 validaciones por minuto desde una IP → 429', async () => {
  const app = createApp();
  const estados = await rafaga(app, 31, (a) => request(a).post('/api/v1/iot/qr/validar').send({ qr: 'x' }));
  expect(estados.slice(0, 30).every((s) => s === 401)).toBe(true); // sin sesión, pero cuentan
  expect(estados[30]).toBe(429);
});

test('019 TM8 · más de 120 peticiones del dispositivo por minuto → 429', async () => {
  const app = createApp();
  const estados = await rafaga(app, 121, (a) => request(a).post('/api/v1/iot/dispositivo/latido').send({}));
  expect(estados[119]).toBe(401);
  expect(estados[120]).toBe(429);
});
