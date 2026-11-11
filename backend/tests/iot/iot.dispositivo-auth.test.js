// 019 · Autenticación del dispositivo con X-Device-Key (T036, CA23, TM1, TM14).
jest.mock('../../src/modules/iot/iot.repository');
const crypto = require('crypto');
const express = require('express');
const request = require('supertest');
const repo = require('../../src/modules/iot/iot.repository');
const verificarDispositivo = require('../../src/middlewares/verificarDispositivo');

const CLAVE = 'clave-de-prueba-de-la-maqueta-0123456789abc';
const HASH = crypto.createHash('sha256').update(CLAVE).digest('hex');

const app = express();
app.get('/dispositivo/latido', verificarDispositivo, (req, res) => res.json({ dispositivo: req.dispositivo }));
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => res.status(err.statusCode ?? 500).json({ message: err.message }));

beforeEach(() => {
  repo.buscarDispositivoPorHash.mockReset();
  repo.buscarDispositivoPorHash.mockImplementation(async (hash) =>
    (hash === HASH ? { idDispositivo: 7, idConsultorio: 1, claveHash: HASH, activo: true } : null));
});

test('019 CA23 · una clave válida identifica al dispositivo por el SHA-256', async () => {
  const r = await request(app).get('/dispositivo/latido').set('X-Device-Key', CLAVE);
  expect(r.status).toBe(200);
  expect(r.body.dispositivo).toEqual({ id: 7, idConsultorio: 1 });
  expect(repo.buscarDispositivoPorHash).toHaveBeenCalledWith(HASH);
});

test.each([
  ['sin clave', undefined],
  ['clave corta', 'abc'],
  ['clave con caracteres no permitidos', `${CLAVE}' OR 1=1 --`],
])('019 CA23 · %s → 401 sin consultar la base', async (_n, clave) => {
  const peticion = request(app).get('/dispositivo/latido');
  const r = await (clave ? peticion.set('X-Device-Key', clave) : peticion);
  expect(r.status).toBe(401);
  expect(repo.buscarDispositivoPorHash).not.toHaveBeenCalled();
});

test('019 CA23 · una clave bien formada pero desconocida → 401', async () => {
  const r = await request(app).get('/dispositivo/latido').set('X-Device-Key', 'otra-clave-bien-formada-pero-desconocida-xyz');
  expect(r.status).toBe(401);
});

test('019 TM14 · un dispositivo inactivo → 401', async () => {
  repo.buscarDispositivoPorHash.mockResolvedValue({ idDispositivo: 7, idConsultorio: 1, claveHash: HASH, activo: false });
  const r = await request(app).get('/dispositivo/latido').set('X-Device-Key', CLAVE);
  expect(r.status).toBe(401);
});

test('019 TM1 · compara el hash en tiempo constante', async () => {
  const espia = jest.spyOn(crypto, 'timingSafeEqual');
  await request(app).get('/dispositivo/latido').set('X-Device-Key', CLAVE);
  expect(espia).toHaveBeenCalled();
  espia.mockRestore();
});
