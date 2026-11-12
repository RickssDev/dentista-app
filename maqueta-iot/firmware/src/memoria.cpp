// Memoria no volátil (Preferences). La secuencia se escribe como mucho cada 10 eventos o al
// confirmar un lote (lo decide logica::ColaEventos) para no gastar la flash (A30).
#include <Preferences.h>
#include "config.h"
#include "memoria.h"

namespace memoria {

static const char* ESPACIO = "maqueta";
static const char* CLAVE_CONFIG = "config";
static const char* CLAVE_VERSION = "version";
static const char* CLAVE_SECUENCIA = "secuencia";
static const char* CLAVE_OCUPADOS = "ocupados";  // un bit por asiento
static const uint8_t VERSION_CONFIG = 1;  // si cambia ConfigSala, se sube y la guardada se ignora

logica::ConfigSala configPorDefecto() {
  logica::ConfigSala c;
  c.numAsientos = NUM_ASIENTOS;
  c.numVentiladores = NUM_VENTILADORES;
  for (uint8_t i = 0; i < NUM_ASIENTOS; i++) c.habilitado[i] = true;
  for (uint8_t v = 0; v < NUM_VENTILADORES; v++) {
    const int8_t asiento = ASIENTO_DE_VENTILADOR[v];
    if (asiento >= 0 && asiento < NUM_ASIENTOS) c.ventiladorDeAsiento[asiento] = static_cast<int8_t>(v);
  }
  return c;
}

logica::ConfigSala configInicial() {
  Preferences p;
  logica::ConfigSala guardada;
  bool hay = false;
  if (p.begin(ESPACIO, true)) {
    hay = p.getUChar(CLAVE_VERSION, 0) == VERSION_CONFIG &&
          p.getBytes(CLAVE_CONFIG, &guardada, sizeof(guardada)) == sizeof(guardada);
    p.end();
  }
  return logica::elegirConfig(hay ? &guardada : nullptr, configPorDefecto());
}

void guardarConfig(const logica::ConfigSala& config) {
  Preferences p;
  if (!p.begin(ESPACIO, false)) return;
  p.putBytes(CLAVE_CONFIG, &config, sizeof(config));
  p.putUChar(CLAVE_VERSION, VERSION_CONFIG);
  p.end();
}

void leerOcupados(bool destino[logica::MAX_ASIENTOS]) {
  Preferences p;
  uint8_t bits = 0;
  if (p.begin(ESPACIO, true)) {
    bits = p.getUChar(CLAVE_OCUPADOS, 0);
    p.end();
  }
  for (uint8_t i = 0; i < logica::MAX_ASIENTOS; i++) destino[i] = (bits >> i) & 1;
}

void guardarOcupados(const bool ocupados[logica::MAX_ASIENTOS]) {
  uint8_t bits = 0;
  for (uint8_t i = 0; i < logica::MAX_ASIENTOS; i++) bits |= static_cast<uint8_t>(ocupados[i] ? 1 : 0) << i;
  Preferences p;
  if (!p.begin(ESPACIO, false)) return;
  p.putUChar(CLAVE_OCUPADOS, bits);  // solo cuando cambia un asiento: pocas escrituras
  p.end();
}

uint32_t secuenciaGuardada() {
  Preferences p;
  if (!p.begin(ESPACIO, true)) return 0;
  const uint32_t s = p.getULong(CLAVE_SECUENCIA, 0);
  p.end();
  return s;
}

void guardarSecuencia(uint32_t secuencia) {
  Preferences p;
  if (!p.begin(ESPACIO, false)) return;
  p.putULong(CLAVE_SECUENCIA, secuencia);
  p.end();
}

}  // namespace memoria
