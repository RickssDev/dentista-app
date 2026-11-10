---
id: 0008
status: accepted
date: 2026-11-10
supersedes: "0007 (solo la sección App Android)"
---

# ADR 0008 · App de la maqueta con Ionic + React y Capacitor (sustituye la app Kotlin)

## Contexto
La spec 019 necesita una app móvil para el personal. El plan aprobado la hacía en Kotlin + Jetpack
Compose (ADR 0007, sección "App Android") y la fase 2 llegó a construirse. El usuario decidió
el 2026-11-10 hacerla con Ionic para trabajar con la misma tecnología que la web (React) y
reutilizar su sistema de diseño (tokens CSS). La sección "App Android" de 0007 queda sustituida
por este ADR; sus secciones Web y Firmware siguen vigentes.

## Decisión
- Paquete aparte en `maqueta-iot/app/`: Vite 7 + React 19 + Ionic 9 (`@ionic/react`,
  `@ionic/react-router`), JavaScript como `frontend/`.
- Capacitor 8 genera y empaqueta el proyecto Android (`maqueta-iot/app/android`, versionado).
- Peticiones nativas con `CapacitorHttp` (incluido en `@capacitor/core`) para evitar CORS y contenido
  mixto del WebView contra la API local en HTTP.
- Sesión con `@capacitor/preferences`; lectura del QR con `@capacitor-mlkit/barcode-scanning`.
- Pruebas con Vitest + Testing Library + jsdom, las mismas versiones que `frontend/`.
- Verificación según `agent-security.md` §2 el 2026-11-10 (versiones publicadas antes del
  2026-11-03). Instalación con `npm install --before=2026-11-03` y versiones exactas.

| Paquete | Versión | Fecha | Licencia | Repositorio | Script de instalación |
|---|---|---|---|---|---|
| @ionic/react | 9.0.10 | 2026-10-28 | MIT | github.com/ionic-team/ionic-framework | no |
| @ionic/react-router | 9.0.10 | 2026-10-28 | MIT | github.com/ionic-team/ionic-framework | no |
| ionicons | 8.1.0 | 2026-07-28 | MIT | github.com/ionic-team/ionicons | no |
| react-router / react-router-dom | 6.30.6 | 2026-08-18 | MIT | github.com/remix-run/react-router | no |
| @capacitor/core | 8.6.0 | 2026-10-28 | MIT | github.com/ionic-team/capacitor | no |
| @capacitor/android | 8.6.0 | 2026-10-28 | MIT | github.com/ionic-team/capacitor | no |
| @capacitor/cli (desarrollo) | 8.6.0 | 2026-10-28 | MIT | github.com/ionic-team/capacitor | no |
| @capacitor/preferences | 8.0.1 | 2026-02-12 | MIT | github.com/ionic-team/capacitor-plugins | no |
| @capacitor-mlkit/barcode-scanning | 8.2.2 | 2026-10-31 | Apache-2.0 (usa ML Kit de Google, términos propios) | github.com/capawesome-team/capacitor-mlkit | no |
| react, react-dom | 19.2.4 | — | MIT | github.com/facebook/react | no (la versión instalada en `frontend/`) |
| vite 7.3.7, @vitejs/plugin-react 5.2.0, vitest 5.0.5, jsdom 30.1.3, @testing-library/react 16.3.3, @testing-library/dom 10.4.2 (desarrollo) | las instaladas en `frontend/` | ADR 0004 | MIT | — | `esbuild` (transitiva de vite) tiene `postinstall`; funciona con su binario opcional por plataforma |

`@ionic/react-router` 9 exige `react-router` ≥ 6.4 y < 7: por eso la app usa la 6.30.6 y no la 7
de la web. Al ser paquetes separados, no hay conflicto.

## Prueba de concepto (2026-11-10)
Copia desechable fuera del repo con todas las dependencias anteriores:
- `vite build` correcto.
- En jsdom, los componentes de Ionic **no** exponen roles ni nombres accesibles
  (`getByRole('button', { name })` falla) pero sí se encuentran por texto y responden al clic.
  Las pruebas de pantallas consultan por texto; la accesibilidad se comprueba a mano.
- `npx cap add android` + `cap sync` con el plugin de ML Kit y `gradlew assembleDebug`:
  `BUILD SUCCESSFUL` (Capacitor 8 genera `compileSdk 36`, `minSdk 24`). Requiere `local.properties`
  con `sdk.dir` (Android Studio lo crea al abrir el proyecto; no se sube a git).

## Alternativas consideradas
- Mantener Kotlin + Compose — ya construido, pero otra tecnología distinta de la web; descartado
  por decisión del usuario.
- Ionic + Angular o Vue — no reutilizan React ni la forma de trabajar de `frontend/`.
- Lector de QR web (p. ej. una librería JS sobre `getUserMedia`) — funciona en navegador, pero
  añade otra dependencia; el usuario prefirió "pegar código" para probar en el navegador.

## Consecuencias
- Se retira `maqueta-iot/android/` (Kotlin); queda en el historial de git.
- Dos versiones de `react-router` en el monorepo (6 en la app, 7 en la web), en paquetes separados.
- Las pantallas pueden probarse en el navegador (`npm run dev`) además del emulador.
- `@capacitor-mlkit/barcode-scanning` se usa con `startScan()` (vista de cámara propia, ML Kit
  empaquetado; decisión del usuario 2026-11-10): necesita el permiso CAMERA y no el módulo de Google
  Play. Sin permiso se usa "pegar código".
