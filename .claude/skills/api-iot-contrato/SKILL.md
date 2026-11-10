---
name: api-iot-contrato
description: Contrato de la API /api/v1/iot/* entre backend Express, app Android, ESP32 y simulador, y la tabla única de constantes del módulo. Úsala al crear, cambiar o consumir cualquier endpoint IoT, al escribir DTOs de Android o JSON del firmware, al tocar tiempos o límites (ventana del QR, puerta abierta, vencimiento de comandos, intervalos, antirrebote), o cuando dos piezas no se entienden entre sí. Úsala aunque solo se pida "conectar" algo.
---

# Contrato de la API IoT y constantes

**Fuente única:** `maqueta-iot/docs/API_IOT.md`. Backend, Android, firmware y simulador se
ajustan a ese archivo; si el código y el archivo difieren, se corrige uno de los dos en el
mismo commit. Ninguna skill ni comentario repite valores: los referencia por nombre.

## Estructura obligatoria de API_IOT.md (se crea en la fase 1)
1. **Versión** del contrato (`1.0.0`) y registro de cambios.
2. **Constantes** — tabla `nombre | valor | unidad | quién la usa`, con al menos:
   `QR_VENTANA_MIN`, `PUERTA_ABIERTA_MS`, `COMANDO_VENCE_S`, `CONSULTA_COMANDOS_MS`,
   `LATIDO_MS`, `ANTIRREBOTE_MS`, `REFRESCO_APP_MS`.
3. **Autenticación**: personal con `Authorization: Bearer <jwt>` (login existente);
   dispositivo con `X-Device-Key`; paciente con su JWT y verificación de propiedad.
4. **Formato de respuesta** (el real de Dentissa, no inventar otro):
   OK `{ "success": true, "message": "...", "payload": ... }`;
   error `{ "success": false, "status": "fail"|"error", "message": "..." }`.
5. **Endpoints**: método, ruta, rol, cuerpo, respuesta, errores con su código HTTP y ejemplo JSON.
6. **Payload del QR** y lista de motivos de rechazo (los de `flujo-negocio-consultorio`).
7. **Tipos de comando** y **eventos** del dispositivo, con su JSON.

## Semilla de endpoints (base para la fase 1; luego manda API_IOT.md)
| Quién | Método y ruta (bajo `/api/v1/iot`) | Para qué |
|---|---|---|
| Paciente | `GET /mis-citas/:id/qr` | Obtener (o generar) el token de su cita |
| Personal | `POST /qr/validar` | Validar el QR, registrar la entrada y crear `ABRIR_PUERTA_1` |
| Personal | `GET /sala` | Asientos, ventiladores, pacientes en sala, en consulta, latido |
| Personal | `POST /consultorio/llamar-siguiente` | Etapa `en_consulta` y `ABRIR_PUERTA_2` |
| Personal | `POST /consultorio/finalizar` | Registrar salida, etapa `atendida` |
| Administrador | `GET /registros/:tipo` | Históricos: entrada, asiento, ventilador, consultorio |
| Dispositivo | `GET /dispositivo/config` | Asientos, relación asiento→ventilador y constantes |
| Dispositivo | `GET /dispositivo/comandos` | Comandos pendientes y vigentes |
| Dispositivo | `POST /dispositivo/comandos/:id/ack` | Confirmar ejecución |
| Dispositivo | `POST /dispositivo/eventos` | Cambios de asiento y ventilador |
| Dispositivo | `POST /dispositivo/latido` | Señal de vida |

## Reglas del contrato
- JSON de la API en **camelCase** (`idCita`, `fechaHora`); columnas en `snake_case` en la BD.
  Excepción heredada: el `user` del login viene en snake_case; Android lo mapea tal cual.
- Fechas y horas: ISO 8601 con zona de `America/Mexico_City` explícita.
- Identificadores de hardware como texto fijo: `A1`–`A6`, `V1`–`V6`, `P1`, `P2`, `C1`.
- Los rechazos del QR responden **200** con `payload.aprobado=false` y `payload.motivo`
  (es un resultado de negocio, no un error); errores reales usan 400/401/403/404/409.
- Comandos: `id`, `tipo`, `creadoEn`, `venceEn`; el dispositivo ignora los vencidos.
- Eventos con `ocurridoEn` del dispositivo y `secuencia` creciente para descartar duplicados.
- Ningún endpoint devuelve datos de salud; el nombre sale como nombre + inicial del apellido.
- Cambio incompatible → sube la versión mayor y actualiza las tres piezas en la misma fase.

## Al cambiar el contrato
1. Edita `API_IOT.md` primero (versión, tabla, ejemplo).
2. Ajusta backend, DTOs de Android y firmware/simulador en la misma tarea o deja tarea explícita.
3. Añade o actualiza el test de contrato del endpoint (forma de `payload` y códigos HTTP).

## Lista de verificación antes de decir "listo"
- [ ] `API_IOT.md` tiene la versión, el endpoint y un ejemplo JSON real de éxito y de error.
- [ ] Cada constante usada en código existe en la tabla y solo se define en un lugar por pieza.
- [ ] Rol requerido y código HTTP de cada error documentados.
- [ ] Android, firmware y simulador usan los mismos nombres de campo.
- [ ] Sin claves, tokens reales ni IPs privadas fijas en el documento.
