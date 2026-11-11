// Red del ESP32 (spec 019 T065 y spec 020 T041): WiFi, config, órdenes, confirmaciones, eventos y
// latido contra la API local. HTTP en claro solo dentro de la red local (alcance del proyecto).
#include <Arduino.h>
#include <ArduinoJson.h>
#include <HTTPClient.h>
#include <WiFi.h>
#include <string.h>
#include "config.h"
#include "red.h"

#if __has_include("secrets.h")
#include "secrets.h"
#else
// Compila sin secretos para poder probar en mesa; sin secrets.h el ESP32 no se conecta.
#warning "Falta include/secrets.h (copia secrets.example.h): el ESP32 no se conectara a la red"
#include "secrets.example.h"
#endif

namespace red {

static uint32_t esperaReconexion = 1000;  // crece hasta 30 s mientras no hay WiFi
static uint32_t ultimoIntento = 0;
static bool estabaConectado = false;

void iniciar() {
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(false);  // la reconexión la maneja mantener(), sin bloquear
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  ultimoIntento = millis();
  Serial.printf("[red] Conectando a la red \"%s\"…\n", WIFI_SSID);  // solo el nombre, nunca la contraseña
}

bool conectado() { return WiFi.status() == WL_CONNECTED; }

void mantener(uint32_t ahora) {
  if (conectado()) {
    if (!estabaConectado) Serial.printf("[red] Conectado, IP %s\n", WiFi.localIP().toString().c_str());
    estabaConectado = true;
    esperaReconexion = 1000;
    return;
  }
  if (estabaConectado) Serial.println("[red] Sin WiFi: la maqueta sigue funcionando sola");
  estabaConectado = false;
  if (ahora - ultimoIntento < esperaReconexion) return;
  ultimoIntento = ahora;
  esperaReconexion = esperaReconexion * 2 > 30000 ? 30000 : esperaReconexion * 2;
  WiFi.disconnect();
  WiFi.begin(WIFI_SSID, WIFI_PASS);
}

// ---- HTTP ----

/** Hace una petición con la clave del dispositivo. Devuelve el código HTTP o SIN_RED. */
static int pedir(const char* metodo, const String& ruta, const String& cuerpo, String* respuesta) {
  if (!conectado()) return SIN_RED;
  HTTPClient http;
  http.setConnectTimeout(TIMEOUT_CONEXION_MS);
  http.setTimeout(TIMEOUT_HTTP_MS);
  if (!http.begin(String(API_BASE) + "/iot" + ruta)) return SIN_RED;
  http.addHeader("X-Device-Key", DEVICE_KEY);
  http.addHeader("Accept", "application/json");
  if (cuerpo.length() > 0) http.addHeader("Content-Type", "application/json");
  const int codigo = http.sendRequest(metodo, cuerpo);
  if (codigo > 0 && respuesta != nullptr) *respuesta = http.getString();
  http.end();
  if (codigo <= 0) return SIN_RED;
  if (codigo >= 400) Serial.printf("[red] %s %s -> %d\n", metodo, ruta.c_str(), codigo);
  return codigo;
}

static int8_t indiceDe(const char* codigo, const char* const* lista, uint8_t cantidad) {
  if (codigo == nullptr) return -1;
  for (uint8_t i = 0; i < cantidad; i++) {
    if (strcmp(codigo, lista[i]) == 0) return static_cast<int8_t>(i);
  }
  return -1;
}

static logica::ModoSala modoDe(const char* texto) {
  return (texto != nullptr && strcmp(texto, "manual") == 0) ? logica::ModoSala::Manual : logica::ModoSala::Automatico;
}

bool pedirConfig(ConfigRemota& destino) {
  String texto;
  if (pedir("GET", "/dispositivo/config", "", &texto) != 200) return false;
  JsonDocument doc;
  if (deserializeJson(doc, texto)) return false;
  JsonObject p = doc["payload"];
  JsonArray asientos = p["asientos"];
  if (asientos.isNull()) return false;

  ConfigRemota c;
  c.sala.numAsientos = NUM_ASIENTOS;
  c.sala.numVentiladores = NUM_VENTILADORES;
  for (JsonObject a : asientos) {
    const int8_t i = indiceDe(a["codigo"], CODIGO_ASIENTO, NUM_ASIENTOS);
    if (i < 0) continue;  // un asiento que esta placa no tiene cableado
    c.sala.habilitado[i] = a["habilitado"] | false;
    // Un ventilador que la API asigna pero esta placa no tiene (p. ej. V2) queda sin ventilador
    c.sala.ventiladorDeAsiento[i] = indiceDe(a["ventilador"], CODIGO_VENTILADOR, NUM_VENTILADORES);
  }
  c.ultimaSecuencia = p["ultimaSecuencia"] | 0u;
  c.modo = modoDe(p["modo"]);
  JsonObject k = p["constantes"];
  c.puertaAbiertaMs = k["PUERTA_ABIERTA_MS"] | PUERTA_ABIERTA_MS;
  c.consultaComandosMs = k["CONSULTA_COMANDOS_MS"] | CONSULTA_COMANDOS_MS;
  c.latidoMs = k["LATIDO_MS"] | LATIDO_MS;
  c.antirreboteMs = k["ANTIRREBOTE_MS"] | ANTIRREBOTE_MS;
  if (!c.sala.valida()) return false;
  destino = c;
  return true;
}

int pedirOrdenes(Orden* destino, uint8_t max) {
  String texto;
  if (pedir("GET", "/dispositivo/comandos", "", &texto) != 200) return SIN_RED;
  JsonDocument doc;
  if (deserializeJson(doc, texto)) return SIN_RED;
  uint8_t n = 0;
  for (JsonObject o : doc["payload"].as<JsonArray>()) {
    if (n >= max) break;
    Orden& orden = destino[n++];
    orden = Orden();
    orden.id = o["id"] | 0u;
    orden.tipo = logica::tipoDeComando(o["tipo"]);
    if (orden.tipo == logica::TipoComando::Modo) orden.modo = modoDe(o["modo"]);
    if (orden.tipo == logica::TipoComando::Dispositivo) {
      const char* codigo = o["codigo"];
      orden.esVentilador = codigo != nullptr && codigo[0] == 'V';
      orden.indice = orden.esVentilador ? indiceDe(codigo, CODIGO_VENTILADOR, NUM_VENTILADORES)
                                        : indiceDe(codigo, CODIGO_ASIENTO, NUM_ASIENTOS);
      orden.encendido = o["encendido"] | false;
    }
  }
  return n;
}

int confirmar(uint32_t idOrden) {
  return pedir("POST", String("/dispositivo/comandos/") + idOrden + "/ack", "{}", nullptr);
}

static const char* nombreDeTipo(logica::TipoEvento t) {
  switch (t) {
    case logica::TipoEvento::Ventilador: return "ventilador";
    case logica::TipoEvento::Luz: return "luz";
    default: return "asiento";
  }
}

bool enviarEventos(const logica::Evento* eventos, uint8_t cantidad, uint32_t& ultimaSecuencia) {
  if (cantidad == 0) return true;
  JsonDocument doc;
  JsonArray lista = doc["eventos"].to<JsonArray>();
  for (uint8_t i = 0; i < cantidad; i++) {
    const logica::Evento& e = eventos[i];
    JsonObject o = lista.add<JsonObject>();
    o["secuencia"] = e.secuencia;
    o["tipo"] = nombreDeTipo(e.tipo);
    o["codigo"] = e.codigo;
    o["estado"] = e.tipo == logica::TipoEvento::Asiento ? (e.activo ? "ocupado" : "libre") : (e.activo ? "encendido" : "apagado");
    o["ocurridoEn"] = e.ocurridoEn;
  }
  String cuerpo;
  serializeJson(doc, cuerpo);
  String texto;
  if (pedir("POST", "/dispositivo/eventos", cuerpo, &texto) != 200) return false;
  JsonDocument r;
  if (deserializeJson(r, texto)) return false;
  ultimaSecuencia = r["payload"]["ultimaSecuencia"] | 0u;
  return true;
}

bool latido() { return pedir("POST", "/dispositivo/latido", "{}", nullptr) == 200; }

}  // namespace red
