// Autenticación del ESP32 o del simulador (spec 019 TM1, CA23; ADR 0006). La clave viaja en
// X-Device-Key y la API guarda solo su SHA-256. Una clave ausente o mal formada → 401 sin consultar
// la base. La comparación final es en tiempo constante y un dispositivo inactivo → 401.
const crypto = require('crypto');
const AppError = require('../utils/AppError');
const repo = require('../modules/iot/iot.repository');

const FORMATO = /^[A-Za-z0-9_-]{32,128}$/; // 32 bytes en base64url = 43 caracteres

const noAutorizado = () => new AppError('Dispositivo no autorizado', 401);

module.exports = async function verificarDispositivo(req, _res, next) {
  try {
    const clave = req.get('X-Device-Key');
    if (!clave || !FORMATO.test(clave)) throw noAutorizado();
    const hash = crypto.createHash('sha256').update(clave, 'utf8').digest('hex');
    const dispositivo = await repo.buscarDispositivoPorHash(hash);
    if (!dispositivo) throw noAutorizado();
    const iguales = crypto.timingSafeEqual(Buffer.from(dispositivo.claveHash, 'hex'), Buffer.from(hash, 'hex'));
    if (!iguales || !dispositivo.activo) throw noAutorizado();
    req.dispositivo = { id: dispositivo.idDispositivo, idConsultorio: dispositivo.idConsultorio };
    next();
  } catch (error) {
    next(error);
  }
};
