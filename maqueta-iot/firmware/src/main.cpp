// Firmware de la maqueta (spec 019) · prueba de puertas en mesa.
// Por el monitor serie (115200): "1" abre la puerta 1, "2" abre la puerta 2, "c" cierra ambas.
// Cada puerta se cierra sola tras PUERTA_ABIERTA_MS (logica::Puerta). Sin delay() en el loop.
// T066 reemplaza esta prueba por el firmware completo (asientos, red y órdenes).
#include <Arduino.h>
#include "config.h"
#include "hardware.h"
#include "logica.h"

static logica::Puerta puerta[NUM_PUERTAS];

static void abrir(uint8_t i) {
  puerta[i].abrir(millis());
  hw::moverPuerta(i, true);
  Serial.printf("[puerta] %s abriendo\n", CODIGO_PUERTA[i]);
}

static void cerrar(uint8_t i) {
  hw::moverPuerta(i, false);
  Serial.printf("[puerta] %s cerrada\n", CODIGO_PUERTA[i]);
}

void setup() {
  Serial.begin(VELOCIDAD_SERIE);
  delay(300);  // solo en setup: deja que el monitor serie se conecte
  hw::iniciarPuertas();
  Serial.println("[puerta] Prueba de puertas: 1 = abrir P1, 2 = abrir P2, c = cerrar ambas");
}

void loop() {
  const uint32_t ahora = millis();
  if (Serial.available()) {
    const char c = static_cast<char>(Serial.read());
    if (c == '1') abrir(0);
    else if (c == '2') abrir(1);
    else if (c == 'c') {
      for (uint8_t i = 0; i < NUM_PUERTAS; i++) {
        puerta[i].debeCerrar(ahora, 0);  // la da por cerrada
        cerrar(i);
      }
    }
  }
  for (uint8_t i = 0; i < NUM_PUERTAS; i++) {
    if (puerta[i].debeCerrar(ahora, PUERTA_ABIERTA_MS)) cerrar(i);
  }
}
