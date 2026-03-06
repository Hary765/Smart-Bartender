# Cocktail Machine Firmware

## Libraries (install via Arduino Library Manager)
| Library | Author |
|---|---|
| TFT_eSPI | Bodmer |
| XPT2046_Touchscreen | Paul Stoffregen |
| FastLED | FastLED |
| SinricPro | SinricPro |

---

## Quick Start

### 1. Edit `config.h`
```cpp
#define WIFI_SSID        "your_network"
#define WIFI_PASSWORD    "your_password"
#define SINRICPRO_APP_KEY    "..."   // from sinric.pro dashboard
#define SINRICPRO_APP_SECRET "..."
#define DEVICE_MARGARITA  "..."      // one device ID per drink
```

### 2. Configure TFT_eSPI
Open `Arduino/libraries/TFT_eSPI/User_Setup.h` and set:
```cpp
#define ST7796_DRIVER
#define TFT_MOSI  23
#define TFT_MISO  19
#define TFT_SCLK  18
#define TFT_CS     5
#define TFT_DC     2
#define TFT_RST    4
#define SPI_FREQUENCY       27000000
#define SPI_TOUCH_FREQUENCY  2500000
```

### 3. Arduino IDE board settings
- Board: **ESP32 Dev Module**
- Partition Scheme: **Huge APP (3MB No OTA)**
- Upload Speed: 921600

### 4. Calibrate pumps
In `cocktail_machine.ino` set:
```cpp
#define CALIBRATION_MODE true
#define CALIBRATION_PUMP  0    // run pump 1 first
```
Flash, place a measuring cup, measure output after 10s.
Then set `FLOW_RATE_ML_PER_SEC = measured_ml / 10.0` in `config.h`.
Repeat for each pump, then set `CALIBRATION_MODE false`.

### 5. Calibrate touch
If touch is off, run a calibration sketch from TFT_eSPI examples
and update `TS_MINX / TS_MAXX / TS_MINY / TS_MAXY` in `ui.cpp`.

---

## Pump Assignments
| Pump | GPIO | Ingredient |
|---|---|---|
| 1 | GPIO25 | Tequila |
| 2 | GPIO26 | Vodka |
| 3 | GPIO27 | Gin |
| 4 | GPIO14 | Bourbon |
| 5 | GPIO12 | Triple Sec |
| 6 | GPIO13 | Sweet Vermouth |
| 7 | GPIO32 | Cranberry |
| 8 | GPIO33 | Citrus (lime+lemon pre-mix) |

---

## Drinks
| Drink | Recipe | Manual steps |
|---|---|---|
| Margarita | Tequila 45ml · Triple Sec 22ml · Citrus 22ml | Salt the rim |
| Cosmo | Vodka 45ml · Triple Sec 22ml · Cranberry 15ml · Citrus 8ml | — |
| Manhattan | Bourbon 50ml · Sweet Vermouth 25ml | 2 dashes bitters |
| Gimlet | Gin 50ml · Citrus 25ml | — |
| Bee's Knees | Gin 45ml · Citrus 22ml | 20ml honey syrup |

---

## Alexa
Say: **"Alexa, turn on Margarita"** (or Cosmo, Manhattan, Gimlet, Bees Knees)

Set up devices at [sinric.pro](https://sinric.pro) — create one Switch device per drink,
paste the Device IDs into `config.h`.
