import { useState } from "react";

const SECTIONS = [
  {
    title: "⚡ Power",
    color: "#e74c3c",
    items: [
      { s:"✅", item:"ALITOVE 12V 5A 60W PSU", spec:"5.5x2.1mm plug · AC 100-240V input", why:"Powers entire system. 5A capacity vs 1.74A draw = 65% headroom.", amps:"5A cap / 1.74A draw", volts:"12V" },
      { s:"✅", item:"Evemodel PCB017 12-Ch Distribution Board", spec:"3V-24V · 8A total · 1A per channel · built-in 8A fuse · 5.5x2.1mm input", why:"Distributes 12V to all pumps and buck converter. Individual switches per channel. PSU plugs straight in — connectors match.", amps:"8A cap / 1.74A draw", volts:"12V" },
      { s:"✅", item:"LM2596 Buck Converter", spec:"Input 4V-40V · Output 1.5V-35V · 2A continuous / 3A max", why:"Steps 12V down to 5V for ESP32, screen, and LEDs. MUST set to exactly 5.0V with multimeter before connecting anything.", amps:"2A cap / 1.06A draw", volts:"12V in / 5V out" },
    ]
  },
  {
    title: "🧠 Control",
    color: "#2980b9",
    items: [
      { s:"✅", item:"ESP32 DevKit V1 38-pin", spec:"240MHz dual core · WiFi 802.11 · BT 4.2 · 3.3V GPIO · onboard AMS1117 regulator", why:"Main brain. Handles WiFi for Alexa via SinricPro, touchscreen UI, and all 8 pump GPIO signals simultaneously. Onboard AMS1117 regulator accepts 5V on USB-C or VIN pin and steps it down to 3.3V internally — feeding 5V from the buck converter via USB-C is correct and safe.", amps:"0.25A max", volts:"5V via USB-C" },
      { s:"✅", item:"4.0\" ST7796S TFT Touchscreen SPI", spec:"480×320 · ST7796S driver · XPT2046 resistive touch · SPI · 3.3V–5V", why:"Backup control when Alexa is unavailable. Shows cocktail menu for manual pour selection. ST7796S supported by TFT_eSPI. Set SPI_TOUCH_FREQUENCY 2500000 and SPI_FREQUENCY 27000000 in User_Setup.h to avoid touch/display conflict on shared SPI bus.", amps:"0.15A", volts:"5V" },
    ]
  },
  {
    title: "💧 Pump Control",
    color: "#27ae60",
    items: [
      { s:"✅", item:"F5305S 4-Ch MOSFET Board x2", spec:"Signal 3V-20V · Load 5V-36V · 5A per channel · PWM capable · built-in flyback diodes", why:"Receives 3.3V GPIO signals from ESP32 and switches 12V to pumps. Built-in flyback diodes already protect against back-EMF. PWM enables precise pour volume control.", amps:"5A cap per ch / 0.25A draw per ch", volts:"12V load / 3.3V signal" },
      { s:"✅", item:"Kamoer NKP 12V Peristaltic Pump x8", spec:"12V DC · 0.25A max · 3mm ID x 5mm OD tubing", why:"One per ingredient. Liquid only contacts inner silicone tube — food safe. Peristaltic design self-primes and stops dripping when off.", amps:"0.25A each · 1.25A max (5 running)", volts:"12V" },
    ]
  },
  {
    title: "💡 LEDs",
    color: "#f39c12",
    items: [
      { s:"✅", item:"BTF-LIGHTING WS2812B LED Strip", spec:"5V · 60 LEDs/m · individually addressable · RGB", why:"Ambient lighting effect. Runs on 5V from buck converter. MUST cap brightness at 50% in code (FastLED.setBrightness(128)) to stay within buck converter 2A limit.", amps:"0.66A @ 50% brightness / 3.3A full — DO NOT run full", volts:"5V" },
    ]
  },
  {
    title: "🛡️ Protection & Noise Suppression",
    color: "#9b59b6",
    items: [
      { s:"✅", item:"100nF (0.1µF) 50V Ceramic Capacitor x8", spec:"Non-polarized · radial through-hole · rated 50V (safe above 12V rail)", why:"Solder one across each pump's two motor terminals, as close to the motor as possible. Suppresses high-frequency switching noise that causes WiFi dropouts and Alexa disconnections.", amps:"N/A", volts:"50V rated" },
      { s:"✅", item:"10µF 25V Electrolytic Capacitor x1", spec:"Polarized · radial · 25V rating", why:"Place across buck converter 5V output terminals. Stabilizes the 5V rail when ESP32, screen, and LEDs all switch on simultaneously. Prevents brownout resets.", amps:"N/A", volts:"25V rated" },
      { s:"✅", item:"PCB017 built-in 8A fuse", spec:"20mm x 5mm blade fuse", why:"Already on the distribution board. Protects entire 12V system from overcurrent. Your worst case draw is 1.74A so this fuse will never blow in normal use — only in a fault condition.", amps:"8A trip", volts:"12V" },
    ]
  },
  {
    title: "🔌 Wiring & Connectors",
    color: "#e67e22",
    items: [
      { s:"✅", item:"22AWG wire red + black", spec:"Stranded, flexible", why:"PSU to PCB017 (1.74A max), buck output to ESP32 (1.06A max), LED power wires. Safe to 3A+.", amps:"up to 3A", volts:"any" },
      { s:"✅", item:"24AWG wire red + black", spec:"Stranded, flexible", why:"PCB017 channel to buck converter input (0.45A), screen power wires (0.15A).", amps:"up to 2A", volts:"any" },
      { s:"✅", item:"26AWG wire red + black", spec:"Stranded, flexible", why:"PCB017 channels to MOSFET board load inputs (0.25A per pump). MOSFET OUT+ and OUT- to pump motors.", amps:"up to 1A", volts:"any" },
      { s:"✅", item:"Dupont jumper wires M-M M-F F-F", spec:"Pre-crimped, 2.54mm pitch", why:"All GPIO signal connections: ESP32 to MOSFET IN1-IN4, ESP32 to screen SPI, ESP32 to LED data pin. Logic level only — no current rating concern.", amps:"logic only", volts:"3.3V" },
      { s:"✅", item:"Short USB-C cable 5V capable", spec:"28AWG data + 24AWG power", why:"Buck converter 5V output to ESP32 USB-C port.", amps:"up to 2A", volts:"5V" },
    ]
  },
  {
    title: "🔧 Build Hardware",
    color: "#7f8c8d",
    items: [
      { s:"✅", item:"Heat shrink tubing assortment", spec:"3mm + 6mm diameter", why:"Cover all pump motor terminal connections. Liquid + exposed terminals = short circuit risk. Essential on a cocktail machine.", amps:"—", volts:"—" },
      { s:"✅", item:"Food-grade silicone tubing 3mm ID x 5mm OD", spec:"Platinum-cured silicone, food safe", why:"Carries liquid from bottles through pumps to nozzle. Must be food-grade — regular silicone is not safe for beverages.", amps:"—", volts:"—" },
      { s:"✅", item:"Project enclosure 220x160x80mm", spec:"ABS plastic with lid", why:"Houses all electronics. Size accommodates PCB017 (155mm long), 2 MOSFET boards, buck converter, ESP32.", amps:"—", volts:"—" },
      { s:"✅", item:"M3 standoffs + screws assortment", spec:"10mm + 20mm height", why:"Mount PCB017, MOSFET boards, and buck converter off the enclosure floor. Prevents shorts from bare solder joints touching metal.", amps:"—", volts:"—" },
      { s:"⚠️", item:"Soldering iron + solder", spec:"60/40 or 63/37 rosin core", why:"Needed to solder 100nF capacitors across pump motor terminals. Everything else uses screw terminals or dupont connectors — but caps require soldering.", amps:"—", volts:"—" },
    ]
  },
  {
    title: "📦 Software (free)",
    color: "#00bcd4",
    items: [
      { s:"✅", item:"SinricPro library", spec:"Arduino library, free tier", why:"Alexa integration over WiFi. Primary cocktail trigger — 'Alexa, pour a margarita'.", amps:"—", volts:"—" },
      { s:"✅", item:"TFT_eSPI library", spec:"Arduino library, free", why:"Display driver for your touchscreen. Fastest option for ESP32 SPI screens.", amps:"—", volts:"—" },
      { s:"✅", item:"FastLED library", spec:"Arduino library, free", why:"WS2812B LED control. Use FastLED.setBrightness(128) to cap at 50% — keeps 5V draw within buck converter 2A limit.", amps:"—", volts:"—" },
      { s:"✅", item:"XPT2046_Touchscreen library", spec:"Arduino library, free", why:"Resistive touch controller driver for the touchscreen backup UI.", amps:"—", volts:"—" },
    ]
  },
];

const POWER = [
  {label:"5 pumps × 0.25A", amps:1.25, volts:12, note:"worst case — max 5 running simultaneously"},
  {label:"MOSFET boards × 2", amps:0.04, volts:12, note:"signal side negligible"},
  {label:"Buck converter input", amps:0.45, volts:12, note:"powers entire 5V rail"},
  {label:"ESP32 DevKit WiFi active", amps:0.25, volts:5, note:"peak during Alexa comms"},
  {label:"3.5\" TFT touchscreen", amps:0.15, volts:5, note:""},
  {label:"WS2812B LEDs @ 50% cap", amps:0.66, volts:5, note:"MUST cap in code or buck overloads"},
];

// ── Shared SVG helpers (module-level) ─────────────────────────────────────────
function BDBox({x, y, w=140, h=44, title, sub, col}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={5} fill={col+"18"} stroke={col} strokeWidth={1.5}/>
      <text x={x+w/2} y={sub ? y+h/2-7 : y+h/2} textAnchor="middle" dominantBaseline="middle"
            fill={col} fontSize={11} fontWeight="700" fontFamily="monospace">{title}</text>
      {sub && <text x={x+w/2} y={y+h/2+9} textAnchor="middle" dominantBaseline="middle"
            fill={col+"aa"} fontSize={9} fontFamily="monospace">{sub}</text>}
    </g>
  );
}

// Elbow-routed line: goes H → V → H
function BDLine({x1, y1, x2, y2, col, dashed=false, label="", vx}) {
  const mx = vx !== undefined ? vx : Math.round((x1+x2)/2);
  const d = `M ${x1},${y1} H ${mx} V ${y2} H ${x2}`;
  const ly = Math.round((y1+y2)/2);
  const cid = col.replace('#','');
  return (
    <g>
      <path d={d} fill="none" stroke={col} strokeWidth={1.5}
        strokeDasharray={dashed ? "5,3" : ""}
        markerEnd={`url(#bd-${cid})`}/>
      {label && <text x={mx+4} y={ly-4} fill={col} fontSize={8.5} fontFamily="monospace">{label}</text>}
    </g>
  );
}

// Pinout pin dot
function POPin({x, y, label, side, col="#ccc"}) {
  const lx = side === "right" ? x+7 : x-7;
  const anchor = side === "right" ? "start" : "end";
  return (
    <g>
      <circle cx={x} cy={y} r={4} fill={col}/>
      <text x={lx} y={y+3.5} textAnchor={anchor} fill={col} fontSize={8.5} fontFamily="monospace">{label}</text>
    </g>
  );
}

// Pinout elbow wire
function POWire({x1, y1, x2, y2, col, dashed=false, label="", midX, prefix="po"}) {
  const mx = midX !== undefined ? midX : Math.round((x1+x2)/2);
  const pts = `${x1},${y1} ${mx},${y1} ${mx},${y2} ${x2},${y2}`;
  const ly = Math.round((y1+y2)/2);
  const cid = col.replace('#','');
  return (
    <g>
      <polyline points={pts} fill="none" stroke={col} strokeWidth={1.5}
        strokeDasharray={dashed ? "5,3" : ""}
        markerEnd={`url(#${prefix}-${cid})`}/>
      {label && <text x={mx+4} y={ly-3} fill={col} fontSize={8} fontFamily="monospace">{label}</text>}
    </g>
  );
}

// ── Block Diagram ──────────────────────────────────────────────────────────────
function BlockDiagram() {
  // Clean 4-column grid. All boxes same width (130). Rows aligned on a 60px grid.
  // Col x-starts: C1=10, C2=185, C3=360, C4=535. Gap=25px between cols.
  // Row y-starts: R1=36, R2=116, R3=196, R4=276, R5=356
  const W=710, H=430;
  const cols=["e74c3c","27ae60","f39c12","2980b9","888888"];
  const BW=130, BH=48; // box width / height — uniform
  const C1=10,C2=185,C3=360,C4=535;
  const R1=36,R2=116,R3=196,R4=276,R5=356;
  // midpoints
  const cx1=C1+BW/2, cx2=C2+BW/2, cx3=C3+BW/2, cx4=C4+BW/2;
  // right/left edges
  const r1=C1+BW, r2=C2+BW, r3=C3+BW;
  // horizontal mid-channels for routing (between columns)
  const ch12=Math.round((r1+C2)/2); // 160
  const ch23=Math.round((r2+C3)/2); // 310
  const ch34=Math.round((r3+C4)/2); // 485

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{width:"100%",background:"#07071a",borderRadius:8,border:"1px solid #111230"}}>
      <defs>
        {cols.map(c=>(
          <marker key={c} id={`bd-${c}`} markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto">
            <path d="M0,0 L0,6 L7,3 z" fill={`#${c}`}/>
          </marker>
        ))}
      </defs>

      {/* Column headers */}
      {[["POWER IN",cx1],["DISTRIBUTION",cx2],["CONV / SWITCH",cx3],["LOADS",cx4]].map(([t,x])=>(
        <text key={t} x={x} y={14} textAnchor="middle" fill="#1e1e44" fontSize={8} fontFamily="monospace" fontWeight="700" letterSpacing="1">{t}</text>
      ))}
      {/* Dividers */}
      {[C2-8, C3-8, C4-8].map(x=>(
        <line key={x} x1={x} y1={20} x2={x} y2={H-8} stroke="#111230" strokeWidth={1} strokeDasharray="3,5"/>
      ))}

      {/* ── Boxes — all BW×BH, on grid ── */}
      {/* Col1 */}
      <BDBox x={C1} y={R3} w={BW} h={BH} title="12V 5A PSU" sub="ALITOVE 60W" col="#e74c3c"/>
      {/* Col2 */}
      <BDBox x={C2} y={R1} w={BW} h={BH*4+18} title="PCB017" sub="12-Ch Distrib." col="#e74c3c"/>
      <text x={cx2} y={R1+68} textAnchor="middle" fill="#e74c3c33" fontSize={7.5} fontFamily="monospace">CH1 → MOSFET 1</text>
      <text x={cx2} y={R1+84} textAnchor="middle" fill="#e74c3c33" fontSize={7.5} fontFamily="monospace">CH2 → MOSFET 2</text>
      <text x={cx2} y={R1+100} textAnchor="middle" fill="#f39c1233" fontSize={7.5} fontFamily="monospace">CH3 → Buck</text>
      <text x={cx2} y={R1+116} textAnchor="middle" fill="#88888833" fontSize={7.5} fontFamily="monospace">GND → all</text>
      {/* Col3 */}
      <BDBox x={C3} y={R1} w={BW} h={BH} title="Buck LM2596" sub="12V → 5V" col="#f39c12"/>
      <BDBox x={C3} y={R3} w={BW} h={BH} title="MOSFET Bd 1" sub="Pumps 1–4" col="#27ae60"/>
      <BDBox x={C3} y={R4} w={BW} h={BH} title="MOSFET Bd 2" sub="Pumps 5–8" col="#27ae60"/>
      {/* Col4 */}
      <BDBox x={C4} y={R1} w={BW} h={BH} title="ESP32 DevKit" sub="WiFi · SinricPro" col="#2980b9"/>
      <BDBox x={C4} y={R2} w={BW} h={BH} title="TFT ST7796S" sub="4.0″ SPI display" col="#2980b9"/>
      <BDBox x={C4} y={R3} w={BW} h={BH} title="Pumps 1–4" sub="GPIO 25/26/27/14" col="#27ae60"/>
      <BDBox x={C4} y={R4} w={BW} h={BH} title="Pumps 5–8" sub="GPIO 12/13/32/33" col="#27ae60"/>
      <BDBox x={C4} y={R5} w={BW} h={BH} title="WS2812B LEDs" sub="GPIO15 · 5V" col="#f39c12"/>

      {/* ── Wires — all clean H→V→H ── */}
      {/* PSU → PCB017 */}
      <BDLine x1={r1} y1={R3+BH/2} x2={C2} y2={R3+BH/2} col="#e74c3c" label="12V"/>
      {/* PCB017 → Buck */}
      <BDLine x1={r2} y1={R1+BH/2} x2={C3} y2={R1+BH/2} col="#f39c12" label="CH3"/>
      {/* PCB017 → MOSFET1 */}
      <BDLine x1={r2} y1={R3+BH/2} x2={C3} y2={R3+BH/2} col="#e74c3c" label="CH1"/>
      {/* PCB017 → MOSFET2 */}
      <BDLine x1={r2} y1={R4+BH/2} x2={C3} y2={R4+BH/2} col="#e74c3c" label="CH2"/>
      {/* Buck → ESP32 */}
      <BDLine x1={r3} y1={R1+BH/2} x2={C4} y2={R1+BH/2} col="#f39c12" label="5V"/>
      {/* Buck → TFT */}
      <BDLine x1={r3} y1={R1+BH/2+8} x2={C4} y2={R2+BH/2} col="#f39c12" vx={ch34}/>
      {/* Buck → LEDs */}
      <BDLine x1={r3} y1={R1+BH/2+16} x2={C4} y2={R5+BH/2} col="#f39c12" vx={ch34+8}/>
      {/* MOSFET1 → Pumps1-4 */}
      <BDLine x1={r3} y1={R3+BH/2} x2={C4} y2={R3+BH/2} col="#27ae60" label="12V sw"/>
      {/* MOSFET2 → Pumps5-8 */}
      <BDLine x1={r3} y1={R4+BH/2} x2={C4} y2={R4+BH/2} col="#27ae60" label="12V sw"/>
      {/* ESP32 → TFT SPI (down, left side) */}
      <BDLine x1={C4} y1={R1+BH/2+8} x2={C4} y2={R2+BH/2} col="#2980b9" dashed vx={C4}/>
      {/* ESP32 → MOSFET1 signal */}
      <BDLine x1={C4} y1={R3+12} x2={r3} y2={R3+12} col="#2980b9" dashed vx={ch34} label="GPIO"/>
      {/* ESP32 → MOSFET2 signal */}
      <BDLine x1={C4} y1={R4+12} x2={r3} y2={R4+12} col="#2980b9" dashed vx={ch34+6}/>

      {/* Legend */}
      <g transform={`translate(10,${H-14})`}>
        {[["#e74c3c","12V",0],["#f39c12","5V",65],["#27ae60","12V switched",128],["#2980b9","GPIO/SPI",248,true]].map(([c,l,x,d])=>(
          <g key={l}><line x1={x} y1={5} x2={x+14} y2={5} stroke={c} strokeWidth={1.5} strokeDasharray={d?"4,2":""}/><text x={x+18} y={9} fill={c} fontSize={7.5} fontFamily="monospace">{l}</text></g>
        ))}
      </g>
    </svg>
  );
}


// ── Unified Pinout helpers ─────────────────────────────────────────────────────
function PinDot({x,y,label,side,col="#aaa"}) {
  const lx=side==="r"?x-8:x+8, anchor=side==="r"?"end":"start";
  return <g><circle cx={x} cy={y} r={3.5} fill={col}/><text x={lx} y={y+3.5} textAnchor={anchor} fill={col} fontSize={8} fontFamily="monospace">{label}</text></g>;
}
function WireE({x1,y1,x2,y2,col="#aaa",dash=false,midX,label=""}) {
  const mx=midX!==undefined?midX:Math.round((x1+x2)/2);
  const pts=`${x1},${y1} ${mx},${y1} ${mx},${y2} ${x2},${y2}`;
  const ly=Math.round((y1+y2)/2), cid=col.replace("#","");
  return <g><polyline points={pts} fill="none" stroke={col} strokeWidth={1.4} strokeDasharray={dash?"5,3":""} markerEnd={`url(#pu-${cid})`}/>{label&&<text x={mx+3} y={ly-3} fill={col} fontSize={7.5} fontFamily="monospace">{label}</text>}</g>;
}
function CB({x,y,w,h,title,sub,col}) {
  return <g><rect x={x} y={y} width={w} height={h} rx={5} fill={col+"18"} stroke={col} strokeWidth={1.5}/><text x={x+w/2} y={y+15} textAnchor="middle" fill={col} fontSize={10} fontWeight="700" fontFamily="monospace">{title}</text>{sub&&<text x={x+w/2} y={y+27} textAnchor="middle" fill={col+"88"} fontSize={8} fontFamily="monospace">{sub}</text>}</g>;
}

function PinoutDiagram() {
  const W=960,H=695;
  const MK=["e74c3c","f39c12","27ae60","2ecc71","2980b9","555555","9b59b6"];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{width:"100%",background:"#07071a",borderRadius:8,border:"1px solid #111230",display:"block"}}>
      <defs>{MK.map(c=><marker key={c} id={`pu-${c}`} markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill={`#${c}`}/></marker>)}</defs>

      {/* ── Routing channel constants ──
          chAB = x136  (between PCB017 right=115 and Buck left=158)
          chBC = x294  (between Buck right=270 and TFT left=318)
          chCD = x474  (between TFT right=450 and ESP32 left=498)
          chD1 = x636-643  (ESP32 right=628 → MOSFET Bd1, 4 staggered lanes)
          chD2 = x659-666  (Bd1 GPIO, 4 staggered lanes — no overlap with chD1)
          chDE = x843  (between MOSFET right=828 and Pumps left=860)
          12V buses: y=14 and y=22, from x=115 going right — ABOVE all boxes (PSU/PCB starts at y=30)
      */}

      {/* ── 12V Power buses — top channel, labeled ── */}
      <polyline points="115,90 115,14 662,14 662,288" fill="none" stroke="#e74c3c" strokeWidth={1.3} markerEnd="url(#pu-e74c3c)"/>
      <polyline points="115,108 115,22 664,22 664,490" fill="none" stroke="#e74c3c" strokeWidth={1.3} markerEnd="url(#pu-e74c3c)"/>
      <text x={388} y={12} fill="#e74c3c66" fontSize={7} fontFamily="monospace">── CH1 → MOSFET Bd1 Power+ ──</text>
      <text x={388} y={21} fill="#e74c3c55" fontSize={7} fontFamily="monospace">── CH2 → MOSFET Bd2 Power+ ──</text>

      {/* ── PSU ── x=10 y=30 w=105 h=42 */}
      <CB x={10} y={30} w={105} h={42} title="12V PSU" sub="ALITOVE 5A" col="#e74c3c"/>
      <PinDot x={10}  y={42} label="AC in" side="l" col="#555555"/>
      <PinDot x={115} y={42} label="12V+" side="r" col="#e74c3c"/>
      <PinDot x={115} y={58} label="GND" side="r" col="#555555"/>
      <text x={62} y={83} textAnchor="middle" fill="#333355" fontSize={7} fontFamily="monospace">5.5×2.1mm barrel ↓</text>
      <line x1={62} y1={72} x2={62} y2={88} stroke="#e74c3c" strokeWidth={1.2} markerEnd="url(#pu-e74c3c)"/>

      {/* ── PCB017 ── x=10 y=88 w=105 h=285 */}
      <CB x={10} y={88} w={105} h={285} title="PCB017" sub="12-Ch Distrib." col="#e74c3c"/>
      <PinDot x={10}  y={118} label="DC IN+" side="l" col="#e74c3c"/>
      <PinDot x={10}  y={136} label="DC IN−" side="l" col="#555555"/>
      <rect x={20} y={145} width={66} height={10} rx={2} fill="none" stroke="#f39c1233" strokeWidth={1}/>
      <text x={53} y={153} textAnchor="middle" fill="#f39c1255" fontSize={7} fontFamily="monospace">FUSE  8A</text>
      <PinDot x={115} y={90}  label="CH1 12V" side="r" col="#e74c3c"/>
      <PinDot x={115} y={108} label="CH2 12V" side="r" col="#e74c3c"/>
      <PinDot x={115} y={126} label="CH3 Buck" side="r" col="#f39c12"/>
      <PinDot x={115} y={144} label="GND rail" side="r" col="#555555"/>
      <text x={53} y={172} textAnchor="middle" fill="#2a2a44" fontSize={7} fontFamily="monospace">CH4–12 spare</text>
      {[0,1,2,3,4,5,6,7].map(i=><rect key={i} x={12+i*11} y={290} width={8} height={10} rx={1} fill="none" stroke="#22224433" strokeWidth={1}/>)}
      <text x={53} y={316} textAnchor="middle" fill="#2a2a44" fontSize={7} fontFamily="monospace">per-channel switches</text>
      <circle cx={18} cy={338} r={3} fill="#00ff0055"/><circle cx={30} cy={338} r={3} fill="#00ff0055"/>
      <text x={53} y={353} textAnchor="middle" fill="#2a2a44" fontSize={7} fontFamily="monospace">status LEDs</text>

      {/* ── Buck ── x=158 y=148 w=112 h=95 */}
      <CB x={158} y={148} w={112} h={95} title="LM2596 Buck" sub="12V → 5V" col="#f39c12"/>
      <PinDot x={158} y={185} label="IN+"  side="l" col="#e74c3c"/>
      <PinDot x={158} y={203} label="IN−"  side="l" col="#555555"/>
      <PinDot x={270} y={185} label="OUT+" side="r" col="#f39c12"/>
      <PinDot x={270} y={203} label="OUT−" side="r" col="#555555"/>
      <text x={214} y={228} textAnchor="middle" fill="#f39c1288" fontSize={7} fontFamily="monospace">⚠️ set 5.0V before wiring</text>
      <text x={214} y={238} textAnchor="middle" fill="#9b59b666" fontSize={7} fontFamily="monospace">10µF cap across OUT+/OUT−</text>
      {/* PCB017 CH3 → Buck (chAB=136) */}
      <WireE x1={115} y1={126} x2={158} y2={185} col="#f39c12" midX={136}/>
      <WireE x1={115} y1={144} x2={158} y2={203} col="#555555" midX={140}/>

      {/* ── TFT ── x=318 y=78 w=132 h=235 */}
      <CB x={318} y={78} w={132} h={235} title="TFT ST7796S" sub="4.0″ · XPT2046 touch" col="#2980b9"/>
      <PinDot x={318} y={108} label="VCC"  side="l" col="#f39c12"/>
      <PinDot x={318} y={126} label="GND"  side="l" col="#555555"/>
      <PinDot x={450} y={118} label="MOSI" side="r" col="#2980b9"/>
      <PinDot x={450} y={136} label="MISO" side="r" col="#2980b9"/>
      <PinDot x={450} y={154} label="CLK"  side="r" col="#2980b9"/>
      <PinDot x={450} y={172} label="CS"   side="r" col="#2980b9"/>
      <PinDot x={450} y={190} label="DC"   side="r" col="#2980b9"/>
      <PinDot x={450} y={208} label="RST"  side="r" col="#2980b9"/>
      <PinDot x={450} y={226} label="T_CS" side="r" col="#2980b9"/>
      <PinDot x={450} y={276} label="GND"  side="r" col="#555555"/>
      <text x={384} y={304} textAnchor="middle" fill="#2980b966" fontSize={7} fontFamily="monospace">ST7796_DRIVER in User_Setup.h</text>
      {/* Buck → TFT (chBC=294, no crossing) */}
      <WireE x1={270} y1={185} x2={318} y2={108} col="#f39c12" midX={294}/>
      <WireE x1={270} y1={203} x2={318} y2={126} col="#555555" midX={297}/>

      {/* ── WS2812B ── x=318 y=316 w=132 h=90 */}
      <CB x={318} y={316} w={132} h={90} title="WS2812B LEDs" sub="GPIO15 · 50% max" col="#f39c12"/>
      <PinDot x={318} y={348} label="5V"  side="l" col="#f39c12"/>
      <PinDot x={318} y={366} label="GND" side="l" col="#555555"/>
      <PinDot x={318} y={384} label="DO"  side="l" col="#888888"/>
      <PinDot x={450} y={348} label="DIN" side="r" col="#f39c12"/>
      <text x={384} y={400} textAnchor="middle" fill="#e74c3c77" fontSize={7} fontFamily="monospace">FastLED.setBrightness(128)</text>
      {/* Buck → LED (chBC=298/301 — below TFT wires) */}
      <WireE x1={270} y1={185} x2={318} y2={348} col="#f39c12" midX={298}/>
      <WireE x1={270} y1={203} x2={318} y2={366} col="#555555" midX={301}/>

      {/* ── ESP32 ── x=498 y=28 w=130 h=450 */}
      <CB x={498} y={28} w={130} h={450} title="ESP32 DevKit V1" sub="240MHz · WiFi · SinricPro" col="#2980b9"/>
      <text x={563} y={65} textAnchor="middle" fill="#f39c1233" fontSize={7} fontFamily="monospace">— power —</text>
      <PinDot x={498} y={74}  label="USB-C 5V"   side="l" col="#f39c12"/>
      <PinDot x={498} y={92}  label="GND"         side="l" col="#555555"/>
      <text x={563} y={107} textAnchor="middle" fill="#2980b933" fontSize={7} fontFamily="monospace">— SPI / TFT —</text>
      <PinDot x={498} y={118} label="GPIO23 MOSI" side="l" col="#2980b9"/>
      <PinDot x={498} y={136} label="GPIO19 MISO" side="l" col="#2980b9"/>
      <PinDot x={498} y={154} label="GPIO18 CLK"  side="l" col="#2980b9"/>
      <PinDot x={498} y={172} label="GPIO5  CS"   side="l" col="#2980b9"/>
      <PinDot x={498} y={190} label="GPIO2  DC"   side="l" col="#2980b9"/>
      <PinDot x={498} y={208} label="GPIO4  RST"  side="l" col="#2980b9"/>
      <PinDot x={498} y={226} label="GPIO21 T_CS" side="l" col="#2980b9"/>
      <text x={563} y={245} textAnchor="middle" fill="#f39c1233" fontSize={7} fontFamily="monospace">— LEDs —</text>
      <PinDot x={498} y={254} label="GPIO15 DIN"  side="l" col="#f39c12"/>
      <PinDot x={498} y={272} label="GND"         side="l" col="#555555"/>
      <text x={563} y={298} textAnchor="middle" fill="#27ae6033" fontSize={7} fontFamily="monospace">— MOSFET Bd 1 —</text>
      <PinDot x={628} y={308} label="GPIO25" side="r" col="#27ae60"/>
      <PinDot x={628} y={326} label="GPIO26" side="r" col="#27ae60"/>
      <PinDot x={628} y={344} label="GPIO27" side="r" col="#27ae60"/>
      <PinDot x={628} y={362} label="GPIO14" side="r" col="#27ae60"/>
      <text x={563} y={384} textAnchor="middle" fill="#2ecc7133" fontSize={7} fontFamily="monospace">— MOSFET Bd 2 —</text>
      <PinDot x={628} y={394} label="GPIO12" side="r" col="#2ecc71"/>
      <PinDot x={628} y={412} label="GPIO13" side="r" col="#2ecc71"/>
      <PinDot x={628} y={430} label="GPIO32" side="r" col="#2ecc71"/>
      <PinDot x={628} y={448} label="GPIO33" side="r" col="#2ecc71"/>

      {/* Buck → ESP32 power — route along chBC=302, then up through chCD=476 */}
      <WireE x1={270} y1={185} x2={498} y2={74}  col="#f39c12" midX={384}/>
      <WireE x1={270} y1={203} x2={498} y2={92}  col="#555555" midX={388}/>
      {/* TFT SPI → ESP32 left — straight across chCD=474 */}
      {[[118,118],[136,136],[154,154],[172,172],[190,190],[208,208],[226,226]].map(([ya,yb],i)=>
        <WireE key={i} x1={450} y1={ya} x2={498} y2={yb} col="#2980b9" dash midX={474}/>
      )}
      <WireE x1={450} y1={276} x2={498} y2={272} col="#555555" midX={474}/>
      {/* LED DIN → ESP32 GPIO15 — go via chCD=476 */}
      <WireE x1={450} y1={348} x2={498} y2={254} col="#f39c12" dash midX={476}/>

      {/* ── MOSFET Bd1 ── x=678 y=268 w=150 h=200 */}
      <CB x={678} y={268} w={150} h={200} title="F5305S  Bd 1" sub="Pumps 1–4" col="#27ae60"/>
      <PinDot x={678} y={308} label="PWM1" side="l" col="#27ae60"/>
      <PinDot x={678} y={326} label="GND1" side="l" col="#555555"/>
      <PinDot x={678} y={344} label="PWM2" side="l" col="#27ae60"/>
      <PinDot x={678} y={362} label="GND2" side="l" col="#555555"/>
      <PinDot x={678} y={380} label="PWM3" side="l" col="#27ae60"/>
      <PinDot x={678} y={398} label="GND3" side="l" col="#555555"/>
      <PinDot x={678} y={416} label="PWM4" side="l" col="#27ae60"/>
      <PinDot x={678} y={434} label="GND4" side="l" col="#555555"/>
      <PinDot x={828} y={288} label="Power+" side="r" col="#e74c3c"/>
      <PinDot x={828} y={306} label="Power−" side="r" col="#555555"/>
      <PinDot x={828} y={322} label="OUT1+"  side="r" col="#e74c3c"/>
      <PinDot x={828} y={340} label="OUT1−"  side="r" col="#555555"/>
      <PinDot x={828} y={358} label="OUT2+"  side="r" col="#e74c3c"/>
      <PinDot x={828} y={376} label="OUT2−"  side="r" col="#555555"/>
      <PinDot x={828} y={394} label="OUT3+"  side="r" col="#e74c3c"/>
      <PinDot x={828} y={412} label="OUT3−"  side="r" col="#555555"/>
      <PinDot x={828} y={430} label="OUT4+"  side="r" col="#e74c3c"/>
      <PinDot x={828} y={448} label="OUT4−"  side="r" col="#555555"/>
      {/* ESP32 → Bd1 signals: chD1 lanes 636,639,642,645 — ABOVE Bd2 range */}
      <WireE x1={628} y1={308} x2={678} y2={308} col="#27ae60" dash midX={636}/>
      <WireE x1={628} y1={326} x2={678} y2={344} col="#27ae60" dash midX={639}/>
      <WireE x1={628} y1={344} x2={678} y2={380} col="#27ae60" dash midX={642}/>
      <WireE x1={628} y1={362} x2={678} y2={416} col="#27ae60" dash midX={645}/>

      {/* ── MOSFET Bd2 ── x=678 y=474 w=150 h=200 */}
      <CB x={678} y={474} w={150} h={200} title="F5305S  Bd 2" sub="Pumps 5–8" col="#2ecc71"/>
      <PinDot x={678} y={514} label="PWM1" side="l" col="#2ecc71"/>
      <PinDot x={678} y={532} label="GND1" side="l" col="#555555"/>
      <PinDot x={678} y={550} label="PWM2" side="l" col="#2ecc71"/>
      <PinDot x={678} y={568} label="GND2" side="l" col="#555555"/>
      <PinDot x={678} y={586} label="PWM3" side="l" col="#2ecc71"/>
      <PinDot x={678} y={604} label="GND3" side="l" col="#555555"/>
      <PinDot x={678} y={622} label="PWM4" side="l" col="#2ecc71"/>
      <PinDot x={678} y={640} label="GND4" side="l" col="#555555"/>
      <PinDot x={828} y={490} label="Power+" side="r" col="#e74c3c"/>
      <PinDot x={828} y={508} label="Power−" side="r" col="#555555"/>
      <PinDot x={828} y={524} label="OUT1+"  side="r" col="#e74c3c"/>
      <PinDot x={828} y={542} label="OUT1−"  side="r" col="#555555"/>
      <PinDot x={828} y={560} label="OUT2+"  side="r" col="#e74c3c"/>
      <PinDot x={828} y={578} label="OUT2−"  side="r" col="#555555"/>
      <PinDot x={828} y={596} label="OUT3+"  side="r" col="#e74c3c"/>
      <PinDot x={828} y={614} label="OUT3−"  side="r" col="#555555"/>
      <PinDot x={828} y={632} label="OUT4+"  side="r" col="#e74c3c"/>
      <PinDot x={828} y={650} label="OUT4−"  side="r" col="#555555"/>
      {/* ESP32 → Bd2 signals: chD2 lanes 659,662,665,668 — BELOW Bd1 range */}
      <WireE x1={628} y1={394} x2={678} y2={514} col="#2ecc71" dash midX={659}/>
      <WireE x1={628} y1={412} x2={678} y2={550} col="#2ecc71" dash midX={662}/>
      <WireE x1={628} y1={430} x2={678} y2={586} col="#2ecc71" dash midX={665}/>
      <WireE x1={628} y1={448} x2={678} y2={622} col="#2ecc71" dash midX={668}/>

      {/* ── Pumps 1–4 ── x=860 y=268 w=90 h=200 */}
      <CB x={860} y={268} w={90} h={200} title="Pumps 1–4" sub="Kamoer · 12V" col="#27ae60"/>
      {[308,326,344,362,380,398,416,434].map((y,i)=>{
        const pos=i%2===0, n=Math.floor(i/2)+1;
        return <PinDot key={i} x={860} y={y} label={`P${n} M${pos?"+":"−"}`} side="l" col={pos?"#e74c3c":"#555555"}/>;
      })}
      <text x={905} y={460} textAnchor="middle" fill="#9b59b6" fontSize={7} fontFamily="monospace">100nF cap M+/M−</text>
      {[322,340,358,376,394,412,430,448].map((y,i)=>
        <WireE key={i} x1={828} y1={y} x2={860} y2={[308,326,344,362,380,398,416,434][i]} col={i%2===0?"#e74c3c":"#555555"} midX={843}/>
      )}

      {/* ── Pumps 5–8 ── x=860 y=474 w=90 h=200 */}
      <CB x={860} y={474} w={90} h={200} title="Pumps 5–8" sub="Kamoer · 12V" col="#2ecc71"/>
      {[514,532,550,568,586,604,622,640].map((y,i)=>{
        const pos=i%2===0, n=Math.floor(i/2)+5;
        return <PinDot key={i} x={860} y={y} label={`P${n} M${pos?"+":"−"}`} side="l" col={pos?"#e74c3c":"#555555"}/>;
      })}
      <text x={905} y={660} textAnchor="middle" fill="#9b59b6" fontSize={7} fontFamily="monospace">100nF cap M+/M−</text>
      {[524,542,560,578,596,614,632,650].map((y,i)=>
        <WireE key={i} x1={828} y1={y} x2={860} y2={[514,532,550,568,586,604,622,640][i]} col={i%2===0?"#e74c3c":"#555555"} midX={843}/>
      )}

      <text x={475} y={678} textAnchor="middle" fill="#22224466" fontSize={7.5} fontFamily="monospace">All GND (signal + power) → PCB017 common GND rail</text>

      {/* Legend */}
      <g transform="translate(8,688)">
        {[["#e74c3c","12V",0],["#f39c12","5V",52],["#2980b9","SPI",102,true],["#27ae60","GPIO Bd1",150,true],["#2ecc71","GPIO Bd2",232,true],["#555555","GND",314]].map(([c,l,x,d])=>(
          <g key={l}><line x1={x} y1={5} x2={x+14} y2={5} stroke={c} strokeWidth={1.5} strokeDasharray={d?"5,3":""}/><text x={x+18} y={9} fill={c} fontSize={8} fontFamily="monospace">{l}</text></g>
        ))}
      </g>
    </svg>
  );
}
// ── Wiring Diagram ─────────────────────────────────────────────────────────────
function WiringDiagram() {
  const pins = [
    // Screen SPI
    { gpio:"GPIO23", label:"MOSI",  target:"TFT",    col:"#2980b9" },
    { gpio:"GPIO19", label:"MISO",  target:"TFT",    col:"#2980b9" },
    { gpio:"GPIO18", label:"CLK",   target:"TFT",    col:"#2980b9" },
    { gpio:"GPIO5",  label:"CS",    target:"TFT",    col:"#2980b9" },
    { gpio:"GPIO2",  label:"DC",    target:"TFT",    col:"#2980b9" },
    { gpio:"GPIO4",  label:"RST",   target:"TFT",    col:"#2980b9" },
    { gpio:"GPIO21", label:"T_CS",  target:"TFT",    col:"#2980b9" },
    // LEDs
    { gpio:"GPIO15", label:"DIN",   target:"LED",    col:"#f39c12" },
    // MOSFET board 1
    { gpio:"GPIO25", label:"IN1",   target:"MOS1",   col:"#27ae60" },
    { gpio:"GPIO26", label:"IN2",   target:"MOS1",   col:"#27ae60" },
    { gpio:"GPIO27", label:"IN3",   target:"MOS1",   col:"#27ae60" },
    { gpio:"GPIO14", label:"IN4",   target:"MOS1",   col:"#27ae60" },
    // MOSFET board 2
    { gpio:"GPIO12", label:"IN1",   target:"MOS2",   col:"#27ae60" },
    { gpio:"GPIO13", label:"IN2",   target:"MOS2",   col:"#27ae60" },
    { gpio:"GPIO32", label:"IN3",   target:"MOS2",   col:"#27ae60" },
    { gpio:"GPIO33", label:"IN4",   target:"MOS2",   col:"#27ae60" },
    // Power
    { gpio:"5V",     label:"VCC",   target:"TFT",    col:"#e74c3c" },
    { gpio:"GND",    label:"GND",   target:"ALL",    col:"#888" },
    { gpio:"USB-C",  label:"5V in", target:"BUCK",   col:"#f39c12" },
  ];

  const groups = [
    { id:"TFT",  label:"4.0\" ST7796S Touchscreen (480×320 · XPT2046 touch)", col:"#2980b9",
      rows:[
        ["VCC","→","5V from buck OUT+"],
        ["GND","→","GND rail (PCB017)"],
        ["MOSI","→","GPIO23  (SPI data out)"],
        ["MISO","→","GPIO19  (SPI data in)"],
        ["CLK","→","GPIO18  (SPI clock)"],
        ["CS","→","GPIO5   (display chip select)"],
        ["DC","→","GPIO2   (data/command)"],
        ["RST","→","GPIO4   (reset)"],
        ["T_CS","→","GPIO21  (touch chip select — XPT2046)"],
        ["⚠️ cfg","→","User_Setup.h: #define ST7796_DRIVER  |  SPI_FREQUENCY 27000000  |  SPI_TOUCH_FREQUENCY 2500000"],
      ]
    },
    { id:"LED",  label:"WS2812B LED Strip", col:"#f39c12",
      rows:[
        ["5V","→","Buck 5V output (+)"],
        ["GND","→","GND rail (PCB017)"],
        ["DIN","→","GPIO15"],
      ]
    },
    { id:"MOS1", label:"MOSFET Board 1  (Pumps 1–4)", col:"#27ae60",
      rows:[
        ["VCC","→","12V from PCB017 ch-1 (load power)"],
        ["GND","→","GND rail (PCB017)"],
        ["IN1","→","GPIO25  → OUT1 → Pump 1"],
        ["IN2","→","GPIO26  → OUT2 → Pump 2"],
        ["IN3","→","GPIO27  → OUT3 → Pump 3"],
        ["IN4","→","GPIO14  → OUT4 → Pump 4"],
      ]
    },
    { id:"MOS2", label:"MOSFET Board 2  (Pumps 5–8)", col:"#27ae60",
      rows:[
        ["VCC","→","12V from PCB017 ch-2 (load power)"],
        ["GND","→","GND rail (PCB017)"],
        ["IN1","→","GPIO12  → OUT1 → Pump 5"],
        ["IN2","→","GPIO13  → OUT2 → Pump 6"],
        ["IN3","→","GPIO32  → OUT3 → Pump 7"],
        ["IN4","→","GPIO33  → OUT4 → Pump 8"],
      ]
    },
    { id:"BUCK", label:"Buck Converter (LM2596)", col:"#e74c3c",
      rows:[
        ["IN+","→","12V from PCB017 ch-3"],
        ["IN−","→","GND rail (PCB017)"],
        ["OUT+","→","ESP32 USB-C 5V  +  TFT VCC  +  LED 5V"],
        ["OUT−","→","GND rail (PCB017)"],
        ["⚠️ Set","→","5.0V with multimeter before connecting"],
      ]
    },
    { id:"PCB017", label:"PCB017 Distribution Board", col:"#e74c3c",
      rows:[
        ["INPUT","→","12V 5A PSU plug (5.5×2.1mm)"],
        ["CH-1","→","MOSFET Board 1 VCC (12V load)"],
        ["CH-2","→","MOSFET Board 2 VCC (12V load)"],
        ["CH-3","→","Buck Converter IN+"],
        ["CH-4–11","→","Individual pump bypass / spare"],
        ["GND","→","All component GNDs tied here"],
      ]
    },
  ];

  return (
    <div>
      {/* ESP32 pin map visual */}
      <div style={{background:"#0a0a1e",border:"1px solid #111230",borderRadius:8,padding:14,marginBottom:10}}>
        <div style={{color:"#00d4ff",fontWeight:700,fontSize:12,marginBottom:10,letterSpacing:1}}>ESP32 GPIO MAP</div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          {pins.map((p,i)=>(
            <div key={i} style={{background:p.col+"18",border:`1px solid ${p.col}55`,borderRadius:5,padding:"5px 9px",fontSize:10,fontFamily:"monospace"}}>
              <span style={{color:p.col,fontWeight:700}}>{p.gpio}</span>
              <span style={{color:"#444",margin:"0 4px"}}>→</span>
              <span style={{color:"#888"}}>{p.target} {p.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Connection tables */}
      {groups.map(g => (
        <div key={g.id} style={{background:"#0a0a1e",border:`1px solid ${g.col}33`,borderRadius:8,padding:14,marginBottom:8}}>
          <div style={{color:g.col,fontWeight:700,fontSize:11,marginBottom:8,letterSpacing:1}}>{g.label}</div>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
            <tbody>
              {g.rows.map((r,i)=>(
                <tr key={i} style={{borderBottom:"1px solid #0d0d20"}}>
                  <td style={{padding:"5px 10px",color:g.col,fontWeight:700,width:90,fontFamily:"monospace"}}>{r[0]}</td>
                  <td style={{padding:"5px 6px",color:"#333",width:20}}>→</td>
                  <td style={{padding:"5px 10px",color:"#aaa",fontFamily:"monospace"}}>{r[2]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      <div style={{background:"#0f0f25",border:"1px solid #9b59b644",borderRadius:8,padding:12,fontSize:11,lineHeight:2,color:"#666",fontFamily:"monospace"}}>
        <span style={{color:"#9b59b6",fontWeight:700}}>100nF caps:</span> solder directly across + and − terminals of each pump motor body<br/>
        <span style={{color:"#9b59b6",fontWeight:700}}>10µF cap:</span> across buck OUT+ and OUT− (+ leg to OUT+, − leg to OUT−)
      </div>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("bom");
  const [open, setOpen] = useState({});
  const toggle = k => setOpen(p => ({...p, [k]: !p[k]}));

  const rail12 = POWER.filter(p => p.volts === 12);
  const rail5  = POWER.filter(p => p.volts === 5);
  const total12A = rail12.reduce((a,p) => a+p.amps, 0);
  const total5A  = rail5.reduce((a,p)  => a+p.amps, 0);
  const total12W = total12A * 12;
  const total5W  = total5A  * 5;
  const totalW   = total12W + total5W;

  return (
    <div style={{background:"#060612",minHeight:"100vh",fontFamily:"monospace",color:"#ccc",padding:16}}>
      <div style={{maxWidth:860,margin:"0 auto"}}>
        <div style={{marginBottom:14}}>
          <div style={{fontSize:16,fontWeight:700,color:"#00d4ff",letterSpacing:2}}>🍹 COCKTAIL MACHINE — FINAL BOM</div>
          <div style={{fontSize:10,color:"#333355",marginTop:3}}>ESP32 · F5305S MOSFETs · PCB017 · Kamoer NKP · WS2812B · ALITOVE 12V 5A</div>
        </div>

        <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap"}}>
          {["bom","power math","wire guide","block diagram","wiring diagram","pinout"].map(t => (
            <button key={t} onClick={()=>setTab(t)} style={{background:tab===t?"#00d4ff":"#0a0a20",color:tab===t?"#000":"#445",border:"1px solid "+(tab===t?"#00d4ff":"#111230"),borderRadius:6,padding:"5px 16px",cursor:"pointer",fontSize:10,fontWeight:700,textTransform:"uppercase",letterSpacing:1,fontFamily:"monospace"}}>{t}</button>
          ))}
        </div>

        {tab==="bom" && (
          <div>
            {SECTIONS.map(sec => (
              <div key={sec.title} style={{marginBottom:10}}>
                <div style={{background:sec.color+"22",border:`1px solid ${sec.color}44`,borderRadius:8,padding:"8px 14px",marginBottom:6,fontSize:12,fontWeight:700,color:sec.color,letterSpacing:1}}>{sec.title}</div>
                {sec.items.map((r,i) => (
                  <div key={i} onClick={()=>toggle(sec.title+i)} style={{background:"#0a0a1e",border:"1px solid #111230",borderRadius:8,padding:"10px 14px",marginBottom:5,cursor:"pointer"}}>
                    <div style={{display:"flex",alignItems:"flex-start",gap:10}}>
                      <div style={{fontSize:14,minWidth:22,flexShrink:0,marginTop:1}}>{r.s}</div>
                      <div style={{flex:1}}>
                        <div style={{fontSize:12,color:"#ddd",fontWeight:700}}>{r.item}</div>
                        <div style={{fontSize:10,color:"#334",marginTop:2}}>{r.spec}</div>
                      </div>
                      <div style={{display:"flex",gap:8,flexShrink:0,alignItems:"center"}}>
                        {r.volts!=="—" && <div style={{background:"#1a1a35",borderRadius:4,padding:"2px 7px",fontSize:9,color:"#e74c3c",fontWeight:700}}>{r.volts}</div>}
                        {r.amps!=="—" && <div style={{background:"#1a1a35",borderRadius:4,padding:"2px 7px",fontSize:9,color:"#f39c12",fontWeight:700}}>{r.amps}</div>}
                        <div style={{color:"#333355",fontSize:10}}>{open[sec.title+i]?"▲":"▼"}</div>
                      </div>
                    </div>
                    {open[sec.title+i] && (
                      <div style={{marginTop:8,paddingTop:8,borderTop:"1px solid #111230",fontSize:11,color:"#889",lineHeight:1.7}}>{r.why}</div>
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {tab==="power math" && (
          <div>
            <div style={{background:"#0a0a1e",border:"1px solid #e74c3c44",borderRadius:8,padding:16,marginBottom:10}}>
              <div style={{color:"#e74c3c",fontWeight:700,fontSize:13,marginBottom:10}}>12V Rail (PSU → PCB017)</div>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
                <thead>
                  <tr style={{borderBottom:"1px solid #1a1a35"}}>
                    {["Component","Amps","Watts","Note"].map(h=><th key={h} style={{textAlign:"left",padding:"4px 8px",color:"#445",fontWeight:700}}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {rail12.map((p,i)=>(
                    <tr key={i} style={{borderBottom:"1px solid #0d0d20"}}>
                      <td style={{padding:"6px 8px",color:"#bbb"}}>{p.label}</td>
                      <td style={{padding:"6px 8px",color:"#f39c12",fontWeight:700}}>{p.amps.toFixed(2)}A</td>
                      <td style={{padding:"6px 8px",color:"#e74c3c"}}>{(p.amps*12).toFixed(1)}W</td>
                      <td style={{padding:"6px 8px",color:"#334",fontSize:10}}>{p.note}</td>
                    </tr>
                  ))}
                  <tr style={{borderTop:"2px solid #e74c3c44",background:"#0f0f25"}}>
                    <td style={{padding:"8px 8px",color:"#fff",fontWeight:700}}>12V TOTAL</td>
                    <td style={{padding:"8px 8px",color:"#f39c12",fontWeight:700}}>{total12A.toFixed(2)}A</td>
                    <td style={{padding:"8px 8px",color:"#e74c3c",fontWeight:700}}>{total12W.toFixed(1)}W</td>
                    <td style={{padding:"8px 8px",color:"#27ae60",fontSize:10}}>PSU cap: 5A / 60W</td>
                  </tr>
                </tbody>
              </table>
              <div style={{marginTop:10,display:"flex",gap:10,flexWrap:"wrap"}}>
                <div style={{background:"#0f1a0f",border:"1px solid #27ae6044",borderRadius:6,padding:"8px 12px",fontSize:11}}>
                  <span style={{color:"#27ae60",fontWeight:700}}>✅ Current headroom: </span>
                  <span style={{color:"#aaa"}}>{(5 - total12A).toFixed(2)}A spare ({Math.round((1-total12A/5)*100)}% unused)</span>
                </div>
                <div style={{background:"#0f1a0f",border:"1px solid #27ae6044",borderRadius:6,padding:"8px 12px",fontSize:11}}>
                  <span style={{color:"#27ae60",fontWeight:700}}>✅ Watt headroom: </span>
                  <span style={{color:"#aaa"}}>{(60 - total12W).toFixed(1)}W spare ({Math.round((1-total12W/60)*100)}% unused)</span>
                </div>
              </div>
            </div>

            <div style={{background:"#0a0a1e",border:"1px solid #f39c1244",borderRadius:8,padding:16,marginBottom:10}}>
              <div style={{color:"#f39c12",fontWeight:700,fontSize:13,marginBottom:10}}>5V Rail (Buck Converter Output)</div>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
                <thead>
                  <tr style={{borderBottom:"1px solid #1a1a35"}}>
                    {["Component","Amps","Watts","Note"].map(h=><th key={h} style={{textAlign:"left",padding:"4px 8px",color:"#445",fontWeight:700}}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {rail5.map((p,i)=>(
                    <tr key={i} style={{borderBottom:"1px solid #0d0d20"}}>
                      <td style={{padding:"6px 8px",color:"#bbb"}}>{p.label}</td>
                      <td style={{padding:"6px 8px",color:"#f39c12",fontWeight:700}}>{p.amps.toFixed(2)}A</td>
                      <td style={{padding:"6px 8px",color:"#e74c3c"}}>{(p.amps*5).toFixed(1)}W</td>
                      <td style={{padding:"6px 8px",color:"#334",fontSize:10}}>{p.note}</td>
                    </tr>
                  ))}
                  <tr style={{borderTop:"2px solid #f39c1244",background:"#0f0f25"}}>
                    <td style={{padding:"8px 8px",color:"#fff",fontWeight:700}}>5V TOTAL</td>
                    <td style={{padding:"8px 8px",color:"#f39c12",fontWeight:700}}>{total5A.toFixed(2)}A</td>
                    <td style={{padding:"8px 8px",color:"#e74c3c",fontWeight:700}}>{total5W.toFixed(1)}W</td>
                    <td style={{padding:"8px 8px",color:"#27ae60",fontSize:10}}>Buck cap: 2A continuous</td>
                  </tr>
                </tbody>
              </table>
              <div style={{marginTop:10,display:"flex",gap:10,flexWrap:"wrap"}}>
                <div style={{background:"#0f1a0f",border:"1px solid #27ae6044",borderRadius:6,padding:"8px 12px",fontSize:11}}>
                  <span style={{color:"#27ae60",fontWeight:700}}>✅ Buck headroom: </span>
                  <span style={{color:"#aaa"}}>{(2-total5A).toFixed(2)}A spare — {Math.round((1-total5A/2)*100)}% unused</span>
                </div>
                <div style={{background:"#1a0a00",border:"1px solid #e67e2244",borderRadius:6,padding:"8px 12px",fontSize:11}}>
                  <span style={{color:"#e67e22",fontWeight:700}}>⚠️ LEDs full brightness: </span>
                  <span style={{color:"#aaa"}}>3.3A — exceeds buck 2A limit. Cap at 50% in code.</span>
                </div>
              </div>
            </div>

            <div style={{background:"#0a0a1e",border:"1px solid #00d4ff44",borderRadius:8,padding:16}}>
              <div style={{color:"#00d4ff",fontWeight:700,fontSize:13,marginBottom:10}}>Grand Total</div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))",gap:8}}>
                {[
                  {l:"Total system power",v:`${totalW.toFixed(1)}W`,c:"#e74c3c"},
                  {l:"PSU capacity",v:"60W",c:"#888"},
                  {l:"Watt headroom",v:`${(60-totalW).toFixed(1)}W (${Math.round((1-totalW/60)*100)}% unused)`,c:"#27ae60"},
                  {l:"Total current draw",v:`${(total12A).toFixed(2)}A @ 12V`,c:"#f39c12"},
                  {l:"PSU current capacity",v:"5A",c:"#888"},
                  {l:"Current headroom",v:`${(5-total12A).toFixed(2)}A (${Math.round((1-total12A/5)*100)}% unused)`,c:"#27ae60"},
                ].map(x=>(
                  <div key={x.l} style={{background:"#0f0f25",borderRadius:6,padding:"10px 12px",border:"1px solid #111230"}}>
                    <div style={{fontSize:9,color:"#334",marginBottom:4}}>{x.l}</div>
                    <div style={{fontSize:13,fontWeight:700,color:x.c}}>{x.v}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab==="wire guide" && (
          <div style={{background:"#0a0a1e",border:"1px solid #111230",borderRadius:8,padding:16}}>
            <div style={{color:"#00d4ff",fontWeight:700,fontSize:13,marginBottom:14}}>Wire Gauge Guide</div>
            {[
              {conn:"PSU plug → PCB017 input",max:"1.74A",gauge:"22AWG",col:"#e74c3c",note:"Main power entry — all current flows here"},
              {conn:"PCB017 channel → MOSFET board load+ (×8)",max:"0.25A",gauge:"26AWG",col:"#e74c3c",note:"One wire per pump channel"},
              {conn:"MOSFET OUT+ / OUT- → pump motor (×8)",max:"0.25A",gauge:"26AWG",col:"#e74c3c",note:"Keep short, heat shrink all terminals"},
              {conn:"PCB017 channel → buck converter input",max:"0.45A",gauge:"24AWG",col:"#e74c3c",note:"Powers entire 5V rail"},
              {conn:"Buck converter output → ESP32 USB-C",max:"1.06A",gauge:"22AWG",col:"#f39c12",note:"5V rail — ESP32 + screen + LEDs"},
              {conn:"ESP32 → LED strip power (5V + GND)",max:"0.66A",gauge:"22AWG",col:"#f39c12",note:"At 50% brightness cap"},
              {conn:"ESP32 GPIO → LED strip DIN (data)",max:"logic",gauge:"any dupont",col:"#2ecc71",note:"Single data wire, GPIO15"},
              {conn:"ESP32 GPIO → MOSFET IN1-IN8 (signal)",max:"logic",gauge:"any dupont",col:"#2ecc71",note:"8 wires total, 3.3V logic only"},
              {conn:"ESP32 SPI → touchscreen",max:"logic",gauge:"any dupont",col:"#2ecc71",note:"MOSI, MISO, CLK, CS, DC, RST, T_CS"},
              {conn:"All GND connections",max:"match power",gauge:"match power wire",col:"#888",note:"Every GND to PCB017 common GND rail"},
              {conn:"100nF capacitors across pump terminals",max:"N/A",gauge:"solder direct to motor",col:"#9b59b6",note:"As close to motor body as possible"},
            ].map((r,i)=>(
              <div key={i} style={{display:"flex",gap:12,marginBottom:6,background:"#0f0f25",borderRadius:6,padding:"10px 12px",border:"1px solid #111230",flexWrap:"wrap"}}>
                <div style={{flex:"1 1 200px"}}>
                  <div style={{fontSize:11,color:"#ccc",fontWeight:600}}>{r.conn}</div>
                  <div style={{fontSize:10,color:"#334",marginTop:2}}>{r.note}</div>
                </div>
                <div style={{display:"flex",gap:8,alignItems:"center",flexShrink:0}}>
                  <div style={{background:"#1a1a35",borderRadius:4,padding:"2px 8px",fontSize:10,color:"#f39c12",fontWeight:700}}>{r.max}</div>
                  <div style={{background:r.col+"33",border:`1px solid ${r.col}66`,borderRadius:4,padding:"2px 8px",fontSize:11,color:r.col,fontWeight:700}}>{r.gauge}</div>
                </div>
              </div>
            ))}
            <div style={{marginTop:14,background:"#0f0f25",borderRadius:8,padding:"12px 14px",fontSize:11,lineHeight:2,color:"#445"}}>
              ⚠️ <span style={{color:"#e67e22"}}>Heat shrink all pump motor terminals</span> — liquid + exposed wire = short circuit<br/>
              ⚠️ <span style={{color:"#e67e22"}}>Cap LEDs at 50% brightness</span> in code — <code style={{color:"#00d4ff"}}>FastLED.setBrightness(128)</code><br/>
              ✅ <span style={{color:"#27ae60"}}>100nF caps soldered across pump terminals</span> — kills WiFi/Alexa interference<br/>
              ✅ <span style={{color:"#27ae60"}}>10µF cap across buck output</span> — stabilizes 5V rail on startup<br/>
              ✅ <span style={{color:"#27ae60"}}>PCB017 built-in 8A fuse</span> — entire 12V system protected
            </div>
          </div>
        )}

        {tab==="block diagram" && <BlockDiagram />}
        {tab==="wiring diagram" && <WiringDiagram />}
        {tab==="pinout" && <PinoutDiagram />}
      </div>
    </div>
  );
}
