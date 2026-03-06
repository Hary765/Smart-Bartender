#pragma once
#include "config.h"

// ─────────────────────────────────────────────
//  Recipe data structures
// ─────────────────────────────────────────────

struct PumpStep {
  uint8_t pumpIndex;  // 0–7, matches PUMP_PINS[]
  float   ml;         // millilitres to dispense
};

struct Recipe {
  const char* name;
  const char* emoji;
  const char* note;        // shown on screen (e.g. manual steps)
  uint32_t    color;       // TFT button colour (RGB565)
  uint8_t     stepCount;
  PumpStep    steps[4];    // max 4 pump steps per drink
};

// ─────────────────────────────────────────────
//  Drink recipes
//  All volumes in ml (single pour).
//  Multiply by pourMultiplier at runtime.
// ─────────────────────────────────────────────

// Margarita: Tequila 45 / Triple Sec 22 / Citrus 22
static const Recipe RECIPE_MARGARITA = {
  "Margarita", "🍹",
  "Salt the rim!",
  0x07E0,  // green
  3,
  {
    {PUMP_TEQUILA,    45.0f},
    {PUMP_TRIPLE_SEC, 22.0f},
    {PUMP_CITRUS,     22.0f},
  }
};

// Cosmo: Vodka 45 / Triple Sec 22 / Cranberry 15 / Citrus 8
static const Recipe RECIPE_COSMO = {
  "Cosmo", "🍸",
  "",
  0xF81F,  // pink/magenta
  4,
  {
    {PUMP_VODKA,      45.0f},
    {PUMP_TRIPLE_SEC, 22.0f},
    {PUMP_CRANBERRY,  15.0f},
    {PUMP_CITRUS,      8.0f},
  }
};

// Manhattan: Bourbon 50 / Sweet Vermouth 25
// Note: add 2 dashes bitters manually
static const Recipe RECIPE_MANHATTAN = {
  "Manhattan", "🥃",
  "Add 2 dashes bitters",
  0xFD20,  // orange
  2,
  {
    {PUMP_BOURBON,        50.0f},
    {PUMP_SWEET_VERMOUTH, 25.0f},
  }
};

// Gimlet: Gin 50 / Citrus 25
static const Recipe RECIPE_GIMLET = {
  "Gimlet", "🍋",
  "",
  0x07FF,  // cyan
  2,
  {
    {PUMP_GIN,    50.0f},
    {PUMP_CITRUS, 25.0f},
  }
};

// Bee's Knees: Gin 45 / Citrus 22
// Note: pre-batch honey syrup into gin bottle or add 20ml manually
static const Recipe RECIPE_BEES_KNEES = {
  "Bee's Knees", "🐝",
  "Add 20ml honey syrup",
  0xFFE0,  // yellow
  2,
  {
    {PUMP_GIN,    45.0f},
    {PUMP_CITRUS, 22.0f},
  }
};

// ─────────────────────────────────────────────
//  Master recipe list — order = button order on screen
// ─────────────────────────────────────────────
#define RECIPE_COUNT 5
static const Recipe* ALL_RECIPES[RECIPE_COUNT] = {
  &RECIPE_MARGARITA,
  &RECIPE_COSMO,
  &RECIPE_MANHATTAN,
  &RECIPE_GIMLET,
  &RECIPE_BEES_KNEES,
};
