---
result: pass
round: 2
mode: delta
constitution_version: 1.0.0
date: 2026-11-10
spec_sha: ced88235f4d6
plan_sha: 9ff528b59a06
tasks_sha: 5af601b9d534
---

# Análisis · 019 Maqueta del consultorio: acceso con QR, sala de espera y turno

## Resumen
Pasa. La ronda 2 (delta, con subagente porque el diff superaba 30 KB) confirma 24 de 25 hallazgos
de la ronda 1 resueltos y A25 con un residuo menor; las correcciones introdujeron 9 hallazgos
medios o bajos, sin críticos ni altos. A29 y A32 se corrigieron antes de cerrar; el resto se
acepta para `/implement` como notas de tarea.
Conteo de hallazgos abiertos: CRÍTICA 0 · ALTA 0 · MEDIA 4 · BAJA 3

## Cobertura
| Métrica | Valor |
|---|---|
| Criterios con tarea de test e implementación | 27 / 27 |
| Amenazas con control y test | 16 / 16 |
| Principios de la constitución evaluados | 20 / 20 (ronda 1) |

## Seguimiento de rondas anteriores
| ID | Severidad | Estado | Evidencia |
|---|---|---|---|
| A1 | CRÍTICA | resuelto con efecto nuevo (→ A28) | T022, T014, plan TM6 |
| A2 | ALTA | resuelto (test explícito → A34) | `API_IOT.md` §4, plan Modelo de datos |
| A3 | ALTA | resuelto con efecto nuevo (→ A26) | plan Modelo de datos, spec Decisiones |
| A4 | ALTA | resuelto con efecto nuevo (→ A30) | T061, T062, T067, contrato "Dispositivo sin red" |
| A5 | ALTA | resuelto | T050 |
| A6 | ALTA | resuelto | T039, T095 |
| A7 | ALTA | resuelto | spec Decisiones, plan P13 |
| A8 | ALTA | resuelto | T029, T051, plan P16 |
| A9 | ALTA | resuelto | T056, plan P7 |
| A10 | ALTA | resuelto | T053, T058, plan P15, TM10 |
| A11–A24 | MEDIA/BAJA | resueltos (A13 → A31; A17 → A27; A19 → A29) | ver `history/analysis.r1.md` y diff |
| A25 | BAJA | resuelto con residuo (→ A33) | plan P17, P20 |

## Hallazgos nuevos
| ID | Categoría | Severidad | Ubicación | Hallazgo | Corrección |
|---|---|---|---|---|---|
| A26 | Conflicto | MEDIA | plan Modelo de datos; `citas.routes.js` `DELETE /:id` | Con RESTRICT, borrar por API una cita con registros da 500; no hay test de la desactivación de un usuario con registros | Aceptado: roadmap (ruta sin uso en la web) y test en T045 |
| A27 | Ambigüedad | MEDIA | spec CA27; plan etapa calculada | Cita cancelada estando en consulta o atendida | Regla del usuario: la cancelación no saca a un paciente en consulta; sigue hasta "Finalizar" (test en T041) |
| A28 | Ambigüedad | MEDIA | T034, T014, plan P17 | `formato_invalido` podría implementarse como 400 sin registro; sin tope de longitud | Aceptado: nota de T034 y T014 |
| A29 | Inconsistencia | MEDIA | `API_IOT.md` sala | Comentario `//` en JSON y formas de cita sin declarar | Corregido en el contrato antes de cerrar |
| A30 | Ambigüedad | MEDIA | contrato "Dispositivo sin red"; T061, T062, T067 | Dos fuentes de secuencia; cadencia de escritura en flash; selección de config sin prueba nativa | Aceptado: notas de T061, T062 y T067 |
| A31 | Seguridad P3 | BAJA | ADR 0007 | `mockwebserver3` fuera de la prueba de concepto; licencia de ESP32Servo | Aceptado: notas de T003 y T060 |
| A32 | Calidad | BAJA | T022, T039, T029 | `depende:` dentro de la nota; T029 en CA22 | Corregido antes de cerrar |
| A33 | Inconsistencia | BAJA | T095, plan P17/P20, spec | Residuos de redacción | Aceptado: spec y plan (T090) |
| A34 | Cobertura | BAJA | T040, T048 | Sin test del folio; simulador sin envío inmediato | Aceptado: notas de T040 y T048 |

## Decisiones pendientes del usuario
Ninguna.

## Aceptados
Aceptados por el usuario el 2026-11-10:
- **A26** → nota de T045: test de que borrar un usuario con registros lo desactiva y no elimina filas de `registro_*`
- **A26** → roadmap: `DELETE /citas/:id` sin manejo de 1451 (ruta sin uso en la web)
- **A27** → nota de T041: una cita cancelada con `etapa_iot` `en_consulta` sigue en consulta y se puede finalizar; `atendida` no vuelve a sala; test de ambos casos
- **A28** → nota de T034, T014: `formato_invalido` responde 200 con motivo y se registra; `qr` con más de 200 caracteres → `formato_invalido`; el aviso de la app no sustituye al resultado de la API
- **A30** → nota de T061, T062, T067: la secuencia inicial es el máximo entre la guardada y `ultimaSecuencia` de config; se escribe en flash como mucho cada 10 eventos o al confirmar un lote; la elección entre config guardada y por defecto vive en `lib/logica` con prueba nativa
- **A31** → nota de T003, T060: `mockwebserver3` se comprueba al compilar en T003 y la frase de la prueba de concepto del ADR se precisa; T060 registra la licencia de ESP32Servo en el ADR 0007
- **A33** → spec: unificar "~24 criterios" y el orden de CA27; plan P17/P20 se aclaran al cerrar (T090)
- **A34** → nota de T040, T048: test del folio (`C001`, `C042`, `C1234`); el simulador envía eventos al instante y reintenta
