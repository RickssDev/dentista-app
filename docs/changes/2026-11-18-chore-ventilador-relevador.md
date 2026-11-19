---
lane: chore
status: done
base: 57cc9cd
relates: [019]
covers: []
escalated_to: null
---

# Chore: los ventiladores pueden ir con relevador que activa en bajo

## Problema
El usuario conectará los ventiladores con módulos de relevador en lugar del TIP110. Muchos de esos módulos
encienden cuando la entrada está en bajo; con el firmware actual (alto = encendido) el ventilador quedaría
al revés: encendido al arrancar y apagado cuando debería girar.

## Cambio
- `maqueta-iot/firmware/include/config.h` y `src/uno/config_uno.h`: constante `VENTILADOR_ACTIVO_EN_ALTO`
  (por defecto `true`, igual que hoy).
- `src/ventiladores.cpp` (ESP32) y `src/uno/main_uno.cpp` (banco de pruebas): escriben el nivel según esa
  constante, también el valor seguro de arranque (apagado).

## Escalado
No escala: sin cambio de comportamiento con el valor por defecto; sin contrato, datos ni seguridad.

## Verificación
`pio run -e esp32dev` y `pio run -e uno` compilan. La prueba con el módulo de relevador la hace el usuario en
el UNO; si su módulo activa en bajo, se cambia la constante a `false`.

2026-11-18 (prueba en el UNO): el módulo HONG WEI (JQC3F-05VDC-C) activa en bajo y el HW-482 en alto, así que
la constante pasa a ser un arreglo por ventilador: `{false, true}` (V1 en el HONG WEI, V3 en el HW-482).
`pio run -e esp32dev` y `pio run -e uno` compilan; con el UNO, al arrancar ninguno queda activado y `v`/`w`
los activan.

2026-11-18 (prueba en el ESP32): con 3.3 V en alto el HONG WEI (alimentado a 5 V y sin jumper H/L) no se
apaga. Se intercala un NPN PN2222A (D4 → 1–10 kΩ → base, emisor a GND, colector a IN), que invierte la señal:
en el ESP32, V1 pasa a `true` (`{true, true}`); el UNO, sin transistor, sigue con `{false, true}`.

## Decisiones
| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-11-18 | brecha | ¿TIP110 o relevador para los ventiladores? | Relevador (el usuario ya los tiene) | usuario |
