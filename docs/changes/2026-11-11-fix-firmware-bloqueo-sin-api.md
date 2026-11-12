---
lane: fix
status: done
base: aaf2690
relates: [019]
covers: [CA8]
escalated_to: null
---

# Fix: el ESP32 tarda unos 12 s en registrar un asiento si la API no responde

## Problema
Con el ESP32 conectado al WiFi pero la API apagada (Docker detenido), un asiento tarda unos 12 s en
marcarse y en encender su luz, tanto con el botón real como con un jumper. La CA8 de la spec 019 pide
menos de 1 s, también sin conexión. Lo detectó el usuario en la prueba en mesa del 2026-11-11. Con la
API encendida responde al instante.

## Reproducción
`maqueta-iot/firmware/test/test_logica/test_main.cpp`, casos `test_fix_*` (`pio test -e native` en el contenedor
de `Dockerfile.pruebas`). Con una agenda que imita el comportamiento anterior (pedir la config o enviar en cada vuelta), fallaban los 5:
`test_fix_si_la_api_no_responde_la_red_descansa_y_no_reintenta_en_cada_vuelta: Expected TRUE Was FALSE [FAILED]`
(`34 test cases: 5 failed, 28 succeeded`).

## Causa raíz
`atenderRed()` en `src/main.cpp` hacía, en la misma vuelta del loop, varias peticiones HTTP seguidas (pedir la
config mientras no la tenía, enviar eventos, pedir y confirmar órdenes, latido). Cada una podía esperar hasta
3 s antes de rendirse, y al fallar no había ninguna pausa: en la vuelta siguiente se repetían todas. Con la API
caída, cada vuelta tardaba unos 6 a 12 s y los asientos (`leerAsientos`, que corre en el mismo loop) solo se
leían entre esos bloqueos. El antirrebote, que necesita dos lecturas separadas por 500 ms, se cumplía hasta
la vuelta siguiente: unos 12 s.

## Cambio
- `lib/logica`: nueva `AgendaRed`, que elige **como mucho una petición por vuelta** (prioridad: config, eventos
  urgentes, órdenes, latido, eventos pendientes). Si una petición falla, la red descansa 2 s, y la espera se
  duplica con cada fallo seguido hasta 30 s; un éxito la reinicia.
- `src/main.cpp`: `atenderRed()` usa la agenda y le informa el resultado; `tomarConfig`, `enviarEventos` y
  `atenderOrdenes` devuelven si funcionaron.
- `include/config.h` y `src/red.cpp`: tiempo para *conectar* de 1 s (`TIMEOUT_CONEXION_MS`); en la red local la
  API responde en milisegundos o no está. La espera de la respuesta sigue en 3 s como máximo.
- Pruebas: 5 casos `test_fix_*` en `test/test_logica/test_main.cpp`.

## Escalado
`aidd.py lane-check` al empezar: 6 archivos, 5 de código; «Escalar: no. El cambio cabe en el carril.» Sin
cambios de contrato, datos ni seguridad.

## Verificación
- `pio test -e native`: 33 de 33 en verde (los 28 anteriores y los 5 nuevos). `pio run`: compila.
- Review ligera: con la agenda sustituida por la firma que imita el comportamiento anterior, fallan los 5
  casos nuevos; con el arreglo pasan. La causa (varias peticiones bloqueantes por vuelta sin pausa al fallar)
  explica el síntoma de unos 12 s. No hay otro sitio con el mismo patrón: el único lugar que llama a la red es `atenderRed()`.
- Peor caso que queda: con la PC apagada o inalcanzable, una sola petición puede tardar hasta 1 s en conectar,
  una vez por pausa (de 2 a 30 s); con la PC encendida y la API detenida, la conexión se rechaza al instante.
- Verificación en la placa OK 2026-11-12 (usuario): con la API detenida (`docker stop backend-backend-1`), el botón de A1 enciende su LED en menos de un segundo ("si ya responde en segundos el led"); al volver la API, el ESP32 se reconecta solo.

## Decisiones
| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-11-11 | implícita | ¿Qué debe pasar sin API? | Los asientos responden en menos de 1 s aunque no haya conexión | `docs/specs/019-consultorio-iot-acceso/spec.md` CA8 |
| 2026-11-11 | agente | ¿Tarea de red aparte (otro núcleo del ESP32) o agenda de una petición por vuelta? | Agenda: es el arreglo mínimo y se prueba sin placa; una tarea aparte obliga a sincronizar la lógica entre núcleos | `/fix` (arreglo mínimo) |
