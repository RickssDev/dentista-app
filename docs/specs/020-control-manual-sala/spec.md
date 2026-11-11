---
id: 020
slug: control-manual-sala
status: approved
created: 2026-11-10
extends: [019]
---

# 020 · Maqueta del consultorio: control manual de la sala

## Problema
En la maqueta (spec 019) las luces de los asientos y los ventiladores solo siguen a los asientos: se
encienden cuando alguien se sienta y se apagan cuando se levanta. Durante la presentación, o si un
sensor falla, el personal no puede encender o apagar un dispositivo desde la app. Afecta al
personal (Administrador y Asistente) que opera la maqueta.

## Historias de usuario
- H1 · Como personal, quiero cambiar la sala entre modo automático y manual para decidir si las
  luces y los ventiladores siguen a los asientos o los controlo yo.
- H2 · Como personal, en modo manual quiero encender y apagar cada luz de asiento y cada ventilador
  desde un panel, para probar o demostrar la maqueta sin que nadie se siente.
- H3 · Como personal, quiero volver a automático para que todo siga otra vez a los asientos.

## Criterios de aceptación
**Modo de la sala (H1, H3)**
- [ ] CA1 · Dado el personal en la pantalla de sala, cuando la abre, entonces ve el modo actual de
  la sala ("Automático" o "Manual") con texto e icono, y puede cambiarlo.
- [ ] CA2 · Dada la sala en automático, cuando el personal la mira, entonces no aparece el panel de
  control ni su botón; las luces y los ventiladores siguen a los asientos como en la 019 (CA8–CA10).
- [ ] CA3 · Dada la sala en automático, cuando el personal cambia a manual, entonces en 5 s o menos
  la maqueta deja de seguir a los asientos y conserva el estado que tenía cada luz y ventilador; en
  la app aparece el botón "Controlar dispositivos".
- [ ] CA4 · Dada la sala en manual, cuando el personal vuelve a automático, entonces en 5 s o menos
  cada luz y ventilador vuelve a reflejar si su asiento está ocupado.
- [ ] CA5 · Dado un cambio de modo hecho por un miembro del personal, cuando otro mira la sala, entonces
  ve el mismo modo (el modo es de la sala, no de cada celular).

**Panel de control (H2)**
- [ ] CA6 · Dada la sala en manual, cuando el personal abre "Controlar dispositivos", entonces ve cada
  luz de asiento habilitado y cada ventilador instalado, con su estado ("Encendido"/"Apagado") y un
  control para cambiarlo; las puertas no aparecen.
- [ ] CA7 · Dado el panel abierto, cuando el personal cambia una luz o un ventilador, entonces la
  maqueta lo cambia en 5 s o menos y el panel y la sala muestran el nuevo estado; si la maqueta está
  sin conexión, el panel lo avisa y el cambio se aplica cuando vuelva.
- [ ] CA8 · Dada la sala en manual, cuando alguien se sienta o se levanta, entonces se sigue
  registrando la ocupación del asiento, pero su luz y su ventilador no cambian solos.
- [ ] CA9 · Dada la sala en automático (por ejemplo, porque otro miembro del personal la cambió),
  cuando alguien intenta cambiar un dispositivo, entonces el cambio se rechaza con el mensaje "La
  sala está en automático".

**Abuso**
- [ ] CA10 (abuso) · Dada una cuenta de Paciente o una persona sin sesión, cuando intenta cambiar el
  modo o un dispositivo, entonces se rechaza y no cambia nada.
- [ ] CA11 (abuso) · Dado un dispositivo inexistente, una puerta o un estado inválido, cuando se pide
  cambiarlo, entonces se rechaza y no cambia nada.

## Fuera de alcance
- Abrir o cerrar puertas desde el panel (siguen siendo solo por QR y "Llamar siguiente").
- Modo manual por asiento o por dispositivo: el modo es de toda la sala.
- Programar horarios o escenas (encender varios a la vez con un solo toque).
- Regular la velocidad de los ventiladores o la intensidad de las luces: solo encendido/apagado.
- Control manual desde la web del panel.

## Seguridad y privacidad
- Datos sensibles involucrados: ninguno nuevo (estado de dispositivos de la maqueta y quién lo cambió).
- Quién puede hacer qué: Administrador y Asistente → cambiar el modo y los dispositivos. Paciente y
  personas sin sesión → nada. La maqueta → recibe las órdenes y reporta su estado, como en la 019.
- Casos de abuso: ver CA10–CA11.

## Auditoría
- [ ] CA12 · Dado un cambio de modo o de un dispositivo, cuando ocurre, entonces queda registrado
  quién lo hizo, qué cambió (modo, o dispositivo y nuevo estado) y cuándo; se ve en los registros
  históricos del Administrador y nadie puede editarlo ni borrarlo desde la aplicación.

## Diseño
En la pantalla Sala (spec 019), bajo la ocupación: un selector "Automático / Manual" visible de un
vistazo. En manual, un botón "Controlar dispositivos" abre un panel (sobre la sala) con una fila por
luz y por ventilador: nombre (A1…A6, V1…), estado en texto e icono y un interruptor; "Cerrar" lo
cierra. Mismo sistema de diseño que la app: [docs/design/system.md](../../design/system.md).

## Criterios de diseño
Modo: operar · umbral 80 · mínimo por punto 3 · presupuesto 5 candidatos.

| ID | Qué se mide | Objetivo | Sale de |
|---|---|---|---|
| K1 | Modo de la sala visible sin desplazarse | visible a 390 px | CA1 |
| K2 | Estado de cada dispositivo entendible sin color | texto + icono por fila | CA6, CA7 |

## Requisitos no funcionales
- Contraste ≥ 4.5:1, objetivos táctiles ≥ 48 px y estados con texto e icono (P16).
- Solo tokens del sistema de diseño (P20).

## Preguntas abiertas
(ninguna)

## Decisiones
| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-11-10 | brecha | ¿Qué manda en manual: la orden o el asiento? | En manual manda la orden hasta volver a automático; el modo es de toda la sala | usuario |
| 2026-11-10 | brecha | ¿Dónde se elige el modo y dónde se controlan los dispositivos? | Selector en Sala; en manual, botón que abre un panel; en automático no hay panel | usuario |
| 2026-11-10 | brecha | ¿Quién puede usarlo? | Administrador y Asistente | usuario |
| 2026-11-10 | brecha | ¿Qué dispositivos? | Luces de asientos y ventiladores; las puertas no | usuario |
| 2026-11-10 | supuesto | ¿Qué estado conservan los dispositivos al pasar a manual? | El que tenían en ese momento | agente |
| 2026-11-10 | supuesto | Si la maqueta se reinicia sin conexión estando en manual | Arranca en automático (lo seguro) y aplica el modo de la sala al reconectar | agente |
| 2026-11-10 | implícita | Tiempos (≤ 5 s) | Los de la 019 (CA4, CA11 de la 019) | `docs/specs/019-consultorio-iot-acceso/spec.md` |
| 2026-11-10 | brecha | Spec separada de la 019 | La 019 ya usa todos sus números de tarea; esta la extiende | agente (regla de `/tasks`) |

## Notas para /plan
- Cambia la regla local del firmware de la 019 (CA8–CA10): en manual el ESP32 no enciende ni apaga
  luz y ventilador por el asiento. Nuevas órdenes para el ESP32 (modo de la sala y estado de un
  dispositivo) por el mismo canal de comandos; contrato `API_IOT.md` → versión 1.1.0.
- App: selector y panel en `maqueta-iot/app/src/paginas/Sala.jsx` (o un componente propio), con el
  repositorio falso primero, como la fase 2 de la 019.
- Registros: los cambios manuales también aparecen en las pestañas de asientos y ventiladores, con
  el usuario.

## Historial
| Fecha | Cambio | Motivo |
|---|---|---|
| 2026-11-10 | Aprobada | Revisión del usuario ("hazlo, te apruebo") |
