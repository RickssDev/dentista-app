---
name: descubrir-proyecto
description: Punto de partida obligatorio del módulo maqueta IoT del consultorio (QR, puertas, asientos, ventiladores, ESP32, app Android). Úsala ANTES de escribir o planear cualquier cosa del módulo, al empezar una sesión o una fase, cuando no sepas dónde está algo del proyecto Dentissa o qué helper reutilizar, y cuando el código real parezca no coincidir con lo documentado. Úsala aunque el usuario no la nombre.
---

# Descubrir el proyecto antes de tocar el módulo IoT

El módulo vive en `maqueta-iot/` y se integra con la API existente de Dentissa. Nunca empieces
a programar a ciegas: este proyecto ya tiene convenciones, helpers y reglas que hay que reusar.

## Orden de lectura (siempre)
1. `CLAUDE.md` → sección "Módulo maqueta IoT" (fases y reglas) y `AGENTS.md`.
2. `docs/constitution.md` (principios P1–P11; prevalece sobre todo).
3. `maqueta-iot/docs/MAPA_PROYECTO.md` (rutas reales, formatos, decisiones, PENDIENTES).
4. `maqueta-iot/docs/API_IOT.md` si ya existe (contrato y constantes; fuente única).
5. La spec activa en `docs/specs/019+-*/` y su `plan.md` / `tasks.md`, si la fase ya tiene spec.
6. Las fotos `maqueta-iot/docs/pizarron.jpg` y `placa-esp32.jpg` cuando se trate de la maqueta.

## Qué reutilizar (no reinventar)
| Necesidad | Reutiliza |
|---|---|
| Errores en services | `backend/src/utils/AppError.js` |
| Controllers async | `backend/src/utils/catchAsync.js` |
| Respuestas OK | `backend/src/utils/HandleResponse.js` (`success`, `created`) |
| Conexión y transacciones | `pool` de `backend/src/config/db.js` |
| Autenticación de personal | `verifyToken` + `authorizeRoles` en `backend/src/middlewares/` |
| Límite de peticiones | `crearLimitador` en `backend/src/middlewares/rateLimiters.js` |
| Login de la app | `POST /api/v1/auth/login` tal cual (no crear otro login) |
| Hora de negocio | patrón `America/Mexico_City` de `citas.service.js` |
| Cliente web | `api()` de `frontend/src/services/api.js` |
| Tests de permisos | patrón de `backend/tests/usuarios/permisos.test.js` |

## Cómo buscar
- Primero el mapa; luego `Grep`/`Glob` sobre la ruta exacta. Lee el archivo real antes de citarlo.
- Si el código contradice al mapa, **gana el código**: corrige el mapa en el mismo cambio.
- Si algo no está ni en el código ni en los docs, no lo inventes: pregúntalo o márcalo en
  "PENDIENTE DE CONFIRMAR" del mapa.

## Antes de empezar una fase
1. Confirma en `CLAUDE.md` qué fase toca y que la anterior está cerrada.
2. Comprueba que existe la spec aprobada o la ficha de carril (`docs/changes/`) que la cubre
   (P1). Si no existe, el siguiente paso es `/specify` o `/chore`, no programar.
3. `git status` limpio y rama correcta.
4. Lee las skills específicas de lo que vas a tocar (backend, android, firmware, hardware, pruebas).

## Mantener el mapa vivo
- Cada vez que se cree una ruta, tabla, pantalla o archivo clave del módulo, añádelo al mapa.
- Al resolver un PENDIENTE, muévelo a la sección correspondiente con la fecha y quién decidió.
- Nunca pongas valores de `.env`, claves de dispositivo ni tokens en el mapa.

## Lista de verificación antes de decir "listo"
- [ ] Leí `CLAUDE.md`, la constitución, el mapa y (si existe) `API_IOT.md`.
- [ ] Sé qué fase y qué spec/ficha cubren este trabajo.
- [ ] Cada archivo o helper que voy a citar lo abrí y existe con ese nombre.
- [ ] Lo dudoso quedó como PENDIENTE o como pregunta al usuario, no como suposición.
- [ ] El mapa refleja cualquier ruta o decisión nueva, sin secretos.
