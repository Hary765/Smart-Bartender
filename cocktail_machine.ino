/*
 * ╔═══════════════════════════════════════════════════════════╗
 * ║          COCKTAIL MACHINE — Main Sketch                   ║
 * ║  ESP32 DevKit V1 · TFT ST7796S · 8× Kamoer NKP pumps     ║
 * ║                                                           ║
 * ║  Drinks: Margarita · Cosmo · Manhattan · Gimlet ·         ║
 * ║          Bee's Knees                                      ║
 * ║                                                           ║
 * ║  Libraries required (install via Arduino Library Manager):║
 * ║    TFT_eSPI        (Bodmer)                               ║
 * ║    XPT2046_Touchscreen (Paul Stoffregen)                  ║
 * ║    FastLED                                                ║
 * ║    SinricPro                                              ║
 * ╚═══════════════════════════════════════════════════════════╝
 *
 *  BEFORE FLASHING:
 *  1. Edit config.h — fill in WiFi + SinricPro credentials
 *  2. In Arduino IDE: Tools → Board → ESP32 Dev Module
 *     Partition scheme → "Huge APP (3MB No OTA)" (more flash for code)
 *  3. In TFT_eSPI User_Setup.h:
 *       #define ST7796_DRIVER
 *       #define TFT_MOSI  23
 *       #define TFT_MISO  19
 *       #define TFT_SCLK  18
 *       #define TFT_CS     5
 *       #define TFT_DC     2
 *       #define TFT_RST    4
 *       #define SPI_FREQUENCY       27000000
 *       #define SPI_TOUCH_FREQUENCY  2500000
 *  4. Calibrate pumps — see calibration mode below
 */

#include <Arduino.h>
#include <WiFi.h>
#include <TFT_eSPI.h>
#include <FastLED.h>
#include "config.h"
#include "recipes.h"
#include "pumps.h"
#include "ui.h"
#include "alexa.h"

// ─────────────────────────────────────────────
//  Globals
// ─────────────────────────────────────────────
TFT_eSPI tft = TFT_eSPI();
CRGB     leds[LED_COUNT];

// Set to true to enter pump calibration mode instead of normal operation
// Run one pump for 10s, measure ml output, update FLOW_RATE_ML_PER_SEC in config.h
#define CALIBRATION_MODE false
#define CALIBRATION_PUMP  0   // which pump to run (0–7)

// ─────────────────────────────────────────────
//  WiFi
// ─────────────────────────────────────────────
static void wifi_connect() {
  Serial.printf("[WIFI] Connecting to %s", WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 30) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("\n[WIFI] Connected — IP: %s\n", WiFi.localIP().toString().c_str());
  } else {
    Serial.println("\n[WIFI] Failed — running without Alexa");
  }
}

// ─────────────────────────────────────────────
//  LED ambient animations
// ─────────────────────────────────────────────
static void leds_idle() {
  static uint8_t hue = 0;
  for (int i = 0; i < LED_COUNT; i++) {
    leds[i] = CHSV(hue + (i * 255 / LED_COUNT), 200, 180);
  }
  FastLED.show();
  hue++;
}

static void leds_pouring(CRGB color) {
  static uint8_t pos = 0;
  fill_solid(leds, LED_COUNT, CRGB::Black);
  for (int i = 0; i < 5; i++) {
    leds[(pos + i) % LED_COUNT] = color;
  }
  FastLED.show();
  pos = (pos + 1) % LED_COUNT;
}

static void leds_done() {
  fill_solid(leds, LED_COUNT, CRGB::Green);
  FastLED.show();
  delay(500);
  fill_solid(leds, LED_COUNT, CRGB::Black);
  FastLED.show();
}

// ─────────────────────────────────────────────
//  Setup
// ─────────────────────────────────────────────
void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("\n═══════════════════════════");
  Serial.println("  COCKTAIL MACHINE BOOT");
  Serial.println("═══════════════════════════");

  // LEDs
  FastLED.addLeds<WS2812B, LED_PIN, GRB>(leds, LED_COUNT);
  FastLED.setBrightness(LED_BRIGHTNESS);
  fill_solid(leds, LED_COUNT, CRGB::Black);
  FastLED.show();

  // Pumps
  pumps_init();

  // ── Calibration mode ──────────────────────
  if (CALIBRATION_MODE) {
    Serial.println("[CAL] CALIBRATION MODE");
    Serial.printf("[CAL] Running pump %d (%s) for 10 seconds...\n",
      CALIBRATION_PUMP + 1, PUMP_NAMES[CALIBRATION_PUMP]);
    Serial.println("[CAL] Place measuring cup under output NOW");
    delay(3000);
    pump_run_raw(CALIBRATION_PUMP, 10000);
    float measuredMl = 0;  // fill this in after measuring
    Serial.println("[CAL] Measure the output and update:");
    Serial.printf("[CAL]   FLOW_RATE_ML_PER_SEC = measured_ml / 10.0\n");
    Serial.println("[CAL] Then set CALIBRATION_MODE false and reflash");
    while (true) delay(1000);  // halt
  }

  // TFT
  tft.init();
  tft.setRotation(1);
  tft.fillScreen(TFT_BLACK);
  tft.setTextColor(TFT_CYAN);
  tft.setTextSize(2);
  tft.setCursor(80, 140);
  tft.print("Cocktail Machine");
  tft.setTextSize(1);
  tft.setCursor(120, 170);
  tft.print("Connecting to WiFi...");

  // WiFi + Alexa
  wifi_connect();
  if (WiFi.status() == WL_CONNECTED) {
    alexa_init();
  }

  // UI
  ui_init(&tft);

  Serial.println("[BOOT] Ready!");
}

// ─────────────────────────────────────────────
//  Loop
// ─────────────────────────────────────────────
void loop() {
  // Alexa voice commands
  alexa_update();

  // Touchscreen UI
  ui_update();

  // LED animation — different per state
  static uint32_t lastLed = 0;
  if (millis() - lastLed > 40) {
    lastLed = millis();
    if (pour_busy()) {
      // Spin in the colour of the active drink
      // (just use cyan as default — could pass recipe colour)
      leds_pouring(CRGB::Cyan);
    } else {
      leds_idle();
    }
  }
}
