// 019 · Correlación por petición en /iot (P14, T035).
const express = require('express');
const request = require('supertest');
const requestId = require('../../src/middlewares/requestId');

const app = express();
app.use(requestId);
app.get('/eco', (req, res) => res.json({ id: req.requestId }));

test('019 · genera un id si no viene y lo devuelve en la respuesta y en req.requestId', async () => {
  const r = await request(app).get('/eco');
  expect(r.headers['x-request-id']).toMatch(/^[A-Za-z0-9-]{8,64}$/);
  expect(r.body.id).toBe(r.headers['x-request-id']);
});

test('019 · reutiliza un id válido', async () => {
  const r = await request(app).get('/eco').set('X-Request-Id', 'app-12345678');
  expect(r.headers['x-request-id']).toBe('app-12345678');
  expect(r.body.id).toBe('app-12345678');
});

test.each([
  ['corto', 'abc'],
  ['largo', 'a'.repeat(65)],
  ['con caracteres raros', 'id con espacios<script>'],
])('019 · reemplaza un id %s', async (_n, id) => {
  const r = await request(app).get('/eco').set('X-Request-Id', id);
  expect(r.headers['x-request-id']).not.toBe(id);
  expect(r.headers['x-request-id']).toMatch(/^[A-Za-z0-9-]{8,64}$/);
});
