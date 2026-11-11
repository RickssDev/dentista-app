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

// ---- Cola de eventos ----

void ColaEventos::iniciar(uint32_t guardada, uint32_t deLaApi) {
  inicio_ = 0;
  cantidad_ = 0;
  secuencia_ = guardada > deLaApi ? guardada : deLaApi;
  urgente_ = false;
  sinGuardar_ = 0;
  confirmadoSinGuardar_ = false;
}

void ColaEventos::agregar(TipoEvento tipo, const char* codigo, bool activo, uint32_t ahora) {
  if (cantidad_ == CAPACIDAD) {  // llena: se pierde el más viejo, el orden se conserva
    inicio_ = static_cast<uint8_t>((inicio_ + 1) % CAPACIDAD);
    cantidad_--;
  }
  Evento& e = eventos_[(inicio_ + cantidad_) % CAPACIDAD];
  e.secuencia = ++secuencia_;
  e.tipo = tipo;
  e.codigo[0] = codigo ? codigo[0] : '\0';
  e.codigo[1] = (codigo && codigo[0]) ? codigo[1] : '\0';
  e.codigo[2] = '\0';
  e.activo = activo;
  e.ocurridoEn = ahora;
  cantidad_++;
  urgente_ = true;
  if (sinGuardar_ < 255) sinGuardar_++;
}

uint8_t ColaEventos::lote(Evento* destino, uint8_t max) const {
  const uint8_t n = cantidad_ < max ? cantidad_ : max;
  for (uint8_t i = 0; i < n; i++) destino[i] = eventos_[(inicio_ + i) % CAPACIDAD];
  return n;
}

void ColaEventos::confirmar(uint32_t ultimaSecuencia) {
  while (cantidad_ > 0 && eventos_[inicio_].secuencia <= ultimaSecuencia) {
    inicio_ = static_cast<uint8_t>((inicio_ + 1) % CAPACIDAD);
    cantidad_--;
  }
  urgente_ = cantidad_ > 0;
  confirmadoSinGuardar_ = true;
}

// ---- Órdenes ----

static bool iguales(const char* a, const char* b) {
  while (*a && *a == *b) {
    a++;
    b++;
  }
  return *a == *b;
}

TipoComando tipoDeComando(const char* texto) {
  if (texto == nullptr) return TipoComando::Desconocido;
  if (iguales(texto, "ABRIR_PUERTA_1")) return TipoComando::AbrirPuerta1;
  if (iguales(texto, "ABRIR_PUERTA_2")) return TipoComando::AbrirPuerta2;
  if (iguales(texto, "MODO")) return TipoComando::Modo;
  if (iguales(texto, "DISPOSITIVO")) return TipoComando::Dispositivo;
  return TipoComando::Desconocido;
}

bool OrdenesEjecutadas::esNueva(uint32_t id) {
  for (uint8_t i = 0; i < MEMORIA; i++) {
    if (ids_[i] == id && id != 0) return false;
  }
  ids_[siguiente_] = id;
  siguiente_ = static_cast<uint8_t>((siguiente_ + 1) % MEMORIA);
  return true;
}

// ---- Puerta ----

void Puerta::abrir(uint32_t ahora) {
  abierta_ = true;
  desde_ = ahora;
}

bool Puerta::debeCerrar(uint32_t ahora, uint32_t abiertaMs) {
  if (!abierta_ || ahora - desde_ < abiertaMs) return false;  // resta sin signo: sobrevive al desborde
  abierta_ = false;
  return true;
}

// ---- Modo de la sala (spec 020) ----

void ControlSala::cambiarModo(ModoSala modo, const ConfigSala& config, const bool ocupado[MAX_ASIENTOS]) {
  if (modo == modo_) return;
  // Al pasar a manual se congela lo que se veía (en automático, lo que dictan los asientos)
  if (modo == ModoSala::Manual) manual_ = salidasAutomaticas(config, ocupado);
  modo_ = modo;
}

bool ControlSala::ponerLuz(uint8_t asiento, bool encendida, const ConfigSala& config) {
  if (modo_ != ModoSala::Manual || asiento >= config.numAsientos || !config.habilitado[asiento]) return false;
  manual_.luz[asiento] = encendida;
  return true;
}

bool ControlSala::ponerVentilador(uint8_t ventilador, bool encendido, const ConfigSala& config) {
  if (modo_ != ModoSala::Manual || ventilador >= config.numVentiladores) return false;
  manual_.ventilador[ventilador] = encendido;
  return true;
}

Salidas ControlSala::salidas(const ConfigSala& config, const bool ocupado[MAX_ASIENTOS]) const {
  return modo_ == ModoSala::Manual ? manual_ : salidasAutomaticas(config, ocupado);
}

}  // namespace logica
