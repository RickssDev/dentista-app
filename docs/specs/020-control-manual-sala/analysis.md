---
result: pass
round: 1
mode: full
constitution_version: 1.0.0
date: 2026-11-10
spec_sha: 4580bcfa7198
plan_sha: 052772189cbe
tasks_sha: 3fb560846371
---

# Análisis · 020 Control manual de la sala

## Resumen
Pasa. La spec es pequeña (12 criterios, 3 amenazas) y no tiene dependencias, pantallas públicas ni
datos sensibles nuevos. La hice sin subagente, releyendo spec, plan, tareas, la constitución y el
contrato 1.1.0 desde los archivos. Hay dos hallazgos bajos, aceptados como notas de tarea.
Conteo: CRÍTICA 0 · ALTA 0 · MEDIA 0 · BAJA 2

## Cobertura
| Métrica | Valor |
|---|---|
| Criterios con tarea de test e implementación | 12 / 12 |
| Amenazas con control y test | 3 / 3 |
| Principios de la constitución evaluados | 20 / 20 |

## Seguimiento de rondas anteriores
Primera ronda.

## Hallazgos nuevos
| ID | Categoría | Severidad | Ubicación | Hallazgo | Corrección |
|---|---|---|---|---|---|
| A1 | Cobertura | BAJA | spec CA5 / T002 | El repositorio falso vive en un solo celular, así que solo prueba que el modo es de la sala, no que se comparte entre dos celulares. | Lo prueba T021 con dos usuarios; T002 comprueba que `sala()` devuelve el modo que dejó `cambiarModo`. |
| A2 | Ambigüedad | BAJA | spec CA7 / T005 | "si la maqueta está sin conexión, el panel lo avisa": no dice si el botón sigue activo. | El botón sigue activo y el panel muestra "Se aplicará cuando la maqueta vuelva" (design.md); se prueba en T004. |

## Decisiones pendientes del usuario
Ninguna.

## Aceptados
Aceptados el 2026-11-10 (la spec y el flujo los aprobó el usuario: "hazlo, te apruebo"):
- **A1** → nota de T002: comprobar que `sala()` refleja el modo que dejó `cambiarModo`; el caso de dos usuarios va en T021
- **A2** → nota de T004: con la maqueta sin conexión, el botón sigue activo y aparece el aviso "Se aplicará cuando la maqueta vuelva"
