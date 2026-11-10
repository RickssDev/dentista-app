---
spec: 019-consultorio-iot-acceso
status: approved   # draft | approved | blocked
constitution_version: 1.0.0
created: 2026-11-10
---

# Plan · 019 Maqueta del consultorio: acceso con QR, sala de espera y turno

## Enfoque técnico
Toda la lógica de negocio vive en un módulo nuevo `iot` de la API Express existente, con tablas
nuevas en la misma base `dentissa` y dos columnas nullable en `citas` (token QR y etapa), sin tocar
el enum `estado`. Hay tres clientes: la app del personal (Ionic 9 + React 19, empaquetada para
Android con Capacitor 8, en `maqueta-iot/app/`) consume la API con el JWT del login actual; el portal web del paciente muestra el QR; el ESP32 (o su simulador)
se autentica con `X-Device-Key`, consulta órdenes cada 2 s, reporta asientos, ventiladores y
latido, y decide LED y ventilador en local para funcionar sin red. El contrato y las constantes
están en [`maqueta-iot/docs/API_IOT.md`](../../../maqueta-iot/docs/API_IOT.md). La implementación
sigue las fases del módulo: primero la app con datos falsos, luego backend, conexión, firmware e
integración; todo en local.

## Constitution Check
| Principio | Resultado | Justificación / ajuste | Cómo se verifica |
|---|---|---|---|
| P1 Spec antes de implementar | ✅ | Spec 019 `approved` y diseño `approved` | manual: `aidd.py validate` |
| P2 Tests por feature | ✅ | Cada CA con test en Trazabilidad; tres suites JS (Jest backend, Vitest web, Vitest app) y Unity (firmware). CI corre Jest y Vitest de la web; la app y el firmware se corren en la PC antes de cada commit (excepción aceptada por el usuario el 2026-11-10, /analyze A22) | test: suites en verde por tarea |
| P3 Dependencias nuevas con ADR | ✅ | Web y firmware en ADR 0007; la app Ionic en ADR 0008 (sustituye la parte Android de 0007) | test: `cadena-suministro.test.js` exige que las dependencias de producción de `frontend/` y `maqueta-iot/app` sean las registradas, con lockfile y herramientas de prueba solo de desarrollo (T050) |
| P4 Arquitectura con ADR | ✅ | Clientes nuevos (app y dispositivo) y autenticación por clave en ADR 0006 | manual: `/review` |
| P5 Producción solo con aprobación | ➖ | Alcance solo local; no hay `/release` a producción | — |
| P6 Rollback documentado | ✅ | Ver Rollout: respaldo local previo y reversión de commits | manual: respaldo hecho antes de migrar (tarea de migración) |
| P7 Migraciones compatibles | ✅ | Solo expand (tablas nuevas, columnas nullable), archivos versionados (ADR 0005) | test: `backend/scripts/probar-migraciones.sh` aplica `schema.sql` + migraciones dos veces sobre una base vacía del contenedor y termina sin error |
| P8 Autorización en el servidor | ✅ | `verifyToken`+`authorizeRoles` o `verificarDispositivo` en cada ruta | test: `iot.permisos.test.js` (401/403 por ruta y rol) |
| P9 Entrada validada y SQL con `?` | ✅ | Lista blanca por endpoint; SQL solo en `iot.repository.js` | test: `iot.entrada.test.js`; lint: búsqueda de SQL interpolado en `/review` |
| P10 Secretos fuera del repo | ✅ | `.gitignore` del módulo; clave del dispositivo solo como hash | test: `git check-ignore` en la tarea de estructura; gitleaks en CI |
| P11 Sin vulnerabilidades críticas o altas | ✅ | Línea base 2026-11-10: 0 altas/críticas en backend y frontend; `qrcode.react` sin dependencias; la app Ionic se audita al instalarla (T069) | test: `npm audit --audit-level=high` en backend, frontend y `maqueta-iot/app` en `/review` |
| P12 Modelo de amenazas | ✅ | Sección "Modelo de amenazas" | test: uno por `TM#` |
| P13 Auditoría de datos sensibles | ❌ aceptado: los registros del módulo (solo anexado) son su auditoría; ni los accesos denegados ni las lecturas de datos de pacientes o de los registros del módulo se auditan hasta la auditoría general — aprobado por el usuario el 2026-11-09 y ampliado el 2026-11-10 (/analyze A7) | CA24 cubre escaneos, llamadas y finalizaciones | test: `iot.auditoria.test.js` |
| P14 Correlación por petición | ✅ | Middleware `requestId` montado solo en el router `/iot` (el resto de la API sigue como hoy) | test: `iot.request-id.test.js` (cabecera presente y reutilizada si viene válida) |
| P15 Logs sin datos sensibles | ✅ | Ningún log con token QR, `X-Device-Key` ni JWT, ni en el backend ni en la app (el cliente HTTP de la app no escribe en consola cuerpos ni cabeceras) | test: `iot.logs.test.js` espía `console.*`; `api.logs.test.js` (Vitest) espía `console.*` del cliente |
| P16 Accesibilidad WCAG 2.1 AA | ✅ | Pares de color ≥ 4.5:1 (design.md); objetivos táctiles ≥ 48 px; estados con texto + icono | test: `tokens.test.js` calcula los contrastes de `tokens.css`; `reglas.test.js` exige la regla de 48 px en `tema.css` y que los controles de `src/` no la anulen; `ModalQrCita.test.jsx` foco inicial y Escape; manual: navegador a 390 px y emulador con TalkBack |
| P17 Sin lógica de negocio en vistas | ✅ | Reglas en `iot.service.js`; la app presenta el orden, los conteos por etapa y la disponibilidad que da la API sin recalcular reglas; las reglas del repositorio falso son solo datos de demostración; el firmware solo decide LED/ventilador (regla física local, CA8) | test: `Inicio.test.jsx`, `CitasHoy.test.jsx` y `Consultorio.test.jsx` dan datos con la regla "rota" y esperan verlos tal cual |
| P18 Metadatos por ruta indexable | ➖ | No se crean rutas públicas; el modal vive en `/paciente/citaspaciente` | — |
| P19 Noindex fuera de lo público | ➖ | Sin rutas nuevas | — |
| P20 Solo sistema de diseño | ✅ | Web: clases existentes y color del QR leído del token `--color-text` (`--ink` en el CSS); app: `tokens.css` con los valores de `system.md` y variables de Ionic conectadas a ellos | test: `ModalQrCita.test.jsx` (sin literales de color); `tokens.test.js` (mismos valores que `system.md`); `reglas.test.js` (ningún color ni tamaño literal fuera de `tokens.css`/`tema.css`) |

## Cambios por módulo
| Módulo | Cambio | Riesgo |
|---|---|---|
| `backend/db/migrations/` (nuevo) | `001_iot_tablas.sql`, `002_iot_citas_columnas.sql`, `003_iot_semilla.sql`; excepción `!db/migrations/*.sql` en `backend/.gitignore`; `schema.sql` regenerado | medio: primera migración del proyecto |
| `backend/src/modules/iot/` (nuevo) | `iot.routes.js`, `iot.controller.js`, `iot.service.js`, `iot.repository.js`, `iot.constants.js`, `iot.validacion.js` (listas blancas), `iot.hora.js` (hora de México) | medio |
| `backend/src/middlewares/` | `verificarDispositivo.js`, `requestId.js` (nuevos); limitadores nuevos en `rateLimiters.js` | medio: seguridad |
| `backend/src/routes/index.js` | `router.use('/iot', iotRoutes)` | bajo (ruta de contrato) |
| `backend/scripts/crear-dispositivo.js` (nuevo) | Genera la clave, imprime una vez, guarda el hash | bajo |
| `backend/scripts/probar-migraciones.sh` (nuevo) | Aplica `schema.sql` + migraciones dos veces sobre una base vacía temporal del contenedor | bajo |
| `backend/src/modules/citas/citas.repository.js` | `getCitasPorPeriodo` con columnas explícitas (sin `qr_token` ni `etapa_iot`) | bajo: respuesta existente sin cambios visibles |
| `backend/tests/historial/` (nuevo) | Test de que finalizar-cita completa una cita atendida en la maqueta (CA16) | — |
| `backend/tests/iot/` (nuevo) | Tests de servicio, permisos, entrada, auditoría, logs, request-id | — |
| `backend/docker-compose.iot.yml` (nuevo) | Servicio `simulador` | bajo |
| `frontend/src/services/iotService.js` (nuevo) | `obtenerQrCita(idCita)` con `api()` | bajo |
| `frontend/src/components/ModalQrCita.jsx` (nuevo) | Modal con `ModalFormulario` + `QRCodeSVG` | bajo |
| `frontend/src/pages/paciente/CitasPaciente.jsx` | Botón "Ver QR" en citas pendientes de hoy o futuras | bajo: pantalla existente |
| `frontend/package.json` | `qrcode.react` | bajo |
| `maqueta-iot/app/` (nuevo; sustituye a `maqueta-iot/android/`, retirada) | App Ionic React: tokens y tema, sesión, cliente HTTP, repositorio falso y real, menú lateral, 10 pantallas; `android/` generado por Capacitor | medio: proyecto nuevo |
| `maqueta-iot/simulador/` | `simulador.mjs` sin dependencias, `.env.example` | bajo |
| `maqueta-iot/firmware/` | Proyecto PlatformIO, `lib/logica` con pruebas nativas, `config.h` con los pines de la skill de cableado | medio: sin hardware hasta la integración |
| `docs/design/system.md` | Regla de la app móvil e inventario (primera tarea) | bajo |

## Contratos y datos

### Endpoints
Completos, con ejemplos, en `maqueta-iot/docs/API_IOT.md` v1.0.0. Resumen:

| Método y ruta (`/api/v1/iot`) | Acceso | Respuesta principal | Errores |
|---|---|---|---|
| `GET /mis-citas/:idCita/qr` | Paciente dueño | `qr`, `fecha`, `hora` | 404, 409 |
| `POST /qr/validar` | Admin, Asistente | `aprobado`, `motivo`, `cita` | 400, 429 |
| `GET /citas-hoy` | Admin, Asistente | lista con etapa | 400 |
| `GET /citas/:idCita/recorrido` | Admin, Asistente | cita + eventos | 404 |
| `GET /sala` | Admin, Asistente | asientos, espera, consulta, dispositivo | — |
| `POST /consultorio/llamar-siguiente` | Admin, Asistente | cita | 409 |
| `POST /consultorio/finalizar` | Admin, Asistente | cita | 409 |
| `GET /registros/:tipo` | Administrador | página de registros | 400, 403 |
| `GET /dispositivo/config` · `GET /dispositivo/comandos` · `POST /dispositivo/comandos/:id/ack` · `POST /dispositivo/eventos` · `POST /dispositivo/latido` | Dispositivo | ver contrato | 400, 401, 404, 409, 429 |

### Modelo de datos (migraciones expand)
```sql
-- 001_iot_tablas.sql (CREATE TABLE IF NOT EXISTS, InnoDB, utf8mb4_general_ci)
consultorio(id_consultorio PK, codigo VARCHAR(5) UNIQUE, nombre VARCHAR(50))
asiento(id_asiento PK, id_consultorio FK, codigo VARCHAR(5) UNIQUE, habilitado TINYINT(1) DEFAULT 1,
        ocupado TINYINT(1) DEFAULT 0, actualizado_en DATETIME NULL)
ventilador(id_ventilador PK, codigo VARCHAR(5) UNIQUE, id_asiento FK NULL UNIQUE,
           encendido TINYINT(1) DEFAULT 0, actualizado_en DATETIME NULL)
dispositivo(id_dispositivo PK, nombre VARCHAR(50), clave_hash CHAR(64) UNIQUE, id_consultorio FK,
            activo TINYINT(1) DEFAULT 1, ultimo_latido DATETIME NULL, ultima_secuencia INT DEFAULT 0)
comando_iot(id_comando PK, id_dispositivo FK, tipo ENUM('ABRIR_PUERTA_1','ABRIR_PUERTA_2'),
            id_cita FK NULL, creado_en DATETIME, vence_en DATETIME, ejecutado_en DATETIME NULL)
registro_entrada(id_registro_entrada PK, id_cita FK NULL, id_usuario FK, resultado ENUM('aprobado','rechazado'),
                 motivo ENUM(<7 motivos>) NULL, fecha_hora DATETIME)
registro_asiento(id_registro_asiento PK, id_asiento FK, estado ENUM('ocupado','libre'), fecha_hora DATETIME)
registro_ventilador(id_registro_ventilador PK, id_ventilador FK, estado ENUM('encendido','apagado'), fecha_hora DATETIME)
registro_consultorio(id_registro_consultorio PK, id_consultorio FK, id_cita FK, id_usuario FK,
                     tipo ENUM('entrada','salida'), fecha_hora DATETIME)
-- 002_iot_citas_columnas.sql (comprueba INFORMATION_SCHEMA antes de cada ALTER)
citas + qr_token CHAR(43) NULL UNIQUE, + etapa_iot ENUM('en_sala','en_consulta','atendida') NULL
-- 003_iot_semilla.sql: C1; A1–A6 (habilitados según los botones montados); V1–V6 con V1→A1 y V3→A3
```
- Llaves foráneas sin `ON DELETE` (RESTRICT): un registro nunca se pierde. Un usuario con
  registros se desactiva con la lógica actual de `user.service.deleteUsuario` (error 1451) y la web
  no borra citas (solo las cancela).
- Folio: `'C'` + `id_cita` con ceros a la izquierda hasta 3 dígitos (`C001`, `C042`, `C1234`);
  se calcula en el servicio, no se guarda.
- Semilla: A1–A6 habilitados por defecto; los asientos sin botón se deshabilitan con un `UPDATE`
  documentado en la migración.
- Una cita `cancelada` se excluye de la sala, de la ocupación y del turno aunque tenga
  `etapa_iot='en_sala'` (CA27).
- Índices: `registro_*` por `fecha_hora`; `comando_iot` por `(id_dispositivo, ejecutado_en, vence_en)`.
- Etapa calculada: `cancelada` si `citas.estado='cancelada'`; si no, `etapa_iot` o `programada`.
- Todas las fechas se escriben desde el servicio con la hora de `America/Mexico_City`
  (`iot.hora.js`), no con `NOW()` del contenedor (que está en UTC).
- Los registros no tienen rutas de edición ni borrado (solo anexado).

### Pantallas (app Ionic) y web
Las de `design.md`. Estados por pantalla: cargando, vacío, error con reintento, éxito. Menú
lateral por rol:

| Pantalla / elemento | Administrador | Asistente |
|---|---|---|
| Menú: Inicio, Citas de hoy, Escanear QR, Sala, Consultorio, Estado de la maqueta | sí | sí |
| Menú: Registros | sí | no (ni por navegación directa) |
| Inicio: tarjeta o texto que mencione registros | sí | no |
| Saludo | "Hola, <nombre> · Administrador" | "Hola, <nombre> · Asistente" |

- **Datos en el dispositivo:** JWT, nombre y rol con `@capacitor/preferences` (SharedPreferences de la
  app en Android, `localStorage` en el navegador; se borra al cerrar sesión o con un 401). Nada más
  se guarda. `allowBackup="false"` en el manifiesto.
- **Permisos del dispositivo:** `INTERNET`; `CAMERA` lo pide el plugin de ML Kit al escanear, con explicación previa "Para leer el código QR de la cita". HTTP en claro solo en el build debug (red local), con las peticiones nativas de `CapacitorHttp` (sin CORS ni contenido mixto en el WebView).
- **Compatibilidad con versiones instaladas:** no aplica (app de maqueta, una sola instalación).
- **Contrato compartido:** `API_IOT.md`; los convertidores de la app (`src/datos/contrato.js`) y el simulador se escriben a mano contra él; un cambio de versión mayor obliga a tocar las tres piezas.
- **Modos de prueba:** el repositorio y el login falsos existen solo en desarrollo (`import.meta.env.DEV`); el build de producción usa siempre la API (TM19). "Pegar código" es un respaldo permitido también en producción cuando falta el permiso de cámara o el módulo de Google, y en el navegador: su texto pasa por la misma validación del servidor (CA21).
- **Navegador en desarrollo:** `npm run dev` en `maqueta-iot/app` (puerto 8100); para usar la API local desde el navegador hay que añadir `http://localhost:8100` a `FRONTEND_URL` del `.env` local del backend (no se sube).

## Estrategia de pruebas
| Pieza | Nivel | Herramienta | Qué cubre |
|---|---|---|---|
| Backend | unidad de servicio | Jest, repository simulado con `jest.mock` | reglas del QR (cada motivo, orden), turno, finalizar, sala, etapa, eventos y comandos |
| Backend | rutas | Jest + Supertest sobre `createApp()` | permisos por rol y dispositivo, entrada inválida, 404 sin revelar, 429, `X-Request-Id`, formato de respuesta |
| Backend | concurrencia | Jest con repository simulado que bloquea por cita | dos validaciones simultáneas → una aprobada (CA20) |
| Web | componente | Vitest + Testing Library | modal del QR, botón solo en citas válidas, errores |
| App Ionic | unidad y componente | Vitest + Testing Library (jsdom), repositorio falso | lógica (convertidores, QR, formato, motivos, sondeo) y pantallas consultadas **por texto**: en jsdom los componentes de Ionic no exponen roles (prueba de concepto 2026-11-10) |
| Firmware | unidad nativa | PlatformIO `native` + Unity | antirrebote, asiento → LED/ventilador, cola de eventos, comandos vencidos o repetidos |
| Simulador | integración | script contra la API local | puerta, eventos, latido (fase 3) |
| Punta a punta | manual | guion de `pruebas-e-integracion-docker` | fases 3, 4, 7 |

Antes de cada tarea: `npm test`, lint de backend y frontend (sin errores nuevos sobre los 5 y 10
previos), `npm test` en `maqueta-iot/app` y `pio test -e native` según lo tocado.

## Modelo de amenazas
| ID | Amenaza (STRIDE) | Categoría OWASP | Componente | Control | Test |
|---|---|---|---|---|---|
| TM1 | Spoofing: un aparato se hace pasar por la maqueta | A07:2025 · API2:2023 | `/dispositivo/*` | `X-Device-Key` de 256 bits, guardada como SHA-256, comparación en tiempo constante, dispositivo activo | `iot.permisos.test.js`: clave ausente o inválida → 401 y sin cambios (CA23) |
| TM2 | Spoofing/Elevation: un Paciente o alguien sin sesión usa acciones del personal | A01:2025 · API5:2023 | rutas de personal | `verifyToken` + `authorizeRoles('Administrador','Asistente')`; la app rechaza rol Paciente | `iot.permisos.test.js` (401/403); `Login.test.jsx` (CA22) |
| TM3 | Elevation: un Asistente lee registros históricos | A01:2025 | `/registros/:tipo` | `authorizeRoles('Administrador')`; menú sin la opción | `iot.permisos.test.js`; `MenuLateral.test.jsx` (CA22) |
| TM4 | Information disclosure: un paciente pide el QR de otra cita | A01:2025 · API1:2023 | `/mis-citas/:idCita/qr` | propiedad verificada; 404 idéntico para ajena e inexistente | `iot.qr.test.js` mensajes iguales (CA19) |
| TM5 | Tampering/replay: el mismo QR usado dos veces o a la vez | A04:2025 | `/qr/validar` | transacción con `SELECT … FOR UPDATE` sobre la cita y comprobación de entrada aprobada previa | `iot.concurrencia.test.js` (CA20) |
| TM6 | Tampering: QR inventado o alterado | A04:2025 | `/qr/validar` | la app envía a validar todo código leído; la API exige formato exacto, token de 256 bits aleatorio y búsqueda exacta; todo intento (incluido `formato_invalido`) se registra | `iot.qr.test.js` (CA21) |
| TM7 | Information disclosure: la app recibe más datos de los necesarios | A01:2025 · API3:2023 · MASVS-PRIVACY | respuestas `/iot` | mapeo a DTO con nombre + inicial, folio, hora; sin motivo, servicio ni teléfono | `iot.citas.test.js` comprueba las llaves exactas (CA18) |
| TM8 | DoS / fuerza bruta de QR o de claves | A04:2025 · API4:2023 | `/qr/validar`, `/dispositivo/*` | limitadores por IP (`limitadorQr`, `limitadorDispositivo`); lotes de máx. 50 eventos | `iot.limites.test.js` → 429 |
| TM9 | Repudiation: alguien niega haber dejado pasar o finalizado | A09:2025 | registros | registro con `id_usuario` y hora; sin rutas de edición/borrado | `iot.auditoria.test.js` (CA24) |
| TM10 | Information disclosure en logs | A09:2025 · MASVS-STORAGE | backend, app, firmware | no registrar token, clave ni JWT; el cliente HTTP de la app no escribe en consola | `iot.logs.test.js`; `api.logs.test.js`; verificación manual del monitor serie en T095 |
| TM11 | Tampering: eventos falsos o malformados del dispositivo | A04:2025 · API8:2023 | `/dispositivo/eventos` | lista blanca de tipos, códigos y estados; lote atómico; secuencias repetidas ignoradas | `iot.entrada.test.js` |
| TM12 | Tampering: una orden vieja abre la puerta tarde | A04:2025 | comandos | `vence_en`; solo se entregan pendientes y vigentes; `ack` de vencido → 409 | `iot.dispositivo.test.js` (CA7); `test_logica` del firmware |
| TM13 | Information disclosure: sesión en claro en la red local | A02:2025 · MASVS-NETWORK · MASVS-STORAGE | app ↔ API | HTTP en claro solo en el build debug (manifiesto y `network_security_config` de `android/app/src/debug`) y solo en la LAN (alcance local aceptado en la spec); JWT en el almacén privado, borrado al salir; sin respaldo en la nube | `seguridadRed.test.js` (el manifiesto principal no permite HTTP en claro ni respaldo) |
| TM14 | Spoofing: `X-Device-Key` capturada en la LAN (viaja en claro) | A02:2025 · API2:2023 | ESP32 ↔ API | riesgo aceptado por el alcance local (ADR 0006); mitigación: clave por dispositivo, revocable con `activo=0` | `iot.dispositivo-auth.test.js` "dispositivo inactivo → 401" |
| TM15 | Tampering: `X-Request-Id` del cliente para inyectar en logs | A03:2025 | `requestId` | solo se acepta `[A-Za-z0-9-]` de 8 a 64 caracteres; si no, se genera uno nuevo | `iot.request-id.test.js` "id inválido o largo se reemplaza" |
| TM16 | Information disclosure: `qr_token` en claro en la base y en respuestas existentes | A01:2025 | `citas` | token de un solo uso; ninguna respuesta existente lo incluye (`getCitasPorPeriodo` con columnas explícitas) | `citas-periodo.test.js` "respuesta sin `qrToken` ni `qr_token`" |
| TM17 | Tampering / Information disclosure: contenido inyectado en el WebView lee el JWT | A03:2025 · MASVS-PLATFORM | app (WebView) | política de contenido en `index.html`: `default-src 'self'`, `script-src 'self'`, `style-src 'self' 'unsafe-inline'` (Ionic inyecta estilos), `img-src 'self' data:`, `connect-src` con el origen de `VITE_API_URL` (lo escribe Vite al construir); sin `dangerouslySetInnerHTML` ni HTML de la API | `reglas.test.js` "index.html tiene CSP y ningún componente usa dangerouslySetInnerHTML"; verificación manual de que no hay violaciones de CSP en la consola (T028) |
| TM18 | Information disclosure en logs nativos (puente de Capacitor, WebView) | A09:2025 · MASVS-STORAGE | app (Android) | `loggingBehavior: "debug"` en `capacitor.config.json` (sin logs en release) y el cliente no escribe en consola | `seguridadRed.test.js` lee `capacitor.config.json` |
| TM19 | Elevation: el build de producción conserva el login o los datos falsos | A05:2025 · MASVS-CODE | app | repositorio y login falsos solo con `import.meta.env.DEV`; "pegar código" es respaldo permitido y validado por el servidor | `contenedor.test.js` "producción usa la API y no el login falso" |

## Trazabilidad
| Criterio de aceptación | Cambio(s) | Test(s) |
|---|---|---|
| CA1: QR de cita pendiente de hoy o futura | `iot` (mis-citas/qr), `ModalQrCita`, `CitasPaciente` | `iot.qr.test.js` "genera el QR de una cita propia"; `ModalQrCita.test.jsx` "muestra el QR y la instrucción"; verificación manual: K1 a 390 px en el navegador |
| CA2: sin QR en cancelada o completada | `iot`, `CitasPaciente` | `iot.qr.test.js` 409; `CitasPaciente.test.jsx` "sin botón Ver QR" |
| CA3: escaneo aprobado | `iot` (qr/validar), app Escanear/Resultado | `iot.qr.test.js` "aprueba dentro de la ventana"; `TarjetaResultado.test.jsx`; verificación manual: K2 en emulador |
| CA4: puerta 1 en ≤ 5 s, abierta 5 s | `iot` (comando), firmware, simulador | `iot.dispositivo.test.js` "crea ABRIR_PUERTA_1 con vencimiento"; `test_logica` "puerta se cierra tras PUERTA_ABIERTA_MS"; verificación manual: cronómetro en la integración (fase 7) |
| CA5: rechazo con mensaje por motivo | `iot`, app Resultado | `iot.qr.test.js` un caso por motivo; `textos.test.js` (7 textos e iconos) |
| CA6: sala llena | `iot` | `iot.qr.test.js` "rechaza con 6 en sala"; "capacidad = habilitados" |
| CA7: orden vencida no se ejecuta | `iot`, firmware | `iot.dispositivo.test.js` "no entrega vencidos"; `test_logica` "descarta vencido" |
| CA8: luz y ventilador al sentarse, sin red | firmware | `test_logica` "ocupado enciende LED y ventilador asignado"; verificación manual: en mesa sin WiFi (fase 5) |
| CA9: antirrebote 500 ms | firmware | `test_logica` "toque < ANTIRREBOTE_MS no cambia estado" |
| CA10: asiento sin ventilador; relación configurable | `iot` (config), firmware | `iot.dispositivo.test.js` "config refleja la relación de la BD"; `test_logica` "sin ventilador solo LED" |
| CA11: sala refleja cambios en ≤ 5 s con texto e icono | `iot` (sala, eventos), app Sala | `iot.dispositivo.test.js` "eventos actualizan sala"; `Sala.test.jsx` "refresca cada REFRESCO_APP_MS"; verificación manual: cronómetro en fase 4 |
| CA12: sin conexión a los 90 s | `iot` (sala), app | `iot.consultorio.test.js` "enLinea=false tras SIN_SENAL_S"; `Sala.test.jsx` "muestra aviso con hora" |
| CA13: llamar siguiente | `iot`, app Consultorio | `iot.consultorio.test.js` "elige hora más temprana; empate por entrada"; `Consultorio.test.jsx` |
| CA14: llamar no disponible | `iot`, app | `iot.consultorio.test.js` 409 ×2; `Consultorio.test.jsx` "botón deshabilitado con motivo" |
| CA15: finalizar | `iot`, app | `iot.consultorio.test.js` "registra salida y etapa atendida, estado sigue pendiente"; `Consultorio.test.jsx` "pide confirmación y avisa expediente" |
| CA16: cita se completa con el expediente | sin cambios en `historial` | `backend/tests/historial/finalizar-cita.test.js` "completa una cita con etapa_iot atendida"; `iot.consultorio.test.js` "finalizar no cambia citas.estado" |
| CA27: cancelada en sala sale de la sala | `iot` | `iot.consultorio.test.js` "cancelada en sala no cuenta ni se llama" |
| CA17: registros históricos | `iot` (registros), app Registros | `iot.registros.test.js` por tipo y fecha; `Registros.test.jsx` |
| CA18: solo nombre + inicial, folio y hora | `iot` (DTO), app | `iot.citas.test.js` llaves exactas; `util.test.js` |
| CA19 (abuso): QR de cita ajena | `iot` | `iot.qr.test.js` 404 igual a inexistente; `iot.permisos.test.js` |
| CA20 (abuso): escaneos simultáneos | `iot` | `iot.concurrencia.test.js` |
| CA21 (abuso): QR inventado registrado | `iot` | `iot.qr.test.js` + `iot.auditoria.test.js` |
| CA22 (abuso): Paciente/sin sesión/Asistente en registros | `iot`, app | `iot.permisos.test.js`; `Login.test.jsx`; `MenuLateral.test.jsx` |
| CA23 (abuso): aparato no registrado | `verificarDispositivo` | `iot.permisos.test.js` "401 y sin cambios" |
| CA24: auditoría de escaneos, llamadas y finalizaciones | `iot` | `iot.auditoria.test.js`; "no existen rutas PUT/PATCH/DELETE de registros" |
| CA25: citas de hoy con etapa y filtro | `iot` (citas-hoy), app Citas | `iot.citas.test.js` orden y filtro; `CitasHoy.test.jsx` (vacío "No hay citas para hoy") |
| CA26: recorrido de la cita | `iot` (recorrido), app Detalle | `iot.citas.test.js`; `DetalleCita.test.jsx` ("Sin movimientos todavía") |
| TM1: dispositivo suplantado | `verificarDispositivo` | `iot.permisos.test.js` "clave inválida → 401 sin cambios" |
| TM2: Paciente o sin sesión en rutas de personal | `iot.routes.js`, app Login | `iot.permisos.test.js`; `Login.test.jsx` |
| TM3: Asistente en registros | `iot.routes.js`, menú | `iot.permisos.test.js`; `MenuLateral.test.jsx` |
| TM4: QR de cita ajena | `iot.service` | `iot.qr.test.js` "404 igual para ajena e inexistente" |
| TM5: QR reutilizado o simultáneo | `iot.service` (transacción) | `iot.concurrencia.test.js` |
| TM6: QR inventado | app Escáner, `iot.validacion`, `iot.service` | `Escaner.test.jsx` "formato inválido se envía a validar"; `iot.qr.test.js` "formato_invalido / no_existe registrados" |
| TM7: datos de más en respuestas | DTOs de `iot.service` | `iot.citas.test.js` "llaves exactas" |
| TM8: fuerza bruta / DoS | `rateLimiters.js` | `iot.limites.test.js` → 429 |
| TM9: repudio | registros de solo anexado | `iot.auditoria.test.js` |
| TM10: secretos en logs | backend, app, firmware | `iot.logs.test.js`; `api.logs.test.js`; verificación manual: monitor serie en T095 |
| TM11: eventos malformados | `iot.validacion` | `iot.entrada.test.js` "lote inválido no guarda nada" |
| TM12: orden vencida | `iot.service`, firmware | `iot.dispositivo.test.js` "ack vencido → 409"; `test_logica` "descarta vencido" |
| TM13: sesión en claro | app (`android/app/src/debug`) | `seguridadRed.test.js` "release sin HTTP en claro" |
| TM14: clave en claro en la LAN | `verificarDispositivo` | `iot.dispositivo-auth.test.js` "inactivo → 401" |
| TM15: `X-Request-Id` malicioso | `requestId` | `iot.request-id.test.js` |
| TM16: `qr_token` expuesto | `citas.repository` | `citas-periodo.test.js` |
| TM17: contenido inyectado en el WebView | `app/index.html` | `reglas.test.js` |
| TM18: logs nativos | `capacitor.config.json` | `seguridadRed.test.js` |
| TM19: login o datos falsos en producción | `contenedor.js` | `contenedor.test.js` |
| RNF: contraste ≥ 4.5:1 y 48 px táctiles | app tema | `tokens.test.js`; `reglas.test.js`; verificación manual: navegador a 390 px y emulador |
| RNF: solo tokens del sistema | app, web | `tokens.test.js`; `reglas.test.js`; `ModalQrCita.test.jsx` |
| RNF: logs sin QR, claves ni sesiones | backend | `iot.logs.test.js` |
| RNF: funciona en red local | todo | verificación manual: guion de la fase 7 con celular y ESP32 en la misma red |

## Observabilidad
- Logs nuevos (backend, `console` como el resto del proyecto, con `requestId`): `iot.qr.validado`
  (info: resultado, motivo, idCita), `iot.dispositivo.rechazado` (warn: IP, sin la clave),
  `iot.comando.vencido` (info: id, tipo), `iot.eventos.lote_invalido` (warn: motivo). Nunca token,
  clave, JWT ni nombre del paciente.
- Eventos de auditoría (tablas de solo anexado del módulo): entrada (CA21, CA24) en
  `iot.service.validarQr`; entrada/salida de consultorio (CA24) en `llamarSiguiente` y
  `finalizar`; asientos y ventiladores en `registrarEventos`. Test: `iot.auditoria.test.js`.
- Métricas y alertas: no aplica (maqueta local); el estado del dispositivo se ve en la app.
- Verificación tras el despliegue local: `GET /api/v1/iot/sala` con el simulador encendido muestra
  `enLinea: true` y los asientos cambian al ejecutar `sentar A1`.

## Descubribilidad
No aplica: la spec no crea ni cambia rutas públicas; el modal del QR vive en una ruta privada del portal.

## Rollout
- Feature flag: no aplica; el módulo solo existe en la rama y en el entorno local, y no cambia los
  flujos existentes (las columnas nuevas son nullable y la web no las lee salvo el QR).
- Orden: respaldo de la base local → migraciones 001–003 → backend → web → app → simulador →
  firmware.
- Compatibilidad: el código actual funciona con el esquema nuevo (solo expand).
- Rollback: revertir los commits de la spec; restaurar el respaldo local tomado antes de migrar (no
  hay SQL de reversión, ADR 0005). En producción no se despliega.
- Métricas a vigilar: no aplica (local).

## Decisiones (→ ADR si son arquitectónicas)
- **Clientes nuevos de la API y autenticación por clave de dispositivo** (app del personal, ESP32 por
  sondeo HTTP cada 2 s; el ESP32 nunca toca MySQL) → [ADR 0006](../../adr/0006-modulo-iot-clientes-y-dispositivo.md).
  Alternativas: MQTT (broker nuevo), WebSocket (conexión persistente frágil en el ESP32).
- **Dependencias nuevas** con verificación de agent-security §2: web y firmware →
  [ADR 0007](../../adr/0007-dependencias-maqueta-iot.md); app Ionic →
  [ADR 0008](../../adr/0008-app-maqueta-ionic-react.md), que sustituye la parte Android de 0007.
- **App en Ionic + React en lugar de Kotlin** (decisión del usuario, 2026-11-10): mismo React y
  tokens CSS que la web; Capacitor genera el proyecto Android. Ionic 9 exige `react-router` 6 (la
  web usa 7): la app es un paquete aparte y no comparte dependencias con `frontend/`.
- **Peticiones nativas con `CapacitorHttp`** en Android: evita CORS y contenido mixto del WebView
  (origen `https://localhost`) contra la API en HTTP local.
- **QR con `@capacitor-mlkit/barcode-scanning`** con **vista de cámara propia** (`startScan()`: la cámara detrás del WebView y la interfaz de la app encima; ML Kit empaquetado, sin el módulo de Google Play; permiso CAMERA, decisión del usuario 2026-11-10) en Android e iOS;
  si falta el permiso o el módulo de Google, y en el navegador, campo "pegar código" (decisión del usuario, 2026-11-10).
- **Pruebas por texto, no por rol**: en jsdom los componentes de Ionic no exponen roles ni nombres
  accesibles (prueba de concepto del 2026-11-10); la accesibilidad se comprueba a mano.
- **Etapa en `citas.etapa_iot`** en lugar de calcularla de los registros: lectura simple para la
  sala y la lista; alternativa descartada por consultas más complejas.
- **Validación del QR en transacción con `FOR UPDATE`** sobre la fila de la cita (CA20).
- **Rechazo del QR como 200 con `aprobado:false`**: es un resultado de negocio que la app muestra;
  los 4xx quedan para errores reales.
- **`X-Request-Id` solo en `/iot`**: cumple P14 en código nuevo sin cambiar el resto de la API.
- **Hora de negocio escrita por la aplicación** (`iot.hora.js`): el contenedor de MySQL está en UTC.
- **Color del QR en la web** tomado del token `--color-text` (`--ink` en el CSS) con `getComputedStyle` (un atributo SVG no
  acepta `var()`), con fondo `--color-bg`.
- **Firmware sin red al arrancar** (/analyze A4): guarda la última config recibida y la última
  secuencia en memoria no volátil (`Preferences` del core de Arduino, sin dependencia nueva); si
  nunca recibió config, usa la de `config.h` (A1→V1, A3→V3, todos habilitados). Así CA8 se
  cumple sin red.
- **Envío de eventos** (/analyze A18): el ESP32 envía cada cambio de asiento o ventilador de
  inmediato y reintenta los pendientes en cada consulta de comandos.
- **Llamadas y finalizaciones rechazadas (409)** no se registran (/analyze A20; spec, Decisiones).
- **Prueba de concepto de la app Ionic** (2026-11-10): ver ADR 0008; las versiones finales salen
  de ahí. La app Kotlin (fase 2 anterior) se retiró: queda en el historial de git y en
  `history/plan.v1.md`.

## Impacto en arquitectura
- `docs/architecture.md`: añadir el módulo `iot` a la tabla de módulos, los clientes "App Ionic
  del personal (Android con Capacitor)" y "Dispositivo ESP32 / simulador" al diagrama, y la autenticación por
  `X-Device-Key` (tarea T090).
- `docs/security.md`: nueva superficie (`/iot/dispositivo/*`, `/iot/*` de personal) y datos de
  `registro_*` (confidencial).
- `docs/deployment.md`: la sección de migraciones pasa a citar el ADR 0005 y la primera migración.

## Riesgos y mitigaciones
- **Sin hardware hasta la fase 5:** el simulador implementa el mismo contrato; el firmware se
  prueba en `native`.
- **Hora del contenedor en UTC:** `iot.hora.js` y tests con fecha fija.
- **Primera migración del proyecto:** respaldo previo y prueba sobre base vacía.
- **Red local (firewall, 2.4 GHz, IP cambiante):** pasos en la skill de pruebas; la IP vive en
  `app/.env` (`VITE_API_URL`) y `secrets.h`.
- **Spec grande (27 criterios):** las tareas siguen las fases y cada una cierra con sus pruebas.
- **Sesión en claro en la LAN (TM13):** aceptado por el alcance local; no apto para producción
  sin HTTPS.
