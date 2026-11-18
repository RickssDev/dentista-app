---
lane: chore
status: done
base: 756730f
relates: [019, 021]
covers: []
escalated_to: null
---

# Chore: banco de pruebas del hardware de la maqueta en un Arduino UNO

## Problema
El ESP32 de la maqueta se dañó (se reinicia por bajo voltaje al encender el WiFi) y el usuario quiere
comprobar todo el cableado (puertas, botones, LEDs y ventiladores con TIP110) en un Arduino UNO antes de
conectar el ESP32 nuevo. El UNO no tiene WiFi: el firmware de la maqueta no corre en él tal cual.

## Cambio
- `maqueta-iot/firmware/platformio.ini`: nuevo entorno `uno` (`atmelavr` 5.3.0, Arduino UNO) que solo compila
  `src/uno/` con `arduino-libraries/Servo@1.3.0`. El entorno `esp32dev` excluye `src/uno/` y no cambia.
- `src/uno/config_uno.h` y `src/uno/main_uno.cpp`: banco de pruebas sin red que reutiliza `lib/logica` (pulsación
  de 2 s, luces y ventiladores en automático o manual, puertas con cierre automático). Monitor serie: `1`/`2`,
  `c`, `e`, `v`/`w` (ventiladores) y `a`.
- Pines del UNO: botones 2, 3, 4, 7, 8 y 12 (pull-up interno; A6 sin resistencia), LEDs A0–A5, ventiladores 5 y 6
  (base del TIP110), servos 9 y 10.
- ADR 0007: `arduino-libraries/Servo` 1.3.0 (LGPL-2.1, oficial de Arduino, publicada 2025-11-06), solo para el banco.

## Escalado
No escala: no cambia el comportamiento de la maqueta, la API ni la app; el firmware del ESP32 compila igual.
La dependencia nueva es solo de la herramienta de prueba y queda registrada en el ADR 0007.

## Verificación
- `pio run -e uno`: RAM 22.7 %, flash 16.2 %. Subido al UNO (COM3): `avrdude: 5218 bytes of flash verified`.
- Por serie: arranca con "Lista", `e` muestra los 6 asientos libres, y `1` abre P1 y la cierra a los 5 s.
- `pio run -e esp32dev`: compila sin cambios.
- Prueba del cableado completo: la hace el usuario en mesa (puertas, botones, LEDs y ventilador con TIP110 y pila).

## Decisiones
| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-11-17 | brecha | ¿Probar en el UNO? | Sí: firmware de prueba en mesa, sin red, con la misma lógica de `lib/logica` | usuario |
