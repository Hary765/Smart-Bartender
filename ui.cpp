#include "ui.h"
#include "pumps.h"
#include "config.h"
#include <XPT2046_Touchscreen.h>

// ─────────────────────────────────────────────
//  Screen layout constants (ST7796S 480×320)
// ─────────────────────────────────────────────
#define SCR_W     480
#define SCR_H     320
#define HDR_H      40   // top header bar
#define BTN_COLS    3
#define BTN_ROWS    2
#define BTN_PAD     8
#define BTN_W     ((SCR_W - BTN_PAD * (BTN_COLS + 1)) / BTN_COLS)  // ~148
#define BTN_H     ((SCR_H - HDR_H - BTN_PAD * (BTN_ROWS + 2)) / BTN_ROWS)  // ~119
#define SIZE_BTN_W  80
#define SIZE_BTN_H  28

// Touch calibration — adjust these after running calibration sketch
// These are raw XPT2046 values mapped to screen pixels
#define TS_MINX  200
#define TS_MAXX  3800
#define TS_MINY  200
#define TS_MAXY  3800

// ─────────────────────────────────────────────
//  UI states
// ─────────────────────────────────────────────
enum UIState {
  UI_MENU,        // drink selection grid
  UI_POURING,     // progress screen
  UI_DONE,        // pour complete
  UI_CANCELLED,   // pour cancelled
};

// ─────────────────────────────────────────────
//  Module state
// ─────────────────────────────────────────────
static TFT_eSPI*             _tft        = nullptr;
static XPT2046_Touchscreen*  _ts         = nullptr;
static UIState               _state      = UI_MENU;
static const Recipe*         _activeRecipe = nullptr;
static float                 _multiplier = POUR_SINGLE;
static bool                  _needsRedraw = true;
static uint32_t              _stateSince = 0;  // millis when state changed

// ─────────────────────────────────────────────
//  Helpers
// ─────────────────────────────────────────────
static void set_state(UIState s) {
  _state = s;
  _stateSince = millis();
  _needsRedraw = true;
}

static void draw_header() {
  _tft->fillRect(0, 0, SCR_W, HDR_H, TFT_NAVY);
  _tft->setTextColor(TFT_WHITE, TFT_NAVY);
  _tft->setTextSize(2);
  _tft->setCursor(10, 12);
  _tft->print("🍹 COCKTAIL MACHINE");

  // Pour size buttons — top right
  const char* labels[] = {"1x", "2x"};
  const float mults[] = {POUR_SINGLE, POUR_DOUBLE};
  for (int i = 0; i < 2; i++) {
    int bx = SCR_W - (2 - i) * (SIZE_BTN_W + 4) - 4;
    int by = (HDR_H - SIZE_BTN_H) / 2;
    bool active = (_multiplier == mults[i]);
    uint32_t bg = active ? TFT_YELLOW : TFT_DARKGREY;
    uint32_t fg = active ? TFT_BLACK  : TFT_WHITE;
    _tft->fillRoundRect(bx, by, SIZE_BTN_W, SIZE_BTN_H, 6, bg);
    _tft->setTextColor(fg, bg);
    _tft->setTextSize(1);
    _tft->setCursor(bx + SIZE_BTN_W / 2 - 8, by + 10);
    _tft->print(labels[i]);
  }
}

static void draw_drink_button(int idx, bool pressed) {
  if (idx >= RECIPE_COUNT) return;
  const Recipe* r = ALL_RECIPES[idx];
  int col = idx % BTN_COLS;
  int row = idx / BTN_COLS;
  int x = BTN_PAD + col * (BTN_W + BTN_PAD);
  int y = HDR_H + BTN_PAD + row * (BTN_H + BTN_PAD);

  uint32_t bg = pressed ? TFT_WHITE : r->color;
  uint32_t fg = pressed ? TFT_BLACK : TFT_BLACK;

  _tft->fillRoundRect(x, y, BTN_W, BTN_H, 10, bg);
  _tft->drawRoundRect(x, y, BTN_W, BTN_H, 10, TFT_WHITE);

  // Emoji / name
  _tft->setTextColor(fg);
  _tft->setTextSize(2);
  _tft->setCursor(x + BTN_W/2 - strlen(r->name)*6, y + BTN_H/2 - 16);
  _tft->print(r->emoji);

  _tft->setTextSize(1);
  _tft->setCursor(x + BTN_W/2 - strlen(r->name)*3, y + BTN_H/2 + 6);
  _tft->print(r->name);

  if (strlen(r->note) > 0) {
    _tft->setTextColor(TFT_DARKGREY);
    _tft->setTextSize(1);
    _tft->setCursor(x + 4, y + BTN_H - 14);
    _tft->print(r->note);
  }
}

static void draw_menu() {
  _tft->fillScreen(TFT_BLACK);
  draw_header();
  for (int i = 0; i < RECIPE_COUNT; i++) {
    draw_drink_button(i, false);
  }
}

static void draw_pouring() {
  if (!_activeRecipe) return;
  _tft->fillScreen(TFT_BLACK);
  _tft->fillRect(0, 0, SCR_W, HDR_H, TFT_NAVY);

  // Title
  _tft->setTextColor(TFT_WHITE, TFT_NAVY);
  _tft->setTextSize(2);
  _tft->setCursor(10, 12);
  _tft->print("POURING...");

  // Drink name large
  _tft->setTextColor(_activeRecipe->color);
  _tft->setTextSize(3);
  int nameX = SCR_W/2 - strlen(_activeRecipe->name) * 9;
  _tft->setCursor(nameX, 80);
  _tft->print(_activeRecipe->emoji);
  _tft->print(" ");
  _tft->print(_activeRecipe->name);

  // Pour size
  _tft->setTextColor(TFT_LIGHTGREY);
  _tft->setTextSize(1);
  _tft->setCursor(SCR_W/2 - 30, 130);
  _tft->printf("%.0fx pour", _multiplier);

  // Animated dots (redrawn each cycle)
  static uint8_t dotFrame = 0;
  dotFrame = (dotFrame + 1) % 4;
  _tft->setTextColor(TFT_CYAN);
  _tft->setTextSize(2);
  _tft->setCursor(SCR_W/2 - 30, 165);
  for (int i = 0; i < dotFrame; i++) _tft->print(".");

  // Cancel button
  _tft->fillRoundRect(SCR_W/2 - 60, 245, 120, 40, 8, TFT_RED);
  _tft->setTextColor(TFT_WHITE, TFT_RED);
  _tft->setTextSize(2);
  _tft->setCursor(SCR_W/2 - 40, 257);
  _tft->print("CANCEL");

  // Note
  if (strlen(_activeRecipe->note) > 0) {
    _tft->setTextColor(TFT_YELLOW);
    _tft->setTextSize(1);
    _tft->setCursor(10, 300);
    _tft->print("⚠ ");
    _tft->print(_activeRecipe->note);
  }
}

static void draw_done(bool success) {
  _tft->fillScreen(TFT_BLACK);
  if (success) {
    _tft->fillCircle(SCR_W/2, 110, 70, TFT_DARKGREEN);
    _tft->setTextColor(TFT_WHITE);
    _tft->setTextSize(4);
    _tft->setCursor(SCR_W/2 - 20, 95);
    _tft->print("✓");
    _tft->setTextColor(TFT_GREEN);
    _tft->setTextSize(2);
    _tft->setCursor(SCR_W/2 - 50, 205);
    _tft->print("ENJOY!");
    if (_activeRecipe && strlen(_activeRecipe->note) > 0) {
      _tft->setTextColor(TFT_YELLOW);
      _tft->setTextSize(1);
      _tft->setCursor(SCR_W/2 - strlen(_activeRecipe->note)*3, 240);
      _tft->print("⚠ ");
      _tft->print(_activeRecipe->note);
    }
  } else {
    _tft->setTextColor(TFT_RED);
    _tft->setTextSize(2);
    _tft->setCursor(SCR_W/2 - 70, 130);
    _tft->print("CANCELLED");
  }
  // Auto-return to menu after 3s (handled in update)
}

// ─────────────────────────────────────────────
//  Touch hit-test helpers
// ─────────────────────────────────────────────
static bool touch_in_rect(int tx, int ty, int rx, int ry, int rw, int rh) {
  return (tx >= rx && tx <= rx + rw && ty >= ry && ty <= ry + rh);
}

static int touch_drink_button(int tx, int ty) {
  for (int i = 0; i < RECIPE_COUNT; i++) {
    int col = i % BTN_COLS;
    int row = i / BTN_COLS;
    int x = BTN_PAD + col * (BTN_W + BTN_PAD);
    int y = HDR_H + BTN_PAD + row * (BTN_H + BTN_PAD);
    if (touch_in_rect(tx, ty, x, y, BTN_W, BTN_H)) return i;
  }
  return -1;
}

// ─────────────────────────────────────────────
//  Public API
// ─────────────────────────────────────────────
void ui_init(TFT_eSPI* tft) {
  _tft = tft;
  _ts  = new XPT2046_Touchscreen(TOUCH_CS);
  _ts->begin();
  _ts->setRotation(1);
  _tft->setRotation(1);
  set_state(UI_MENU);
}

void ui_update() {
  if (!_tft) return;

  // ── Touch handling ──────────────────────────
  static uint32_t lastTouch = 0;
  if (_ts->tirqTouched() && _ts->touched() && millis() - lastTouch > 300) {
    lastTouch = millis();
    TS_Point p = _ts->getPoint();

    // Map raw touch to screen coords
    int tx = map(p.x, TS_MINX, TS_MAXX, 0, SCR_W);
    int ty = map(p.y, TS_MINY, TS_MAXY, 0, SCR_H);
    tx = constrain(tx, 0, SCR_W);
    ty = constrain(ty, 0, SCR_H);

    Serial.printf("[TOUCH] raw(%d,%d) → screen(%d,%d)\n", p.x, p.y, tx, ty);

    if (_state == UI_MENU) {
      // Check size buttons in header
      for (int i = 0; i < 2; i++) {
        int bx = SCR_W - (2 - i) * (SIZE_BTN_W + 4) - 4;
        int by = (HDR_H - SIZE_BTN_H) / 2;
        if (touch_in_rect(tx, ty, bx, by, SIZE_BTN_W, SIZE_BTN_H)) {
          _multiplier = (i == 0) ? POUR_SINGLE : POUR_DOUBLE;
          _needsRedraw = true;
          return;
        }
      }
      // Check drink buttons
      int hit = touch_drink_button(tx, ty);
      if (hit >= 0) {
        Serial.printf("[UI] Drink selected: %s\n", ALL_RECIPES[hit]->name);
        draw_drink_button(hit, true);
        delay(120);  // flash feedback
        _activeRecipe = ALL_RECIPES[hit];
        pour_recipe(_activeRecipe, _multiplier, [](bool ok) {
          if (ok) ui_pour_done(true);
          else    ui_pour_cancelled();
        });
        ui_start_pour(_activeRecipe);
      }
    }
    else if (_state == UI_POURING) {
      // Cancel button hit test
      if (touch_in_rect(tx, ty, SCR_W/2 - 60, 245, 120, 40)) {
        pour_cancel();
      }
    }
    else if (_state == UI_DONE || _state == UI_CANCELLED) {
      // Any tap returns to menu
      set_state(UI_MENU);
    }
  }

  // ── State-driven redraws ────────────────────
  if (_needsRedraw) {
    _needsRedraw = false;
    switch (_state) {
      case UI_MENU:      draw_menu();           break;
      case UI_POURING:   draw_pouring();        break;
      case UI_DONE:      draw_done(true);       break;
      case UI_CANCELLED: draw_done(false);      break;
    }
  }

  // Animate the dots while pouring
  if (_state == UI_POURING && millis() % 600 < 30) {
    draw_pouring();
  }

  // Auto-return to menu after 3s on done/cancelled screens
  if ((_state == UI_DONE || _state == UI_CANCELLED) &&
       millis() - _stateSince > 3000) {
    set_state(UI_MENU);
  }
}

void ui_start_pour(const Recipe* recipe) {
  _activeRecipe = recipe;
  set_state(UI_POURING);
}

void ui_pour_done(bool success) {
  set_state(success ? UI_DONE : UI_CANCELLED);
}

void ui_pour_cancelled() {
  set_state(UI_CANCELLED);
}

float ui_get_multiplier() {
  return _multiplier;
}
