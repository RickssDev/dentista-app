---
spec: 020-control-manual-sala
status: approved         # aprobada con la spec ("hazlo, te apruebo", 2026-11-10)
exploration: none
threshold: 80
floor: 3
budget: 5
accepted: none
score: 0
system_version: 1.0.0
created: 2026-11-10
updated: 2026-11-10
---

# Diseño · 020 Control manual de la sala

Sin ciclo de candidatos, igual que la 019: se añade a la pantalla Sala existente con los componentes
y tokens de la app (`maqueta-iot/app/src/estilos`). K1 y K2 se comprueban al implementar.

## Candidatos

| Candidato | Puertas | KPIs | Rúbrica | Resultado | Informe |
|---|---|---|---|---|---|
| — | — | — | — | sin ciclo (decisión del usuario, 2026-11-10) | — |

## Resultado

**Sin diseño por candidatos.** Comprobación de los criterios de la spec al implementar:

| Puerta o KPI | Objetivo | Cómo se comprueba | |
|---|---|---|---|
| K1 · Modo visible sin desplazarse (CA1) | visible a 390 px | el selector va justo debajo de la ocupación; verificación manual en el celular | pendiente |
| K2 · Estado de cada dispositivo sin color (CA6, CA7) | texto + icono por fila | `PanelDispositivos.test.jsx` (texto "Encendido"/"Apagado" por fila) | pendiente |

## Imágenes de muestra

Ninguna.

## Pantallas

### Sala (app), además de lo de la 019
- Debajo de "n de m lugares ocupados": **selector de modo** con dos botones, "Automático" y
  "Manual" (el activo con fondo `--primary-100`, texto e icono; grupo de radio accesible).
- En manual: aviso corto "Modo manual: las luces y los ventiladores no siguen a los asientos" y botón
  principal **"Controlar dispositivos"**. En automático no aparece nada de esto (CA2).
- Las celdas de asiento muestran el estado real de su luz y su ventilador (en manual puede haber luz
  apagada con el asiento ocupado).

### Panel "Controlar dispositivos"
- Panel sobre la sala, a pantalla completa en el celular, con título "Controlar dispositivos" y
  "Cerrar".
- Dos grupos: **Luces** (una fila por asiento habilitado: "Luz A1") y **Ventiladores** (una fila por
  ventilador instalado: "Ventilador V1"). Sin puertas.
- Cada fila: icono, nombre, estado en texto ("Encendido"/"Apagado") y un botón que dice la acción
  ("Apagar"/"Encender"), ≥ 48 px. Mientras se envía, la fila dice "Enviando…" y el botón se desactiva.
- Errores (p. ej. "La sala está en automático") en el aviso del panel; sin conexión de la maqueta,
  aviso "Se aplicará cuando la maqueta vuelva".

## Componentes

- **Del sistema de la app:** `Aviso`, `Cargando`, botones de Ionic, tokens.
- **Exclusivos:** *SelectorModo* (dos opciones `role="radio"` con `aria-checked`, activo en `--primary-100`) y
  *PanelDispositivos* (lista de filas con interruptor por acción).

## Cambios a incorporar al sistema

Ninguno.

## Movimiento

Ninguno.

## Accesibilidad

- Estados con texto e icono; botones ≥ 48 px; el panel se cierra con "Cerrar" y con el botón atrás.
- Selector de modo con `role="radiogroup"` y cada opción con `aria-checked`.

## Decisiones

| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-11-10 | diseño | ¿Ciclo de candidatos? | No: acta sin ciclo, como la 019 | usuario |
| 2026-11-10 | diseño | ¿Interruptor o botón con la acción? | Botón que dice la acción ("Apagar"/"Encender") junto al estado en texto: se entiende sin color | agente |
