@AGENTS.md

## Módulo maqueta IoT (`maqueta-iot/`)
Maqueta del consultorio: QR de la cita, puertas, asientos, ventiladores, ESP32 y app del personal (Ionic + React).
Alcance **solo local**. Empieza siempre con la skill `descubrir-proyecto` y
`maqueta-iot/docs/MAPA_PROYECTO.md`. Contrato y constantes: solo en `maqueta-iot/docs/API_IOT.md`.

Fases: 0 Preparación · 1 Contrato · 2 App con datos falsos · 3 Backend + BD local ·
4 App↔API · 5 Firmware en mesa · 6 Firmware con WiFi · 7 Integración · 8 Producción
(fuera de alcance salvo petición expresa del usuario).

Reglas del módulo (se suman a las de arriba, no las sustituyen):
- Una fase a la vez; no se empieza la siguiente sin cerrar y probar la actual.
- No tocar producción (`docker-compose.prod.yml`, `.env.prod`, el dominio) en ninguna fase.
- Nunca subir secretos: `.env`, `secrets.h`, `local.properties`, claves de dispositivo, IPs.
- Un commit por tarea, Conventional Commits en español, con sus pruebas en verde.
- Si algo es ambiguo, preguntar antes de suponer.
