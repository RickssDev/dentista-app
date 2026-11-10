---
result: pass
round: 4
mode: delta
constitution_version: 1.0.0
date: 2026-11-10
spec_sha: 765d6216eef4
plan_sha: bd769b3efca9
tasks_sha: a5c1d9f54cb7
---

# Análisis · 019 Maqueta del consultorio — ronda 4 (app Ionic)

## Resumen
Pasa. La ronda 4 (delta con subagente; el diff superaba 30 KB) confirma resueltos los 16 hallazgos
de la ronda 3 (`history/analysis.r3.md`), con efectos nuevos menores: 3 medios y 5 bajos, todos
corregidos antes de cerrar. Sin críticos ni altos.
Conteo de hallazgos abiertos: CRÍTICA 0 · ALTA 0 · MEDIA 0 · BAJA 0

## Cobertura
| Métrica | Valor |
|---|---|
| Criterios con tarea viva de test e implementación | 27 / 27 |
| Amenazas con control y test | 19 / 19 |
| Principios de la constitución evaluados | 20 / 20 (ronda 3) |

## Seguimiento de rondas anteriores
| ID | Severidad | Estado | Evidencia |
|---|---|---|---|
| A35–A40, A42–A44, A46, A48–A50 | MEDIA/BAJA/ALTA | resueltos | ver diff desde `73c568d` |
| A37 | BAJA | resuelto con efecto nuevo (→ A54, A57) | T060, T090 |
| A41 | MEDIA | resuelto con efecto nuevo (→ A51) | design.md, T083 |
| A45 | ALTA | resuelto con efecto nuevo (→ A52) | T050 |
| A47 | MEDIA | resuelto con efecto nuevo (→ A51, A53) | plan TM17–TM19 |

## Hallazgos nuevos
| ID | Categoría | Severidad | Ubicación | Hallazgo | Corrección |
|---|---|---|---|---|---|
| A51 | Inconsistencia | MEDIA | plan TM19, T083 | "Pegar código" prohibido en producción chocaba con la decisión del usuario (respaldo si falta permiso o módulo) | TM19 cubre solo el login y los datos falsos; "pegar código" es respaldo validado por el servidor — corregido |
| A52 | Reglas / P3 | MEDIA | T050 | Sin `depende: T069` ni detalle de la clave `app` | Añadidos — corregido |
| A53 | Seguridad TM17 | MEDIA | T069, T028, plan TM17 | CSP sin `script-src`/`style-src` ni forma de fijar `connect-src`; sin revisión de violaciones | Directivas definidas y revisión manual en T028 — corregido |
| A54 | Reglas | BAJA | T060 | Registrar la licencia exigía un cuarto archivo | ADR 0007 pasa a los archivos de T060 y `secrets.example.h` a T065 — corregido |
| A55 | Inconsistencia | BAJA | tasks Constitution Check y Cobertura | P3, P10, P11, CA22 y TM3 desactualizados | Actualizados — corregido |
| A56 | Contrato | BAJA | `API_IOT.md` `qr/validar` | Sin el límite de 200 caracteres | Añadido — corregido |
| A57 | Residuo | BAJA | T090 | Pedía aclaraciones ya hechas | Quitado — corregido |
| A58 | Cobertura P17 | BAJA | T081, T086 | Sin caso de datos "rotos" | Añadido — corregido |

## Decisiones pendientes del usuario
Ninguna.

## Aceptados
Aceptados por el usuario en rondas anteriores y vigentes (notas en sus tareas vivas):
- **A26** → nota de T045
- **A27** → nota de T041
- **A28** → nota de T034, T038
- **A30** → nota de T061, T062, T067
- **A31** → nota de T060
- **A34** → nota de T040, T048
- **A26** → roadmap: `DELETE /citas/:id` sin manejo de 1451
