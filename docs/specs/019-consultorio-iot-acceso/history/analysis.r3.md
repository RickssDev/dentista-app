---
result: fail
round: 3
mode: full
constitution_version: 1.0.0
date: 2026-11-10
spec_sha: b845b04ee9cd
plan_sha: 79b28f622df1
tasks_sha: db37ec4680fe
---

# Análisis · 019 Maqueta del consultorio — ronda 3 (cambio a Ionic)

## Resumen
Análisis completo (con subagente) tras rehacer plan y tareas para la app en Ionic + React. No pasa
por dos hallazgos altos (A45: dependencias de la app sin verificación automática; A48: P17 solo
manual en la app). Cobertura completa (27/27 criterios, 16/16 amenazas). Las correcciones se
aplicaron en spec, plan, diseño, tareas y contrato el mismo día; la ronda 4 las comprueba.
Conteo: CRÍTICA 0 · ALTA 2 · MEDIA 8 · BAJA 6

## Cobertura
| Métrica | Valor |
|---|---|
| Criterios con tarea viva de test e implementación | 27 / 27 |
| Amenazas con control y test | 16 / 16 (faltaban amenazas nuevas: A47) |
| Principios de la constitución evaluados | 20 / 20 |

## Seguimiento de rondas anteriores
| ID | Severidad | Estado | Evidencia |
|---|---|---|---|
| A26, A27, A30, A34 | MEDIA/BAJA | abiertos (→ A36): notas no escritas en sus tareas | tasks.md |
| A28 | MEDIA | abierto (→ A35): anclado en T014, obsoleta | tasks.md T014, T034 |
| A31 | BAJA | parcial (→ A37): `mockwebserver3` ya no aplica; falta registrar la licencia en T060 | ADR 0008 |
| A33 | BAJA | residuo (→ A37) | plan Riesgos, spec Decisiones, T090 |

## Hallazgos nuevos
| ID | Categoría | Severidad | Ubicación | Hallazgo | Corrección |
|---|---|---|---|---|---|
| A35 | Seguimiento | MEDIA | T034, T014 | La regla de `formato_invalido` (200 y registro) solo estaba en una tarea obsoleta | T034 y T038 lo exigen con su test |
| A36 | Seguimiento | BAJA | T040, T041, T045, T048, T061, T062, T067 | Notas aceptadas sin escribir | Notas añadidas |
| A37 | Seguimiento | BAJA | T060, plan, spec, T090 | Licencia de ESP32Servo, recuento de criterios, aclaración P17/P20 | Nota en T060, "27 criterios", T090 ampliada |
| A38 | Inconsistencia | MEDIA | plan, design.md, T077, T084 | Nombres de test distintos | Unificados en `reglas.test.js` y `TarjetaResultado.test.jsx` |
| A39 | Inconsistencia | MEDIA | `API_IOT.md` | Seguía con `Constantes.kt` y "app Android" | Contrato corregido; T073 compara la tabla §1 |
| A40 | Inconsistencia | BAJA | plan, spec, tasks, `.gitignore` | Restos de Kotlin y redacción | Corregidos; `.gitignore` en T070 |
| A41 | Inconsistencia | MEDIA | design.md, plan, T083 | Vista de cámara propia frente al lector de ML Kit | Usuario: lector de ML Kit; diseño y T083 alineados |
| A42 | Cobertura | MEDIA | T053 | Cliente HTTP sin test propio | T053 con `api.test.js` |
| A43 | Reglas | MEDIA | T069, T089 | Más de 3 archivos | Redistribuidos (lockfile y recursos copiados cuentan como generados) |
| A44 | Reglas | BAJA | T054, T079 | Faltaba `depende: T078` | Añadido |
| A45 | Constitución P3 | ALTA | T069, `cadena-suministro.test.js` | Dependencias de la app solo verificadas a mano | T050 amplía el test a `maqueta-iot/app` |
| A46 | Seguridad P11 | MEDIA | T069, plan P11 | Sin auditoría de la app | `npm audit` en T069 y línea base en el plan |
| A47 | Seguridad P12 | MEDIA | plan, modelo de amenazas | Sin amenazas del WebView, logs nativos ni modos de prueba en producción | TM17–TM19 con control y test |
| A48 | Constitución P17 | ALTA | T080, T081, T086, plan P17 | P17 solo manual en la app | Tests de página con datos "rotos" que se muestran tal cual |
| A49 | Seguridad P10 | BAJA | T069, T070 | Sin `git check-ignore` de la app Android | En T070 |
| A50 | Cobertura | BAJA | T028 | Guardas de ruta solo manuales | `App.test.jsx` en T028 |

## Decisiones pendientes del usuario
- A41: resuelto por el usuario el 2026-11-10 (lector de ML Kit).

## Aceptados
Ninguno nuevo; todos se corrigen en los artefactos.
