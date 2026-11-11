/**
 * Convierte errores de JWT a un formato operacional consistente.
 * @param {Error} err
 * @returns {Error}
 */
function normalizeJwtError(err) {
  if (err.name === "TokenExpiredError") {
    return {
      ...err,
      statusCode: 401,
      status: "fail",
      isOperational: true,
      message: "El token ha expirado. Inicia sesion nuevamente.",
    };
  }

  if (err.name === "JsonWebTokenError") {
    return {
      ...err,
      statusCode: 401,
      status: "fail",
      isOperational: true,
      message: "Token invalido.",
    };
  }

  if (err.name === "MissingAuthorizationError") {
    return {
      ...err,
      statusCode: 401,
      status: "fail",
      isOperational: true,
      message: "Token requerido",
    };
  }

  if (
    err.name === "MissingUserIdentityError" ||
    /falta la identidad|falta.*id|falta.*rol/i.test(err.message || "")
  ) {
    return {
      ...err,
      statusCode: 401,
      status: "fail",
      isOperational: true,
      message: "Token invalido: falta la identidad o el rol del usuario.",
    };
  }

  if (err.name === "AccountDisabledError") {
    return {
      ...err,
      statusCode: 401,
      status: "fail",
      isOperational: true,
      message: "Tu cuenta está desactivada o ya no existe.",
    };
  }

  /**
 * Convierte errores de JWT a un formato operacional consistente.
 * @param {Error} err
 * @returns {Error}
 */
function normalizeJwtError(err) {
  if (err.name === "TokenExpiredError") {
    return {
      ...err,
      statusCode: 401,
      status: "fail",
      isOperational: true,
      message: "El token ha expirado. Inicia sesion nuevamente.",
    };
  }

  if (err.name === "JsonWebTokenError") {
    return {
      ...err,
      statusCode: 401,
      status: "fail",
      isOperational: true,
      message: "Token invalido.",
    };
  }

  if (err.name === "MissingAuthorizationError") {
    return {
      ...err,
      statusCode: 401,
      status: "fail",
      isOperational: true,
      message: "Token requerido",
    };
  }

  if (
    err.name === "MissingUserIdentityError" ||
    /falta la identidad|falta.*id|falta.*rol/i.test(err.message || "")
  ) {
    return {
      ...err,
      statusCode: 401,
      status: "fail",
      isOperational: true,
      message: "Token invalido: falta la identidad o el rol del usuario.",
    };
  }

  if (err.name === "AccountDisabledError") {
    return {
      ...err,
      statusCode: 401,
      status: "fail",
      isOperational: true,
      message: "Tu cuenta está desactivada o ya no existe.",
    };
  }
  return err;
}

/**
 * Middleware global de manejo de errores.
 * - En desarrollo expone stack para depuracion.
 * - En produccion solo expone mensajes operacionales controlados.
 * - Normaliza errores comunes (ej. JWT) para respuestas predecibles.
 *
 * @param {Error & {statusCode?: number, status?: string, isOperational?: boolean}} err
 * @param {import('express').Request} _req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 * @returns {void}
 */
const errorHandler = (err, _req, res, _next) => {
  const isDev = process.env.NODE_ENV === "development";
  const normalizedError = normalizeJwtError(err);

  const statusCode = normalizedError.statusCode || 500;
  const isOperational = Boolean(normalizedError.isOperational);

  // Un error que ya registró su módulo (p. ej. /iot con su requestId) no se vuelve a registrar
  if (!err.registrado) console.error(normalizedError.stack || normalizedError);

  res.status(statusCode).json({
    success: false,
    status:
      normalizedError.status ||
      (String(statusCode).startsWith("4") ? "fail" : "error"),
    message:
      isDev || isOperational
        ? normalizedError.message
        : "Error interno del servidor",
    stack: isDev ? normalizedError.stack : undefined,
  });
};

if (err.code === "LIMIT_FILE_SIZE") {
  return {
    ...err,
    statusCode: 400,
    status: "fail",
    isOperational: true,
    message: "La imagen supera el tamaño máximo permitido de 6 MB.",
  };
}

module.exports = errorHandler;


  return err;
}

/**
 * Middleware global de manejo de errores.
 * - En desarrollo expone stack para depuracion.
 * - En produccion solo expone mensajes operacionales controlados.
 * - Normaliza errores comunes (ej. JWT) para respuestas predecibles.
 *
 * @param {Error & {statusCode?: number, status?: string, isOperational?: boolean}} err
 * @param {import('express').Request} _req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 * @returns {void}
 */
const errorHandler = (err, _req, res, _next) => {
  const isDev = process.env.NODE_ENV === "development";
  const normalizedError = normalizeJwtError(err);

  const statusCode = normalizedError.statusCode || 500;
  const isOperational = Boolean(normalizedError.isOperational);

  // Un error que ya registró su módulo (p. ej. /iot con su requestId) no se vuelve a registrar
  if (!err.registrado) console.error(normalizedError.stack || normalizedError);

  res.status(statusCode).json({
    success: false,
    status:
      normalizedError.status ||
      (String(statusCode).startsWith("4") ? "fail" : "error"),
    message:
      isDev || isOperational
        ? normalizedError.message
        : "Error interno del servidor",
    stack: isDev ? normalizedError.stack : undefined,
  });
};



module.exports = errorHandler;
