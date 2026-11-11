// Correlación por petición (P14): cada respuesta lleva X-Request-Id y los logs usan req.requestId.
// Se reutiliza el id del cliente solo si tiene de 8 a 64 caracteres de [A-Za-z0-9-]; si no, se genera.
// Se monta solo en el router /iot (plan 019).
const { randomUUID } = require('crypto');

const VALIDO = /^[A-Za-z0-9-]{8,64}$/;

module.exports = function requestId(req, res, next) {
  const recibido = req.get('X-Request-Id');
  req.requestId = recibido && VALIDO.test(recibido) ? recibido : randomUUID();
  res.set('X-Request-Id', req.requestId);
  next();
};
