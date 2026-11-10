# Maqueta IoT del consultorio

Maqueta de la sala de espera y el consultorio de Dentissa: el personal escanea el QR de la cita
con la app Android, la API registra la entrada y un ESP32 mueve las puertas, enciende los LEDs de
los asientos y los ventiladores. Alcance **solo local**: no se despliega a producción.

| Carpeta | Contenido | Herramienta |
|---|---|---|
| `app/` | App del personal (Ionic + React; Android con Capacitor) | Navegador (`npm run dev`) y Android Studio |
| `firmware/` | Programa del ESP32 | VS Code + PlatformIO |
| `simulador/` | Simulador del ESP32 para probar sin hardware | Node 22 (Docker) |
| `docs/` | Mapa del proyecto, contrato de la API (`API_IOT.md`) y fotos de referencia | — |

Los endpoints `/api/v1/iot/*` y sus tablas viven en `backend/` (módulo `backend/src/modules/iot/`).

## Por dónde empezar
1. `docs/MAPA_PROYECTO.md`: rutas, convenciones y decisiones.
2. `docs/API_IOT.md` (desde la fase 1): contrato y constantes; es la única fuente de esos valores.
3. Las fases y reglas del módulo están en `CLAUDE.md`, sección "Módulo maqueta IoT".

## Secretos
Nunca se suben: `firmware/include/secrets.h`, `app/.env`, `simulador/.env`.
Cada carpeta explica cómo crear su copia local a partir de la plantilla.
