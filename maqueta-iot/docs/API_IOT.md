# Contrato de la API IoT · v1.1.0

Fuente única del contrato y de las constantes del módulo maqueta IoT (spec
[019](../../docs/specs/019-consultorio-iot-acceso/spec.md)). Backend, app del personal (Ionic), firmware y
simulador se ajustan a este archivo; si el código y este archivo difieren, se corrigen en el mismo
commit. Base: `http://<host>:3000/api/v1/iot` (solo red local).

## Registro de cambios
| Versión | Fecha | Cambio |
|---|---|---|
| 1.0.0 | 2026-11-10 | Versión inicial (plan de la spec 019), ajustada tras `/analyze` ronda 1: folio, `X-Request-Id`, envío de eventos, forma de `cita` y `enConsulta` |
| 1.1.0 | 2026-11-10 | Spec [020](../../docs/specs/020-control-manual-sala/spec.md): modo de la sala, `luz` por asiento, `PUT /sala/modo`, `PUT /sala/dispositivos/:codigo`, órdenes `MODO` y `DISPOSITIVO`, evento `luz` y registros con usuario |

## 1. Constantes
Cada pieza las define en **un solo lugar**: backend `backend/src/modules/iot/iot.constants.js`;
firmware y simulador las reciben de `GET /dispositivo/config`; la app en `app/src/datos/constantes.js`.

| Nombre | Valor | Unidad | Quién la usa | Sale de |
|---|---|---|---|---|
| `QR_VENTANA_MIN` | 30 | min antes y después de la hora | backend | CA3 |
| `PUERTA_ABIERTA_MS` | 5000 | ms | firmware, simulador | CA4 |
| `COMANDO_VENCE_S` | 60 | s | backend | CA7 |
| `CONSULTA_COMANDOS_MS` | 2000 | ms | firmware, simulador | CA4 |
| `LATIDO_MS` | 30000 | ms | firmware, simulador | CA12 |
| `SIN_SENAL_S` | 90 | s sin latido → sin conexión | backend | CA12 |
| `ANTIRREBOTE_MS` | 500 | ms | firmware | CA8, CA9 |
| `PULSACION_ASIENTO_MS` | 2000 | ms que se mantiene el botón para alternar ocupado/libre | firmware (`config.h`) | spec 021 CA1–CA4 |
| `REFRESCO_APP_MS` | 3000 | ms | app | CA11 |
| `ENVIO_EVENTOS` | inmediato al cambiar; reintento de pendientes en cada consulta de comandos | — | firmware, simulador | CA11 |
| `CAPACIDAD_POR_DEFECTO` | asientos habilitados | — | backend | CA6 |

## 2. Autenticación
| Quién | Cabecera | Rutas |
|---|---|---|
| Personal (Administrador, Asistente) | `Authorization: Bearer <jwt>` del login existente `POST /api/v1/auth/login` | `/qr`, `/citas-hoy`, `/citas`, `/sala`, `/consultorio`; `/registros` solo Administrador |
| Paciente | `Authorization: Bearer <jwt>` | `/mis-citas/:idCita/qr` (solo sus citas) |
| Dispositivo (ESP32 o simulador) | `X-Device-Key: <clave>` (la API guarda solo su SHA-256) | `/dispositivo/*` |

Toda respuesta lleva la cabecera `X-Request-Id`. Si el cliente envía una con 8–64 caracteres de
`[A-Za-z0-9-]`, se reutiliza; si no, se genera una nueva.

## 3. Formato de respuesta (el de Dentissa)
```json
{ "success": true, "message": "Texto", "payload": { } }
{ "success": false, "status": "fail", "message": "Texto en español" }
```
Errores: 400 entrada inválida · 401 sin sesión o clave inválida · 403 rol no permitido ·
404 no existe (o no es tuyo) · 409 estado que no permite la acción · 429 demasiadas peticiones.
JSON en camelCase. Horas en `America/Mexico_City`: fecha `AAAA-MM-DD`, hora `HH:mm`,
instantes ISO 8601 con desfase (`2026-11-10T09:02:00-06:00`).

## 4. QR
- Texto: `consultorio:v1:<token>`; `<token>` = 32 bytes aleatorios en base64url (43 caracteres).
- Motivos de rechazo, en este orden de evaluación:
  `formato_invalido` · `no_existe` · `cancelada` · `ya_usado` · `otra_fecha` · `fuera_de_ventana` · `sala_llena`.
- Etapas: `programada` · `en_sala` · `en_consulta` · `atendida` · `cancelada`. Una cita
  `cancelada` nunca aparece en sala, no cuenta en la ocupación y no puede ser llamada.
- Folio: `C` + `idCita` con ceros a la izquierda hasta 3 dígitos (`C001`, `C042`, `C1234`).

### Objeto `cita` (respuestas de personal)
```json
{ "idCita": 1, "folio": "C001", "paciente": "Juan P.", "fecha": "2026-11-10", "hora": "09:00",
  "etapa": "en_consulta", "entradaSala": "2026-11-10T08:58:00-06:00", "entradaConsultorio": "2026-11-10T09:05:00-06:00",
  "salidaConsultorio": null }
```
`entradaSala`, `entradaConsultorio` y `salidaConsultorio` son `null` mientras no ocurren.

## 5. Endpoints

### Paciente
**`GET /mis-citas/:idCita/qr`** → 200
```json
{ "payload": { "qr": "consultorio:v1:Xy…", "fecha": "2026-11-10", "hora": "09:00" } }
```
404 si no existe o no es suya (mismo mensaje); 409 si está `cancelada`, `completada` o es de un día pasado.

### Personal
**`POST /qr/validar`** — cuerpo `{ "qr": "consultorio:v1:…" }` → 200 (aprobado o rechazado es resultado, no error)
```json
{ "payload": { "aprobado": false, "motivo": "fuera_de_ventana",
  "cita": { "idCita": 5, "folio": "C005", "paciente": "Sandra M.", "fecha": "2026-11-10", "hora": "11:00" } } }
```
`cita` es `null` con `formato_invalido` y `no_existe`. Un `qr` de texto con otro formato o de más de 200
caracteres responde 200 con `motivo: "formato_invalido"` y se registra; 400 solo si falta `qr` o no es texto.

**`GET /citas-hoy?etapa=en_sala`** (filtro opcional) → 200
```json
{ "payload": [ { "idCita": 1, "folio": "C001", "paciente": "Juan P.", "hora": "09:00", "etapa": "en_sala" } ] }
```

**`GET /citas/:idCita/recorrido`** → 200
```json
{ "payload": { "cita": { "idCita": 1, "folio": "C001", "paciente": "Juan P.", "fecha": "2026-11-10", "hora": "09:00", "etapa": "atendida" },
  "eventos": [ { "tipo": "escaneo", "resultado": "aprobado", "motivo": null, "en": "2026-11-10T08:58:00-06:00" },
               { "tipo": "consultorio_entrada", "en": "…" }, { "tipo": "consultorio_salida", "en": "…" } ] } }
```

**`GET /sala`** → 200
```json
{ "payload": {
  "consultorio": "C1", "capacidad": 6, "ocupacion": 2,
  "modo": "automatico",
  "asientos": [ { "codigo": "A1", "habilitado": true, "ocupado": true, "luz": true, "ventilador": { "codigo": "V1", "encendido": true } },
                { "codigo": "A2", "habilitado": true, "ocupado": false, "luz": false, "ventilador": null } ],
  "enEspera": [ { "idCita": 2, "folio": "C002", "paciente": "Luis S.", "hora": "09:30" } ],
  "enConsulta": null,
  "dispositivo": { "enLinea": true, "ultimoLatido": "…", "comandosPendientes": 0 } } }
```
`capacidad` = asientos habilitados; `ocupacion` = pacientes en etapa `en_sala`.
`modo` ∈ `automatico` · `manual` (de toda la sala). `luz` y `ventilador.encendido` son el estado real
que reporta la maqueta; en automático coinciden con `ocupado`, en manual los decide el personal.

**`PUT /sala/modo`** (020) — cuerpo `{ "modo": "manual" }` → 200 `{ "payload": <sala> }` y orden `MODO`
para la maqueta · 400 si `modo` no es válido. Pasar a manual conserva el estado de cada luz y ventilador.

**`PUT /sala/dispositivos/:codigo`** (020) — `codigo` = asiento habilitado (`A1`…`A6`, su luz) o
ventilador instalado (`V1`, `V3`); cuerpo `{ "encendido": true }` → 200 `{ "payload": <sala> }` y orden
`DISPOSITIVO` · 409 `"La sala está en automático"` · 404 si el código no existe, no está habilitado o es
una puerta · 400 si `encendido` no es booleano.
`enConsulta` es `null` o un objeto `cita` (§4). Formas de cita por endpoint: `validar` y `citas-hoy`
usan la forma corta del ejemplo; `enEspera` omite `etapa`; `recorrido`, `enConsulta`,
`llamar-siguiente` y `finalizar` usan el objeto `cita` completo.

**`POST /consultorio/llamar-siguiente`** → 200 `{ "payload": { "cita": <objeto cita> } }` con `etapa: "en_consulta"` · 409 si hay alguien en consulta o nadie en sala.

**`POST /consultorio/finalizar`** → 200 `{ "payload": { "cita": <objeto cita> } }` con `etapa: "atendida"` · 409 si no hay nadie en consulta.

### Administrador
**`GET /registros/:tipo?fecha=AAAA-MM-DD&pagina=1`**, `tipo` ∈ `entradas` · `asientos` · `ventiladores` · `consultorio` → 200
```json
{ "payload": { "pagina": 1, "total": 3, "registros": [
  { "en": "…", "folio": "C005", "paciente": "Sandra M.", "resultado": "aprobado", "motivo": null, "usuario": "Ana R." } ] } }
```
Asientos: `{ "en", "asiento", "estado": "ocupado|libre|luz_encendida|luz_apagada|modo_manual|modo_automatico", "usuario" }`
(los de luz y modo los hace el personal, 020; `asiento` es `null` en los de modo) · ventiladores:
`{ "en", "ventilador", "estado": "encendido|apagado", "usuario" }` (`usuario` `null` si lo decidió el asiento) ·
consultorio: `{ "en", "folio", "paciente", "tipo": "entrada|salida", "usuario" }`. 20 por página.

### Dispositivo
**`GET /dispositivo/config`** → 200
```json
{ "payload": { "consultorio": "C1", "ultimaSecuencia": 42, "modo": "automatico",
  "asientos": [ { "codigo": "A1", "habilitado": true, "ventilador": "V1" }, { "codigo": "A2", "habilitado": true, "ventilador": null } ],
  "constantes": { "PUERTA_ABIERTA_MS": 5000, "CONSULTA_COMANDOS_MS": 2000, "LATIDO_MS": 30000, "ANTIRREBOTE_MS": 500 } } }
```

**`GET /dispositivo/comandos`** → 200 `{ "payload": [ { "id": 12, "tipo": "ABRIR_PUERTA_1", "venceEn": "…" } ] }`
(solo pendientes y no vencidos; `tipo` ∈ `ABRIR_PUERTA_1` · `ABRIR_PUERTA_2` · `MODO` · `DISPOSITIVO`).
020: `MODO` lleva `"modo": "automatico|manual"`; `DISPOSITIVO` lleva `"codigo"` y `"encendido"`. En manual el
firmware no cambia luz ni ventilador por el asiento (sigue enviando los eventos de asiento); al volver
a automático, cada luz y ventilador vuelve a seguir a su asiento. Si arranca sin red, empieza en automático.

**`POST /dispositivo/comandos/:id/ack`** → 200 · 404 si no es suyo · 409 si ya vencido o confirmado.

**`POST /dispositivo/eventos`**
```json
{ "eventos": [ { "secuencia": 41, "tipo": "asiento", "codigo": "A1", "estado": "ocupado", "ocurridoEn": 123456 },
               { "secuencia": 42, "tipo": "ventilador", "codigo": "V1", "estado": "encendido", "ocurridoEn": 123460 } ] }
```
→ 200 `{ "payload": { "ultimaSecuencia": 42 } }`. Máximo 50 eventos por lote; los de `secuencia` ≤
la última guardada se ignoran (reintentos). Al arrancar, el dispositivo continúa desde la
`ultimaSecuencia` que le da `GET /dispositivo/config`. `ocurridoEn` = `millis()` del dispositivo (solo para ordenar).
`tipo` ∈ `asiento` · `ventilador` · `luz` (020, `codigo` = asiento, `estado` `encendido|apagado`).
400 si un código, tipo o estado no es válido (no se guarda nada del lote).

**`POST /dispositivo/latido`** — cuerpo `{}` → 200.

### Dispositivo sin red
El dispositivo guarda en memoria no volátil la última `config` y la última `secuencia`. Si arranca
sin red, usa la config guardada (o la compilada en `config.h` si nunca recibió una) y sigue
encendiendo LED y ventilador; los eventos quedan en cola y se envían al reconectar.
