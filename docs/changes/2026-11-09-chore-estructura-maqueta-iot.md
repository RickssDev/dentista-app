---
lane: chore
status: done                 # open → done → released · escalated (→ escalated_to)
base: 5446dc9
relates: []
covers: []
escalated_to: null
---

# Chore: estructura del módulo maqueta IoT (fase 0)

## Problema
El módulo maqueta IoT (ver `CLAUDE.md` y `maqueta-iot/docs/MAPA_PROYECTO.md`) necesita su
estructura antes de la fase 1: carpetas para la app Android, el firmware y el simulador; reglas
de `.gitignore` para que sus secretos y artefactos de compilación nunca entren en git; y una
carpeta versionada de migraciones SQL, hoy imposible porque `backend/.gitignore` ignora `*.sql`
(RD1.b). La decisión de cómo versionar las migraciones se registra en un ADR (P4, P7).

## Cambio
- `maqueta-iot/README.md`: qué es el módulo, carpetas, por dónde empezar y secretos.
- `maqueta-iot/.gitignore`: secretos (`.env`, `secrets.h`, `local.properties`, keystores) y
  artefactos de Android, PlatformIO y Node.
- `maqueta-iot/firmware/README.md` y `maqueta-iot/simulador/README.md`: preparación y comandos.
- `docs/adr/0005-migraciones-sql-versionadas.md`: migraciones en `backend/db/migrations/NNN_*.sql`.
- Commit `chore(chore-estructura-maqueta-iot): preparar la estructura del módulo maqueta IoT`.

## Escalado
- Al empezar, con `backend/db/migrations/` y `backend/.gitignore` en la lista: escala por "datos".
  Se sacaron del chore (ver Decisiones) y el segundo `lane-check` dio "no escala".
- Al cerrar, sobre el diff real desde `5446dc9`: no escala.

## Verificación
- Línea base y final: `npm test` → backend aprobó, frontend aprobó (10 de 10). No se tocó código.
- `git check-ignore`: `secrets.h`, `local.properties`, `.env`, `.pio/` y `app/build/` ignorados;
  `.env.example` y el código fuente de Android versionados.
- `gitleaks` no está instalado en local (corre en CI); el diff es solo documentación sin secretos.
- Lint: no aplica (sin código).

## Decisiones
| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-11-09 | alcance | ¿ADRs de las dependencias nuevas (Android, firmware, QR web) en este chore? | No: una dependencia nueva escala; se verifican y registran en el `/plan` de cada spec (agent-security §2). Aquí solo el ADR de migraciones. | agente |
| 2026-11-09 | alcance | ¿Archivos dentro de `maqueta-iot/android/`? | No: Android Studio crea el proyecto ahí y necesita la carpeta vacía; las reglas de ignorado van en `maqueta-iot/.gitignore`. | agente |
| 2026-11-09 | escalado | `lane-check` marca "datos" por `backend/db/migrations/` | La carpeta y la excepción `!db/migrations/*.sql` se crean con la primera migración, dentro de la spec de la fase 3; aquí solo queda el ADR. | agente |
