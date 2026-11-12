---
spec: 021-asiento-por-pulsacion
plan: plan.md
impl_base: 5b44a7a
status: approved   # aprobado con la spec por el usuario (2026-11-12)
---

# Tareas · 021 Maqueta: asiento por pulsación

Formato:
`- [ ] T### [P] <verbo + qué> — <archivos> — hecho cuando: <criterio> — cubre: CA# — depende: T###`

## Constitution Check
Ver [plan.md](plan.md): la prueba va antes del cambio; no hay dependencias, datos ni rutas nuevas.

## Preparación
- [x] T001 Añadir las constantes de la pulsación — `maqueta-iot/firmware/include/config.h`, `maqueta-iot/docs/API_IOT.md` — hecho cuando: `PULSACION_ASIENTO_MS` y `SUELTA_MINIMA_MS` existen en `config.h` y la tabla §1 del contrato lista `PULSACION_ASIENTO_MS`
  - nota: la constante es del firmware: la API no la manda en `config`, así que no cambia el contrato de los endpoints

## Tests (antes de implementar)
- [x] T002 Probar la pulsación de asiento en la lógica — `maqueta-iot/firmware/test/test_logica/test_main.cpp`, `maqueta-iot/firmware/lib/logica/logica.h` — hecho cuando: `pio test -e native` falla por la razón esperada — cubre: CA1, CA2, CA3, CA4
  - nota: 8 casos nuevos; con la firma vacía fallan 7 (el de la pulsación corta pasa porque no espera cambios; se comprueba rompiendo el código en T003)

## Implementación
- [x] T003 Implementar `PulsacionAsiento` — `maqueta-iot/firmware/lib/logica/logica.cpp` — hecho cuando: T002 pasa — cubre: CA1, CA2, CA3, CA4 — depende: T002
  - nota: 41 pruebas nativas en verde; comprobado rompiéndolo (alternar sin esperar los 2 s → fallan 5, entre ellas la de la pulsación corta, que pasaba con la firma vacía) y restaurado
- [x] T004 Guardar y leer la ocupación de los asientos — `maqueta-iot/firmware/src/memoria.cpp`, `maqueta-iot/firmware/include/memoria.h` — hecho cuando: `pio run` compila — cubre: CA7 — depende: T001
  - nota: `pio run` compila. La ocupación va en un byte (un bit por asiento) en `Preferences`; se escribe solo cuando cambia un asiento
- [x] T005 Usar la pulsación y restaurar la ocupación en el loop — `maqueta-iot/firmware/src/main.cpp` — hecho cuando: `pio run` y `pio test -e native` pasan · verificación manual: en la placa, 2 s ocupa y suelto sigue ocupado, 2 s libera, una pulsación corta no cambia, en Sala de la app se ve, sin API sigue funcionando y tras reiniciar con EN el asiento conserva su estado — cubre: CA1, CA2, CA3, CA4, CA5, CA6, CA7 — depende: T003, T004
  - nota: 2026-11-12 — código listo: `pio run` y `pio test -e native` (41) pasan, sin `delay()` en el loop; subido a la placa por COM7. Pendiente la verificación manual del usuario (incluida A1: conservar el estado tras reiniciar con EN)
  - nota: verificación manual OK 2026-11-12 (usuario): "me fue bien, salió según lo planeado". 2 s ocupa y se mantiene al soltar, 2 s libera, una pulsación corta no cambia, cambia una sola vez, se ve en la app, el modo manual se respeta y el estado se conserva al reiniciar (A1)

## Integración y documentación
- [ ] T090 Actualizar `docs/architecture.md` si cambió la estructura
- [ ] T091 Actualizar `docs/deployment.md` y `docs/observability.md` si cambiaron variables, entornos, pasos de deploy, logs, eventos de auditoría o métricas
- [ ] T092 Marcar spec como `implemented`

## Despliegue (lo ejecuta `/release`)
- [ ] T095 Desplegar a staging y verificar criterios de aceptación
  - Fuera de alcance (solo local): la verificación en la placa va en T005
- [ ] T096 Aprobación humana para producción
- [ ] T097 Desplegar a producción y vigilar métricas del plan (Rollout)
- [ ] T098 Marcar spec como `released`

## Cobertura
| Criterio | Tarea(s) de test | Tarea(s) de implementación |
|---|---|---|
| CA1 | T002, T005 | T003, T005 |
| CA2 | T002 | T003 |
| CA3 | T002 | T003 |
| CA4 | T002 | T003 |
| CA5 | T005 | T005 |
| CA6 | T005 | T005 |
| CA7 | T005 | T004, T005 |

| Cambio del plan (módulo) | Tarea(s) |
|---|---|
| `maqueta-iot/firmware/lib/logica` | T002, T003 |
| `maqueta-iot/firmware/include/config.h` | T001 |
| `maqueta-iot/docs/API_IOT.md` | T001 |
| `maqueta-iot/firmware/src/memoria.cpp`, `include/memoria.h` | T004 |
| `maqueta-iot/firmware/src/main.cpp` | T005 |

| Requisito no funcional | Tarea(s) de test o verificación manual (T095) |
|---|---|
| Menos de 1 s desde los 2 s | T002, T005 |
