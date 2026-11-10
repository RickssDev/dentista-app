---
name: backend-iot-express-mysql
description: Cómo construir el módulo IoT dentro de la API Express 5 + MySQL 8 de Dentissa - rutas /iot, controller, service, repository, transacciones con bloqueo de fila, autenticación del dispositivo con X-Device-Key, migraciones SQL versionadas y tests con Jest. Úsala siempre que escribas o cambies código en backend/ para la maqueta IoT, tablas nuevas, columnas en citas, validación del QR o endpoints del ESP32, aunque el pedido solo diga "haz el endpoint" o "crea la tabla".
---

# Backend IoT (Express 5 + MySQL 8, CommonJS)

Antes: `descubrir-proyecto`, `flujo-negocio-consultorio` y `API_IOT.md`. Solo con spec aprobada.

## Estructura (igual que `backend/src/modules/citas/`)
```
backend/src/modules/iot/
  iot.routes.js        # rutas + verifyToken/authorizeRoles o verificarDispositivo
  iot.controller.js    # catchAsync + HandleResponse; sin lógica ni SQL
  iot.service.js       # reglas de negocio; lanza AppError(mensaje, status)
  iot.repository.js    # único lugar con SQL, siempre con ?
  iot.constants.js     # constantes de API_IOT.md (único lugar en el backend)
backend/src/middlewares/verificarDispositivo.js
```
Registro: `router.use('/iot', iotRoutes)` en `backend/src/routes/index.js` (es ruta de
contrato en `.ai/project.yaml`; por eso este trabajo va por spec, no por carril ligero).

## Patrones obligatorios
- Controller: `exports.validarQr = catchAsync(async (req, res) => { const data = await
  service.validarQr(req.body, req.user.id); return HandleResponse.success(res, 200, 'msg', data); });`
- Entrada: lista blanca de campos y tipos en el service (P9); rechaza campos desconocidos con 400.
- Salida en camelCase: el service mapea `id_cita` → `idCita` (como `citas.service.js`).
- Hora de negocio: `America/Mexico_City`, con el mismo patrón de `citas.service.js`.
- Mensajes de error y comentarios en español.

## Validación del QR (transacción)
```js
const conn = await pool.getConnection();
try {
  await conn.beginTransaction();
  const [[cita]] = await conn.query('SELECT ... FROM citas WHERE qr_token = ? FOR UPDATE', [token]);
  // reglas en el orden de flujo-negocio-consultorio; registrar SIEMPRE el intento
  await conn.commit();
} catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
```
- El conteo de "sala llena" se hace dentro de la misma transacción.
- Rechazo = commit del registro denegado + respuesta 200 `aprobado:false`.
- Las funciones del repository que participan reciben `conn` como parámetro.

## Dispositivo (`X-Device-Key`)
- Tabla `dispositivo` guarda `clave_hash` = SHA-256 hex de una clave aleatoria de 32 bytes
  (`crypto.randomBytes(32).toString('hex')`). La clave en claro se muestra una sola vez.
- Middleware: hashea la cabecera, busca por hash, compara con `crypto.timingSafeEqual`,
  rechaza 401 si no coincide o el dispositivo está inactivo y deja `req.dispositivo = { id }`.
- Rutas de dispositivo **no** usan JWT; las de personal **no** aceptan `X-Device-Key`.
- Limitador propio con `crearLimitador` dimensionado a `CONSULTA_COMANDOS_MS`.
- Nunca registrar en logs la cabecera, el token del QR ni el JWT.

## Esquema y migraciones (P7)
- Archivos `backend/db/migrations/NNN_descripcion.sql`, idempotentes, solo **expand**: tablas
  nuevas y columnas **nullable** en `citas` (token QR y etapa). No cambiar el enum de `estado`.
- `.gitignore` del backend ignora `*.sql`: añadir excepción `!db/migrations/*.sql` (con ADR, RD1.b).
- Convención: PK `id_<tabla>`, `snake_case` en español, InnoDB, `utf8mb4_general_ci`,
  FKs a `citas(id_cita)`, `usuarios(id_usuario)`; registros con `fecha_hora DATETIME`.
- Nombres base: `consultorio`, `asiento`, `ventilador` (con `id_asiento` para la relación),
  `dispositivo`, `comando_iot`, `registro_entrada`, `registro_asiento`, `registro_ventilador`,
  `registro_consultorio`. Los definitivos los fija la spec.
- Aplicar **solo a la BD local de Docker**, desde `backend/` y en **Git Bash** (PowerShell 5.1
  cambia la codificación en tuberías y redirecciones y rompe los acentos):
  `docker compose exec -T db mysql -uroot --default-character-set=utf8mb4 dentissa < db/migrations/NNN_x.sql`
- Después regenerar `backend/db/schema.sql` (solo estructura), también en Git Bash:
  `docker compose exec -T db mysqldump -uroot --no-data --routines --triggers dentissa > db/schema.sql`
  y revisar el diff: solo deben aparecer las tablas y columnas nuevas.
- Semilla de la maqueta (C1, A1–A6, V1–V6, P1/P2) en una migración aparte, sin claves.

## Tests (P2, P8, P9)
- `backend/tests/iot/*.test.js`. El `fake-db` lanza error ante SQL desconocido: para IoT,
  `jest.mock('../../src/modules/iot/iot.repository')` y prueba el service y las rutas.
- Por endpoint: 401 sin token, 403 con rol no permitido (Paciente; Asistente en registros),
  401 con `X-Device-Key` inválida, 400 con entrada inválida, caso feliz.
- Por regla del QR: un test por motivo de rechazo y uno aprobado.
- Correr: `npm test --prefix backend` y `npm run lint --prefix backend` (5 errores previos
  conocidos; no añadir nuevos).

## Lista de verificación antes de decir "listo"
- [ ] Cuatro archivos en su capa; SQL solo en el repository y siempre con `?`.
- [ ] Cada ruta con `verifyToken`+`authorizeRoles` o `verificarDispositivo`, y su test de rol.
- [ ] Validación del QR en una transacción con `FOR UPDATE`, con rollback y release.
- [ ] Migración versionada, solo expand, aplicada en local y `schema.sql` regenerado.
- [ ] Constantes leídas de `iot.constants.js`, coherentes con `API_IOT.md`.
- [ ] Tests y lint del backend pasan; sin secretos en código, logs ni commits.
