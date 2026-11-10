---
name: android-base-y-login
description: Base de la app Android de la maqueta IoT (Kotlin + Jetpack Compose) en maqueta-iot/android - estructura del proyecto, Retrofit contra la API local de Dentissa, login con el endpoint existente, sesión con JWT, roles Administrador/Asistente, navegación y conexión desde emulador o celular. Úsala al crear o configurar el proyecto Android, al tocar red, sesión, login, cierre de sesión, permisos por rol, build.gradle o el manifiesto, o cuando la app "no conecta" con la API.
---

# Android: base del proyecto y login

Se programa desde la consola en `maqueta-iot/android/`; el usuario abre esa carpeta en
Android Studio para compilar y correr. No se dockeriza.

## Proyecto
- Plantilla "Empty Activity" (Compose), lenguaje Kotlin, Gradle Kotlin DSL con
  `gradle/libs.versions.toml`. Paquete `mx.dentissa.consultorio` (confirmar con el usuario).
- `minSdk 26`. Versiones: las estables que proponga Android Studio y el **Compose BOM**; no
  inventar números de versión: consulta el catálogo o pregunta.
- Dependencias base: Navigation Compose, Lifecycle ViewModel Compose, Retrofit + OkHttp
  (logging solo en debug), kotlinx.serialization con su converter de Retrofit, DataStore
  Preferences, Coroutines. Cada una se anota en la spec y en un ADR del módulo (P3).
- Sin Hilt: inyección manual con un `AppContainer` en la clase `Application`.

## Paquetes
```
data/remote/  ApiService.kt, dto/, ApiResponse.kt, AuthInterceptor.kt
data/repo/    AuthRepository, IotRepository (interfaz) + IotRepositoryRemoto + IotRepositoryFalso
data/session/ SessionStore.kt (DataStore: token, nombre, rol)
ui/theme/     colores tomados de docs/design/system.md
ui/<pantalla>/ Pantalla.kt + PantallaViewModel.kt
navigation/   NavGraph.kt (rutas tipadas)
```

## Red y URL base
- `BASE_URL` por `buildConfigField` (activar `buildFeatures { buildConfig = true }`):
  emulador `http://10.0.2.2:3000/api/v1/`, celular `http://<IP-de-la-PC>:3000/api/v1/`.
  La IP de la PC sale de `ipconfig` y va en `local.properties` (no se sube a git).
- HTTP en claro **solo en debug**: `src/debug/res/xml/network_security_config.xml` con
  `cleartextTrafficPermitted="true"` referenciado desde `src/debug/AndroidManifest.xml`.
- Permiso `INTERNET` en el manifiesto principal. Timeout de OkHttp: 10 s.

## Respuestas de la API (formato real de Dentissa)
```kotlin
@Serializable data class ApiResponse<T>(val success: Boolean, val message: String, val payload: T? = null)
@Serializable data class ApiError(val success: Boolean = false, val status: String? = null, val message: String)
```
- Errores HTTP: leer `errorBody()` como `ApiError` y mostrar `message` al usuario.
- `Json { ignoreUnknownKeys = true }` para tolerar campos nuevos.

## Login (reutiliza el existente)
- `POST auth/login` con `{ "correo", "contrasena" }`.
- `payload = { token, user: { id, nombre_usuario, correo, rol, imagen }, tienePerfilPaciente }`;
  `user` llega en snake_case → `@SerialName("nombre_usuario")`.
- Solo entran `rol` = `Administrador` o `Asistente`; con `Paciente` se muestra
  "Esta app es solo para el personal" y no se guarda la sesión.
- Errores conocidos: 401 credenciales, 400 cuenta de Google (no soportada en la app),
  403 cuenta desactivada, 429 demasiados intentos.
- `AuthInterceptor` añade `Authorization: Bearer <token>`. Cualquier 401 en otra ruta
  borra la sesión y lleva al login (como `frontend/src/services/api.js`).
- No hay refresh token: el JWT vence según `JWT_EXPIRES_IN`; al vencer, volver a entrar.

## Permisos por rol en la app
| Pantalla | Administrador | Asistente |
|---|---|---|
| Escanear QR, Sala, Consultorio, Estado del dispositivo | sí | sí |
| Registros históricos | sí | no |
La app oculta lo no permitido, pero la autorización real está en la API (P8).

## Seguridad y privacidad
- Nunca guardar la contraseña; nunca loguear token ni payload del QR (`HttpLoggingInterceptor`
  con nivel `BASIC` y solo en debug, y con `redactHeader("Authorization")`).
- Mostrar solo nombre + inicial del apellido.

## Pruebas
- Unitarias en `app/src/test`: mapeo de `ApiResponse`, reglas de rol, ViewModel de login con
  repositorio falso. Correr con `.\gradlew.bat test` desde `maqueta-iot/android`.

## Lista de verificación antes de decir "listo"
- [ ] Compila en Android Studio sin advertencias nuevas y `gradlew test` pasa.
- [ ] Login real funciona contra la API local (emulador y, si aplica, celular).
- [ ] Paciente rechazado; 401 lleva al login; mensajes en español desde `message`.
- [ ] HTTP en claro solo en debug; IP y secretos fuera de git.
- [ ] Dependencias nuevas anotadas en la spec y en el ADR.
