# Simulador del ESP32

Programa en Node 22, sin dependencias, que se comporta como el ESP32 frente a la API: lee la
configuración, recoge comandos de puertas, los confirma y envía eventos de asientos, ventiladores
y latidos según `../docs/API_IOT.md`. Sirve para probar las fases 3 y 4 sin hardware.

Se crea en la fase 3 y corre como servicio `simulador` de `backend/docker-compose.iot.yml`.
La clave del dispositivo va en `.env` (copia de `.env.example`), que no se sube a git.
Guía: skill `pruebas-e-integracion-docker`.
