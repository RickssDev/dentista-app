// Firmware de la maqueta del consultorio (spec 019 y 020). Solo orquesta: cada vuelta lee los
// asientos, aplica la regla de luces y ventiladores (automática o manual), cierra las puertas a
// tiempo y atiende la red cuando le toca. Sin delay() en el loop (T066).
// Por el monitor serie (115200), para probar en mesa: 1 / 2 abren P1 / P2 · c cierra · e estado.
// Asientos (spec 021): mantener el botón 2 s alterna libre/ocupado.
#include <Arduino.h>
#include "config.h"
#include "hardware.h"
#include "logica.h"
#include "memoria.h"
#include "red.h"

using logica::TipoComando;
using logica::TipoEvento;

static logica::ConfigSala config;
static logica::ControlSala control;
static logica::ColaEventos cola;
static logica::OrdenesEjecutadas ejecutadas;
// Spec 021: mantener el botón PULSACION_ASIENTO_MS alterna libre/ocupado; al soltar, se queda
static logica::PulsacionAsiento pulsacion[NUM_ASIENTOS];
static logica::Puerta puerta[NUM_PUERTAS];
static logica::AgendaRed agenda;  // una petición de red por vuelta (fix 2026-11-11)
static bool ocupado[logica::MAX_ASIENTOS] = {};
static logica::Salidas aplicadas;  // lo que hoy está encendido de verdad

// Tiempos (los manda la API en la config; arrancan con los de config.h)
static uint32_t puertaAbiertaMs = PUERTA_ABIERTA_MS;
static uint32_t consultaComandosMs = CONSULTA_COMANDOS_MS;
static uint32_t latidoMs = LATIDO_MS;

static bool configDeLaApi = false;

// ---- Puertas ----
static void abrirPuerta(uint8_t i, uint32_t ahora) {
  puerta[i].abrir(ahora);
  hw::moverPuerta(i, true);
  Serial.printf("[puerta] %s abriendo\n", CODIGO_PUERTA[i]);
}

static void cerrarPuertasVencidas(uint32_t ahora) {
  for (uint8_t i = 0; i < NUM_PUERTAS; i++) {
    if (puerta[i].debeCerrar(ahora, puertaAbiertaMs)) {
      hw::moverPuerta(i, false);
      Serial.printf("[puerta] %s cerrada\n", CODIGO_PUERTA[i]);
    }
  }
}

// ---- Asientos, luces y ventiladores ----
static void leerAsientos(uint32_t ahora) {
  for (uint8_t i = 0; i < NUM_ASIENTOS; i++) {
    if (!config.habilitado[i]) continue;
    if (pulsacion[i].actualizar(hw::asientoPresionado(i), ahora)) {
      ocupado[i] = pulsacion[i].estado();
      memoria::guardarOcupados(ocupado);  // CA7: se conserva tras un reinicio
      cola.agregar(TipoEvento::Asiento, CODIGO_ASIENTO[i], ocupado[i], ahora);
      Serial.printf("[asiento] %s %s\n", CODIGO_ASIENTO[i], ocupado[i] ? "ocupado" : "libre");
    }
  }
}

/** Lleva luces y ventiladores a lo que dicta la regla y avisa a la API de cada cambio. */
static void aplicarSalidas(uint32_t ahora) {
  const logica::Salidas deseadas = control.salidas(config, ocupado);
  for (uint8_t i = 0; i < NUM_ASIENTOS; i++) {
    if (deseadas.luz[i] == aplicadas.luz[i]) continue;
    aplicadas.luz[i] = deseadas.luz[i];
    hw::ponerLuz(i, deseadas.luz[i]);
    cola.agregar(TipoEvento::Luz, CODIGO_ASIENTO[i], deseadas.luz[i], ahora);
  }
  for (uint8_t v = 0; v < NUM_VENTILADORES; v++) {
    if (deseadas.ventilador[v] == aplicadas.ventilador[v]) continue;
    aplicadas.ventilador[v] = deseadas.ventilador[v];
    hw::ponerVentilador(v, deseadas.ventilador[v]);
    cola.agregar(TipoEvento::Ventilador, CODIGO_VENTILADOR[v], deseadas.ventilador[v], ahora);
    Serial.printf("[ventilador] %s %s\n", CODIGO_VENTILADOR[v], deseadas.ventilador[v] ? "encendido" : "apagado");
  }
}

// ---- Red ----
static bool tomarConfig() {
  red::ConfigRemota remota;
  if (!red::pedirConfig(remota)) return false;
  config = remota.sala;
  memoria::guardarConfig(config);
  puertaAbiertaMs = remota.puertaAbiertaMs;
  consultaComandosMs = remota.consultaComandosMs;
  latidoMs = remota.latidoMs;
  agenda.tiempos(consultaComandosMs, latidoMs);
  // Si la API guardó secuencias más altas (p. ej. tras borrar la flash), seguir desde ahí
  if (cola.pendientes() == 0 && remota.ultimaSecuencia > cola.secuencia()) cola.iniciar(cola.secuencia(), remota.ultimaSecuencia);
  control.cambiarModo(remota.modo, config, ocupado);  // 020: el modo de la sala al reconectar
  configDeLaApi = true;
  Serial.printf("[red] Config recibida: modo %s, secuencia %lu\n",
                remota.modo == logica::ModoSala::Manual ? "manual" : "automatico", static_cast<unsigned long>(cola.secuencia()));
  return true;
}

static bool enviarEventos() {
  logica::Evento lote[50];
  const uint8_t n = cola.lote(lote, 50);
  uint32_t ultima = 0;
  if (!red::enviarEventos(lote, n, ultima)) return false;
  cola.confirmar(ultima);
  return true;
}

static void ejecutar(const red::Orden& o, uint32_t ahora) {
  switch (o.tipo) {
    case TipoComando::AbrirPuerta1: abrirPuerta(0, ahora); break;
    case TipoComando::AbrirPuerta2: abrirPuerta(1, ahora); break;
    case TipoComando::Modo:
      control.cambiarModo(o.modo, config, ocupado);
      Serial.printf("[sala] Modo %s\n", o.modo == logica::ModoSala::Manual ? "manual" : "automatico");
      break;
    case TipoComando::Dispositivo: {
      const bool ok = o.indice >= 0 && (o.esVentilador ? control.ponerVentilador(o.indice, o.encendido, config)
                                                       : control.ponerLuz(o.indice, o.encendido, config));
      if (!ok) Serial.println("[sala] Orden de dispositivo ignorada (sala en automático o dispositivo inexistente)");
      break;
    }
    default: Serial.println("[red] Orden desconocida: se confirma sin ejecutar"); break;
  }
}

static bool atenderOrdenes(uint32_t ahora) {
  red::Orden ordenes[red::MAX_ORDENES];
  const int n = red::pedirOrdenes(ordenes, red::MAX_ORDENES);
  if (n == red::SIN_RED) return false;
  for (int i = 0; i < n; i++) {
    // Una orden repetida (su confirmación no llegó) no se ejecuta otra vez: solo se reconfirma
    if (ejecutadas.esNueva(ordenes[i].id)) ejecutar(ordenes[i], ahora);
    red::confirmar(ordenes[i].id);  // si falla, la API la vuelve a dar y se reconfirma
  }
  return true;
}

/**
 * Como mucho una petición por vuelta (logica::AgendaRed): entre una y otra se leen los asientos, y
 * si la API no responde la red descansa en lugar de congelar el loop (CA8, fix 2026-11-11).
 */
static void atenderRed(uint32_t ahora) {
  red::mantener(ahora);
  if (!red::conectado()) {
    configDeLaApi = false;  // al volver la red se pide otra vez (modo y relación al día)
    return;
  }
  bool exito = true;
  switch (agenda.siguiente(ahora, configDeLaApi, cola.envioUrgente(), cola.pendientes() > 0)) {
    case logica::TareaRed::Config: exito = tomarConfig(); break;
    case logica::TareaRed::Eventos: exito = enviarEventos(); break;
    case logica::TareaRed::Ordenes: exito = atenderOrdenes(ahora); break;
    case logica::TareaRed::Latido: exito = red::latido(); break;
    case logica::TareaRed::Ninguna: return;
  }
  agenda.resultado(exito, millis());
}

// ---- Monitor serie (pruebas en mesa) ----
static void mostrarEstado() {
  Serial.printf("[estado] modo %s · red %s · eventos pendientes %u · secuencia %lu\n",
                control.modo() == logica::ModoSala::Manual ? "manual" : "automatico", red::conectado() ? "conectada" : "sin conexión",
                cola.pendientes(), static_cast<unsigned long>(cola.secuencia()));
  for (uint8_t i = 0; i < NUM_ASIENTOS; i++) {
    Serial.printf("  %s %s luz %s\n", CODIGO_ASIENTO[i], !config.habilitado[i] ? "sin sensor" : ocupado[i] ? "ocupado" : "libre",
                  aplicadas.luz[i] ? "encendida" : "apagada");
  }
}

static void leerMonitor(uint32_t ahora) {
  if (!Serial.available()) return;
  const char c = static_cast<char>(Serial.read());
  if (c == '1') abrirPuerta(0, ahora);
  else if (c == '2') abrirPuerta(1, ahora);
  else if (c == 'c') {
    for (uint8_t i = 0; i < NUM_PUERTAS; i++) puerta[i].debeCerrar(ahora, 0);
    for (uint8_t i = 0; i < NUM_PUERTAS; i++) hw::moverPuerta(i, false);
    Serial.println("[puerta] P1 y P2 cerradas");
  } else if (c == 'e') mostrarEstado();
}

void setup() {
  Serial.begin(VELOCIDAD_SERIE);
  delay(300);  // solo en setup: deja que el monitor serie se conecte
  hw::iniciarAsientos();
  hw::iniciarVentiladores();
  hw::iniciarPuertas();
  config = memoria::configInicial();  // sin red: la guardada o la de config.h
  memoria::leerOcupados(ocupado);  // spec 021 CA7: cada asiento vuelve con el estado que tenía
  for (uint8_t i = 0; i < NUM_ASIENTOS; i++) {
    if (!config.habilitado[i]) ocupado[i] = false;
    pulsacion[i] = logica::PulsacionAsiento(PULSACION_ASIENTO_MS, SUELTA_MINIMA_MS);
    pulsacion[i].fijar(ocupado[i]);
  }
  cola.iniciar(memoria::secuenciaGuardada(), 0);
  agenda.tiempos(consultaComandosMs, latidoMs);
  red::iniciar();
  Serial.println("[maqueta] Lista. Monitor: 1 / 2 abren P1 / P2 · c cierra · e estado");
}

void loop() {
  const uint32_t ahora = millis();
  leerMonitor(ahora);
  leerAsientos(ahora);
  aplicarSalidas(ahora);
  cerrarPuertasVencidas(ahora);
  atenderRed(ahora);
  if (cola.hayQueGuardar()) {
    memoria::guardarSecuencia(cola.secuencia());
    cola.marcarGuardada();
  }
}
