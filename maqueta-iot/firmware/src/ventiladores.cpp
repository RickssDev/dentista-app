// Ventiladores: el GPIO maneja la base de un transistor (1 kΩ); el motor se alimenta de la pila con
// tierra común y diodo 1N4007. Nunca se alimenta un motor directo desde un pin (spec 019, CA8).
#include <Arduino.h>
#include "config.h"
#include "hardware.h"

namespace hw {

void iniciarVentiladores() {
  for (uint8_t i = 0; i < NUM_VENTILADORES; i++) {
    pinMode(PIN_VENTILADOR[i], OUTPUT);
    digitalWrite(PIN_VENTILADOR[i], LOW);  // arranca apagado (valor seguro)
  }
}

void ponerVentilador(uint8_t ventilador, bool encendido) {
  if (ventilador < NUM_VENTILADORES) digitalWrite(PIN_VENTILADOR[ventilador], encendido ? HIGH : LOW);
}

}  // namespace hw
