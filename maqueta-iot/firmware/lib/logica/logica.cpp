// Lógica de la maqueta en C++ puro (spec 019). Ver logica.h.
#include "logica.h"

namespace logica {

Antirrebote::Antirrebote(uint32_t ms) : ms_(ms) {}

bool Antirrebote::actualizar(bool lectura, uint32_t ahora) {
  if (lectura != ultimaLectura_) {  // la lectura cambió: empieza a contar de nuevo
    ultimaLectura_ = lectura;
    desde_ = ahora;
    return false;
  }
  if (lectura != estable_ && ahora - desde_ >= ms_) {  // estable el tiempo suficiente
    estable_ = lectura;
    return true;
  }
  return false;
}

bool ConfigSala::valida() const {
  if (numAsientos == 0 || numAsientos > MAX_ASIENTOS || numVentiladores > MAX_VENTILADORES) return false;
  for (uint8_t i = 0; i < numAsientos; i++) {
    const int8_t v = ventiladorDeAsiento[i];
    if (v != SIN_VENTILADOR && (v < 0 || v >= numVentiladores)) return false;
  }
  return true;
}

ConfigSala elegirConfig(const ConfigSala* guardada, const ConfigSala& porDefecto) {
  return (guardada != nullptr && guardada->valida()) ? *guardada : porDefecto;
}

Salidas salidasAutomaticas(const ConfigSala& config, const bool ocupado[MAX_ASIENTOS]) {
  Salidas s;
  for (uint8_t i = 0; i < config.numAsientos && i < MAX_ASIENTOS; i++) {
    const bool encender = config.habilitado[i] && ocupado[i];
    s.luz[i] = encender;
    const int8_t v = config.ventiladorDeAsiento[i];
    if (v >= 0 && v < MAX_VENTILADORES) s.ventilador[v] = s.ventilador[v] || encender;
  }
  return s;
}

}  // namespace logica
