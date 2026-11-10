---
name: hardware-cableado-maqueta
description: Cableado físico de la maqueta IoT del consultorio con ESP32-WROOM sobre placa de expansión - pines seguros, botones de asiento, LEDs con resistencia, servos SG90 de las puertas, motorcitos DC de ventilador con transistor, diodo y pila, tierra común y lista de compras. Úsala antes de conectar o mover cualquier cable, al asignar pines en config.h, al elegir componentes o cuando algo físico no responda (servo tiembla, ESP32 se reinicia, motor no gira, LED no prende).
---

# Hardware y cableado de la maqueta

Fotos de referencia: `maqueta-iot/docs/pizarron.jpg` y `placa-esp32.jpg`.
**Desconecta la alimentación antes de mover cables.** El ESP32 trabaja a **3.3 V** en sus pines.

## Inventario
ESP32-WROOM DevKit + placa de expansión (pines de 3 hilos GND/V/S y entrada de corriente
propia) · 2 servos SG90 (P1 entrada a sala, P2 entrada a consultorio) · LEDs (uno por asiento)
· 2 motorcitos DC con hélice (V1 en A1, V3 en A3), alimentados con pila · botones para A1–A6.

## Asignación de pines (propuesta; confirmar con la serigrafía de la placa)
| Elemento | GPIO | Modo |
|---|---|---|
| Asientos A1–A5 | 32, 33, 25, 26, 27 | `INPUT_PULLUP`, botón a GND |
| Asiento A6 | 34 | entrada **sin** pull-up interno → resistencia 10 kΩ a 3V3 |
| LEDs A1–A6 | 16, 17, 18, 19, 21, 22 | salida |
| Servo P1 / P2 | 23 / 13 | salida PWM (`ESP32Servo`) |
| Ventilador V1 / V3 | 4 / 14 | salida al transistor (GPIO14 da pulsos al arrancar: un giro breve es normal) |
**Nunca usar:** 6–11 (memoria flash), 1 y 3 (USB serie). **Evitar:** 0, 2, 5, 12, 15 (arranque).
34–39 solo entrada y sin pull-up interno. La tabla se copia a `firmware/include/config.h`
(único lugar en código).
Para 6 ventiladores: pasar botones a 35, 36 y 39 (con 10 kΩ externas) y usar los pines que se
liberan, o un expansor I2C (PCF8574). Se decide en esa fase, no antes.

## Conexiones
- **Botón de asiento:** una pata al GPIO y la otra a GND. Presionado = `LOW` = ocupado.
- **LED:** GPIO → resistencia **220 Ω** → pata larga (ánodo); pata corta (cátodo) → GND.
- **Servo SG90:** café/negro = GND, rojo = 5 V, naranja/amarillo = señal. Conectarlo al
  conector de 3 hilos de la placa de expansión y alimentar la placa por su **conector de
  corriente** (no solo por USB): dos servos desde el USB reinician el ESP32. Un capacitor de
  470–1000 µF (≥ 10 V) entre 5 V y GND del riel de servos ayuda. Revisar en la placa el jumper
  que elige la fuente del riel de 5 V.
- **Ventilador (motor DC) con transistor NPN 2N2222 o TIP120:**
  GPIO → resistencia **1 kΩ** → base; emisor → GND; colector → cable negro del motor;
  cable rojo del motor → (+) de la pila; (–) de la pila → **GND del ESP32 (tierra común)**.
  Diodo **1N4007** en paralelo al motor con la **banda hacia el (+)**. Opcional: capacitor
  cerámico de 100 nF entre las terminales del motor.
- **Pila del motor:** empezar con 2 AA (3 V). No usar 9 V sin saber el voltaje del motor.
  Nunca alimentar un motor directo desde un pin del ESP32.

## Lista de compras (lo que falta)
2 transistores 2N2222 o TIP120 · 2 diodos 1N4007 · 2 resistencias 1 kΩ · 6 resistencias
220 Ω · 1–2 resistencias 10 kΩ · 6 botones o microswitches · portapilas 2×AA · capacitor
470–1000 µF · eliminador de 5–9 V para la placa (según lo que acepte su conector) ·
protoboard, jumpers macho-hembra y macho-macho · cable USB **de datos**.

## Diagnóstico rápido
| Síntoma | Causa probable |
|---|---|
| ESP32 se reinicia al mover servos | Servos alimentados por USB; usar el conector de corriente y el capacitor |
| Servo tiembla | Falta tierra común o la fuente es débil |
| Motor no gira | Tierra de la pila no unida al ESP32; transistor invertido (revisar E-B-C en su hoja) |
| LED no prende | LED al revés o sin resistencia en serie |
| Asiento "ocupado" fantasma | Pin 34–39 sin resistencia de 10 kΩ, o falta antirrebote |
| No sube el firmware | Cable solo de carga, falta driver, o algo conectado a GPIO 0/2/12 |

## Lista de verificación antes de decir "listo"
- [ ] Ningún pin prohibido usado; tabla igual a `config.h`.
- [ ] Tierra común entre ESP32, riel de servos y pila de motores.
- [ ] Cada LED con su resistencia; cada motor con transistor y diodo bien orientado.
- [ ] Servos alimentados por la entrada de corriente de la placa, no solo por USB.
- [ ] Probado parte por parte (LED, botón, servo, motor) antes de juntar todo.
