---
name: pruebas-e-integracion-docker
description: Entorno local, pruebas e integración de la maqueta IoT - levantar API y MySQL con Docker y el override docker-compose.iot.yml, simulador del ESP32 en Node, red local para celular y ESP32 (IP, firewall de Windows, WiFi 2.4 GHz), respaldo de la BD local, suites de tests de cada pieza y prueba de punta a punta por fase. Úsala al levantar o depurar el entorno, antes de cerrar una fase o tarea, al integrar piezas o cuando "no conecta", aunque solo se pida "pruébalo".
---

# Pruebas e integración (todo local)

Este módulo **no** toca producción: nada de `docker-compose.prod.yml`, `.env.prod` ni el dominio.

## Entorno con Docker (desde `backend/`)
- Base: `docker compose up -d` (frontend 8080, API 3000, MySQL 3307 del host).
- Módulo: `docker compose -f docker-compose.yml -f docker-compose.iot.yml up -d`.
- `docker-compose.iot.yml` (se crea en la fase 3) solo **añade**: servicio `simulador`
  (`node:22-alpine`, monta `../maqueta-iot/simulador`, `API_BASE=http://backend:3000/api/v1`,
  `DEVICE_KEY` desde un `.env` ignorado por git). No redefine `db` ni `backend`.
- Web en desarrollo: `npm run dev --prefix frontend` (5173) o el contenedor (8080).
- Respaldo de la BD local antes de cada migración (Git Bash, desde `backend/`):
  `mkdir -p backups && docker compose exec -T db mysqldump -uroot dentissa > backups/local-$(date +%Y%m%d-%H%M).sql`
  (`backups/` ya está ignorado).

## Simulador del ESP32 (`maqueta-iot/simulador/`)
- Node 22 sin dependencias (`fetch` nativo). Hace exactamente lo que el firmware según
  `API_IOT.md`: lee config, consulta comandos, confirma, envía eventos y latidos.
- Teclado o argumentos: `sentar A1`, `levantar A1`, `estado`; imprime cada comando recibido.
- Sirve para las fases 3–4 sin hardware y para reproducir errores del firmware.

## Red local (celular y ESP32)
- Todo en la **misma red WiFi de 2.4 GHz** (el ESP32 no ve redes de 5 GHz).
- IP de la PC: `ipconfig` → "Dirección IPv4" del adaptador WiFi. Va en `local.properties`
  (`app/.env`) y `secrets.h` (ESP32); nunca en git.
- Firewall de Windows (PowerShell como administrador, una vez):
  `New-NetFirewallRule -DisplayName "Dentissa API local" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private`
  y la red WiFi marcada como **Privada**.
- Prueba rápida desde el celular: abrir `http://<IP>:3000/health` → `{"status":"ok"}`.
- Emulador Android: `10.0.2.2` en lugar de la IP.

## Suites (cada tarea las corre antes del commit)
| Pieza | Comando | Nota |
|---|---|---|
| Backend + web | `npm test` (raíz) | no usan BD ni servicios reales |
| Lint backend | `npm run lint --prefix backend` | 5 errores previos; no sumar |
| Lint web | `npm run lint --prefix frontend` | 10 errores previos; no sumar |
| App Ionic | `npm test` en `maqueta-iot/app` | Vitest; consulta por texto |
| Firmware | `pio test -e native` en `maqueta-iot/firmware` | |
Un commit por tarea solo con sus suites en verde (Conventional Commits en español).

## Punta a punta por fase
- **3** con `curl` o REST client: crear cita de hoy → pedir QR como paciente → validar como
  Asistente → simulador recibe `ABRIR_PUERTA_1` → `sentar A1` → `GET /sala` muestra A1 y V1.
- **4** igual, pero escaneando desde la app; cada motivo de rechazo visto en pantalla.
- **5** firmware sin WiFi: botones, LEDs, ventiladores y puertas por serie.
- **6** firmware con WiFi contra la API local; el simulador apagado.
- **7** guion completo con las 5 citas del pizarrón: entrada, sala llena, turnos,
  finalizar, y expediente capturado en la web → cita `completada`.
Anotar resultado y evidencia (capturas, salida de serie) en el `review.md` de la spec.

## Fases y carriles de ai-dd
- Fase 0 (estructura, ADRs, override vacío): `/chore`.
- Fases 1–7 con comportamiento nuevo: spec 019+ → `/plan` → `/tasks` → `/analyze` →
  `/implement` → `/review`. Sin `/release` a producción.

## Lista de verificación antes de decir "listo"
- [ ] Respaldo de la BD local hecho antes de migrar; nada apuntó a producción.
- [ ] Todas las suites de las piezas tocadas en verde y sin errores de lint nuevos.
- [ ] La prueba punta a punta de la fase se ejecutó y su evidencia quedó en el review.
- [ ] IPs, claves y `.env` fuera de git (`git status` y diff revisados).
- [ ] El simulador y el firmware siguen la misma versión de `API_IOT.md`.
