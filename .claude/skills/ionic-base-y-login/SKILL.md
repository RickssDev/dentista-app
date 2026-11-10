---
name: ionic-base-y-login
description: Base de la app del personal de la maqueta IoT en Ionic 9 + React 19 + Capacitor 8 (maqueta-iot/app) - estructura, tokens y tema de Ionic, sesión con Preferences, cliente HTTP contra la API local de Dentissa (CapacitorHttp), login con el endpoint existente, roles Administrador/Asistente, rutas y proyecto Android generado por Capacitor. Úsala al crear o configurar la app, tocar package.json, capacitor.config, el manifiesto Android, la red, la sesión, el login o los permisos por rol, o cuando la app "no conecta".
---

# App Ionic: base y login

Paquete aparte en `maqueta-iot/app/` (no comparte dependencias con `frontend/`). Versiones y motivo:
`docs/adr/0008-app-maqueta-ionic-react.md`. JavaScript y estilo de código como `frontend/`.

## Estructura
```
app/package.json · vite.config.js · index.html · capacitor.config.json · .env.example
app/public/            fuente Plus Jakarta Sans (OFL) y logos de frontend/src/assets
app/src/main.jsx, App.jsx (rutas, IonMenu, barra), contenedor.js (falso o API)
app/src/estilos/       tokens.css (valores de system.md), tema.css (--ion-* → tokens)
app/src/datos/         constantes.js, contrato.js, api.js, sesion.js, repositorio*.js, auth*.js, useSondeo.js
app/src/util/          qr.js, formato.js, textos.js
app/src/componentes/   Estados.jsx, TarjetaAccion.jsx, MenuLateral.jsx, TarjetaResultado.jsx
app/src/paginas/       Login, Inicio, CitasHoy, DetalleCita, Escaner, Sala, Consultorio, Registros, EstadoMaqueta
app/android/           generado por `npx cap add android` (se versiona)
```

## Comandos (en `maqueta-iot/app`)
`npm install --before=<hoy−7 días>` · `npm run dev` (navegador, puerto 8100) · `npm test` (Vitest) ·
`npm run build` · `npx cap sync android` · `npx cap run android` (emulador) o abrir `android/` en
Android Studio. Tras cada `build` hay que `cap sync` antes de probar en Android.

## Red
- `VITE_API_URL`: navegador `http://localhost:3000/api/v1`; emulador `http://10.0.2.2:3000/api/v1`;
  celular `http://<IP-de-la-PC>:3000/api/v1`. Va en `.env` (ignorado); `.env.example` sin valores reales.
- En Android, `CapacitorHttp` (en `capacitor.config.json`) hace las peticiones nativas: sin CORS ni
  contenido mixto del WebView.
- HTTP en claro solo en debug: `android/app/src/debug/AndroidManifest.xml` +
  `network_security_config.xml`; el principal con `usesCleartextTraffic="false"` y `allowBackup="false"`.
- En el navegador, añade `http://localhost:8100` a `FRONTEND_URL` del `.env` local del backend.

## Respuestas de la API (formato real de Dentissa)
OK `{ success, message, payload }` · error `{ success: false, status, message }`. `api.js` devuelve
`{ ok: true, valor }` o `{ ok: false, mensaje, sesionVencida }`; nunca escribe en consola (P15).

## Login (reutiliza el existente)
- `POST auth/login` con `{ correo, contrasena }` →
  `payload = { token, user: { id, nombre_usuario, correo, rol, imagen }, tienePerfilPaciente }`.
- Solo `Administrador` o `Asistente`; con `Paciente`: "Esta app es solo para el personal", sin guardar.
- Errores: 401 credenciales, 400 cuenta de Google, 403 desactivada, 429 límite.
- Sesión (token, id, nombre, rol) con `@capacitor/preferences`; un 401 en otra ruta la borra y vuelve
  al login (como `frontend/src/services/api.js`). Nunca guardar la contraseña.

## Permisos por rol
| Opción | Administrador | Asistente |
|---|---|---|
| Inicio, Citas de hoy, Escanear QR, Sala, Consultorio, Estado de la maqueta | sí | sí |
| Registros | sí | no (la ruta ni se registra) |
La autorización real está en la API (P8).

## Estilo (P20)
Solo tokens de `tokens.css`, conectados a Ionic en `tema.css` (`--ion-color-primary` = `--primary-700`,
`--ion-background-color` = `--color-bg`, etc.). Ningún color ni tamaño literal en `.jsx`/`.css` de
pantallas. Toque mínimo 48 px.

## Pruebas
Vitest + Testing Library + jsdom. Los componentes de Ionic **no exponen roles** en jsdom: consulta por
texto (`getByText`) y dispara clics sobre el texto. Lógica en funciones o hooks probados aparte.

## Lista de verificación antes de decir "listo"
- [ ] `npm test` y `npm run build` pasan; `npx cap sync android` sin errores si se tocó algo nativo.
- [ ] Login real o falso funciona en el navegador y en el emulador.
- [ ] Paciente rechazado; 401 lleva al login; mensajes en español desde `message`.
- [ ] HTTP en claro solo en debug; `.env`, IPs y claves fuera de git.
- [ ] Dependencias nuevas anotadas en un ADR y verificadas.
