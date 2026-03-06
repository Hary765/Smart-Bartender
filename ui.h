#pragma once
#include <TFT_eSPI.h>
#include "recipes.h"

// Call once in setup()
void ui_init(TFT_eSPI* tft);

// Call every loop() — handles touch and redraws
void ui_update();

// Called by pumps/Alexa to trigger UI state changes
void ui_start_pour(const Recipe* recipe);
void ui_pour_done(bool success);
void ui_pour_cancelled();

// Read current pour size multiplier selected by user
float ui_get_multiplier();
