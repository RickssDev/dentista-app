---
spec: 020-control-manual-sala
status: approved   # aprobado con la spec ("hazlo, te apruebo", 2026-11-10)
constitution_version: 1.0.0
created: 2026-11-10
---

# Plan · 020 Maqueta del consultorio: control manual de la sala

## Enfoque técnico
Se extiende el módulo `iot` de la 019 sin piezas nuevas. La sala guarda un **modo** (`automatico` o
`manual`) y el estado real de cada luz y ventilador; dos endpoints de personal (`PUT /sala/modo` y
`PUT /sala/dispositivos/:codigo`) validan, guardan, registran quién lo hizo y encolan una orden
(`MODO` o `DISPOSITIVO`) por el canal de comandos que ya consulta el ESP32. En manual el firmware deja
de decidir luz y ventilador por el asiento y obedece las órdenes; al volver a automático recalcula todo
desde los asientos. El contrato pasa a [`API_IOT.md` 1.1.0](../../../maqueta-iot/docs/API_IOT.md).
Siguiendo las fases del módulo, primero se construye en la app con el repositorio falso (lo que el
usuario quiere ver ya) y después backend, conexión y firmware.

## Constitution Check
| Principio | Resultado | Justificación / ajuste | Cómo se verifica |
|---|---|---|---|
| P1 Spec antes de implementar | ✅ | Spec y diseño `approved` | manual: `aidd.py validate` |
| P2 Tests por feature | ✅ | Cada CA con test (Vitest en la app, Jest en el backend, Unity en el firmware); misma excepción de CI de la 019 (A22) | test: suites en verde por tarea |
| P3 Dependencias nuevas con ADR | ➖ | Ninguna dependencia nueva | — |
| P4 Arquitectura con ADR | ➖ | Mismos clientes, canal y autenticación de ADR 0006 | — |
| P5 Producción solo con aprobación | ➖ | Alcance solo local | — |
| P6 Rollback documentado | ✅ | Ver Rollout | manual: respaldo local antes de migrar (T020) |
| P7 Migraciones compatibles | ✅ | Solo expand: tabla y columnas nuevas con valor por defecto | test: `backend/scripts/probar-migraciones.sh` (T020) |
| P8 Autorización en el servidor | ✅ | Las dos rutas con `verifyToken` + `authorizeRoles('Administrador','Asistente')` | test: `iot.control.test.js` 401/403 (T021) |
| P9 Entrada validada y SQL con `?` | ✅ | Lista blanca de `modo`, código del catálogo de la sala y `encendido` booleano; SQL solo en `iot.repository.js` | test: `iot.control.test.js` (CA11) |
| P10 Secretos fuera del repo | ➖ | No hay secretos nuevos | — |
| P11 Sin vulnerabilidades críticas o altas | ➖ | Sin dependencias nuevas | — |
| P12 Modelo de amenazas | ✅ | Sección "Modelo de amenazas" | test: uno por `TM#` |
| P13 Auditoría de datos sensibles | ✅ | Cada cambio de modo o dispositivo queda en los registros (solo anexado) con usuario (CA12); la excepción de la 019 sigue igual | test: `iot.control.test.js` (CA12), `repositorioFalso.test.js` |
| P14 Correlación por petición | ✅ | Las rutas nuevas cuelgan del router `/iot`, que ya monta `requestId` | test: `iot.request-id.test.js` sin cambios |
| P15 Logs sin datos sensibles | ✅ | No se añaden logs con datos sensibles | test: `iot.logs.test.js` sin cambios |
| P16 Accesibilidad WCAG 2.1 AA | ✅ | Estado en texto + icono; botones ≥ 48 px con la regla de `tema.css`; selector como grupo de radio | test: `ControlSala.test.jsx` (textos, `aria-checked`); `reglas.test.js`; manual: celular a 390 px (T005) |
| P17 Sin lógica de negocio en vistas | ✅ | La app muestra `modo`, `luz` y `encendido` tal como llegan; quién puede cambiar qué lo decide el repositorio (falso o API) | test: `Sala.test.jsx` da una luz encendida con el asiento libre y espera verla así |
| P18 Metadatos por ruta indexable | ➖ | Sin rutas públicas | — |
| P19 Noindex fuera de lo público | ➖ | Sin rutas web | — |
| P20 Solo sistema de diseño | ✅ | Clases nuevas en `tema.css` con tokens existentes | test: `reglas.test.js` |

## Cambios por módulo
| Módulo | Cambio | Riesgo |
|---|---|---|
| `maqueta-iot/docs/API_IOT.md` | Versión 1.1.0 (modo, luz, endpoints, órdenes, evento `luz`, registros con usuario) | bajo |
| `maqueta-iot/app/src/datos/` | `contrato.js` (`modo`, `luz`); `repositorioFalso.js`: `cambiarModo`, `cambiarDispositivo`, regla manual y registros | bajo |
| `maqueta-iot/app/src/componentes/ControlSala.jsx` (nuevo) | `SelectorModo` y `PanelDispositivos` | bajo |
| `maqueta-iot/app/src/paginas/Sala.jsx` | Selector, botón, panel; la celda muestra `luz` real | bajo |
| `maqueta-iot/app/src/paginas/Registros.jsx` | Textos de luz, modo y ventilador manual con usuario | bajo |
| `maqueta-iot/app/src/estilos/tema.css` | `.selector-modo`, `.panel-dispositivos`, `.fila-dispositivo` | bajo |
| `backend/db/migrations/004_iot_control_manual.sql` (nuevo) | `iot_sala.modo`, `iot_asientos.luz_encendida`, tipos de comando y de registro | medio |
| `backend/src/modules/iot/` | rutas, validación, service y repository de modo y dispositivos; órdenes; evento `luz` | medio |
| `maqueta-iot/app/src/datos/repositorioApi.js` | `cambiarModo`, `cambiarDispositivo` (fase 4) | bajo |
| `maqueta-iot/firmware/lib/logica/` y `src/` | Regla manual, órdenes `MODO`/`DISPOSITIVO`, evento `luz` | medio |
| `maqueta-iot/simulador/` | Responde a las órdenes nuevas | bajo |

## Contratos y datos
Contrato completo en `API_IOT.md` 1.1.0. Resumen:
- `GET /sala` añade `modo` y `asientos[].luz`.
- `PUT /sala/modo` `{ modo }` → sala · 400.
- `PUT /sala/dispositivos/:codigo` `{ encendido }` → sala · 409 "La sala está en automático" · 404 · 400.
- Órdenes `MODO { modo }` y `DISPOSITIVO { codigo, encendido }`.
- Evento del dispositivo `luz`.
- Registros de asientos y ventiladores con `usuario` y los estados `luz_*` y `modo_*`.

Migración `004` (solo expand): `modo` con valor por defecto `automatico` en la fila de la sala,
`luz_encendida` con valor por defecto 0 por asiento, y ampliación de los tipos de comando y registro.

### Pantallas (app)
- **Sala:** el selector de modo va bajo la ocupación. En manual se ven el aviso, el botón
  "Controlar dispositivos" y el panel. Estados: cargando, enviando ("Enviando…"), error en el aviso
  del panel, y maqueta sin conexión ("Se aplicará cuando la maqueta vuelva").
- **Registros:** "A1 · Luz encendida · por Ana R.", "Sala en modo manual · por Ana R." y
  "V1 encendido · por Ana R.".

## Estrategia de pruebas
- **App (Vitest + Testing Library, consultas por texto):** el repositorio falso cubre modo, rechazo
  en automático, regla manual, registros y códigos inválidos. Los componentes cubren el selector,
  el panel (filas, estados, envío, error, sin conexión y Cerrar) y la integración en Sala.
- **Backend (Jest + supertest):** `iot.control.test.js` (permisos, validación, 409, órdenes
  encoladas, registros con usuario, el modo compartido) y `iot.dispositivo.test.js` (evento `luz`).
- **Firmware (Unity nativo):** la regla de `logica` en automático y manual, y las órdenes.

## Modelo de amenazas
| ID | Amenaza (STRIDE) | Categoría OWASP | Componente | Control | Test |
|---|---|---|---|---|---|
| TM1 | Elevation: un Paciente o una persona sin sesión cambia el modo o un dispositivo | A01:2021 · API5:2023 | rutas `/sala/modo`, `/sala/dispositivos` | `verifyToken` + `authorizeRoles('Administrador','Asistente')` | `iot.control.test.js` 401/403 (CA10) |
| TM2 | Tampering: un código inexistente, una puerta o un estado no booleano | A03:2021 · API8:2023 | validación | El código se busca en el catálogo de la sala (asientos habilitados y ventiladores instalados); `modo` y `encendido` por lista blanca; si no, 404/400 y no se guarda nada | `iot.control.test.js` (CA11); `repositorioFalso.test.js` |
| TM3 | Repudiation: nadie sabe quién apagó algo | A09:2021 | registros | Registro con usuario del JWT, solo anexado | `iot.control.test.js` (CA12) |

## Trazabilidad
| Criterio de aceptación | Cambio(s) | Test(s) |
|---|---|---|
| CA1: ver y cambiar el modo | `Sala.jsx`, `ControlSala.jsx` | `ControlSala.test.jsx`, `Sala.test.jsx` · verificación manual: celular a 390 px, selector visible sin desplazarse |
| CA2: en automático no hay panel | `Sala.jsx` | `Sala.test.jsx` |
| CA3: a manual conserva estados y aparece el botón | repositorio falso, service, firmware | `repositorioFalso.test.js`, `Sala.test.jsx`, `iot.control.test.js`, `test_logica` |
| CA4: a automático todo sigue al asiento | repositorio falso, service, firmware | `repositorioFalso.test.js`, `iot.control.test.js`, `test_logica` |
| CA5: el modo es de la sala | service (fila única) | `iot.control.test.js` (dos usuarios), `repositorioFalso.test.js` |
| CA6: el panel lista luces habilitadas y ventiladores, sin puertas | `ControlSala.jsx` | `ControlSala.test.jsx` |
| CA7: cambiar un dispositivo y aviso sin conexión | `ControlSala.jsx`, repositorio, firmware | `ControlSala.test.jsx`, `iot.control.test.js` (orden encolada), `test_logica` |
| CA8: en manual sentarse no cambia luz ni ventilador | repositorio falso, firmware, service (evento `asiento` no recalcula) | `repositorioFalso.test.js`, `test_logica`, `iot.dispositivo.test.js` |
| CA9: rechazo en automático | repositorio falso, service | `repositorioFalso.test.js`, `ControlSala.test.jsx`, `iot.control.test.js` |
| CA10 (abuso): sin rol | rutas | `iot.control.test.js` |
| CA11 (abuso): código o estado inválido | validación, repositorio falso | `iot.control.test.js`, `repositorioFalso.test.js` |
| CA12: auditoría con usuario | repository, `Registros.jsx` | `iot.control.test.js`, `repositorioFalso.test.js`, `Registros.test.jsx` |
| TM1 | rutas | `iot.control.test.js` |
| TM2 | validación | `iot.control.test.js` |
| TM3 | repository | `iot.control.test.js` |
| RNF: contraste, 48 px, texto + icono | `tema.css` | `reglas.test.js`, `ControlSala.test.jsx` |
| RNF: solo tokens | `tema.css` | `reglas.test.js` |

## Observabilidad
- Logs nuevos: ninguno con datos; los errores siguen el manejador de la 019.
- Eventos de auditoría: cambio de modo y cambio de dispositivo → `iot.service.js` → `iot.control.test.js`.
- Métricas y alertas: no aplica (local).
- Verificación: pestañas Asientos y Ventiladores de Registros.

## Descubribilidad
No aplica: la spec no crea ni cambia rutas públicas (solo la app del personal).

## Rollout
- Feature flag: no aplica (local).
- Orden: contrato → app con datos falsos → migración 004 → backend → app↔API → firmware.
- Compatibilidad: un firmware sin la 020 ignora las órdenes `MODO`/`DISPOSITIVO` (las deja vencer);
  la sala arranca en automático.
- Rollback: revertir los commits y restaurar el respaldo local previo a la migración 004.
- Métricas: no aplica.

## Decisiones (→ ADR si son arquitectónicas)
- **Botón con la acción en lugar de un interruptor** (design.md): se entiende sin color y se puede
  consultar por texto en los tests.
- **El código del dispositivo es el del asiento para la luz (`A1`) y el del ventilador (`V1`):** no
  hay que inventar un catálogo nuevo.
- **El modo vive en el servidor y se envía al ESP32 como orden**; el ESP32 arranca en automático
  (lo seguro) y recibe el modo al reconectar (supuesto de la spec).
- **Primero con el repositorio falso** (fase 2 del módulo), como la 019.

## Impacto en arquitectura
- `docs/architecture.md` → sección del módulo IoT: modo de la sala y órdenes nuevas (T090).

## Riesgos y mitigaciones
- **El firmware se queda en manual si pierde una orden `MODO`:** la orden se reintenta hasta el ack
  o hasta que vence. Al reconectar, el ESP32 pide `config`, que incluye el modo.
- **Registros más ruidosos:** los manuales llevan usuario, así que se distinguen de los del asiento.
