---
spec: 021-asiento-por-pulsacion
status: approved   # aprobado con la spec por el usuario (2026-11-12)
constitution_version: 1.0.0
created: 2026-11-12
---

# Plan · 021 Maqueta: asiento por pulsación

## Enfoque técnico
Solo cambia el firmware del ESP32. En `lib/logica` (C++ puro, probado en `native`), una clase `PulsacionAsiento`
sustituye al `Antirrebote` de 500 ms en los asientos. Cuenta cuánto lleva presionado el botón y, al cumplir
`PULSACION_ASIENTO_MS` (2 s), alterna el estado una sola vez por pulsación. Una suelta breve (menos de 100 ms)
no reinicia la cuenta, para tolerar el rebote del contacto. El estado de los 6 asientos se guarda en la
memoria no volátil en cada cambio y se lee al arrancar (CA7). La regla de luces y ventiladores, el modo manual,
los eventos y la API no cambian.

## Constitution Check
| Principio | Resultado | Justificación / ajuste | Cómo se verifica |
|---|---|---|---|
| P1 Spec antes de implementar | ✅ | Spec 021 `approved` | manual: `aidd.py validate` |
| P2 Tests por feature | ✅ | Pruebas nativas de `PulsacionAsiento`; mismo esquema que la 019 (Docker para `native`) | test: `pio test -e native` |
| P3 Dependencias nuevas con ADR | ➖ | Ninguna | — |
| P4 Arquitectura con ADR | ➖ | Mismo firmware y mismos módulos | — |
| P5 Producción solo con aprobación | ➖ | Alcance local | — |
| P6 Rollback documentado | ✅ | Volver a subir el firmware anterior (`git revert` + `pio run -t upload`) | manual |
| P7 Migraciones compatibles | ➖ | Sin cambios de base | — |
| P8 Autorización en el servidor | ➖ | Sin rutas nuevas | — |
| P9 Entrada validada y SQL con `?` | ➖ | Sin entradas nuevas en la API | — |
| P10 Secretos fuera del repo | ➖ | Sin secretos nuevos | — |
| P11 Sin vulnerabilidades críticas o altas | ➖ | Sin dependencias nuevas | — |
| P12 Modelo de amenazas | ➖ | No aplica: botón físico, mismos eventos y clave de la 019 | — |
| P13 Auditoría de datos sensibles | ➖ | La ocupación se registra igual que en la 019 | — |
| P14 Correlación por petición | ➖ | Sin cambios en la API | — |
| P15 Logs sin datos sensibles | ✅ | Los logs del firmware siguen sin clave ni contraseña | manual: revisión del diff |
| P16 Accesibilidad | ➖ | Sin pantallas | — |
| P17 Sin lógica de negocio en vistas | ➖ | Sin pantallas | — |
| P18 Metadatos por ruta indexable | ➖ | Sin rutas | — |
| P19 Noindex fuera de lo público | ➖ | Sin rutas | — |
| P20 Solo sistema de diseño | ➖ | Sin pantallas | — |

## Cambios por módulo
| Módulo | Cambio | Riesgo |
|---|---|---|
| `maqueta-iot/firmware/lib/logica` | `PulsacionAsiento` (alternar tras 2 s, una vez por pulsación, tolerancia a rebote) | bajo |
| `maqueta-iot/firmware/include/config.h` | `PULSACION_ASIENTO_MS = 2000`, `SUELTA_MINIMA_MS = 100` | bajo |
| `maqueta-iot/docs/API_IOT.md` | Fila de `PULSACION_ASIENTO_MS` en la tabla §1 (constante del firmware) | bajo |
| `maqueta-iot/firmware/src/memoria.cpp`, `include/memoria.h` | Guardar y leer la ocupación de los asientos | bajo |
| `maqueta-iot/firmware/src/main.cpp` | Usar `PulsacionAsiento` y restaurar la ocupación al arrancar | bajo |

## Contratos y datos
Sin cambios en los endpoints ni en los eventos: un cambio de asiento sigue siendo el evento `asiento`.
`API_IOT.md` solo añade la constante del firmware a la tabla §1.

## Estrategia de pruebas
Pruebas nativas (Unity) de `PulsacionAsiento`: 2 s alterna, menos de 2 s no, una sola vez por pulsación,
alternar de vuelta, suelta breve tolerada y desborde de `millis()`. Verificación manual en la placa con el
botón (CA1–CA7).

## Modelo de amenazas
No aplica: no hay entradas externas ni datos nuevos; el botón es físico y los eventos son los de la 019.

## Trazabilidad
| Criterio de aceptación | Cambio(s) | Test(s) |
|---|---|---|
| CA1: 2 s ocupa y se mantiene | `lib/logica`, `main.cpp` | `test_021_dos_segundos_alterna_y_se_mantiene_al_soltar` · verificación manual: botón en la placa |
| CA2: 2 s libera | `lib/logica` | `test_021_otra_pulsacion_de_dos_segundos_libera` |
| CA3: menos de 2 s no cambia | `lib/logica` | `test_021_una_pulsacion_corta_no_cambia` |
| CA4: una vez por pulsación | `lib/logica` | `test_021_mantenerla_mas_tiempo_cambia_una_sola_vez` |
| CA5: registro, app y sin conexión | `main.cpp` (mismo evento) | verificación manual: Sala de la app y con la API detenida |
| CA6: modo manual | sin cambios (020) | `test_020_*` existentes · verificación manual |
| CA7: conserva tras reinicio | `memoria.cpp`, `main.cpp` | verificación manual: reiniciar con EN y comprobar con `e` |
| RNF: menos de 1 s | `lib/logica`, `main.cpp` | `test_021_*` (el cambio ocurre en la misma lectura de los 2 s) · verificación manual |

## Observabilidad
No aplica: sin datos sensibles ni permisos; el monitor serie sigue mostrando `[asiento] A1 ocupado/libre`.

## Descubribilidad
No aplica: la spec no crea ni cambia rutas públicas.

## Rollout
- Feature flag: no aplica (local).
- Orden: firmware (`pio run -t upload`).
- Rollback: volver a subir el firmware anterior.

## Decisiones (→ ADR si son arquitectónicas)
- El cambio se aplica al cumplir los 2 s con el botón presionado (supuesto de la spec).
- Una suelta de menos de 100 ms no reinicia la cuenta (rebote del contacto).
- La ocupación se guarda en flash solo cuando cambia (pocas escrituras).

## Impacto en arquitectura
- Ninguno en `docs/architecture.md` más allá de lo que documente la 019 (T090).

## Riesgos y mitigaciones
- Desgaste de la flash por escrituras: solo se escribe al cambiar un asiento (decenas de veces por sesión).
