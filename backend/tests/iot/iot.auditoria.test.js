// 019 CA24 · Escaneos, llamadas y finalizaciones quedan registrados con quién, qué cita, resultado
// y hora (T045). Recorre ruta → controller → servicio con el repositorio simulado.
const request = require('supertest');

jest.mock('google-auth-library', () => ({ OAuth2Client: jest.fn(() => ({ verifyIdToken: jest.fn() })) }));
jest.mock('../../src/modules/iot/iot.repository');
jest.mock('../../src/modules/users/user.repository');

const db = require('../../src/config/db');
const JWTFactory = require('../../src/utils/JWTFactory');
const repo = require('../../src/modules/iot/iot.repository');
const userRepo = require('../../src/modules/users/user.repository');
const userService = require('../../src/modules/users/user.service');
const { createApp } = require('../../src/config/app');
const f = require('../support/fixtures');

const app = createApp();
const MOMENTO = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;

let conn;
let asistente;
beforeEach(() => {
  db.reiniciar();
  jest.resetAllMocks();
  const u = db.agregarUsuario({ correo: f.CORREO_PERSONAL, nombre_usuario: f.NOMBRE });
  asistente = { id: u.id_usuario, cabecera: `Bearer ${new JWTFactory().createToken({ id: u.id_usuario, rol: 'Asistente' })}` };
  conn = { beginTransaction: jest.fn(), commit: jest.fn(), rollback: jest.fn(), release: jest.fn() };
  repo.conexion.mockResolvedValue(conn);
  repo.idConsultorio.mockResolvedValue(1);
  repo.dispositivoActivo.mockResolvedValue(null);
});

test('019 CA24 · un escaneo rechazado registra quién, resultado, motivo y hora', async () => {
  const r = await request(app).post('/api/v1/iot/qr/validar').set('Authorization', asistente.cabecera).send({ qr: 'otra-cosa' });
  expect(r.status).toBe(200);
  expect(repo.insertarRegistroEntrada).toHaveBeenCalledWith(conn, {
    idCita: null, idUsuario: asistente.id, resultado: 'rechazado', motivo: 'formato_invalido', fechaHora: expect.stringMatching(MOMENTO),
  });
});

test('019 CA24 · llamar y finalizar registran quién, qué cita, entrada o salida y hora', async () => {
  const enSala = { id_cita: 8, fecha: null, hora: '00:00', estado: 'pendiente', etapa_iot: 'en_sala', nombre_usuario: 'Luis', apellido: 'Soto' };
  const hoy = require('../../src/modules/iot/iot.hora').enMexico().dia;
  repo.citasEnCursoParaActualizar.mockResolvedValueOnce([{ ...enSala, fecha: hoy }]);
  expect((await request(app).post('/api/v1/iot/consultorio/llamar-siguiente').set('Authorization', asistente.cabecera)).status).toBe(200);
  repo.citasEnCursoParaActualizar.mockResolvedValueOnce([{ ...enSala, fecha: hoy, etapa_iot: 'en_consulta' }]);
  expect((await request(app).post('/api/v1/iot/consultorio/finalizar').set('Authorization', asistente.cabecera)).status).toBe(200);
  expect(repo.insertarRegistroConsultorio.mock.calls.map((c) => c[1])).toEqual([
    { idConsultorio: 1, idCita: 8, idUsuario: asistente.id, tipo: 'entrada', fechaHora: expect.stringMatching(MOMENTO) },
    { idConsultorio: 1, idCita: 8, idUsuario: asistente.id, tipo: 'salida', fechaHora: expect.stringMatching(MOMENTO) },
  ]);
});

test('019 A26 · borrar un usuario con registros lo desactiva y no elimina filas', async () => {
  userRepo.getUsuarioById.mockResolvedValue({ id_usuario: 3, imagen: null });
  userRepo.deleteUsuario.mockRejectedValue(Object.assign(new Error('referenciado'), { errno: 1451, code: 'ER_ROW_IS_REFERENCED_2' }));
  const r = await userService.deleteUsuario(3);
  expect(r.desactivado).toBe(true);
  expect(userRepo.desactivarUsuario).toHaveBeenCalledWith(3);
});
