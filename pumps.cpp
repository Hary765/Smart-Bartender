#include "pumps.h"

volatile bool g_pourInProgress = false;
volatile bool g_cancelPour     = false;

// ── FreeRTOS task payload ─────────────────────────────────────────────────────
struct PourTask {
  const Recipe* recipe;
  float         multiplier;
  void          (*onDone)(bool);
};

static void pump_all_off() {
  for (int i = 0; i < PUMP_COUNT; i++) {
    digitalWrite(PUMP_PINS[i], LOW);
  }
}

void pumps_init() {
  for (int i = 0; i < PUMP_COUNT; i++) {
    pinMode(PUMP_PINS[i], OUTPUT);
    digitalWrite(PUMP_PINS[i], LOW);
  }
  Serial.println("[PUMPS] Initialized");
}

bool pump_dispense_ml(uint8_t pumpIndex, float ml, float multiplier) {
  if (pumpIndex >= PUMP_COUNT || ml <= 0) return false;

  float totalMl = ml * multiplier;
  uint32_t runMs = (uint32_t)((totalMl / FLOW_RATE_ML_PER_SEC) * 1000.0f);
  runMs = min(runMs, (uint32_t)MAX_PUMP_MS);

  Serial.printf("[PUMP %d] %s — %.1f ml → %lu ms\n",
    pumpIndex + 1, PUMP_NAMES[pumpIndex], totalMl, runMs);

  digitalWrite(PUMP_PINS[pumpIndex], HIGH);

  uint32_t start = millis();
  while (millis() - start < runMs) {
    if (g_cancelPour) {
      digitalWrite(PUMP_PINS[pumpIndex], LOW);
      Serial.println("[PUMP] Cancelled mid-pour");
      return false;
    }
    vTaskDelay(10 / portTICK_PERIOD_MS);
  }

  digitalWrite(PUMP_PINS[pumpIndex], LOW);
  return true;
}

void pump_run_raw(uint8_t pumpIndex, uint32_t runMs) {
  if (pumpIndex >= PUMP_COUNT) return;
  runMs = min(runMs, (uint32_t)MAX_PUMP_MS);
  Serial.printf("[PUMP %d] Raw run %lu ms\n", pumpIndex + 1, runMs);
  digitalWrite(PUMP_PINS[pumpIndex], HIGH);
  delay(runMs);
  digitalWrite(PUMP_PINS[pumpIndex], LOW);
}

// ── FreeRTOS pour task ────────────────────────────────────────────────────────
static void pour_task(void* pvParam) {
  PourTask* pt = (PourTask*)pvParam;
  const Recipe* recipe = pt->recipe;
  float mult = pt->multiplier;
  void (*cb)(bool) = pt->onDone;
  delete pt;

  Serial.printf("[POUR] Starting: %s (×%.1f)\n", recipe->name, mult);
  g_pourInProgress = true;
  g_cancelPour = false;
  bool success = true;

  for (int i = 0; i < recipe->stepCount && !g_cancelPour; i++) {
    const PumpStep& step = recipe->steps[i];
    bool ok = pump_dispense_ml(step.pumpIndex, step.ml, mult);
    if (!ok) { success = false; break; }
    // Short pause between pumps (reduces current spike)
    vTaskDelay(200 / portTICK_PERIOD_MS);
  }

  pump_all_off();  // safety
  g_pourInProgress = false;

  Serial.printf("[POUR] %s — %s\n", recipe->name, success ? "DONE" : "CANCELLED");
  if (cb) cb(success);

  vTaskDelete(NULL);
}

void pour_recipe(const Recipe* recipe, float multiplier, void (*onDone)(bool)) {
  if (g_pourInProgress) {
    Serial.println("[POUR] Already busy — ignoring request");
    return;
  }

  PourTask* pt = new PourTask{recipe, multiplier, onDone};
  xTaskCreatePinnedToCore(
    pour_task,
    "pour",
    4096,
    (void*)pt,
    1,        // priority
    NULL,
    1         // core 1 (core 0 = WiFi/BT)
  );
}

void pour_cancel() {
  if (g_pourInProgress) {
    Serial.println("[POUR] Cancel requested");
    g_cancelPour = true;
  }
}

bool pour_busy() {
  return g_pourInProgress;
}
