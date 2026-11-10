---
result: fail
round: 1
mode: full
constitution_version: 1.0.0
date: 2026-11-10
spec_sha: 8dba997d38e9
plan_sha: 184a756ee918
tasks_sha: 48ee9eaff22f
---

# Análisis · 019 Maqueta del consultorio: acceso con QR, sala de espera y turno

## Resumen
Falla por un hallazgo crítico (A1: la app descartaba sin registrar los QR con formato inválido,
contra CA21 y CA24) y ocho altos que provocarían retrabajo. Todos los hallazgos se verificaron
abriendo los archivos citados. El usuario resolvió las decisiones pendientes el 2026-11-10; las
correcciones van por `/specify --edit`, `/plan --fix` y `/tasks --fix`.
Conteo: CRÍTICA 1 · ALTA 8 · MEDIA 13 · BAJA 2

## Cobertura
| Métrica | Valor |
|---|---|
| Criterios con tarea de test e implementación | 25 / 26 (CA16 parcial, A16) |
| Amenazas con control y test | 12 / 13 (TM5 con bloqueo simulado, A6) |
| Principios de la constitución evaluados | 20 / 20 |

## Seguimiento de rondas anteriores
Primera ronda.

## Hallazgos nuevos
| ID | Categoría | Severidad | Ubicación | Hallazgo | Corrección |
|---|---|---|---|---|---|
| A1 | Inconsistencia | CRÍTICA | tasks T022; spec CA21, CA24; plan TM6 | T022 hace que la app no llame a la API con un formato inválido, así que el intento no se registra y `formato_invalido` nunca ocurre | Todo código leído se envía a validar y queda registrado (test: `EscanerViewModelTest` formato inválido → se llama a validar; auditoría registra `formato_invalido`) → `/tasks --fix A1`, `/plan --fix A1` |
| A2 | Inconsistencia | ALTA | spec CA18, CA25; `API_IOT.md` §5; plan Modelo de datos | El folio no existe en `citas` ni tiene regla de derivación | El contrato define el folio (test del DTO con el folio derivado) → `/plan --fix A2` |
| A3 | Conflicto | ALTA | plan Modelo de datos (FK en `registro_*`, `comando_iot`) | Política de borrado no definida frente a `DELETE` de citas y usuarios | Las FK quedan en RESTRICT: los registros nunca se pierden; un usuario con registros se desactiva con la lógica actual de `user.service.deleteUsuario`; la web no borra citas (test: borrar un usuario con registros → desactivado y filas intactas) → `/plan --fix A3` |
| A4 | Cobertura | ALTA | spec CA8, CA10; T061–T066; `API_IOT.md` config | Sin red al arrancar no hay relación asiento→ventilador ni secuencia: CA8 no se cumple | El firmware guarda la última config y la secuencia en memoria no volátil y usa una config por defecto compilada si nunca la recibió (prueba nativa: sin config de red, ocupado → LED) → `/plan --fix A4`, `/tasks --fix A4` |
| A5 | Cobertura | ALTA | T050; `backend/tests/seguridad/cadena-suministro.test.js` | Instalar `qrcode.react` deja en rojo el test de dependencias registradas | T050 registra la dependencia en `dependencias-produccion.json` (test: `cadena-suministro.test.js` en verde) → `/tasks --fix A5` |
| A6 | Cobertura | ALTA | T039; plan TM5 | El test de concurrencia con repositorio simulado no detecta la falta de `FOR UPDATE` ni de la misma conexión | Test que falla si la consulta de bloqueo no lleva `FOR UPDATE` o no usa la `conn` de la transacción, más prueba contra el MySQL de Docker en la integración → `/tasks --fix A6` |
| A7 | Constitución P13 | ALTA | plan P13; spec Decisiones | La excepción no cubre de forma explícita las lecturas de datos de pacientes ni la lectura de `/registros` | Excepción ampliada por el usuario: en el módulo solo se auditan escaneos, llamadas y finalizaciones → `/specify --edit`, `/plan --fix A7` |
| A8 | Constitución P16 | ALTA | plan P16; T028, T051; spec Decisiones (supuesto P16) | 48 dp solo manual; foco y Escape del modal sin test; supuesto puesto por el agente | Supuesto confirmado por el usuario; tests de foco inicial y Escape en `ModalQrCita.test.jsx` y de tamaño táctil mínimo en la app → `/specify --edit`, `/tasks --fix A8` |
| A9 | Constitución P7 | ALTA | T031, T032 | Aplicar esquema y migraciones sobre base vacía solo a mano | Script reproducible que aplica `schema.sql` + 001–003 dos veces sobre una base vacía del contenedor y termina sin error → `/tasks --fix A9` |
| A10 | Seguridad P15 | ALTA | T053; plan TM10 | El log de OkHttp en debug podría escribir el cuerpo con el QR en logcat | Ningún log de la app contiene token del QR ni JWT (test JVM del nivel y la redacción del interceptor) → `/plan --fix A10`, `/tasks --fix A10` |
| A11 | Seguridad | MEDIA | plan Rollout; `citas.repository.js` (`SELECT *` en periodo) | Con `qr_token` en `citas`, endpoints existentes con `SELECT *` lo devolverían | Ninguna respuesta existente expone `qr_token` (test del endpoint de periodo con llaves exactas) → `/plan --fix A11`, `/tasks --fix A11` |
| A12 | Seguridad | MEDIA | plan Modelo de amenazas | Sin amenaza: `X-Device-Key` en claro en la LAN, `X-Request-Id` del cliente sin validar, `qr_token` en claro | TM nuevas con control o riesgo aceptado (test: `X-Request-Id` inválido o largo se reemplaza) → `/plan --fix A12` |
| A13 | Seguridad P3 | MEDIA | T054; ADR 0007 | `mockwebserver` no está en el ADR; licencia de ESP32Servo por confirmar | Registrar la dependencia de test verificada; cerrar la licencia en T060 → `/plan --fix A13` |
| A14 | Inconsistencia | MEDIA | spec Decisiones (P14); plan P14; T035 | La spec dice que `X-Request-Id` no se implementa; P14 pide el id en los logs | Actualizar la fila de la spec; test de que los logs de `/iot` llevan `requestId` → `/specify --edit`, `/tasks --fix A14` |
| A15 | Inconsistencia | MEDIA | plan Trazabilidad; T033–T046 | El plan cita `iot.service.test.js`, que ninguna tarea crea | Alinear los nombres de test del plan con los de las tareas → `/plan --fix A15` |
| A16 | Cobertura | MEDIA | plan Trazabilidad CA16 | No existe test de historial: "expediente → completada" sin test | Test de que finalizar-cita pasa a `completada` una cita con `etapa_iot='atendida'` → `/tasks --fix A16` |
| A17 | Conflicto 005 | MEDIA | spec CA15, CA16; 005 CA8/CA9 | Una cita en sala sigue `pendiente` y puede cancelarse; no está definido su efecto | Regla del usuario: cancelada en sala sale de la sala, no cuenta en la ocupación y no puede ser llamada (test de servicio) → `/specify --edit`, `/tasks --fix A17` |
| A18 | Ambigüedad | MEDIA | spec CA11; `API_IOT.md` §1 | Sin constante de cuándo envía eventos el ESP32 | Envío inmediato al cambiar, con reintento; constante en el contrato (prueba nativa) → `/plan --fix A18` |
| A19 | Ambigüedad | MEDIA | `API_IOT.md` (`enConsulta`, `cita` de llamar y finalizar) | Forma de esos objetos sin definir | Ejemplos completos en el contrato verificados por `DtosTest` → `/plan --fix A19` |
| A20 | Ambigüedad | MEDIA | spec CA24; plan `registro_consultorio` | ¿Se auditan las llamadas o finalizaciones rechazadas (409)? | No se registran (no cambian nada); CA24 se refiere a las que se ejecutan; declararlo → `/plan --fix A20` |
| A21 | Inconsistencia | MEDIA | T092 antes de T095; plan P5 | La spec quedaría `implemented` sin verificar con hardware; la fase 6 sin tareas; T095 sin dueño | T095 la ejecuta el usuario con `/implement` como verificación final antes de T092 → `/tasks --fix A21` |
| A22 | Constitución P2 | MEDIA | plan Estrategia de pruebas; CI | JUnit y Unity no corren en CI | Excepción aceptada por el usuario: se corren en local antes de cada commit → `/plan --fix A22` |
| A23 | Constitución P9 | MEDIA | T034, T040, T043 | Sin test de 400 para `:idCita`, `fecha`, `pagina`, `etapa` inválidos | Un caso 400 por parámetro en `iot.entrada.test.js` → `/tasks --fix A23` |
| A24 | Ambigüedad | BAJA | spec Decisiones (4 o 6 asientos); T032 | La semilla no fija cuántos asientos se habilitan | Semilla con A1–A6 habilitados por defecto; se deshabilitan por configuración |
| A25 | Inconsistencia | BAJA | varios | "atendido/atendida", "Maqueta sin conexión/Sin conexión", tokens `--ink`/`--color-text`, TM13 "manual", T039 "solo test" | Unificar redacción |

## Decisiones pendientes del usuario
Ninguna: resueltas el 2026-11-10 (A1 registrar, A3 RESTRICT con la lógica actual, A7 ampliar la
excepción, A8, A17 y A22 según la recomendación).

## Aceptados
Ninguno: todos los hallazgos se corrigen en spec, plan o tareas.
