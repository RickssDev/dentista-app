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

## Decisiones
| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-11-18 | brecha | ¿TIP110 o relevador para los ventiladores? | Relevador (el usuario ya los tiene) | usuario |
