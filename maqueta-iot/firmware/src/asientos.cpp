// Botones de los asientos y LEDs (spec 019, CA8–CA10). Botón a GND: presionado = LOW = ocupado.
// A6 (GPIO 34) no tiene pull-up interno: lleva una resistencia de 10 kΩ a 3V3 (config.h).
#include <Arduino.h>
#include "config.h"
#include "hardware.h"

namespace hw {

void iniciarAsientos() {
  for (uint8_t i = 0; i < NUM_ASIENTOS; i++) {
    pinMode(PIN_ASIENTO[i], PULLUP_INTERNO[i] ? INPUT_PULLUP : INPUT);
    pinMode(PIN_LED[i], OUTPUT);
    digitalWrite(PIN_LED[i], LOW);  // arranca apagado (valor seguro)
  }
}

bool asientoPresionado(uint8_t asiento) {
  return asiento < NUM_ASIENTOS && digitalRead(PIN_ASIENTO[asiento]) == LOW;
}

void ponerLuz(uint8_t asiento, bool encendida) {
  if (asiento < NUM_ASIENTOS) digitalWrite(PIN_LED[asiento], encendida ? HIGH : LOW);
}

}  // namespace hw
