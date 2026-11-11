// 019 · Listas blancas de entrada del módulo IoT (T034, P9). Todo lo que no está en la lista → 400.
const v = require('../../src/modules/iot/iot.validacion');

const error400 = (fn) => {
  try {
    fn();
  } catch (e) {
    return e.statusCode;
  }
  return 'sin error';
};

describe('019 · validar QR (CA21)', () => {
  test('acepta un qr de texto, incluso con otro formato o muy largo (lo resuelve el servicio)', () => {
    expect(v.cuerpoValidarQr({ qr: 'consultorio:v1:abc' })).toEqual({ qr: 'consultorio:v1:abc' });
    expect(v.cuerpoValidarQr({ qr: 'https://otra-cosa' })).toEqual({ qr: 'https://otra-cosa' });
    expect(v.cuerpoValidarQr({ qr: 'x'.repeat(500) }).qr).toHaveLength(500);
  });

  test.each([
    ['sin cuerpo', undefined],
    ['falta qr', {}],
    ['qr no es texto', { qr: 123 }],
    ['qr vacío', { qr: '' }],
    ['campo desconocido', { qr: 'consultorio:v1:abc', idCita: 3 }],
    ['cuerpo arreglo', ['consultorio:v1:abc']],
  ])('400 · %s', (_n, cuerpo) => {
    expect(error400(() => v.cuerpoValidarQr(cuerpo))).toBe(400);
  });
});

describe('019 · parámetros de personal', () => {
  test('idCita numérico positivo', () => {
    expect(v.idCita('42')).toBe(42);
    for (const malo of ['abc', '0', '-1', '1.5', '', '12abc', '99999999999']) {
      expect([malo, error400(() => v.idCita(malo))]).toEqual([malo, 400]);
    }
  });

  test('citas de hoy: etapa opcional de la lista', () => {
    expect(v.consultaCitasHoy({})).toEqual({ etapa: null });
    expect(v.consultaCitasHoy({ etapa: 'en_sala' })).toEqual({ etapa: 'en_sala' });
    expect(error400(() => v.consultaCitasHoy({ etapa: 'volando' }))).toBe(400);
    expect(error400(() => v.consultaCitasHoy({ etapa: 'en_sala', orden: 'x' }))).toBe(400);
  });

  test('registros: tipo, fecha y página', () => {
    expect(v.consultaRegistros('asientos', { fecha: '2026-02-10' })).toEqual({ tipo: 'asientos', fecha: '2026-02-10', pagina: 1 });
    expect(v.consultaRegistros('entradas', { fecha: '2026-02-10', pagina: '3' }).pagina).toBe(3);
    expect(error400(() => v.consultaRegistros('puertas', { fecha: '2026-02-10' }))).toBe(400);
    for (const fecha of [undefined, '10/02/2026', '2026-02-30', '2026-2-1']) {
      expect([fecha, error400(() => v.consultaRegistros('entradas', { fecha }))]).toEqual([fecha, 400]);
    }
    for (const pagina of ['0', '-2', 'dos']) {
      expect([pagina, error400(() => v.consultaRegistros('entradas', { fecha: '2026-02-10', pagina }))]).toEqual([pagina, 400]);
    }
    expect(error400(() => v.consultaRegistros('entradas', { fecha: '2026-02-10', limite: '500' }))).toBe(400);
  });
});

describe('019 · entradas del dispositivo', () => {
  const evento = (extra = {}) => ({ secuencia: 41, tipo: 'asiento', codigo: 'A1', estado: 'ocupado', ocurridoEn: 123456, ...extra });

  test('acepta un lote válido de asientos y ventiladores', () => {
    const lote = v.cuerpoEventos({ eventos: [evento(), evento({ secuencia: 42, tipo: 'ventilador', codigo: 'V1', estado: 'encendido' })] });
    expect(lote).toHaveLength(2);
    expect(lote[1]).toEqual({ secuencia: 42, tipo: 'ventilador', codigo: 'V1', estado: 'encendido', ocurridoEn: 123456 });
  });

  test.each([
    ['sin eventos', {}],
    ['lote vacío', { eventos: [] }],
    ['más de 50', { eventos: Array.from({ length: 51 }, (_x, i) => evento({ secuencia: i + 1 })) }],
    ['campo extra en el cuerpo', { eventos: [evento()], extra: 1 }],
    ['campo extra en el evento', { eventos: [evento({ hackeo: true })] }],
    ['tipo desconocido', { eventos: [evento({ tipo: 'puerta' })] }],
    ['código inválido', { eventos: [evento({ codigo: 'A9' })] }],
    ['código de otro tipo', { eventos: [evento({ codigo: 'V1' })] }],
    ['estado inválido', { eventos: [evento({ estado: 'encendido' })] }],
    ['secuencia no entera', { eventos: [evento({ secuencia: '41' })] }],
    ['secuencia cero', { eventos: [evento({ secuencia: 0 })] }],
    ['ocurridoEn negativo', { eventos: [evento({ ocurridoEn: -1 })] }],
  ])('400 · %s', (_n, cuerpo) => {
    expect(error400(() => v.cuerpoEventos(cuerpo))).toBe(400);
  });

  test('020 · acepta el evento luz de un asiento', () => {
    const [e] = v.cuerpoEventos({ eventos: [evento({ tipo: 'luz', codigo: 'A2', estado: 'encendido' })] });
    expect(e).toMatchObject({ tipo: 'luz', codigo: 'A2', estado: 'encendido' });
    expect(error400(() => v.cuerpoEventos({ eventos: [evento({ tipo: 'luz', codigo: 'V1', estado: 'encendido' })] }))).toBe(400);
    expect(error400(() => v.cuerpoEventos({ eventos: [evento({ tipo: 'luz', codigo: 'A2', estado: 'ocupado' })] }))).toBe(400);
  });

  test('latido sin campos e id de comando numérico', () => {
    expect(v.cuerpoVacio({})).toEqual({});
    expect(v.cuerpoVacio(undefined)).toEqual({});
    expect(error400(() => v.cuerpoVacio({ temperatura: 30 }))).toBe(400);
    expect(v.idComando('12')).toBe(12);
    expect(error400(() => v.idComando('x'))).toBe(400);
  });
});
