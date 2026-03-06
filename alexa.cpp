#include "alexa.h"
#include "config.h"
#include "recipes.h"
#include "pumps.h"
#include "ui.h"
#include <SinricPro.h>
#include <SinricProSwitch.h>

// Map device ID → recipe
struct AlexaDevice {
  const char*   deviceId;
  const Recipe* recipe;
};

static const AlexaDevice ALEXA_DEVICES[] = {
  {DEVICE_MARGARITA,  &RECIPE_MARGARITA},
  {DEVICE_COSMO,      &RECIPE_COSMO},
  {DEVICE_MANHATTAN,  &RECIPE_MANHATTAN},
  {DEVICE_GIMLET,     &RECIPE_GIMLET},
  {DEVICE_BEES_KNEES, &RECIPE_BEES_KNEES},
};
static const int ALEXA_DEVICE_COUNT = 5;

// ─────────────────────────────────────────────
//  SinricPro callback — fires on "Alexa, turn on Margarita"
// ─────────────────────────────────────────────
static bool on_power_state(const String& deviceId, bool& state) {
  Serial.printf("[ALEXA] Device: %s  State: %s\n",
    deviceId.c_str(), state ? "ON" : "OFF");

  if (!state) return true;  // ignore "turn off" commands

  // Find matching recipe
  for (int i = 0; i < ALEXA_DEVICE_COUNT; i++) {
    if (deviceId == ALEXA_DEVICES[i].deviceId) {
      const Recipe* r = ALEXA_DEVICES[i].recipe;
      if (pour_busy()) {
        Serial.println("[ALEXA] Busy — ignoring");
        state = false;
        return false;
      }
      Serial.printf("[ALEXA] Pouring: %s\n", r->name);
      ui_start_pour(r);
      pour_recipe(r, POUR_SINGLE, [](bool ok) {
        ui_pour_done(ok);
      });
      return true;
    }
  }
  return false;
}

void alexa_init() {
  // Register one Switch device per drink
  for (int i = 0; i < ALEXA_DEVICE_COUNT; i++) {
    SinricProSwitch& sw = SinricPro[ALEXA_DEVICES[i].deviceId];
    sw.onPowerState(on_power_state);
  }

  SinricPro.begin(SINRICPRO_APP_KEY, SINRICPRO_APP_SECRET);
  Serial.println("[ALEXA] SinricPro started");
  Serial.println("[ALEXA] Say: 'Alexa, turn on Margarita'");
}

void alexa_update() {
  SinricPro.handle();
}
