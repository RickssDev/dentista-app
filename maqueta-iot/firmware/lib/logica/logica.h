// Lógica de la maqueta en C++ puro (sin Arduino.h), probada en el entorno native (spec 019).
// Antirrebote de asientos, regla local asiento → luz y ventilador, y elección de configuración.
#pragma once
#include <stdint.h>

namespace logica {

constexpr uint8_t MAX_ASIENTOS = 6;
constexpr uint8_t MAX_VENTILADORES = 6;
constexpr int8_t SIN_VENTILADOR = -1;

/** Un cambio de lectura solo cuenta si se mantiene estable `ms` milisegundos (CA8, CA9). */
class Antirrebote {
 public:
  explicit Antirrebote(uint32_t ms = 500);
  /** Devuelve true en la llamada en que cambia el estado estable. */
  bool actualizar(bool lectura, uint32_t ahora);
  bool estado() const { return estable_; }

 private:
  uint32_t ms_;
  bool estable_ = false;
  bool ultimaLectura_ = false;
  uint32_t desde_ = 0;
};

/** Relación de la sala: qué asientos tienen sensor y qué ventilador tiene cada uno. */
struct ConfigSala {
  uint8_t numAsientos = 0;
  bool habilitado[MAX_ASIENTOS] = {};
  int8_t ventiladorDeAsiento[MAX_ASIENTOS] = {SIN_VENTILADOR, SIN_VENTILADOR, SIN_VENTILADOR,
                                              SIN_VENTILADOR, SIN_VENTILADOR, SIN_VENTILADOR};
  uint8_t numVentiladores = 0;
  bool valida() const;
};

/** Sin red: la config guardada si es válida; si no, la por defecto de config.h (A30). */
ConfigSala elegirConfig(const ConfigSala* guardada, const ConfigSala& porDefecto);

struct Salidas {
  bool luz[MAX_ASIENTOS] = {};
  bool ventilador[MAX_VENTILADORES] = {};
};

/** Regla local (automático): ocupado → luz y, si tiene, su ventilador; libre → apagados (CA8–CA10). */
Salidas salidasAutomaticas(const ConfigSala& config, const bool ocupado[MAX_ASIENTOS]);

}  // namespace logica
