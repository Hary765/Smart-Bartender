#pragma once
#include <Arduino.h>
#include "config.h"
#include "recipes.h"

// ─────────────────────────────────────────────
//  Pump state
// ─────────────────────────────────────────────
extern volatile bool g_pourInProgress;
extern volatile bool g_cancelPour;

// ─────────────────────────────────────────────
//  Pump API
// ─────────────────────────────────────────────

// Call once in setup()
void pumps_init();

// Dispense a single pump for the given number of ml (blocking)
// Returns false if cancelled
bool pump_dispense_ml(uint8_t pumpIndex, float ml, float multiplier = 1.0f);

// Run a full recipe (non-blocking via FreeRTOS task)
// onDone(success) called when complete
void pour_recipe(const Recipe* recipe, float multiplier, void (*onDone)(bool));

// Cancel an in-progress pour
void pour_cancel();

// Calibration helper: run pump for exactly runMs milliseconds
void pump_run_raw(uint8_t pumpIndex, uint32_t runMs);

// True if a pour is currently running
bool pour_busy();
