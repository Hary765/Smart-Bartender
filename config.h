#pragma once

// ─────────────────────────────────────────────
//  WiFi & SinricPro credentials
//  Fill these in before flashing
// ─────────────────────────────────────────────
#define WIFI_SSID        "YOUR_WIFI_SSID"
#define WIFI_PASSWORD    "YOUR_WIFI_PASSWORD"
#define SINRICPRO_APP_KEY    "YOUR_APP_KEY"
#define SINRICPRO_APP_SECRET "YOUR_APP_SECRET"
// One SinricPro Switch device ID per drink
#define DEVICE_MARGARITA  "DEVICE_ID_1"
#define DEVICE_COSMO      "DEVICE_ID_2"
#define DEVICE_MANHATTAN  "DEVICE_ID_3"
#define DEVICE_GIMLET     "DEVICE_ID_4"
#define DEVICE_BEES_KNEES "DEVICE_ID_5"

// ─────────────────────────────────────────────
//  TFT ST7796S — SPI
// ─────────────────────────────────────────────
#define TFT_MOSI   23
#define TFT_MISO   19
#define TFT_CLK    18
#define TFT_CS      5
#define TFT_DC      2
#define TFT_RST     4
#define TOUCH_CS   21

// ─────────────────────────────────────────────
//  WS2812B LEDs
// ─────────────────────────────────────────────
#define LED_PIN        15
#define LED_COUNT      30   // adjust to your strip length
#define LED_BRIGHTNESS 128  // 50% max — DO NOT EXCEED (buck converter limit)

// ─────────────────────────────────────────────
//  Pump GPIO pins
//  MOSFET Bd1: GPIO 25/26/27/14  →  Pumps 1–4
//  MOSFET Bd2: GPIO 12/13/32/33  →  Pumps 5–8
// ─────────────────────────────────────────────
#define PUMP_COUNT 8
const uint8_t PUMP_PINS[PUMP_COUNT] = {25, 26, 27, 14, 12, 13, 32, 33};

// Ingredient names per pump (index 0–7)
const char* PUMP_NAMES[PUMP_COUNT] = {
  "Tequila",        // P1 GPIO25
  "Vodka",          // P2 GPIO26
  "Gin",            // P3 GPIO27
  "Bourbon",        // P4 GPIO14
  "Triple Sec",     // P5 GPIO12
  "Sweet Vermouth", // P6 GPIO13
  "Cranberry",      // P7 GPIO32
  "Citrus"          // P8 GPIO33  (lime+lemon pre-mix)
};

// Pump indices — use these everywhere so refactoring is easy
#define PUMP_TEQUILA        0
#define PUMP_VODKA          1
#define PUMP_GIN            2
#define PUMP_BOURBON        3
#define PUMP_TRIPLE_SEC     4
#define PUMP_SWEET_VERMOUTH 5
#define PUMP_CRANBERRY      6
#define PUMP_CITRUS         7

// ─────────────────────────────────────────────
//  Pump calibration
//  FLOW_RATE_ML_PER_SEC: how many ml your pumps
//  deliver per second at 12V. Calibrate by running
//  a pump for 10 seconds and measuring output.
//  Kamoer NKP typical: ~0.5–0.8 ml/s
// ─────────────────────────────────────────────
#define FLOW_RATE_ML_PER_SEC  0.6f   // update after calibration

// Safety: max single-pump runtime (ms) — prevents floods
#define MAX_PUMP_MS  120000  // 2 minutes absolute limit

// ─────────────────────────────────────────────
//  Pour sizes (adjust to taste)
// ─────────────────────────────────────────────
#define POUR_SINGLE  1.0f   // multiplier
#define POUR_DOUBLE  2.0f
