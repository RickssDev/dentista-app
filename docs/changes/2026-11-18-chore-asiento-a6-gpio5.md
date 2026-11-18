---
lane: chore
status: done
base: 20e9e20
relates: [019]
covers: []
escalated_to: null
---

# Chore: el botón de A6 pasa del GPIO 34 al GPIO 5

## Problema
El GPIO 34 del ESP32 no tiene resistencia de pull-up interna: el botón de A6 necesitaba una de 10 kΩ externa
a 3V3, y sin ella el pin lee ruido y marca el asiento ocupado solo. El usuario no tiene esa resistencia.

## Cambio
`maqueta-iot/firmware/include/config.h`: A6 usa el **GPIO 5** con pull-up interno (`PULLUP_INTERNO` = true), en
lugar del 34. El GPIO 5 interviene en el arranque (debe estar en alto al encender): con el pull-up interno y el
botón suelto se cumple; solo no hay que tener presionado A6 justo al encender. No cambia el comportamiento.

## Escalado
No escala: un pin de la configuración de hardware; sin cambios de contrato, datos ni seguridad.

## Verificación
`pio run -e esp32dev` compila. Subida al ESP32 y prueba del botón en mesa: pendientes (placa desconectada mientras se cablea).
La tabla de pines de la skill `hardware-cableado-maqueta` (`.claude/`, ruta protegida) sigue con el 34: se
actualiza con aprobación del usuario.

## Decisiones
| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-11-18 | brecha | ¿Resistencia de 10 kΩ o cambiar de pin? | Cambiar A6 al GPIO 5 con pull-up interno | usuario |
