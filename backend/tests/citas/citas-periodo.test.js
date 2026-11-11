// 019 A11 · La lista de citas por periodo de la web no expone las columnas de la maqueta (T057).
// La base simulada devuelve solo las columnas que pide la consulta, como MySQL; con `SELECT *`
// devolvería también qr_token y etapa_iot.
const FILA = {
  id_cita: 1, fecha_agendada: '2026-02-10', hora: '09:00:00', motivo: 'Limpieza', estado: 'pendiente',
  fecha_creacion: '2026-02-01 10:00:00', id_paciente: 3, id_servicio: 2, recordatorio_enviado: 0,
  qr_token: 'TokenSecretoDeLaMaqueta_no_debe_salir_123456', etapa_iot: 'en_sala',
};
const LLAVES_DE_HOY = ['id_cita', 'fecha_agendada', 'hora', 'motivo', 'estado', 'fecha_creacion', 'id_paciente', 'id_servicio', 'recordatorio_enviado'];

jest.mock('../../src/config/db', () => ({
  pool: {
    query: jest.fn(async (sql) => {
      const lista = /SELECT([\s\S]*?)FROM/i.exec(sql)[1].trim();
      if (lista === '*') return [[{ ...FILA }]];
      const columnas = lista.split(',').map((c) => c.trim().split(/\s+/).pop().replace(/^\w+\./, ''));
      return [[Object.fromEntries(columnas.map((c) => [c, FILA[c]]))]];
    }),
  },
}));

const servicio = require('../../src/modules/citas/citas.service');

test.each(['diaria', 'semanal', 'mensual'])('019 A11 · %s responde exactamente las llaves de hoy, sin qr_token ni etapa_iot', async (tipo) => {
  const [cita] = await servicio.getCitasPorPeriodo(tipo);
  expect(Object.keys(cita).sort()).toEqual([...LLAVES_DE_HOY].sort());
  expect(JSON.stringify(cita)).not.toContain(FILA.qr_token);
});
