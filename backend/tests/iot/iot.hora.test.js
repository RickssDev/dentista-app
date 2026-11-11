// 019 · Hora de México del módulo IoT y constantes del contrato (T033).
const fs = require('fs');
const path = require('path');
const hora = require('../../src/modules/iot/iot.hora');
const constantes = require('../../src/modules/iot/iot.constants');

// 10 de febrero de 2026, 15:00 UTC = 9:00 en Ciudad de México (UTC-6, sin horario de verano)
const FECHA = new Date('2026-02-10T15:00:00Z');

test('019 · da fecha, hora, valor para MySQL e instante con el desfase de México', () => {
  expect(hora.enMexico(FECHA)).toEqual({
    dia: '2026-02-10',
    hora: '09:00:00',
    mysql: '2026-02-10 09:00:00',
    instante: '2026-02-10T09:00:00-06:00',
  });
});

test('019 · cerca de medianoche UTC el día sigue siendo el de México', () => {
  expect(hora.enMexico(new Date('2026-02-11T03:30:00Z')).dia).toBe('2026-02-10');
});

test('019 · suma segundos y convierte el texto de MySQL a instante', () => {
  expect(hora.enMexico(hora.sumarSegundos(FECHA, 60)).mysql).toBe('2026-02-10 09:01:00');
  expect(hora.aInstante('2026-02-10T08:57:00')).toBe('2026-02-10T08:57:00-06:00');
  expect(hora.aInstante(null)).toBeNull();
});

test('019 · minutos entre la hora de la cita y ahora', () => {
  expect(hora.minutosDesde('2026-02-10', '09:30:00', FECHA)).toBe(-30);
  expect(hora.minutosDesde('2026-02-10', '08:15', FECHA)).toBe(45);
});

test('019 · las constantes coinciden con la tabla del contrato', () => {
  const contrato = fs.readFileSync(path.join(__dirname, '../../../maqueta-iot/docs/API_IOT.md'), 'utf8');
  for (const nombre of ['QR_VENTANA_MIN', 'PUERTA_ABIERTA_MS', 'COMANDO_VENCE_S', 'CONSULTA_COMANDOS_MS', 'LATIDO_MS', 'SIN_SENAL_S', 'ANTIRREBOTE_MS']) {
    const fila = new RegExp(String.raw`\|\s*\x60${nombre}\x60\s*\|\s*(\d+)\s*\|`).exec(contrato);
    expect([nombre, Number(fila[1])]).toEqual([nombre, constantes[nombre]]);
  }
});
