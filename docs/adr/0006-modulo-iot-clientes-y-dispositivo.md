---
id: 0006
status: accepted
date: 2026-11-10
---

# ADR 0006 · Módulo IoT: app Android y ESP32 como clientes de la API

## Contexto
La spec 019 (maqueta del consultorio, uso solo local) añade dos clientes que la arquitectura no
contempla: una app Android del personal y un ESP32 que mueve puertas y reporta asientos y
ventiladores. `docs/architecture.md` describe una API Express monolítica con un único cliente web.

## Decisión
- La lógica vive en un módulo nuevo `backend/src/modules/iot/` de la misma API y las tablas en la
  misma base `dentissa`; no hay un servicio aparte.
- La app Android usa el login y el JWT existentes (`Authorization: Bearer`).
- El ESP32 **nunca** se conecta a MySQL: habla con la API por HTTP en la red local, se autentica
  con `X-Device-Key` (clave aleatoria de 256 bits; la API guarda solo su SHA-256) y **sondea**
  `GET /iot/dispositivo/comandos` cada `CONSULTA_COMANDOS_MS`; reporta eventos y latido por POST.
  La decisión de encender LED y ventilador se toma en el ESP32 para que funcione sin red.
- Contrato y constantes únicos en `maqueta-iot/docs/API_IOT.md`.
- Un simulador del ESP32 en Node (sin dependencias) permite probar sin hardware.

## Alternativas consideradas
- MQTT con un broker — tiempo real, pero añade un servicio y una dependencia más a operar.
- WebSocket desde el ESP32 — menos latencia, pero la conexión persistente es frágil en el ESP32 y
  complica la autenticación; el sondeo de 2 s cumple los tiempos de la spec (≤ 5 s).
- Conexión directa del ESP32 a MySQL — expone la base y credenciales en el dispositivo.

## Consecuencias
- Más peticiones (una cada 2 s por dispositivo); se limitan por IP.
- La API acepta un tercer tipo de credencial (`X-Device-Key`), solo en `/iot/dispositivo/*`.
- HTTP en claro solo en la red local: no apto para producción sin HTTPS y validación de
  certificado en el ESP32 (fuera del alcance de la spec 019).
