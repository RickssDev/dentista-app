---
spec: 020-control-manual-sala
plan: plan.md
impl_base: d3e34bd
status: approved   # aprobado con la spec ("hazlo, te apruebo", 2026-11-10)
---

# Tareas · 020 Maqueta del consultorio: control manual de la sala

Formato:
`- [ ] T### [P] <verbo + qué> — <archivos> — hecho cuando: <criterio> — cubre: CA# — depende: T###`
- T001–T089: trabajo. T090–T099: reservadas.
- Mismas fases del módulo que la 019. La fase 2 es la app con datos falsos; las fases 3 a 5 son
  backend, app↔API y firmware.

## Constitution Check
Revisado contra [plan.md](plan.md):
- P2: cada tarea de implementación depende de su test.
- P7: la migración 004 va con su prueba y con el respaldo previo.
- P8: los permisos se prueban en T021.
- P16 y P20: T004 y T006 corren `reglas.test.js`.
- Sin dependencias nuevas (P3, P11).

## Preparación
- [x] T001 Pasar el contrato a 1.1.0 — `maqueta-iot/docs/API_IOT.md` — hecho cuando: el registro de cambios, `GET /sala`, los dos `PUT`, las órdenes, el evento `luz`, la `config` con `modo` y los registros quedan descritos

## Fase 2 · App con datos falsos
- [x] T002 Probar modo, dispositivos y registros en el repositorio falso y el contrato — `maqueta-iot/app/src/datos/repositorioFalso.test.js`, `maqueta-iot/app/src/datos/contrato.test.js` — hecho cuando: falla por la razón esperada — cubre: CA3, CA4, CA5, CA8, CA9, CA11, CA12
  - nota: A1 — se comprueba que `sala()` refleja el modo que dejó `cambiarModo`; el caso de dos usuarios va en T021
  - nota: fallan 9 casos por la razón esperada (no existen `modo`, `luz`, `cambiarModo` ni `cambiarDispositivo`)
- [x] T003 Implementar `modo`, `luz`, `cambiarModo` y `cambiarDispositivo` en el repositorio falso y el contrato — `maqueta-iot/app/src/datos/repositorioFalso.js`, `maqueta-iot/app/src/datos/contrato.js` — hecho cuando: T002 pasa — cubre: CA3, CA4, CA5, CA8, CA9, CA11, CA12 — depende: T002
  - nota: `MODOS` va en `constantes.js` (tercer archivo, junto a las demás constantes del contrato); a igual instante los registros salen del último al primero
- [x] T004 Probar el selector de modo y el panel — `maqueta-iot/app/src/componentes/ControlSala.test.jsx` — hecho cuando: falla por la razón esperada — cubre: CA1, CA6, CA7, CA9
  - nota: A2 — con la maqueta sin conexión el botón sigue activo y aparece "Se aplicará cuando la maqueta vuelva" (caso propio)
  - nota: firma vacía en `ControlSala.jsx`; los 7 casos fallan en sus aserciones
- [x] T005 Construir `SelectorModo` y `PanelDispositivos` con sus estilos — `maqueta-iot/app/src/componentes/ControlSala.jsx`, `maqueta-iot/app/src/estilos/tema.css` — hecho cuando: T004 y `reglas.test.js` pasan — cubre: CA1, CA6, CA7, CA9 — depende: T004
- [x] T006 Integrar el selector y el panel en Sala con la luz real — `maqueta-iot/app/src/paginas/Sala.jsx`, `maqueta-iot/app/src/paginas/Sala.test.jsx` — hecho cuando: los tests de Sala pasan · verificación manual: APK en el celular a 390 px, selector visible sin desplazarse y panel usable — cubre: CA1, CA2, CA3, CA7 — depende: T003, T005
  - nota: verificación manual OK 2026-11-10 (usuario): "ya revise lo de sala y se ve bien"; queda sujeto a la confirmación del maestro
- [x] T007 Mostrar luz, modo y ventilador manual con usuario en Registros — `maqueta-iot/app/src/paginas/Registros.jsx`, `maqueta-iot/app/src/paginas/Registros.test.jsx` — hecho cuando: el test nuevo pasa — cubre: CA12 — depende: T003

## Fase 3 · Backend y BD local
- [x] T020 Migración 004 con su prueba, previo respaldo local — `backend/db/migrations/004_iot_control_manual.sql`, `backend/scripts/probar-migraciones.sh` — hecho cuando: `probar-migraciones.sh` termina sin error dos veces
  - nota: respaldo previo `backend/backups/dentissa-antes-020-20261110-2021.sql`; aplicada dos veces en la BD local y `probar-migraciones.sh` termina sin error con 001–004. El modo vive en `consultorio.modo` (la sala es del consultorio C1). `schema.sql` regenerado: las 4 líneas que cambian son los enum ampliados y `id_asiento` que pasa a NULL
- [x] T021 Probar los endpoints de control — `backend/tests/iot/iot.control.test.js` — hecho cuando: falla por la razón esperada — cubre: CA3, CA4, CA5, CA7, CA9, CA10, CA11, CA12
  - nota: 24 casos; 19 fallan por la razón esperada (no hay rutas ni lógica; firmas vacías en `iot.repository.js`). Los 5 de 404 pasan porque la ruta aún no existe; se comprueban rompiendo el control en T022. A1: CA5 con dos usuarios (uno cambia el modo y otro lo ve en `/sala`)
- [x] T022 Implementar rutas, validación y control — `backend/src/modules/iot/iot.routes.js`, `backend/src/modules/iot/iot.validacion.js`, `backend/src/modules/iot/iot.controller.js` — hecho cuando: los casos de permisos y validación de T021 pasan — cubre: CA10, CA11 — depende: T021, T020
  - nota: los 12 casos de permisos y validación de T021 pasan; comprobado rompiendo la lista blanca del código (acepta cualquier texto → los 404 de puerta, inexistente y texto raro fallan) y restaurado. Archivo extra justificado: `iot.constants.js` (`MODOS` y las órdenes `MODO`/`DISPOSITIVO`). Un código fuera de `A1–A6`/`V1–V6` es 404 (no existe), como dice el contrato
- [x] T023 Implementar modo, dispositivos, órdenes y registros — `backend/src/modules/iot/iot.service.js`, `backend/src/modules/iot/iot.repository.js` — hecho cuando: T021 pasa completo — cubre: CA3, CA4, CA5, CA7, CA9, CA12 — depende: T022
  - nota: los 24 casos de T021 pasan; comprobado rompiéndolo (sin recalcular al volver a automático y sin el 409 → fallan 2) y restaurado. Modo y dispositivo se cambian con la fila del consultorio bloqueada (`FOR UPDATE`). Sin dispositivo registrado se guarda igual y no se crea la orden. `GET /sala` añade `modo` y `luz`; las órdenes `MODO`/`DISPOSITIVO` salen con sus datos y los registros de asientos y ventiladores llevan `usuario`. Pruebas de la 019 ajustadas al contrato 1.1.0: llaves `usuario`/`luz`/`modo` en las comparaciones exactas. SQL comprobado en el MySQL de Docker dentro de una transacción deshecha. Suite: 285 pasan
- [x] T024 Probar e implementar el evento `luz` y que el asiento no recalcule en manual — `backend/tests/iot/iot.dispositivo.test.js`, `backend/src/modules/iot/iot.service.js` — hecho cuando: el test nuevo pasa — cubre: CA8 — depende: T023
  - nota: 5 casos nuevos (3 fallaban antes del cambio); comprobado rompiéndolo (el evento `luz` tratado como asiento → falla) y restaurado. CA8 en el servidor: un evento de asiento solo registra la ocupación y nunca cambia luz ni ventilador. La config lleva el `modo` para que el ESP32 lo aplique al reconectar. Archivo extra justificado: `iot.validacion.js` acepta el tipo `luz` (solo A1–A6) y su prueba está en `iot.entrada.test.js`. La comparación exacta de la config de la 019 incluye ahora `modo`. Suite: 290 pasan y 5 pendientes

## Fase 4 · App↔API
- [x] T030 Probar e implementar `cambiarModo` y `cambiarDispositivo` contra la API — `maqueta-iot/app/src/datos/repositorioApi.js`, `maqueta-iot/app/src/datos/repositorioApi.test.js` — hecho cuando: el test pasa contra un servidor simulado — cubre: CA7, CA9 — depende: T023
  - nota: 2 pruebas nuevas en `repositorioApi.test.js` (con el servidor simulado) fallaban sin las operaciones y ahora pasan: `PUT /iot/sala/modo` y `PUT /iot/sala/dispositivos/:codigo` devuelven la sala convertida, y el 409 en automático llega con su mensaje

## Fase 5 · Firmware y simulador
- [x] T040 Probar la regla manual y las órdenes en la lógica — `maqueta-iot/firmware/test/test_logica/test_main.cpp` — hecho cuando: `pio test -e native` falla por la razón esperada — cubre: CA3, CA4, CA7, CA8
  - nota: 6 pruebas nuevas de `ControlSala` en `test_logica`. Fallan 2 por la razón esperada (sin el modo manual no se conserva el estado ni se controla a mano). Las otras 4 (automático, rechazos y recálculo) ya pasan con la firma vacía; se comprueban rompiendo el código en T041. Corren en Docker como las de la 019
- [x] T041 Implementar la regla manual y las órdenes — `maqueta-iot/firmware/lib/logica/logica.h`, `maqueta-iot/firmware/lib/logica/logica.cpp`, `maqueta-iot/firmware/src/red.cpp` — hecho cuando: T040 pasa — cubre: CA3, CA4, CA7, CA8 — depende: T040
  - nota: 2026-11-11 — parte de lógica hecha: `ControlSala` en `lib/logica`, con las 28 pruebas nativas en verde. Comprobado rompiéndolo (sin verificar el modo y siempre manual → fallan las 4 que pasaban con la firma vacía) y restaurado. Falta la parte de red (`red.cpp`: órdenes MODO/DISPOSITIVO, evento `luz` y `modo` de la config), que se hace junto con T065 de la 019
  - nota: parte de red hecha con T065 de la 019: `red.cpp` lee el `modo` de la config, traduce las órdenes MODO y DISPOSITIVO (código → índice de `config.h`) y envía el evento `luz`; `pio run` compila. La ejecución en el loop va en T066
- [x] T042 Responder a `MODO` y `DISPOSITIVO` en el simulador — `maqueta-iot/simulador/` — hecho cuando: con la API local, cambiar el modo y un dispositivo desde la app se refleja en el simulador en ≤ 5 s — cubre: CA3, CA7 — depende: T023
  - nota: probado con la API local y el simulador en Docker: a manual → "Sala en modo manual"; A2 y V1 encendidos en ≤ 6 s; de vuelta a automático, recalcula desde los asientos y los apaga; órdenes confirmadas (0 pendientes). En manual, `sentar` solo envía el evento de asiento. También envía el evento `luz` en automático, para que la API conozca la luz real, y aplica el `modo` de la config al reconectar

## Integración y documentación
- [ ] T090 Actualizar `docs/architecture.md` si cambió la estructura
- [ ] T091 Actualizar `docs/deployment.md` y `docs/observability.md` si cambiaron variables, entornos, pasos de deploy, logs, eventos de auditoría o métricas
- [ ] T092 Marcar spec como `implemented`

## Despliegue (lo ejecuta `/release`)
- [ ] T095 Desplegar a staging y verificar criterios de aceptación
  - Fuera de alcance (solo local): verificación en la maqueta física con el ESP32 en la integración del módulo
  - nota: verificación manual OK 2026-11-11 (usuario): con el ESP32 real, el modo manual desde la app enciende y apaga la luz (D16) y el ventilador V1 (D4), y al volver a automático todo sigue a los asientos
- [ ] T096 Aprobación humana para producción
- [ ] T097 Desplegar a producción y vigilar métricas del plan (Rollout)
- [ ] T098 Marcar spec como `released`

## Cobertura
| Criterio | Tarea(s) de test | Tarea(s) de implementación |
|---|---|---|
| CA1 | T004 | T005, T006 |
| CA2 | T006 | T006 |
| CA3 | T002, T021, T040 | T003, T006, T023, T041 |
| CA4 | T002, T021, T040 | T003, T023, T041 |
| CA5 | T002, T021 | T003, T023 |
| CA6 | T004 | T005 |
| CA7 | T004, T021, T030, T040 | T005, T006, T023, T030, T041, T042 |
| CA8 | T002, T024, T040 | T003, T024, T041 |
| CA9 | T002, T004, T021 | T003, T005, T023, T030 |
| CA10 | T021 | T022 |
| CA11 | T002, T021 | T003, T022 |
| CA12 | T002, T021, T007 | T003, T007, T023 |

| Amenaza (TM#) | Tarea(s) de control | Tarea(s) de test |
|---|---|---|
| TM1 | T022 | T021 |
| TM2 | T022 | T021 |
| TM3 | T023 | T021 |

| Cambio del plan (módulo) | Tarea(s) |
|---|---|
| `maqueta-iot/docs/API_IOT.md` | T001 |
| `maqueta-iot/app/src/datos/` | T002, T003, T030 |
| `maqueta-iot/app/src/componentes/ControlSala.jsx` | T004, T005 |
| `maqueta-iot/app/src/paginas/Sala.jsx` | T006 |
| `maqueta-iot/app/src/paginas/Registros.jsx` | T007 |
| `maqueta-iot/app/src/estilos/tema.css` | T005 |
| `backend/db/migrations/004_iot_control_manual.sql` | T020 |
| `backend/src/modules/iot/` | T022, T023, T024 |
| `maqueta-iot/firmware/` | T040, T041 |
| `maqueta-iot/simulador/` | T042 |

| Requisito no funcional | Tarea(s) de test o verificación manual (T095) |
|---|---|
| Contraste, 48 px, texto + icono | T005 (`reglas.test.js`), T006 (verificación manual) |
| Solo tokens | T005 (`reglas.test.js`) |
