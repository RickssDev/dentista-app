---
id: 021
slug: asiento-por-pulsacion
status: approved
created: 2026-11-12
extends: [019]
---

# 021 · Maqueta del consultorio: asiento que se ocupa y se libera con una pulsación

## Problema
En la maqueta (spec 019, CA8 y CA9), un asiento está ocupado solo mientras su botón está presionado:
para simular a un paciente sentado hay que sostener el botón todo el tiempo. En la presentación eso no
es práctico. Afecta al personal que opera la maqueta.

## Historias de usuario
- H1 · Como personal, quiero que una pulsación larga en el botón de un asiento lo deje ocupado aunque
  suelte el botón, para simular que el paciente se sentó.
- H2 · Como personal, quiero que otra pulsación larga en ese botón lo libere, para simular que el
  paciente se levantó.

## Criterios de aceptación
- [ ] CA1 · Dado un asiento libre, cuando se mantiene presionado su botón 2 s, entonces queda ocupado:
  en menos de 1 s desde los 2 s se encienden su luz y, si lo tiene, su ventilador. Al soltar el botón
  sigue ocupado. Reemplaza 019 CA8 en cómo se ocupa un asiento.
- [ ] CA2 · Dado un asiento ocupado, cuando se mantiene presionado su botón 2 s, entonces queda libre:
  en menos de 1 s se apagan su luz y su ventilador.
- [ ] CA3 · Dada una pulsación de menos de 2 s, cuando se suelta, entonces el asiento no cambia ni se
  registra nada. Reemplaza 019 CA9 (antes, menos de 500 ms).
- [ ] CA4 · Dado un botón que se sigue presionando más de 2 s, cuando pasa el tiempo, entonces el asiento
  cambia una sola vez. Para volver a cambiarlo hay que soltar y presionar otros 2 s.
- [ ] CA5 · Dado un asiento que cambia de estado, cuando ocurre, entonces se registra y se ve en la sala
  de la app igual que en la 019 (CA10, CA11), y todo funciona aunque la maqueta no tenga conexión.
- [ ] CA6 · Dada la sala en modo manual (spec 020), cuando se ocupa o libera un asiento con su botón,
  entonces se registra la ocupación, pero su luz y su ventilador no cambian solos (020 CA8).
- [ ] CA7 · Dado que la maqueta se reinicia, cuando vuelve a arrancar, entonces cada asiento conserva el
  estado (ocupado o libre) que tenía antes del reinicio.

## Fuera de alcance
- Cambiar los 2 s desde la app o por asiento.
- Liberar un asiento desde la app (sigue siendo con el botón).
- Detectar el peso real de una persona: el botón sigue siendo una simulación.

## Seguridad y privacidad
No aplica: no hay datos nuevos, permisos ni entradas externas. El botón es físico, en la maqueta, y la
ocupación se informa a la API con los mismos eventos y la misma clave de la spec 019.

## Auditoría
No aplica: la ocupación se registra igual que en la 019 (registros de asientos).

## Diseño
No aplica: no cambia ninguna pantalla. La sala de la app muestra la ocupación como en la 019.

## Requisitos no funcionales
- Los cambios se reflejan en la maqueta en menos de 1 s desde que se cumplen los 2 s (como 019 CA8).

## Preguntas abiertas
(ninguna)

## Decisiones
| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-11-12 | brecha | ¿Cómo se ocupa y libera un asiento? | Pulsación de 2 s que alterna ocupado/libre; al soltar se mantiene | usuario |
| 2026-11-12 | supuesto | ¿El cambio ocurre al cumplir los 2 s o al soltar? | Al cumplir los 2 s, con el botón aún presionado, para que la luz confirme enseguida | agente |
| 2026-11-12 | supuesto | ¿Qué pasa tras un reinicio de la maqueta? | Cada asiento conserva su estado (si no, la app y la maqueta quedarían distintas) | agente |
| 2026-11-12 | implícita | Tiempo de respuesta | Menos de 1 s, como 019 CA8 | `docs/specs/019-consultorio-iot-acceso/spec.md` |

## Notas para /plan
- Solo firmware: la lógica de pulsación en `lib/logica` con prueba nativa, en lugar del antirrebote de
  500 ms para los asientos; el estado de los asientos en la memoria no volátil; constante
  `PULSACION_ASIENTO_MS = 2000` en `config.h` y en la tabla de `API_IOT.md` §1.
- La API, la app y el simulador no cambian (mismos eventos `asiento`).

## Historial
| Fecha | Cambio | Motivo |
|---|---|---|
| 2026-11-12 | Aprobada | Revisión del usuario: apruebo la spec |
