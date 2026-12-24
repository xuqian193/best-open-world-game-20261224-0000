// TUSKLINE world data: one thawing ice plain, six crossings, twelve
// named landmarks, forage and camps. Pure data, no DOM, so tests import it.

export const WORLD = { w: 5600, h: 4000, name: "THE TUSKLINE ICE" };

export const REGIONS = [
  { name: "South Melt", x: 0, y: 3000, w: 5600, h: 1000, tint: "#cfe9ef" },
  { name: "Crackfield", x: 0, y: 2050, w: 3000, h: 950, tint: "#e3f2f6" },
  { name: "Blue Pressure Ridges", x: 3000, y: 1900, w: 2600, h: 1100, tint: "#d7ecf7" },
  { name: "Whalebone Flats", x: 0, y: 1050, w: 2800, h: 1000, tint: "#eaf5f2" },
  { name: "The Long White", x: 2800, y: 800, w: 2800, h: 1100, tint: "#f2f8fa" },
  { name: "North Shore", x: 0, y: 0, w: 5600, h: 800, tint: "#e8f3ec" },
];

// Six crossings: lead at least 14 of 18 mammoths into the gate ring.
export const CROSSINGS = [
  { name: "First Crack", x: 1450, y: 2920, need: 14 },
  { name: "Meltwater Bend", x: 2620, y: 2380, need: 14 },
  { name: "Whalebone Gate", x: 2050, y: 1720, need: 14 },
  { name: "Ridge Stair", x: 3450, y: 1320, need: 15 },
  { name: "The Long White", x: 4350, y: 820, need: 15 },
  { name: "North Shore", x: 4950, y: 360, need: 15 },
];

export const LANDMARKS = [
  { name: "Sunk Sled Camp", x: 520, y: 3180, kind: "camp" },
  { name: "Whalebone Arch", x: 2050, y: 1580, kind: "arch" },
  { name: "Blue Ice Tower", x: 3050, y: 2050, kind: "tower" },
  { name: "Mast of the Kestrel", x: 1180, y: 2150, kind: "mast" },
  { name: "Stone Cairn Row", x: 3650, y: 2650, kind: "cairn" },
  { name: "Frozen Falls", x: 4600, y: 1900, kind: "falls" },
  { name: "Tusk Graveyard", x: 900, y: 1250, kind: "tusks" },
  { name: "Pressure Cathedral", x: 3950, y: 1050, kind: "cathedral" },
  { name: "Old Ferry Hulk", x: 2750, y: 700, kind: "hulk" },
  { name: "North Light Cairn", x: 5200, y: 300, kind: "cairn" },
  { name: "Salt Pan Mirror", x: 1750, y: 3300, kind: "mirror" },
  { name: "Wind Comb Stones", x: 4850, y: 2950, kind: "comb" },
];

// Melt channels: polylines where the ice runs thin. The short road
// crosses them; the long road goes around. That is the route choice.
export const MELT_CHANNELS = [
  [[0, 2620], [1100, 2500], [2100, 2620], [3200, 2480], [4400, 2600], [5600, 2450]],
  [[600, 4000], [1500, 3200], [2350, 2700], [2600, 1900], [2400, 1100], [2900, 0]],
  [[5600, 1500], [4500, 1600], [3700, 1450], [3000, 1650], [1900, 1500], [0, 1650]],
  [[4200, 4000], [4000, 3000], [4300, 2100], [4050, 1200], [4500, 0]],
];

export const FORAGE = [
  { x: 1100, y: 3050 }, { x: 2300, y: 2750 }, { x: 1750, y: 2050 },
  { x: 3200, y: 1750 }, { x: 2600, y: 1250 }, { x: 3900, y: 700 },
  { x: 4650, y: 500 }, { x: 700, y: 1750 }, { x: 5100, y: 1400 },
  { x: 3400, y: 3200 },
];

export const CAMPS = [
  { name: "Sunk Sled Camp", x: 820, y: 3380 },
  { name: "Whalebone Camp", x: 2200, y: 1850 },
  { name: "Ridge Camp", x: 3600, y: 1450 },
  { name: "North Shore Camp", x: 4950, y: 480 },
];

export const HERD_SIZE = 18;
export const CALVES = 4;
export const START = { x: 900, y: 3120 };
export const SLED_START = { x: 975, y: 3080 };

export const MAMMOTH_NAMES = [
  "Old Mother Bruma", "Tusk-of-Dawn", "Pell", "Sarn", "Vetch", "Odo",
  "Mira", "Kett", "Halla", "Ruun", "Tove", "Iska", "Bram", "Lio",
  "Nessa", "Pip", "Wren", "Moss",
];
