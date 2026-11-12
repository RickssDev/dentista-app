// Pruebas nativas de lib/logica (Unity): pio test -e native (spec 019).
#include <unity.h>
#include "logica.h"

using namespace logica;

static const uint32_t REBOTE = 500;

// Sala como el pizarrón: A1–A6 habilitados, V1 (índice 0) en A1 y V3 (índice 1) en A3
static ConfigSala salaPorDefecto() {
  ConfigSala c;
  c.numAsientos = 6;
  c.numVentiladores = 2;
  for (uint8_t i = 0; i < 6; i++) c.habilitado[i] = true;
  c.ventiladorDeAsiento[0] = 0;
  c.ventiladorDeAsiento[2] = 1;
  return c;
}

void setUp() {}
void tearDown() {}

// ---- Antirrebote (CA8, CA9) ----
void test_un_toque_corto_no_cuenta() {
  Antirrebote a(REBOTE);
  TEST_ASSERT_FALSE(a.actualizar(true, 1000));
  TEST_ASSERT_FALSE(a.actualizar(true, 1499));
  TEST_ASSERT_FALSE(a.actualizar(false, 1500));
  TEST_ASSERT_FALSE(a.actualizar(false, 3000));
  TEST_ASSERT_FALSE(a.estado());
}

void test_una_lectura_estable_cambia_una_sola_vez() {
  Antirrebote a(REBOTE);
  TEST_ASSERT_FALSE(a.actualizar(true, 1000));
  TEST_ASSERT_TRUE(a.actualizar(true, 1500));
  TEST_ASSERT_TRUE(a.estado());
  TEST_ASSERT_FALSE(a.actualizar(true, 2000));
}

void test_el_rebote_reinicia_la_espera() {
  Antirrebote a(REBOTE);
  a.actualizar(true, 0);
  a.actualizar(false, 300);
  a.actualizar(true, 400);
  TEST_ASSERT_FALSE(a.actualizar(true, 800));  // solo 400 ms estable
  TEST_ASSERT_TRUE(a.actualizar(true, 900));
}

void test_levantarse_tambien_pasa_por_el_antirrebote() {
  Antirrebote a(REBOTE);
  a.actualizar(true, 0);
  a.actualizar(true, 500);
  TEST_ASSERT_FALSE(a.actualizar(false, 600));
  TEST_ASSERT_TRUE(a.actualizar(false, 1100));
  TEST_ASSERT_FALSE(a.estado());
}

// ---- Regla local asiento → luz y ventilador (CA8, CA10) ----
void test_ocupado_enciende_luz_y_su_ventilador() {
  bool ocupado[MAX_ASIENTOS] = {true, false, false, false, false, false};
  Salidas s = salidasAutomaticas(salaPorDefecto(), ocupado);
  TEST_ASSERT_TRUE(s.luz[0]);
  TEST_ASSERT_TRUE(s.ventilador[0]);
  TEST_ASSERT_FALSE(s.ventilador[1]);
}

void test_asiento_sin_ventilador_solo_luz() {
  bool ocupado[MAX_ASIENTOS] = {false, true, false, false, false, false};
  Salidas s = salidasAutomaticas(salaPorDefecto(), ocupado);
  TEST_ASSERT_TRUE(s.luz[1]);
  TEST_ASSERT_FALSE(s.ventilador[0]);
  TEST_ASSERT_FALSE(s.ventilador[1]);
}

void test_libre_apaga_todo() {
  bool ocupado[MAX_ASIENTOS] = {};
  Salidas s = salidasAutomaticas(salaPorDefecto(), ocupado);
  for (uint8_t i = 0; i < MAX_ASIENTOS; i++) TEST_ASSERT_FALSE(s.luz[i]);
  for (uint8_t i = 0; i < MAX_VENTILADORES; i++) TEST_ASSERT_FALSE(s.ventilador[i]);
}

void test_asiento_deshabilitado_no_enciende_nada() {
  ConfigSala c = salaPorDefecto();
  c.habilitado[0] = false;
  bool ocupado[MAX_ASIENTOS] = {true, false, false, false, false, false};
  Salidas s = salidasAutomaticas(c, ocupado);
  TEST_ASSERT_FALSE(s.luz[0]);
  TEST_ASSERT_FALSE(s.ventilador[0]);
}

// ---- Configuración sin red (A30) ----
void test_sin_config_guardada_usa_la_por_defecto() {
  ConfigSala d = salaPorDefecto();
  ConfigSala c = elegirConfig(nullptr, d);
  TEST_ASSERT_EQUAL_UINT8(6, c.numAsientos);
  TEST_ASSERT_EQUAL_INT8(0, c.ventiladorDeAsiento[0]);
}

void test_config_guardada_valida_gana() {
  ConfigSala g = salaPorDefecto();
  g.habilitado[5] = false;
  ConfigSala c = elegirConfig(&g, salaPorDefecto());
  TEST_ASSERT_FALSE(c.habilitado[5]);
}

void test_config_guardada_danada_se_descarta() {
  ConfigSala g;  // numAsientos = 0
  TEST_ASSERT_TRUE(elegirConfig(&g, salaPorDefecto()).habilitado[5]);
  g = salaPorDefecto();
  g.ventiladorDeAsiento[1] = 9;  // ventilador fuera de rango
  TEST_ASSERT_EQUAL_INT8(SIN_VENTILADOR, elegirConfig(&g, salaPorDefecto()).ventiladorDeAsiento[1]);
}

// ---- Cola de eventos (CA4, CA11; A30, A34) ----
void test_un_evento_nuevo_pide_envio_inmediato() {
  ColaEventos c;
  c.iniciar(0, 0);
  TEST_ASSERT_FALSE(c.envioUrgente());
  c.agregar(TipoEvento::Asiento, "A1", true, 100);
  TEST_ASSERT_TRUE(c.envioUrgente());
  TEST_ASSERT_EQUAL_UINT8(1, c.pendientes());
}

void test_la_secuencia_crece_desde_la_mayor_entre_flash_y_api() {
  ColaEventos c;
  c.iniciar(40, 42);
  c.agregar(TipoEvento::Asiento, "A1", true, 1);
  c.agregar(TipoEvento::Ventilador, "V1", true, 2);
  Evento e[4];
  TEST_ASSERT_EQUAL_UINT8(2, c.lote(e, 4));
  TEST_ASSERT_EQUAL_UINT32(43, e[0].secuencia);
  TEST_ASSERT_EQUAL_UINT32(44, e[1].secuencia);
  TEST_ASSERT_EQUAL_STRING("V1", e[1].codigo);
  ColaEventos d;
  d.iniciar(50, 42);  // la API perdió datos: sigue desde la de flash
  d.agregar(TipoEvento::Luz, "A2", false, 3);
  d.lote(e, 1);
  TEST_ASSERT_EQUAL_UINT32(51, e[0].secuencia);
}

void test_si_el_envio_falla_se_reintenta_en_el_mismo_orden() {
  ColaEventos c;
  c.iniciar(0, 0);
  c.agregar(TipoEvento::Asiento, "A1", true, 1);
  c.agregar(TipoEvento::Asiento, "A2", true, 2);
  c.agregar(TipoEvento::Asiento, "A1", false, 3);
  Evento e[2];
  TEST_ASSERT_EQUAL_UINT8(2, c.lote(e, 2));  // primer intento (falla: nadie confirma)
  TEST_ASSERT_EQUAL_UINT8(2, c.lote(e, 2));  // reintento: los mismos
  TEST_ASSERT_EQUAL_UINT32(1, e[0].secuencia);
  c.confirmar(2);  // la API guardó 1 y 2
  TEST_ASSERT_EQUAL_UINT8(1, c.pendientes());
  TEST_ASSERT_EQUAL_UINT8(1, c.lote(e, 2));
  TEST_ASSERT_EQUAL_UINT32(3, e[0].secuencia);
  TEST_ASSERT_FALSE(e[0].activo);
}

void test_llena_descarta_el_mas_viejo_sin_romper_el_orden() {
  ColaEventos c;
  c.iniciar(0, 0);
  for (uint16_t i = 0; i < ColaEventos::CAPACIDAD + 2; i++) c.agregar(TipoEvento::Asiento, "A1", i % 2, i);
  Evento e[1];
  TEST_ASSERT_EQUAL_UINT8(ColaEventos::CAPACIDAD, c.pendientes());
  c.lote(e, 1);
  TEST_ASSERT_EQUAL_UINT32(3, e[0].secuencia);
}

void test_guardar_en_flash_cada_10_eventos_o_al_confirmar() {
  ColaEventos c;
  c.iniciar(0, 0);
  for (uint8_t i = 0; i < 9; i++) c.agregar(TipoEvento::Asiento, "A1", true, i);
  TEST_ASSERT_FALSE(c.hayQueGuardar());
  c.agregar(TipoEvento::Asiento, "A1", false, 9);
  TEST_ASSERT_TRUE(c.hayQueGuardar());
  c.marcarGuardada();
  TEST_ASSERT_FALSE(c.hayQueGuardar());
  c.confirmar(10);
  TEST_ASSERT_TRUE(c.hayQueGuardar());
}

// ---- Órdenes (CA4, CA7) ----
void test_tipos_de_orden() {
  TEST_ASSERT_TRUE(tipoDeComando("ABRIR_PUERTA_1") == TipoComando::AbrirPuerta1);
  TEST_ASSERT_TRUE(tipoDeComando("ABRIR_PUERTA_2") == TipoComando::AbrirPuerta2);
  TEST_ASSERT_TRUE(tipoDeComando("MODO") == TipoComando::Modo);
  TEST_ASSERT_TRUE(tipoDeComando("DISPOSITIVO") == TipoComando::Dispositivo);
  TEST_ASSERT_TRUE(tipoDeComando("ABRIR_PUERTA_3") == TipoComando::Desconocido);
  TEST_ASSERT_TRUE(tipoDeComando(nullptr) == TipoComando::Desconocido);
}

void test_una_orden_repetida_no_se_ejecuta_dos_veces() {
  OrdenesEjecutadas o;
  TEST_ASSERT_TRUE(o.esNueva(12));
  TEST_ASSERT_FALSE(o.esNueva(12));
  TEST_ASSERT_TRUE(o.esNueva(13));
  for (uint32_t id = 100; id < 100 + OrdenesEjecutadas::MEMORIA; id++) o.esNueva(id);
  TEST_ASSERT_TRUE(o.esNueva(12));  // olvidada tras MEMORIA órdenes nuevas
}

void test_una_orden_vencida_o_ajena_no_se_reintenta() {
  TEST_ASSERT_TRUE(OrdenesEjecutadas::confirmacionTerminada(200));
  TEST_ASSERT_TRUE(OrdenesEjecutadas::confirmacionTerminada(409));
  TEST_ASSERT_TRUE(OrdenesEjecutadas::confirmacionTerminada(404));
  TEST_ASSERT_FALSE(OrdenesEjecutadas::confirmacionTerminada(-1));  // sin red: reintentar
  TEST_ASSERT_FALSE(OrdenesEjecutadas::confirmacionTerminada(500));
}

// ---- Puerta (CA4) ----
void test_la_puerta_se_cierra_sola_tras_el_tiempo() {
  Puerta p;
  p.abrir(1000);
  TEST_ASSERT_TRUE(p.abierta());
  TEST_ASSERT_FALSE(p.debeCerrar(5999, 5000));
  TEST_ASSERT_TRUE(p.debeCerrar(6000, 5000));
  TEST_ASSERT_FALSE(p.abierta());
  TEST_ASSERT_FALSE(p.debeCerrar(9000, 5000));
}

void test_reabrir_una_puerta_abierta_vuelve_a_contar() {
  Puerta p;
  p.abrir(0);
  p.abrir(4000);
  TEST_ASSERT_FALSE(p.debeCerrar(8999, 5000));
  TEST_ASSERT_TRUE(p.debeCerrar(9000, 5000));
}

void test_el_tiempo_funciona_al_desbordar_millis() {
  Puerta p;
  p.abrir(0xFFFFF000u);
  TEST_ASSERT_FALSE(p.debeCerrar(0x00000100u, 5000));
  TEST_ASSERT_TRUE(p.debeCerrar(0x00000400u, 5000));
}

// ---- Modo de la sala (spec 020: CA3, CA4, CA7, CA8) ----
void test_020_arranca_en_automatico_y_sigue_a_los_asientos() {
  ControlSala c;
  bool ocupado[MAX_ASIENTOS] = {true, false, false, false, false, false};
  TEST_ASSERT_TRUE(c.modo() == ModoSala::Automatico);
  Salidas s = c.salidas(salaPorDefecto(), ocupado);
  TEST_ASSERT_TRUE(s.luz[0]);
  TEST_ASSERT_TRUE(s.ventilador[0]);
}

void test_020_en_automatico_no_se_controla_a_mano() {
  ControlSala c;
  TEST_ASSERT_FALSE(c.ponerLuz(1, true, salaPorDefecto()));
  TEST_ASSERT_FALSE(c.ponerVentilador(1, true, salaPorDefecto()));
}

void test_020_a_manual_conserva_el_estado_y_el_asiento_ya_no_manda() {
  ConfigSala cfg = salaPorDefecto();
  ControlSala c;
  bool ocupado[MAX_ASIENTOS] = {true, false, false, false, false, false};
  c.cambiarModo(ModoSala::Manual, cfg, ocupado);
  TEST_ASSERT_TRUE(c.modo() == ModoSala::Manual);
  Salidas s = c.salidas(cfg, ocupado);
  TEST_ASSERT_TRUE(s.luz[0]);
  TEST_ASSERT_TRUE(s.ventilador[0]);
  ocupado[0] = false;  // A1 se levanta
  ocupado[1] = true;   // alguien se sienta en A2
  s = c.salidas(cfg, ocupado);
  TEST_ASSERT_TRUE(s.luz[0]);   // CA8: no cambia sola
  TEST_ASSERT_FALSE(s.luz[1]);
}

void test_020_en_manual_el_personal_enciende_y_apaga() {
  ConfigSala cfg = salaPorDefecto();
  ControlSala c;
  bool ocupado[MAX_ASIENTOS] = {};
  c.cambiarModo(ModoSala::Manual, cfg, ocupado);
  TEST_ASSERT_TRUE(c.ponerLuz(4, true, cfg));
  TEST_ASSERT_TRUE(c.ponerVentilador(1, true, cfg));
  Salidas s = c.salidas(cfg, ocupado);
  TEST_ASSERT_TRUE(s.luz[4]);
  TEST_ASSERT_TRUE(s.ventilador[1]);
  TEST_ASSERT_TRUE(c.ponerLuz(4, false, cfg));
  TEST_ASSERT_FALSE(c.salidas(cfg, ocupado).luz[4]);
}

void test_020_indices_fuera_de_la_sala_se_rechazan() {
  ConfigSala cfg = salaPorDefecto();
  cfg.habilitado[5] = false;
  ControlSala c;
  bool ocupado[MAX_ASIENTOS] = {};
  c.cambiarModo(ModoSala::Manual, cfg, ocupado);
  TEST_ASSERT_FALSE(c.ponerLuz(5, true, cfg));   // asiento sin sensor
  TEST_ASSERT_FALSE(c.ponerLuz(9, true, cfg));
  TEST_ASSERT_FALSE(c.ponerVentilador(2, true, cfg));  // solo hay 2 ventiladores
}

void test_020_volver_a_automatico_recalcula_desde_los_asientos() {
  ConfigSala cfg = salaPorDefecto();
  ControlSala c;
  bool ocupado[MAX_ASIENTOS] = {false, false, true, false, false, false};
  c.cambiarModo(ModoSala::Manual, cfg, ocupado);
  c.ponerLuz(2, false, cfg);
  c.ponerLuz(5, true, cfg);
  c.cambiarModo(ModoSala::Automatico, cfg, ocupado);
  Salidas s = c.salidas(cfg, ocupado);
  TEST_ASSERT_TRUE(s.luz[2]);
  TEST_ASSERT_TRUE(s.ventilador[1]);
  TEST_ASSERT_FALSE(s.luz[5]);
}

// ---- Agenda de red (fix 2026-11-11: sin API el loop no se bloquea, CA8) ----
static AgendaRed agendaLista() {
  AgendaRed a;
  a.tiempos(2000, 30000);
  return a;
}

void test_fix_una_sola_peticion_por_vuelta_en_orden_de_prioridad() {
  AgendaRed a = agendaLista();
  TEST_ASSERT_TRUE(a.siguiente(0, false, true, true) == TareaRed::Config);
  a.resultado(true, 0);
  TEST_ASSERT_TRUE(a.siguiente(10, true, true, true) == TareaRed::Eventos);
  a.resultado(true, 10);
  TEST_ASSERT_TRUE(a.siguiente(20, true, false, false) == TareaRed::Ordenes);
  a.resultado(true, 20);
  TEST_ASSERT_TRUE(a.siguiente(30, true, false, false) == TareaRed::Latido);
  a.resultado(true, 30);
  TEST_ASSERT_TRUE(a.siguiente(40, true, false, false) == TareaRed::Ninguna);
}

void test_fix_si_la_api_no_responde_la_red_descansa_y_no_reintenta_en_cada_vuelta() {
  AgendaRed a = agendaLista();
  TEST_ASSERT_TRUE(a.siguiente(1000, false, false, false) == TareaRed::Config);
  a.resultado(false, 1000);
  for (uint32_t t = 1000; t < 3000; t += 100) {
    TEST_ASSERT_TRUE(a.siguiente(t, false, true, true) == TareaRed::Ninguna);
  }
  TEST_ASSERT_TRUE(a.siguiente(3000, false, true, true) == TareaRed::Config);
}

void test_fix_la_espera_crece_hasta_30_s_y_un_exito_la_reinicia() {
  AgendaRed a = agendaLista();
  uint32_t t = 0;
  const uint32_t esperadas[] = {2000, 4000, 8000, 16000, 30000, 30000};
  for (uint32_t e : esperadas) {
    TEST_ASSERT_TRUE(a.siguiente(t, false, false, false) == TareaRed::Config);
    a.resultado(false, t);
    TEST_ASSERT_EQUAL_UINT32(e, a.esperaActual());
    TEST_ASSERT_TRUE(a.siguiente(t + e - 1, false, false, false) == TareaRed::Ninguna);
    t += e;
  }
  TEST_ASSERT_TRUE(a.siguiente(t, false, false, false) == TareaRed::Config);
  a.resultado(true, t);
  TEST_ASSERT_EQUAL_UINT32(AgendaRed::ESPERA_INICIAL_MS, a.esperaActual());
}

void test_fix_ordenes_y_latido_con_su_frecuencia_y_eventos_sin_saturar() {
  AgendaRed a = agendaLista();
  a.siguiente(0, true, false, false);  // primeras órdenes
  a.resultado(true, 0);
  a.siguiente(1, true, false, false);  // primer latido
  a.resultado(true, 1);
  TEST_ASSERT_TRUE(a.siguiente(1999, true, false, false) == TareaRed::Ninguna);
  TEST_ASSERT_TRUE(a.siguiente(2000, true, false, false) == TareaRed::Ordenes);
  a.resultado(true, 2000);
  TEST_ASSERT_TRUE(a.siguiente(2100, true, true, true) == TareaRed::Eventos);
  a.resultado(true, 2100);
  TEST_ASSERT_TRUE(a.siguiente(2300, true, true, true) == TareaRed::Ninguna);  // < 500 ms del último envío
  TEST_ASSERT_TRUE(a.siguiente(2600, true, true, true) == TareaRed::Eventos);
  a.resultado(true, 2600);
  TEST_ASSERT_TRUE(a.siguiente(30001, true, false, false) == TareaRed::Ordenes);
  a.resultado(true, 30001);
  TEST_ASSERT_TRUE(a.siguiente(30002, true, false, false) == TareaRed::Latido);
}

void test_fix_eventos_pendientes_se_reintentan_con_la_consulta() {
  AgendaRed a = agendaLista();
  a.siguiente(0, true, false, false);
  a.resultado(true, 0);
  a.siguiente(1, true, false, false);
  a.resultado(true, 1);
  // Pendientes que ya no son urgentes (el envío falló antes): esperan a la siguiente consulta
  TEST_ASSERT_TRUE(a.siguiente(1000, true, false, true) == TareaRed::Ninguna);
  TEST_ASSERT_TRUE(a.siguiente(2000, true, false, true) == TareaRed::Ordenes);
  a.resultado(true, 2000);
  TEST_ASSERT_TRUE(a.siguiente(2001, true, false, true) == TareaRed::Eventos);
}

// ---- Asiento por pulsación (spec 021: CA1–CA4) ----
/** Mantiene `presionado` desde `desde` hasta `hasta` (incluido), leyendo cada 10 ms; cuenta los cambios. */
static int mantener(PulsacionAsiento& p, bool presionado, uint32_t desde, uint32_t hasta) {
  int cambios = 0;
  for (uint32_t t = desde; t <= hasta; t += 10) cambios += p.actualizar(presionado, t) ? 1 : 0;
  return cambios;
}

void test_021_dos_segundos_alterna_y_se_mantiene_al_soltar() {
  PulsacionAsiento p(2000, 100);
  TEST_ASSERT_EQUAL_INT(0, mantener(p, true, 0, 1990));
  TEST_ASSERT_FALSE(p.estado());
  TEST_ASSERT_TRUE(p.actualizar(true, 2000));  // en la lectura de los 2 s, con el botón aún presionado
  TEST_ASSERT_TRUE(p.estado());
  TEST_ASSERT_EQUAL_INT(0, mantener(p, false, 2010, 6000));
  TEST_ASSERT_TRUE(p.estado());  // suelto: sigue ocupado
}

void test_021_otra_pulsacion_de_dos_segundos_libera() {
  PulsacionAsiento p(2000, 100);
  mantener(p, true, 0, 2000);
  mantener(p, false, 2010, 3000);
  TEST_ASSERT_EQUAL_INT(1, mantener(p, true, 3010, 5010));
  TEST_ASSERT_FALSE(p.estado());
}

void test_021_una_pulsacion_corta_no_cambia() {
  PulsacionAsiento p(2000, 100);
  TEST_ASSERT_EQUAL_INT(0, mantener(p, true, 0, 1500));
  TEST_ASSERT_EQUAL_INT(0, mantener(p, false, 1510, 6000));
  TEST_ASSERT_FALSE(p.estado());
}

void test_021_mantenerla_mas_tiempo_cambia_una_sola_vez() {
  PulsacionAsiento p(2000, 100);
  TEST_ASSERT_EQUAL_INT(1, mantener(p, true, 0, 10000));
  TEST_ASSERT_TRUE(p.estado());
}

void test_021_una_suelta_breve_no_corta_la_pulsacion() {
  PulsacionAsiento p(2000, 100);
  mantener(p, true, 0, 1000);
  mantener(p, false, 1010, 1050);  // 50 ms de rebote
  TEST_ASSERT_EQUAL_INT(1, mantener(p, true, 1060, 2000));
}

void test_021_una_suelta_real_reinicia_la_cuenta() {
  PulsacionAsiento p(2000, 100);
  mantener(p, true, 0, 1500);
  mantener(p, false, 1510, 1800);  // 300 ms suelto: se acabó esa pulsación
  TEST_ASSERT_EQUAL_INT(0, mantener(p, true, 1810, 3800));
  TEST_ASSERT_TRUE(p.actualizar(true, 3810));  // 2 s desde la nueva pulsación
}

void test_021_parte_del_estado_guardado() {
  PulsacionAsiento p(2000, 100);
  p.fijar(true);
  TEST_ASSERT_TRUE(p.estado());
  TEST_ASSERT_EQUAL_INT(1, mantener(p, true, 0, 2000));
  TEST_ASSERT_FALSE(p.estado());
}

void test_021_funciona_al_desbordar_millis() {
  PulsacionAsiento p(2000, 100);
  TEST_ASSERT_EQUAL_INT(0, mantener(p, true, 0xFFFFF830u, 0xFFFFFFF0u));
  int cambios = 0;
  for (uint32_t t = 0; t <= 0x00000700u; t += 10) cambios += p.actualizar(true, t) ? 1 : 0;
  TEST_ASSERT_EQUAL_INT(1, cambios);
}

int main(int, char**) {
  UNITY_BEGIN();
  RUN_TEST(test_un_toque_corto_no_cuenta);
  RUN_TEST(test_una_lectura_estable_cambia_una_sola_vez);
  RUN_TEST(test_el_rebote_reinicia_la_espera);
  RUN_TEST(test_levantarse_tambien_pasa_por_el_antirrebote);
  RUN_TEST(test_ocupado_enciende_luz_y_su_ventilador);
  RUN_TEST(test_asiento_sin_ventilador_solo_luz);
  RUN_TEST(test_libre_apaga_todo);
  RUN_TEST(test_asiento_deshabilitado_no_enciende_nada);
  RUN_TEST(test_sin_config_guardada_usa_la_por_defecto);
  RUN_TEST(test_config_guardada_valida_gana);
  RUN_TEST(test_config_guardada_danada_se_descarta);
  RUN_TEST(test_un_evento_nuevo_pide_envio_inmediato);
  RUN_TEST(test_la_secuencia_crece_desde_la_mayor_entre_flash_y_api);
  RUN_TEST(test_si_el_envio_falla_se_reintenta_en_el_mismo_orden);
  RUN_TEST(test_llena_descarta_el_mas_viejo_sin_romper_el_orden);
  RUN_TEST(test_guardar_en_flash_cada_10_eventos_o_al_confirmar);
  RUN_TEST(test_tipos_de_orden);
  RUN_TEST(test_una_orden_repetida_no_se_ejecuta_dos_veces);
  RUN_TEST(test_una_orden_vencida_o_ajena_no_se_reintenta);
  RUN_TEST(test_la_puerta_se_cierra_sola_tras_el_tiempo);
  RUN_TEST(test_reabrir_una_puerta_abierta_vuelve_a_contar);
  RUN_TEST(test_el_tiempo_funciona_al_desbordar_millis);
  RUN_TEST(test_020_arranca_en_automatico_y_sigue_a_los_asientos);
  RUN_TEST(test_020_en_automatico_no_se_controla_a_mano);
  RUN_TEST(test_020_a_manual_conserva_el_estado_y_el_asiento_ya_no_manda);
  RUN_TEST(test_020_en_manual_el_personal_enciende_y_apaga);
  RUN_TEST(test_020_indices_fuera_de_la_sala_se_rechazan);
  RUN_TEST(test_020_volver_a_automatico_recalcula_desde_los_asientos);
  RUN_TEST(test_fix_una_sola_peticion_por_vuelta_en_orden_de_prioridad);
  RUN_TEST(test_fix_si_la_api_no_responde_la_red_descansa_y_no_reintenta_en_cada_vuelta);
  RUN_TEST(test_fix_la_espera_crece_hasta_30_s_y_un_exito_la_reinicia);
  RUN_TEST(test_fix_ordenes_y_latido_con_su_frecuencia_y_eventos_sin_saturar);
  RUN_TEST(test_fix_eventos_pendientes_se_reintentan_con_la_consulta);
  RUN_TEST(test_021_dos_segundos_alterna_y_se_mantiene_al_soltar);
  RUN_TEST(test_021_otra_pulsacion_de_dos_segundos_libera);
  RUN_TEST(test_021_una_pulsacion_corta_no_cambia);
  RUN_TEST(test_021_mantenerla_mas_tiempo_cambia_una_sola_vez);
  RUN_TEST(test_021_una_suelta_breve_no_corta_la_pulsacion);
  RUN_TEST(test_021_una_suelta_real_reinicia_la_cuenta);
  RUN_TEST(test_021_parte_del_estado_guardado);
  RUN_TEST(test_021_funciona_al_desbordar_millis);
  return UNITY_END();
}
