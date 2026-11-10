---
id: 019
slug: consultorio-iot-acceso
status: approved
created: 2026-11-10
extends: [005]
---

# 019 · Maqueta del consultorio: acceso con QR, sala de espera y turno

## Problema
La maqueta del consultorio (proyecto de entrega, uso solo local) debe mostrar cómo la clínica
controlaría el paso de los pacientes: hoy nadie verifica en la puerta que la persona tenga cita
ese día, la sala de espera no informa qué lugares están ocupados y no queda constancia de quién
entró a la sala o al consultorio ni cuándo. Afecta al personal de recepción (Administrador y
Asistente), a los pacientes y a la doctora. Sin esto, la maqueta no puede demostrar el flujo
completo del pizarrón (`maqueta-iot/docs/pizarron.jpg`).

## Historias de usuario
- H1 · Como paciente, quiero ver en mi portal el código QR de mi cita para presentarlo al llegar.
- H2 · Como personal de recepción, quiero escanear el QR de la cita con la app móvil para dejar
  pasar a la sala solo a quien tiene cita válida.
- H3 · Como paciente en la sala, quiero que al sentarme se encienda la luz de mi asiento y, si lo
  tiene, su ventilador, para saber que el lugar quedó registrado como ocupado.
- H4 · Como personal, quiero ver en la app el estado de la sala (asientos, ventiladores, pacientes
  en espera y conexión de la maqueta) para saber cuántos lugares quedan y quién sigue.
- H5 · Como personal, quiero llamar al siguiente paciente para que pase al consultorio.
- H6 · Como personal, quiero finalizar la consulta para dejar el consultorio libre, sin cerrar el
  expediente, que sigue siendo tarea de la doctora.
- H7 · Como Administrador, quiero consultar los registros históricos de entradas, asientos,
  ventiladores y consultorio para revisar lo que pasó en un día.
- H8 · Como personal, quiero ver las citas de hoy con la etapa en que va cada paciente y el
  recorrido de su QR, para saber de un vistazo quién falta, quién espera y quién ya pasó.

## Criterios de aceptación
**QR del paciente (H1)**
- [ ] CA1 · Dado un paciente con una cita `pendiente` de hoy o de una fecha futura, cuando abre la
  cita en su portal, entonces ve un código QR legible por la app y la instrucción "Muestra este
  código en la recepción"; el código no muestra datos personales en texto.
- [ ] CA2 · Dada una cita `cancelada` o `completada`, cuando el paciente la abre, entonces no se le
  ofrece QR.

**Entrada a la sala (H2)**
- [ ] CA3 · Dado un QR de una cita `pendiente` de hoy, escaneado entre 30 min antes y 30 min
  después de su hora (hora de Ciudad de México), sin uso previo y con lugar en la sala, cuando el
  personal lo escanea, entonces la app muestra "Aprobado" con el nombre y la inicial del apellido
  del paciente y la hora de la cita, y el paciente pasa a "en sala".
- [ ] CA4 · Dado un escaneo aprobado y la maqueta en línea, cuando pasan como máximo 5 s, entonces
  la puerta 1 se abre, permanece abierta 5 s y se cierra sola.
- [ ] CA5 · Dado un QR rechazado, cuando se escanea, entonces la puerta no se abre y la app muestra
  el motivo con un mensaje propio para cada caso: formato no reconocido, código inexistente, cita
  cancelada, código ya usado, cita de otra fecha, fuera del horario permitido, sala llena.
- [ ] CA6 · Dados 6 pacientes en sala (capacidad igual al número de asientos habilitados), cuando
  se escanea un QR por lo demás válido, entonces se rechaza por "sala llena".
- [ ] CA7 · Dada una orden de abrir una puerta que la maqueta no recogió en 60 s, cuando la maqueta
  se reconecta, entonces la orden ya no se ejecuta.

**Asientos y ventiladores (H3)**
- [ ] CA8 · Dado un asiento libre, cuando alguien se sienta y se mantiene al menos 500 ms, entonces
  en menos de 1 s se enciende la luz de ese asiento y, si tiene ventilador asignado, el ventilador;
  al levantarse, ambos se apagan. Esto funciona aunque la maqueta no tenga conexión.
- [ ] CA9 · Dado un contacto de menos de 500 ms en un asiento, cuando ocurre, entonces no cambia su
  estado ni se registra.
- [ ] CA10 · Dado un asiento sin ventilador asignado, cuando se ocupa, entonces solo se enciende su
  luz. Qué asiento tiene ventilador se cambia por configuración, sin reprogramar la maqueta.

**Estado de la sala (H4)**
- [ ] CA11 · Dado el personal en la pantalla de sala, cuando cambia un asiento, un ventilador o la
  lista de espera, entonces la pantalla lo refleja en 5 s o menos, con estados distinguibles por
  texto e icono (no solo por color).
- [ ] CA12 · Dado que la maqueta no da señal de vida durante 90 s, cuando el personal mira la sala,
  entonces aparece "Maqueta sin conexión" con la hora de la última señal.

**Turno y consultorio (H5, H6)**
- [ ] CA13 · Dado el consultorio libre y al menos un paciente en sala, cuando el personal pulsa
  "Llamar siguiente", entonces pasa el paciente en sala con la hora de cita más temprana (empate:
  el que entró antes), queda "en consulta" y la puerta 2 se abre y se cierra como en CA4.
- [ ] CA14 · Dado un paciente en consulta o la sala vacía, cuando el personal intenta llamar al
  siguiente, entonces la acción no está disponible y se explica por qué.
- [ ] CA15 · Dado un paciente en consulta, cuando el personal confirma "Finalizar", entonces se
  registra su salida, queda "atendida", el consultorio queda libre y la app avisa que la cita se
  completa cuando la doctora capture el expediente.
- [ ] CA27 · Dada una cita cancelada mientras su paciente está en sala, cuando el personal mira la
  sala o pulsa "Llamar siguiente", entonces esa cita ya no aparece en espera, no cuenta para la
  ocupación y no puede ser llamada.
- [ ] CA16 · Dado un paciente atendido, cuando la doctora captura su expediente en la web como hoy,
  entonces la cita pasa a `completada`; mientras no lo haga, la cita sigue `pendiente` en la web.

**Registros históricos (H7)**
- [ ] CA17 · Dado un Administrador, cuando abre los registros y elige un día, entonces ve por
  separado las entradas (aprobadas y rechazadas, con motivo), los cambios de asientos, los de
  ventiladores y las entradas y salidas del consultorio, con fecha y hora.

**Citas de hoy (H8)**
- [ ] CA25 · Dado el personal, cuando abre "Citas de hoy", entonces ve las citas del día ordenadas
  por hora, cada una con su hora, folio, nombre e inicial del apellido y su etapa (Programada, En
  sala, En consulta, Atendida o Cancelada), y puede filtrarlas por etapa; un día sin citas muestra
  "No hay citas para hoy".
- [ ] CA26 · Dada una cita de hoy, cuando el personal la abre, entonces ve su recorrido con hora:
  cada escaneo de su QR con su resultado y motivo, la entrada al consultorio y la salida; una cita
  sin movimientos muestra "Sin movimientos todavía".

**Privacidad**
- [ ] CA18 · Dada cualquier pantalla de la app, cuando muestra a un paciente, entonces solo aparece
  su nombre, la inicial del apellido, el folio y la hora de la cita; nunca motivo, servicio,
  teléfono ni datos clínicos.

**Abuso**
- [ ] CA19 (abuso) · Dado un paciente, cuando pide el QR de una cita que no es suya, entonces se
  rechaza sin revelar si la cita existe.
- [ ] CA20 (abuso) · Dados dos escaneos simultáneos del mismo QR, cuando se procesan, entonces solo
  uno se aprueba y el otro se rechaza como "ya usado".
- [ ] CA21 (abuso) · Dado un QR inventado o alterado, cuando se escanea, entonces se rechaza y el
  intento queda registrado.
- [ ] CA22 (abuso) · Dada una cuenta de Paciente o una persona sin sesión, cuando intenta entrar a
  la app del personal o usar sus acciones, entonces se rechaza; dado un Asistente, cuando intenta
  ver los registros históricos, entonces se le niega.
- [ ] CA23 (abuso) · Dado un aparato que no es la maqueta registrada, cuando intenta recoger órdenes
  o reportar asientos, entonces se rechaza y no cambia nada.

## Fuera de alcance
- Despliegue a producción y acceso desde fuera de la red local (fase 8 excluida).
- Ligar cada asiento con un paciente concreto: la sala solo cuenta lugares ocupados.
- Completar la cita desde la app o capturar el expediente en ella.
- Más de un consultorio o pacientes simultáneos en consulta.
- Recepción de pacientes sin QR (registro manual) y reimpresión del QR en papel.
- Inicio de sesión con Google en la app móvil.
- Notificaciones al paciente (WhatsApp o correo) con el QR.
- La tabla general de auditoría del sistema (se atiende en su propia spec).

## Seguridad y privacidad
- Datos sensibles involucrados: nombre del paciente y fecha y hora de su cita (confidencial, según
  `docs/security.md`); sesiones del personal (restringida). Ningún dato clínico.
- Quién puede hacer qué: Paciente → ver el QR de sus citas. Administrador y Asistente → escanear,
  ver la sala, llamar y finalizar. Solo Administrador → registros históricos. La maqueta → recoger
  órdenes y reportar su estado, nada más.
- Casos de abuso: ver CA19–CA23.

## Auditoría
- Cada intento de entrada registra quién escaneó, la cita (si existe), resultado, motivo y fecha y
  hora → cubierto por CA21 y CA24.
- [ ] CA24 · Dado cualquier escaneo, llamada al siguiente o finalización, cuando ocurre, entonces
  queda registrado quién lo hizo, sobre qué cita, con qué resultado y cuándo; ningún usuario,
  tampoco el Administrador, puede modificar ni borrar esos registros desde la aplicación.

## Diseño
La app del personal debe sentirse como una herramienta de mostrador: una acción principal por
pantalla, legible de un vistazo y con estados claros aunque se mire de lejos. Pantallas: inicio
por rol, escaneo y resultado, sala (cuadrícula como el pizarrón: A4–A6 arriba, A1–A3 abajo),
consultorio, registros y estado de la maqueta. En la web, el portal del paciente gana la vista del
QR. Sistema: [docs/design/system.md](../../design/system.md). Acta de diseño: [design.md](design.md).

## Criterios de diseño
Modo: operar · umbral 80 · mínimo por punto 3 · presupuesto 5 candidatos (solo la vista web del QR).

| ID | Qué se mide | Objetivo | Sale de |
|---|---|---|---|
| K1 | QR visible sin desplazarse al abrir la cita | visible a 390 px | CA1 |
| K2 | Resultado del escaneo entendible sin leer el detalle | estado con texto e icono | CA3, CA5 |

Puertas: las de `design-spec/references/criterios.md` §2. Rúbrica: pesos por defecto.

## Requisitos no funcionales
- Accesibilidad: contraste de texto ≥ 4.5:1, objetivos táctiles ≥ 48 px en la app, estados nunca
  solo por color (P16 adaptado a móvil).
- Colores y tipografía de la app y de la web salen del sistema de diseño (P20).
- Ningún log contiene el código del QR, claves ni sesiones (P15).
- Funciona dentro de la red local: la app (en celular o emulador) y la maqueta se conectan al mismo equipo de la clínica.

## Preguntas abiertas
(ninguna)

## Decisiones
| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-11-09 | implícita | Alcance del módulo | Solo local, carpeta `maqueta-iot/`, misma base de datos | usuario; `CLAUDE.md` |
| 2026-11-09 | implícita | ¿"Finalizar" completa la cita? | No: registra la salida; la cita se completa con el expediente de la doctora (NOM-004) | usuario; `maqueta-iot/docs/MAPA_PROYECTO.md` |
| 2026-11-09 | brecha | ¿Se liga asiento con paciente? | No, solo se cuenta la ocupación | usuario; pizarrón |
| 2026-11-09 | brecha | Orden del turno | Hora de cita más temprana; empate, el que entró antes | usuario |
| 2026-11-09 | contradicción | P13 pide auditar accesos denegados y lecturas de datos de pacientes en almacenamiento de solo anexado, y el sistema aún no tiene tabla general de auditoría | Los registros del módulo, de solo anexado, son su auditoría (CA24); los accesos denegados del módulo no se auditan hasta que exista la auditoría general. Desviación aceptada para un módulo solo local | usuario |
| 2026-11-10 | brecha | Tamaño: 27 criterios | Se mantiene en una sola spec; las tareas siguen las fases de `CLAUDE.md` | usuario |
| 2026-11-10 | supuesto | P16 se mide en navegador; la app móvil no | La app cumple contraste y tamaño táctil con tests de tokens y tamaños más verificación manual en el emulador; `/design-spec` solo para la vista web del QR | usuario (respuesta a /analyze A8) |
| 2026-11-10 | supuesto | Tiempos (ventana 30 min, puerta 5 s, orden vence 60 s, antirrebote 500 ms, sin señal 90 s, refresco ≤ 5 s) | Valores de esta spec; el contrato técnico los copia a su tabla de constantes como única fuente para el código | usuario (prompt del módulo) |
| 2026-11-10 | supuesto | P14 `X-Request-Id` aún no existe en el sistema | Se implementa solo en las rutas del módulo (`/iot`); el resto de la API sigue como hoy | plan 019; /analyze A14 |
| 2026-11-10 | brecha | ¿La app necesita una vista de citas y un menú como el del panel web? | Sí: "Citas de hoy" con etapa y recorrido del QR (H8, CA25–CA26) y menú lateral como el del panel, solo con las opciones del módulo | usuario |
| 2026-11-10 | diseño | ¿Ciclo de candidatos? | Acta sin ciclo: [design.md](design.md) | usuario |
| 2026-11-10 | contradicción | P13 también pide auditar las lecturas de datos de pacientes y del propio registro | La excepción del módulo se amplía: solo se auditan escaneos, llamadas y finalizaciones (CA24); las lecturas no, hasta que exista la auditoría general | usuario (respuesta a /analyze A7) |
| 2026-11-10 | implícita | ¿Se pueden borrar citas o usuarios con registros de la maqueta? | No se pierden registros: la web no borra citas (solo las cancela) y un usuario con información asociada se desactiva en lugar de borrarse | usuario; `backend/src/modules/users/user.service.js` (`deleteUsuario`) |
| 2026-11-10 | brecha | Cita cancelada mientras está en sala | Sale de la sala, no cuenta y no puede ser llamada (CA27) | usuario (respuesta a /analyze A17) |
| 2026-11-10 | supuesto | ¿Se registran las llamadas o finalizaciones rechazadas? | No: CA24 se refiere a las acciones que se ejecutan; un rechazo no cambia nada | agente (/analyze A20) |
| 2026-11-10 | supuesto | Pruebas de la app y del firmware en CI | Se ejecutan en la PC del usuario antes de cada commit; CI sigue corriendo solo backend y web | usuario (respuesta a /analyze A22) |
| 2026-11-10 | supuesto | Asientos sin botón físico (4 o 6) | Los no montados se deshabilitan por configuración y no cuentan en la capacidad | usuario |

## Notas para /plan
- App del personal en Ionic + React con Capacitor para Android (`maqueta-iot/app`), lectura del QR con
  el plugin de ML Kit y "pegar código" para probar en el navegador; login con el endpoint existente
  (decisión del usuario, 2026-11-10; antes Kotlin + Compose).
- Firmware ESP32-WROOM con PlatformIO (`maqueta-iot/firmware`); el ESP32 nunca habla con MySQL,
  consulta la API cada ~2 s con `X-Device-Key` (clave guardada como hash) y decide LED/ventilador en local.
- Endpoints `/api/v1/iot/*` en `backend/src/modules/iot/`; contrato en `maqueta-iot/docs/API_IOT.md`
  (skill `api-iot-contrato`), creado en este plan.
- Tablas previstas: consultorio, asiento, ventilador, registro_entrada, registro_asiento,
  registro_ventilador, registro_consultorio, dispositivo, comando_iot; token QR y etapa en `citas`
  (columnas nullable, sin cambiar el enum `estado`). Migraciones según ADR 0005.
- Payload del QR `consultorio:v1:<token>`; validación en transacción con bloqueo de fila.
- Simulador del ESP32 y `docker-compose.iot.yml` para probar sin hardware.
- Orden de tareas por fases: 2 app con datos falsos → 3 backend + BD local → 4 Android↔API y
  QR web → 5 firmware (código y pruebas nativas; cableado cuando haya hardware) → 6 WiFi → 7 integración.
- Dependencias nuevas (app Ionic, firmware, librería QR web) con verificación y ADR en el plan (P3).
- Skills del módulo: `.claude/skills/` (flujo-negocio-consultorio, backend-iot-express-mysql, etc.).

## Historial
| Fecha | Cambio | Motivo |
|---|---|---|
| 2026-11-10 | Aprobada | Revisión del usuario |
| 2026-11-10 | Añade H8 (Citas de hoy y recorrido del QR, CA25–CA26) | Petición del usuario al aprobar el diseño; aprobada por el usuario el mismo día |
| 2026-11-10 | Añade CA27; ajusta decisiones de P13, P14, P16, borrados, rechazos y CI | Respuestas del usuario a /analyze (ronda 1); aprobadas por el usuario el mismo día |
| 2026-11-10 | "Notas para /plan": la app pasa de Kotlin a Ionic + React | Decisión del usuario; no cambia ningún criterio |
| 2026-11-10 | Redacción: 48 px, 27 criterios, notas sin Android nativo | /analyze A37 y A40; no cambia ningún criterio |
