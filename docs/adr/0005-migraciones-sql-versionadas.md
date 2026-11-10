---
id: 0005
status: accepted
date: 2026-11-09
---

# ADR 0005 · Migraciones SQL versionadas en archivos numerados

## Contexto
La constitución (P7) exige que todo cambio de esquema sea compatible con la versión anterior y se
aplique desde un archivo versionado. Hoy no hay herramienta de migraciones (RD1.b): solo existe
`backend/db/schema.sql`, que se regenera tras cada cambio, y `backend/.gitignore` ignora `*.sql`
salvo ese archivo. El módulo maqueta IoT necesita tablas nuevas y columnas nuevas en `citas`.

## Decisión
- Cada cambio de esquema es un archivo `backend/db/migrations/NNN_<descripcion>.sql`, numerado
  en orden, en español y `snake_case`, idempotente (`CREATE TABLE IF NOT EXISTS`, comprobaciones
  antes de `ALTER`) y solo de tipo **expand** mientras exista código que dependa del esquema anterior.
- `backend/.gitignore` añade la excepción `!db/migrations/*.sql`; se hace en la primera tarea que
  cree una migración.
- Se aplica a mano con el cliente `mysql` del contenedor, primero en local y con respaldo previo;
  después se regenera `backend/db/schema.sql` (solo estructura) y se revisa el diff.
- Sin dependencia nueva: no se adopta herramienta de migraciones por ahora.

## Alternativas consideradas
- Herramienta de migraciones (Knex, db-migrate, Flyway) — controla qué se aplicó, pero añade una
  dependencia y una forma nueva de trabajar para un proyecto con pocas migraciones.
- Seguir editando solo `schema.sql` — no deja rastro de cómo pasar de una versión a otra (incumple P7).

## Consecuencias
- Cada cambio de esquema queda revisable y reproducible sobre una base vacía.
- No hay registro automático de qué migraciones se aplicaron en cada base: quien aplica lo anota
  en la ficha o en el review de la spec. Si las migraciones crecen, reconsiderar una herramienta.
- Rollback: los cambios expand no se revierten con SQL; se restaura el respaldo previo (P6).
