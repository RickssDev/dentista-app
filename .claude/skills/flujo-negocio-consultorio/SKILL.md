---
name: flujo-negocio-consultorio
description: Reglas de negocio de la maqueta IoT del consultorio - QR de la cita, puerta 1, sala de espera con asientos A1–A6, LEDs y ventiladores, turno, puerta 2, consultorio C1, salida y expediente. Úsala siempre que algo dependa de cuándo se acepta o rechaza un QR, cuándo se abre una puerta, quién sigue, qué estado o etapa tiene una cita o qué se registra, en backend, Android, firmware o pruebas, aunque no se mencione "negocio".
---

# Flujo de negocio del consultorio (maqueta IoT)

Valores numéricos (ventana del QR, tiempos de puerta, vencimientos, intervalos, antirrebote):
**solo en `maqueta-iot/docs/API_IOT.md` → Constantes**. Aquí se nombran, nunca se repiten.

## Actores
- **Personal** (app Android): `Administrador` y `Asistente`. Escanea QR, llama y finaliza.
- **Paciente** (web localhost): ve el QR de su cita en su portal.
- **Dispositivo** (ESP32 o simulador): ejecuta comandos de puertas y reporta asientos,
  ventiladores y latido. Decide LED y ventilador **localmente**.
- **Doctora** (web): al terminar, captura el expediente; eso completa la cita (NOM-004).

## Flujo feliz
1. El paciente abre su cita en la web y ve el QR con payload `consultorio:v1:<token>`.
2. El personal lo escanea en Android → `validar QR` en la API.
3. API (en transacción con bloqueo de fila de la cita) aprueba → registra la entrada,
   etapa `en_sala`, crea el comando `ABRIR_PUERTA_1`.
4. El ESP32 recoge el comando, abre la puerta el tiempo configurado, la cierra y confirma.
5. El paciente se sienta: el ESP32 enciende el LED del asiento y, si ese asiento tiene
   ventilador configurado, el ventilador. Reporta el cambio (registro de asiento y de ventilador).
6. "Llamar siguiente": la API elige al siguiente en sala, etapa `en_consulta`, registra
   entrada al consultorio y crea `ABRIR_PUERTA_2`. Al levantarse, el asiento se libera.
7. "Finalizar" en la app: registra la **salida** del consultorio y etapa `atendida`.
   **No** completa la cita.
8. La doctora captura el expediente en la web (`POST /historial/finalizar-cita/:id`, ya
   existente) → `citas.estado = 'completada'`.

## Estados
`citas.estado` no se modifica desde el módulo IoT salvo lo que ya hace la web.
| Flujo | `citas.estado` | Etapa IoT |
|---|---|---|
| programada | `pendiente` | nula |
| en_sala | `pendiente` | `en_sala` |
| en_consulta | `pendiente` | `en_consulta` |
| atendida (sin expediente) | `pendiente` | `atendida` |
| atendida con expediente | `completada` | `atendida` |
| cancelada | `cancelada` | — |
Nombre final de la columna o tabla de la etapa: lo fija la spec y queda en `API_IOT.md`.

## Reglas del QR (orden de evaluación y motivo registrado)
1. Formato distinto de `consultorio:v1:<token>` → `formato_invalido` (se rechaza en Android
   y también en la API).
2. Token inexistente → `no_existe`.
3. Cita `cancelada` → `cancelada`.
4. Ya tiene entrada aprobada → `ya_usado` (un solo uso).
5. Fecha de la cita ≠ hoy en `America/Mexico_City` → `otra_fecha`.
6. Fuera de la ventana `QR_VENTANA_MIN` antes/después de la hora → `fuera_de_ventana`.
7. Pacientes en sala ≥ asientos activos del consultorio → `sala_llena`.
Todo intento (aprobado o denegado) se guarda con fecha, hora, usuario que escaneó y motivo.
El token es aleatorio (≥ 128 bits), sin datos personales dentro.

## Turno y consultorio
- Un solo consultorio (`C1`) y un paciente a la vez: no se llama si hay alguien `en_consulta`.
- El siguiente es el `en_sala` con la **hora de cita** más temprana; empate → el que entró antes.
- Asientos: el sistema **cuenta** ocupación; no liga asiento con paciente (igual que el pizarrón).
- Relación asiento → ventilador es configuración (BD). Hoy solo hay ventiladores físicos en
  dos asientos; el diseño admite uno por asiento (A1–A6 → V1–V6).

## Registros (lo que pide el pizarrón)
Entrada (fecha, hora, cita, resultado, motivo, usuario) · Asiento (fecha, hora, asiento,
Ocupado/Libre) · Ventilador (fecha, hora, ventilador, Encendido/Apagado) · Consultorio
(fecha, hora, cita, Entrada/Salida). Son de solo anexado: nunca se editan ni se borran.
Cuentan como auditoría del módulo (LFPDPPP / NOM-004).

## Privacidad
En Android y en registros se muestra solo nombre e inicial del apellido, hora y folio.
Nada de motivo, servicio, teléfono ni historial. Ningún log imprime tokens ni claves.

## Lista de verificación antes de decir "listo"
- [ ] El cambio respeta el orden de las reglas del QR y registra el motivo exacto.
- [ ] No se cambió ningún valor de `citas.estado` fuera de lo que ya hace la web.
- [ ] "Finalizar" no completa la cita; la completa el expediente.
- [ ] Ningún valor numérico quedó escrito aquí o en código fuera de su único lugar.
- [ ] Hay un test por regla tocada (aprobado y cada motivo de rechazo).
