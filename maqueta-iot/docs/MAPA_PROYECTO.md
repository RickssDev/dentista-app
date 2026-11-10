# Mapa del proyecto para el módulo maqueta IoT

> Generado el 2026-11-09 leyendo el repositorio (solo lectura). Sin secretos: los nombres de
> variables de entorno aparecen sin valor. Lo no confirmado está en **PENDIENTE DE CONFIRMAR**.
> Referencias de diseño: `maqueta-iot/docs/pizarron.jpg` y `maqueta-iot/docs/placa-esp32.jpg`.

## 1. Alcance acordado
- Todo **local** (Docker en la PC del usuario). No hay fase de producción para este módulo.
- Carpeta aparte `maqueta-iot/` en el monorepo; las tablas nuevas van en la **misma BD** `dentissa`
  y los endpoints `/iot/*` dentro de la API actual.
- El QR lo ve el paciente en la web (localhost). La app del personal es Ionic + React
  (`maqueta-iot/app`, ADR 0008), se prueba en el navegador y se empaqueta para Android con Capacitor. El firmware va con PlatformIO en VS Code.

## 2. Gobierno del repo (leer antes de cualquier cambio)
| Archivo | Qué fija |
|---|---|
| `AGENTS.md` (incluido por `CLAUDE.md`) | Stack, comandos, flujo ai-dd, convenciones |
| `docs/constitution.md` (v1.0.0, `draft`) | P1 spec antes de implementar · P2 tests por feature · P3 dependencia nueva con ADR · P4 arquitectura con ADR · P7 migraciones versionadas y compatibles · P8 autorización en servidor · P9 entrada validada y SQL con `?` · P10 secretos fuera del repo |
| `.ai/project.yaml` | Config de ai-dd; `contract_paths` incluye `backend/src/routes/index.js` (tocarlo saca del carril ligero) |
| `docs/specs/NNN-*/` | Specs 001–018; la siguiente libre es **019** |
| `docs/templates/` | Plantillas de spec, plan, tasks, review, ADR y ficha |
| `docs/adr/` | ADR 0001–0004 |
| `docs/observability.md` | Auditoría **ausente** (OB1 pendiente); lectura solo Administrador |
| `docs/security.md` | Compliance LFPDPPP y NOM-004-SSA3-2012 |
| `docs/deployment.md` | Sin herramienta de migraciones (RD1); esquema en `backend/db/schema.sql` |

## 3. Backend (`backend/`)
- Entrada: `backend/server.js` → `src/config/app.js` (`createApp`), escucha `0.0.0.0:PORT` (3000).
- Montaje: `app.use('/api/v1', indexRoutes)` en `src/config/app.js`; dominios registrados en
  `backend/src/routes/index.js` (ahí se añadiría `router.use('/iot', iotRoutes)`).
- Módulo tipo: `src/modules/citas/` → `citas.routes.js`, `citas.controller.js`, `citas.service.js`,
  `citas.repository.js`. CommonJS.
- BD: `src/config/db.js` exporta `{ pool, testConnection }` (`mysql2/promise`). Transacciones:
  `pool.getConnection()` → `beginTransaction` / `commit` / `rollback` / `release`
  (ejemplo real en `src/modules/auth/auth.repository.js`).
- Errores: `src/utils/AppError.js` → `throw new AppError(mensaje, status)`.
- `src/utils/catchAsync.js` envuelve controllers.
- Respuesta OK (`src/utils/HandleResponse.js`):
  `HandleResponse.success(res, 200, msg, payload)` / `HandleResponse.created(res, 201, msg, payload)`
  → `{ "success": true, "message": "...", "payload": ... }`.
- Respuesta de error (`src/middlewares/errorHandler.js`):
  `{ "success": false, "status": "fail"|"error", "message": "...", "stack"? }` (stack solo en development).
- Auth: `src/middlewares/verifyToken.js` lee `Authorization: Bearer <jwt>`, valida con
  `src/utils/JWTFactory.js` (HS256, `JWT_EXPIRES_IN` por defecto `1d`) y comprueba que el usuario
  siga activo; deja `req.user = { id, rol }`.
- Roles: `src/middlewares/authorizeRoles.js` → `authorizeRoles('Administrador', 'Asistente')`.
  **No hay tabla de permisos**: los permisos viven en las rutas.
- Rate limit: `src/middlewares/rateLimiters.js` (`crearLimitador`); el login usa `limitadorLogin`.
- CORS (`src/config/app.js`): peticiones **sin** cabecera `Origin` se permiten → la app (con `CapacitorHttp`) y el ESP32
  no necesitan cambios de CORS.
- Fechas de negocio: `America/Mexico_City` (ver `citas.service.js` y `dashboard.service.js`).
- Variables de entorno usadas (sin valor): `PORT`, `NODE_ENV`, `DB_HOST`, `DB_PORT`, `DB_USER`,
  `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `FRONTEND_URL`, `TRUST_PROXY`.
  `.env` y `.env.*` están en `backend/.gitignore`.

### Login (lo reutiliza la app)
- `POST /api/v1/auth/login` con `{ "correo", "contrasena" }`
  (`auth.routes.js` → `auth.controller.login` → `auth.service.login` → `buildSession`).
- Respuesta: `payload = { token, user: { id, nombre_usuario, correo, rol, imagen }, tienePerfilPaciente }`.
  Ojo: `user` viene en **snake_case** aunque la convención diga camelCase; no cambiarlo.
- Errores: 401 "Credenciales inválidas", 400 cuenta de Google, 403 cuenta desactivada, 429 límite.
- La app debe aceptar solo `rol` `Administrador` o `Asistente`.

## 4. Base de datos (`backend/db/schema.sql`, MySQL 8, BD `dentissa`)
- `citas`: `id_cita` PK, `fecha_agendada` date, `hora` time, `motivo`, `estado`
  enum(`pendiente`,`completada`,`cancelada`) default `pendiente`, `fecha_creacion`,
  `id_paciente` FK→`paciente`, `id_servicio` FK→`servicio`, `recordatorio_enviado`.
- `paciente`: `id_paciente`, `direccion`, `fecha_nacimiento`, `genero`, `id_usuario` FK→`usuarios`.
- `usuarios`: `id_usuario`, `nombre_usuario`, `apellido`, `correo` (único), `telefono`,
  `contrasena`, `estado` enum(`activo`,`inactivo`), `id_rol` FK→`roles`, `imagen`, `google_id`.
- `roles`: `id_rol`, `rol`. Las pruebas asumen 1 Administrador, 2 Asistente, 3 Paciente.
- Otras: `servicio` (con `duracion` time), `h_clinico`, `comentarios`, `imagenes`, `pregunta`,
  `promocion`, `reporte`, `restablecimiento_contrasenas`.
- Convención: PK `id_<tabla>`, columnas `snake_case` en español, InnoDB, `utf8mb4_general_ci`.

### Cómo se crean y cierran las citas hoy
- Personal: `POST /api/v1/citas` (`citas.service.createCita`, estado `pendiente`, valida traslape).
- Paciente: `POST /api/v1/citas/paciente` (`createCitaPaciente`).
- Paciente ve las suyas: `GET /api/v1/citas/miscitas` → página `frontend/src/pages/paciente/CitasPaciente.jsx`.
- Cancelar: `PATCH /citas/:id/cancelar` y `/citas/mias/:id/cancelar` (exigen motivo).
- **Completar**: solo vía `POST /api/v1/historial/finalizar-cita/:id`, que crea el historial
  clínico y pone `estado = 'completada'` (`historial.repository.js`).
- `completada` lo usan `comentarios` (solo se comentan citas completadas) y `reportes`.

### Mapeo de estados del flujo IoT (propuesto)
| Flujo IoT | `citas.estado` (no se toca) | Etapa IoT (columna o registro nuevo) |
|---|---|---|
| programada | `pendiente` | sin registro |
| en_sala | `pendiente` | registro_entrada aprobado |
| en_consulta | `pendiente` | registro_consultorio entrada |
| atendida | `pendiente` → `completada` al capturar el expediente en la web | registro_consultorio salida |
| cancelada | `cancelada` | — |

## 5. Frontend (`frontend/`)
- Cliente HTTP: `frontend/src/services/api.js` → `api(endpoint, method, data, isFormData)`;
  token en `localStorage.token`; un 401 limpia sesión y manda a `/login`. `BASE_URL` de `VITE_API_URL`
  (por defecto `http://localhost:3000/api/v1`).
- Servicios por dominio: `frontend/src/services/citasService.js`.
- Panel: `src/components/sidebar.jsx`, `sidebarpaciente.jsx`, `EncabezadoModulo.jsx`,
  `ModalFormulario.jsx`, `ModalConfirmacion.jsx`, `TablaCitas.jsx`; estilos en `src/styles/`
  (`adminpanel.css`, `MisCitas.css`, `CitasAdmin.css`). Sistema de diseño: `docs/design/system.md`.
- No hay librería de QR instalada.

## 6. Docker y entorno local
- `backend/docker-compose.yml`: `frontend` (8080→80), `backend` (3000, monta el código, `.env`),
  `db` (mysql:8, BD `dentissa`, 3307→3306, volumen `db_data`).
- Producción: `backend/docker-compose.prod.yml` + `Caddyfile` (no se usa en este módulo).
- Override propuesto para el módulo: `backend/docker-compose.iot.yml` (BD de pruebas y simulador).

## 7. Pruebas
- `npm test` en la raíz → `scripts/test-all.mjs` (backend Jest + frontend Vitest).
- Backend: `backend/jest.config.js`; `config/db` se sustituye por `backend/tests/support/fake-db.js`,
  que **lanza error ante SQL desconocido** (hay que añadir las consultas IoT ahí o mockear el repository).
- Patrón de prueba de permisos por rol: `backend/tests/usuarios/permisos.test.js`
  (token con `new JWTFactory().createToken({ id, rol })`).

## 8. Hardware disponible
- ESP32-WROOM DevKit sobre placa de expansión (pines de 3 hilos, entrada de corriente propia).
- 2 micro servos SG90 (puertas 1 y 2), LEDs (uno por asiento), 2 motorcitos DC con hélice
  (ventiladores, voltaje desconocido, alimentados con pila), 6 asientos (A1–A6) en el diseño.
- Pizarrón: asientos A1–A3 abajo y A4–A6 arriba, ventilador Vn por asiento An, consultorio C1.

## Decisiones (usuario, 2026-11-09)
- **Migraciones**: `backend/db/migrations/NNN_*.sql`, solo expand, excepción en `.gitignore` y ADR.
- **Auditoría**: los registros IoT (solo anexado) son la auditoría del módulo; la tabla general (OB1) queda fuera.
- **"Finalizar" en la app**: registra la salida del consultorio (etapa `atendida`); la cita pasa a
  `completada` solo cuando la doctora captura el expediente en la web (`/historial/finalizar-cita/:id`).
- **Librerías de QR**: una para dibujarlo en la web y `@capacitor-mlkit/barcode-scanning` en la app, cada una con ADR (0007 y 0008).
- **Etapa IoT**: columna o tabla aparte; `citas.estado` no cambia.
- **Asientos**: se cuenta la ocupación; no se liga asiento con paciente.

- **Id de la app** (Capacitor/Android): `mx.dentissa.consultorio`.
- **App en Ionic + React** en lugar de Kotlin (usuario, 2026-11-10; ADR 0008).
- **Pines**: se acepta la tabla de `hardware-cableado-maqueta`.
- **Roles**: 1 Administrador, 2 Asistente, 3 Paciente (el usuario cree que así es; verificar con
  `SELECT * FROM roles` al levantar la BD local).

## PENDIENTE DE CONFIRMAR
1. **Constitución en `draft`**: P1 exige spec aprobada; cada fase con comportamiento será una spec 019+.
2. **Botones de asiento**: 4 o 6 físicos; el software queda preparado para A1–A6 y los asientos
   sin botón se marcan inactivos en la configuración.
3. **Voltaje de los motorcitos**: se decide en la fase 5; probar con 2 AA (3 V).
4. **Serigrafía y jumper de 5 V** de la placa: revisar al desarmarla.
