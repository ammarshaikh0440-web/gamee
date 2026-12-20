import { PAL, buildSprites, type SpriteSet } from "./sprites";
import { Sfx } from "./audio";

// ─── Types ───────────────────────────────────────────────────

export type Phase = "menu" | "playing" | "gameover";
export type EnemyType = "goblin" | "skeleton" | "orc" | "ogre" | "archer";
export type UpgradeKey = "soldier" | "archer" | "blade" | "armor";
export type ItemKey = "potion" | "repair" | "banner";
export type ResourceKind = "wood" | "stone" | "iron";

export const MAX_SOLDIERS = 6; // player + 5 allied footmen
export const MAX_ARCHERS = 3;
export const MAX_GEAR = 5;
export const MAX_CASTLE = 5;

export const UPGRADE_COSTS: Record<UpgradeKey, number[]> = {
  soldier: [70, 120, 190, 280, 400], // buys soldier #2..#6
  archer: [110, 190, 300], // buys archer #1..#3
  blade: [60, 110, 180, 270], // upgrades LV 1..5
  armor: [50, 95, 160, 240], // upgrades LV 1..5
};

export interface CastleUpgradeCost {
  wood: number;
  stone: number;
  iron: number;
  gold: number;
}

export const CASTLE_COSTS: CastleUpgradeCost[] = [
  { wood: 5, stone: 4, iron: 1, gold: 70 }, // Lv 1 -> 2
  { wood: 8, stone: 7, iron: 3, gold: 130 }, // Lv 2 -> 3
  { wood: 12, stone: 10, iron: 6, gold: 200 }, // Lv 3 -> 4
  { wood: 16, stone: 14, iron: 9, gold: 300 }, // Lv 4 -> 5
];

export const ITEM_COSTS: Record<ItemKey, number> = {
  potion: 40,
  repair: 55,
  banner: 90,
};

export interface HudState {
  phase: Phase;
  paused: boolean;
  inventoryOpen: boolean;
  score: number;
  best: number;
  gold: number;
  mult: number;
  level: number;
  remaining: number;
  fortHp: number;
  fortMax: number;
  castleLevel: number;
  playerHp: number;
  playerMax: number;
  army: number;
  maxArmy: number;
  archers: number;
  blade: number;
  armor: number;
  potions: number;
  repairs: number;
  banners: number;
  carriedWood: number;
  carriedStone: number;
  carriedIron: number;
  vaultWood: number;
  vaultStone: number;
  vaultIron: number;
  zoneName: string;
  bannerActiveT: number;
  canAffordAny: boolean;
  muted: boolean;
  banner: string | null;
  bannerSub: string | null;
  gameOverReason: string | null;
}

interface Enemy {
  id: number;
  type: EnemyType;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  r: number;
  scale: number;
  attackRange: number;
  attackDmg: number;
  attackCd: number;
  rangedCd: number;
  atkT: number;
  spawnT: number;
  hitT: number;
  walkT: number;
  wobble: number;
  isFrontier?: boolean;
  guardX?: number;
  guardY?: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
  size: number;
  grav: number;
}

interface FloatText {
  x: number;
  y: number;
  life: number;
  max: number;
  text: string;
  color: string;
  size: number;
}

interface HeartDrop {
  x: number;
  y: number;
  life: number;
  t: number;
}

interface Ally {
  id: number;
  slot: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  facing: number;
  walkT: number;
  swingT: number;
  swingCd: number;
  swingHit: boolean;
  swingAlt: boolean;
  hurtT: number;
  invulnT: number;
  respawnT: number;
  kx: number;
  ky: number;
}

interface Archer {
  slot: number;
  x: number;
  y: number;
  cd: number;
  shootT: number;
}

interface Arrow {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dmg: number;
  life: number;
  fromEnemy: boolean;
}

interface CoinFx {
  x: number;
  y: number;
  vy: number;
  life: number;
  max: number;
}

interface ResourceNode {
  id: number;
  kind: ResourceKind;
  x: number;
  y: number;
  amount: number;
  bobT: number;
  collected: boolean;
  respawnT: number;
}

interface Chest {
  id: number;
  x: number;
  y: number;
  opened: boolean;
  gold: number;
  wood: number;
  stone: number;
  iron: number;
  hasPotion: boolean;
  bobT: number;
}

// ─── Constants ───────────────────────────────────────────────

const W = 480;
const H = 270;
const WW = 1440; // 3x viewport width (explorable open world)
const WH = 810; // 3x viewport height
const WALL = 18;
const FORT = { x: WW / 2 - 78, y: WH / 2 + 14, w: 156, h: 58 };
const FORT_CENTER = { x: WW / 2, y: FORT.y + FORT.h / 2 };
const DEPOSIT_SPOT = { x: WW / 2, y: FORT.y - 18, r: 44 };

const PLAYER = {
  SPEED: 92,
  DMG: 2,
  RANGE: 38,
  ARC: 1.15, // radians of half-arc
  SWING_DUR: 0.24,
  SWING_CD: 0.42,
  HIT_AT: 0.05,
  R: 9,
  HP: 100,
};

const GATES = [
  { x: WW / 2, y: 245 },
  { x: 430, y: 405 },
  { x: 1010, y: 405 },
  { x: WW / 2, y: 585 },
];

const TORCHES = [
  { x: FORT.x - 16, y: FORT.y - 8 },
  { x: FORT.x + FORT.w + 16, y: FORT.y - 8 },
  { x: WW / 2 - 36, y: 270 },
  { x: WW / 2 + 36, y: 270 },
  { x: 480, y: 376 },
  { x: 480, y: 434 },
  { x: 960, y: 376 },
  { x: 960, y: 434 },
  { x: WW / 2 - 36, y: 540 },
  { x: WW / 2 + 36, y: 540 },
];

// ─── Helpers ──────────────────────────────────────────────────

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}
function dist(ax: number, ay: number, bx: number, by: number) {
  return Math.hypot(ax - bx, ay - by);
}
function angDiff(a: number, b: number) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function enemyStats(type: EnemyType, level: number) {
  const n = Math.max(0, level - 1);
  switch (type) {
    case "goblin":
      return {
        hp: Math.round(2 + n * 0.9),
        speed: 26 + n * 2.2,
        r: 9,
        attackRange: 10,
        attackDmg: 2 + Math.floor(n * 0.6),
        attackCd: Math.max(0.8, 1.35 - n * 0.04),
        score: 12,
        gold: 10,
        scale: 2,
      };
    case "skeleton":
      return {
        hp: Math.round(3 + n * 1.4),
        speed: 34 + n * 2.4,
        r: 9,
        attackRange: 14,
        attackDmg: 4 + Math.floor(n * 0.9),
        attackCd: Math.max(0.75, 1.35 - n * 0.04),
        score: 18,
        gold: 14,
        scale: 2,
      };
    case "archer":
      return {
        hp: Math.round(3 + n * 1.0),
        speed: 22 + n * 1.5,
        r: 9,
        attackRange: 135,
        attackDmg: 3 + Math.floor(n * 0.55),
        attackCd: Math.max(1.5, 2.7 - n * 0.09),
        score: 22,
        gold: 18,
        scale: 2,
      };
    case "orc":
      return {
        hp: Math.round(6 + n * 2.1),
        speed: 21 + n * 1.5,
        r: 11,
        attackRange: 14,
        attackDmg: 6 + Math.floor(n * 0.85),
        attackCd: Math.max(1.0, 1.65 - n * 0.04),
        score: 30,
        gold: 24,
        scale: 2,
      };
    case "ogre":
      return {
        hp: 34 + Math.max(0, level - 5) * 6 + 10 * Math.floor(level / 5),
        speed: 16 + Math.min(8, Math.floor(n / 3)),
        r: 19,
        attackRange: 22,
        attackDmg: 16 + Math.floor(level * 0.8),
        attackCd: Math.max(1.3, 2.0 - n * 0.03),
        score: 180,
        gold: 120,
        scale: 3,
      };
  }
}

export const MAX_CAMPAIGN_LEVEL = 15;

const LEVEL_NAMES: Record<number, string> = {
  1: "FIRST ASSAULT",
  2: "BOWMEN RAID",
  3: "IRON SIEGE",
  4: "BONE STORM",
  5: "OGRE WARLORD",
  6: "ARROW RAIN",
  7: "BLOOD MARCH",
  8: "SIEGE VOLLEY",
  9: "WARHORDE",
  10: "TWIN OGRES",
  11: "DARK CITADEL",
  12: "CRIMSON SKIES",
  13: "DEATH LEGION",
  14: "IRON JUGGERNAUT",
  15: "FINAL CRUSADE",
};

function levelSubtitle(level: number) {
  return LEVEL_NAMES[level] ?? "ENDLESS SIEGE";
}

function buildLevel(level: number): EnemyType[] {
  const list: EnemyType[] = [];
  if (level === 1) {
    // Easy introductory wave: a handful of goblins and 1 archer
    for (let i = 0; i < 6; i++) list.push("goblin");
    list.push("archer");
    return list;
  }

  const n = level - 1;
  let goblins = 5 + n * 2;
  let skeletons = 1 + Math.floor(n * 1.5);
  let enemyArchers = 1 + Math.ceil(n * 0.85);
  let orcs = level >= 3 ? Math.max(1, (level - 2) * 2) : 0;
  let ogres = 0;

  if (level === 2) {
    goblins = 6;
    skeletons = 2;
    enemyArchers = 2;
  } else if (level === 4) skeletons += 3;
  else if (level === 5) ogres = 1;
  else if (level === 6) enemyArchers += 4;
  else if (level === 7) orcs += 3;
  else if (level === 8) enemyArchers += 5;
  else if (level === 10) ogres = 2;
  else if (level === 12) enemyArchers += 6;
  else if (level === 13) skeletons += 8;
  else if (level === 14) {
    ogres = 1;
    orcs += 5;
  } else if (level === 15) ogres = 3;
  else if (level > 15 && level % 5 === 0) ogres = 2 + Math.floor((level - 15) / 5);

  for (let i = 0; i < goblins; i++) list.push("goblin");
  for (let i = 0; i < skeletons; i++) list.push("skeleton");
  for (let i = 0; i < enemyArchers; i++) list.push("archer");
  for (let i = 0; i < orcs; i++) list.push("orc");

  shuffle(list);

  if (ogres > 0) {
    for (let b = 0; b < ogres; b++) {
      const pos = Math.floor(list.length * ((b + 1) / (ogres + 1)));
      list.splice(pos, 0, "ogre");
      const escorts = 2 + Math.floor(level / 5);
      for (let i = 0; i < escorts; i++) {
        const pick: EnemyType = i % 3 === 0 ? "orc" : i % 3 === 1 ? "archer" : "skeleton";
        list.splice(pos + 1 + i, 0, pick);
      }
    }
  }
  return list;
}

function spawnInterval(level: number) {
  return Math.max(0.38, 2.0 - (level - 1) * 0.12);
}

// ─── Engine ───────────────────────────────────────────────────

export class Engine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHud: (h: HudState) => void;
  private raf = 0;
  private last = 0;
  private ambientT = 0;
  private destroyed = false;

  // sprites
  private sprites: SpriteSet;
  private ground: HTMLCanvasElement;

  // input
  readonly input = {
    keyX: 0,
    keyY: 0,
    keyAttack: false,
    touchX: 0,
    touchY: 0,
    touchAttack: false,
  };
  private keys = new Set<string>();

  // game state
  phase: Phase = "menu";
  paused = false;
  inventoryOpen = false;
  defaultStartLevel = 1;
  score = 0;
  best = 0;
  gold = 80;
  mult = 1;
  combo = 0;
  comboT = 0;
  level = 0;
  kills = 0;
  fortHp = 100;
  fortMax = 100;
  gameOverReason: string | null = null;

  // army & inventory
  soldiers = 1;
  archerCount = 0;
  bladeLvl = 1;
  armorLvl = 1;
  castleLevel = 1;
  potions = 1;
  repairs = 0;
  banners = 0;
  bannerActiveT = 0;

  // open-world resources
  carriedWood = 0;
  carriedStone = 0;
  carriedIron = 0;
  vaultWood = 0;
  vaultStone = 0;
  vaultIron = 0;

  // camera
  private camX = WW / 2 - W / 2;
  private camY = FORT.y - H / 2;

  // banner
  banner: string | null = null;
  bannerSub: string | null = null;
  private bannerT = 0;

  // player
  private player = {
    x: WW / 2,
    y: FORT.y - 38,
    facing: -Math.PI / 2,
    hp: PLAYER.HP,
    walkT: 0,
    swingT: 0,
    swingCd: 0,
    swingHit: false,
    swingAlt: false,
    invulnT: 0,
    hurtT: 0,
    kx: 0,
    ky: 0,
  };

  private allies: Ally[] = [];
  private archers: Archer[] = [];
  private arrows: Arrow[] = [];
  private coins: CoinFx[] = [];
  private enemies: Enemy[] = [];
  private resources: ResourceNode[] = [];
  private chests: Chest[] = [];
  private particles: Particle[] = [];
  private texts: FloatText[] = [];
  private hearts: HeartDrop[] = [];
  private spawnQueue: EnemyType[] = [];
  private spawnT = 0;
  private levelClearing = false;
  private levelClearT = 0;
  private enemyId = 0;
  private allyId = 0;
  private nodeId = 0;
  private chestId = 0;
  private smokeT = 0;
  private castleRegenT = 0;

  // effects
  private fortFlash = 0;
  private redFlash = 0;
  private whiteFlash = 0;
  private shakeT = 0;
  private shakeDur = 0.2;
  private shakeMag = 0;

  readonly sfx = new Sfx();

  private lastHudKey = "";

  constructor(canvas: HTMLCanvasElement, onHud: (h: HudState) => void) {
    this.canvas = canvas;
    this.canvas.width = W;
    this.canvas.height = H;
    this.ctx = canvas.getContext("2d")!;
    this.ctx.imageSmoothingEnabled = false;
    this.onHud = onHud;

    try {
      this.best = parseInt(localStorage.getItem("stronghold-crusader-best") || "0", 10) || 0;
      this.sfx.muted = localStorage.getItem("stronghold-crusader-muted") === "1";
    } catch {
      this.best = 0;
    }

    this.sprites = buildSprites();
    this.ground = this.bakeGround();
  }

  // ── setup ───────────────────────────────────────────────────

  private bakeGround(): HTMLCanvasElement {
    const g = document.createElement("canvas");
    g.width = WW;
    g.height = WH;
    const ctx = g.getContext("2d")!;
    const rng = mulberry32(42);

    // Base biomes across 3x3 world
    // North forest
    ctx.fillStyle = "#1b2b20";
    ctx.fillRect(0, 0, WW, 270);
    // West quarry
    ctx.fillStyle = "#262834";
    ctx.fillRect(0, 270, 480, 270);
    // Center castle courtyard
    ctx.fillStyle = "#201d2f";
    ctx.fillRect(480, 270, 480, 270);
    // East ruins
    ctx.fillStyle = "#2a2720";
    ctx.fillRect(960, 270, 480, 270);
    // South ashlands
    ctx.fillStyle = "#271b21";
    ctx.fillRect(0, 540, WW, 270);

    // Textured ground tiles
    const cell = 24;
    for (let ty = 0; ty < WH / cell; ty++) {
      for (let tx = 0; tx < WW / cell; tx++) {
        const px = tx * cell;
        const py = ty * cell;
        const v = rng();
        if (py < 270) {
          ctx.fillStyle = v < 0.5 ? "#1f3224" : "#18271d";
          ctx.fillRect(px, py, cell, cell);
          if (v < 0.3) {
            ctx.fillStyle = "#2c4d34";
            ctx.fillRect(px + 5, py + 8, 3, 2);
            ctx.fillRect(px + 14, py + 15, 2, 3);
          }
        } else if (py >= 540) {
          ctx.fillStyle = v < 0.5 ? "#2e2027" : "#22171d";
          ctx.fillRect(px, py, cell, cell);
          if (v > 0.88) {
            ctx.fillStyle = "#ff6a2a";
            ctx.fillRect(px + 8, py + 10, 2, 2);
          } else if (v < 0.25) {
            ctx.fillStyle = "#3d2932";
            ctx.fillRect(px + 4, py + 4, 5, 3);
          }
        } else if (px < 480) {
          ctx.fillStyle = v < 0.5 ? "#2c2f3d" : "#232530";
          ctx.fillRect(px, py, cell, cell);
          if (v < 0.35) {
            ctx.fillStyle = "#3c4054";
            ctx.fillRect(px + 4 + Math.floor(rng() * 12), py + 4 + Math.floor(rng() * 12), 4, 3);
          }
        } else if (px >= 960) {
          ctx.fillStyle = v < 0.5 ? "#322e25" : "#27241d";
          ctx.fillRect(px, py, cell, cell);
          if (v < 0.32) {
            ctx.fillStyle = "#453e30";
            ctx.fillRect(px + 6, py + 6, 5, 4);
          }
        } else {
          ctx.fillStyle = v < 0.5 ? "#242139" : "#212035";
          ctx.fillRect(px, py, cell, cell);
          if (v < 0.35) {
            ctx.fillStyle = "#2c2744";
            ctx.fillRect(px + 3 + Math.floor(rng() * 14), py + 3 + Math.floor(rng() * 14), 3, 3);
          }
          if (v > 0.85) {
            ctx.fillStyle = "#1a1826";
            ctx.fillRect(px + 5 + Math.floor(rng() * 10), py + 5 + Math.floor(rng() * 10), 5, 2);
          }
        }
      }
    }

    // Courtyard stone border trim
    ctx.strokeStyle = "#3c3757";
    ctx.lineWidth = 4;
    ctx.strokeRect(482, 272, 476, 266);

    // Radiating roads N / S / W / E
    ctx.fillStyle = "#362e49";
    ctx.fillRect(WW / 2 - 22, WALL, 44, WH - WALL * 2);
    ctx.fillRect(WALL, 386, WW - WALL * 2, 38);
    ctx.fillStyle = "#473d5e";
    for (let i = 0; i < 220; i++) {
      const horiz = i % 2 === 0;
      const rx = horiz ? WALL + rng() * (WW - WALL * 2) : WW / 2 - 18 + rng() * 36;
      const ry = horiz ? 390 + rng() * 30 : WALL + rng() * (WH - WALL * 2);
      ctx.fillRect(rx, ry, 4, 2);
    }

    // Clear courtyard plaza around castle
    ctx.fillStyle = "#2c2742";
    ctx.fillRect(FORT.x - 42, FORT.y - 68, FORT.w + 84, FORT.h + 100);
    ctx.strokeStyle = "#453d63";
    ctx.lineWidth = 2;
    ctx.strokeRect(FORT.x - 42, FORT.y - 68, FORT.w + 84, FORT.h + 100);

    // Biome decorative pine trees (North forest & outer ruins edges)
    const treeRng = mulberry32(101);
    for (let i = 0; i < 55; i++) {
      const x = 40 + treeRng() * (WW - 80);
      const y = 36 + treeRng() * 215;
      if (Math.abs(x - WW / 2) < 48) continue;
      ctx.drawImage(this.sprites.pineTree, x - 14, y - 24, 28, 32);
    }
    for (let i = 0; i < 20; i++) {
      const x = 990 + treeRng() * 410;
      const y = 290 + treeRng() * 225;
      if (Math.abs(y - 405) < 36) continue;
      ctx.drawImage(this.sprites.pineTree, x - 12, y - 22, 24, 28);
    }

    // Quarry & ruins boulders
    const rockRng = mulberry32(202);
    for (let i = 0; i < 42; i++) {
      const west = i < 28;
      const x = west ? 34 + rockRng() * 420 : 990 + rockRng() * 410;
      const y = 285 + rockRng() * 235;
      if (Math.abs(y - 405) < 38) continue;
      const rock = rockRng() > 0.45 ? this.sprites.rock : this.sprites.rockDark;
      const scl = 2 + Math.floor(rockRng() * 2);
      ctx.globalAlpha = 0.85;
      ctx.drawImage(rock, x - rock.width, y - rock.height, rock.width * scl, rock.height * scl);
      ctx.globalAlpha = 1;
    }

    // South ashlands obsidian rocks
    for (let i = 0; i < 26; i++) {
      const x = 40 + rockRng() * (WW - 80);
      const y = 565 + rockRng() * 215;
      if (Math.abs(x - WW / 2) < 46) continue;
      const scl = 2 + Math.floor(rockRng() * 2);
      ctx.drawImage(this.sprites.rockDark, x - 10, y - 8, 20 * (scl / 2), 16 * (scl / 2));
    }

    // Ruined stone pillars in East Ruins
    ctx.fillStyle = "#5f5848";
    for (const [px, py] of [
      [1120, 325],
      [1260, 320],
      [1160, 480],
      [1310, 495],
    ]) {
      ctx.fillRect(px - 6, py - 18, 12, 22);
      ctx.fillStyle = "#7a715d";
      ctx.fillRect(px - 8, py - 20, 16, 4);
      ctx.fillStyle = "#5f5848";
    }

    // World outer border walls
    ctx.fillStyle = "#2e2c42";
    ctx.fillRect(0, 0, WW, WALL);
    ctx.fillRect(0, 0, WALL, WH);
    ctx.fillRect(WW - WALL, 0, WALL, WH);
    ctx.fillRect(0, WH - WALL, WW, WALL);
    ctx.fillStyle = "#3e3c5a";
    for (let x = 2; x < WW; x += 20) {
      ctx.fillRect(x, WALL, 10, 5);
      ctx.fillRect(x, WH - WALL - 5, 10, 5);
    }
    for (let y = 2; y < WH; y += 20) {
      ctx.fillRect(WALL, y, 5, 10);
      ctx.fillRect(WW - WALL - 5, y, 5, 10);
    }

    // Subtle biome direction labels near courtyard exits
    ctx.font = '7px "Press Start 2P", monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,210,58,0.55)";
    ctx.fillText("WOODS ^", WW / 2, 286);
    ctx.fillText("v ASH", WW / 2, 532);
    ctx.fillText("< QUARRY", 522, 408);
    ctx.fillText("RUINS >", 922, 408);

    return g;
  }

  private populateWorld() {
    this.resources = [];
    this.chests = [];
    const pushNode = (kind: ResourceKind, x: number, y: number, amount = 1) => {
      this.resources.push({
        id: this.nodeId++,
        kind,
        x: clamp(x, WALL + 24, WW - WALL - 24),
        y: clamp(y, WALL + 24, WH - WALL - 24),
        amount,
        bobT: Math.random() * 6,
        collected: false,
        respawnT: 0,
      });
    };

    // North Forest — Wood rich
    const forestSpots: [number, number][] = [
      [600, 210], [840, 210], [520, 140], [920, 140], [670, 120],
      [780, 110], [380, 175], [1080, 170], [260, 110], [1190, 115],
    ];
    for (const [x, y] of forestSpots) pushNode("wood", x, y, 2);

    // West Quarry — Stone & Iron rich
    const quarrySpots: [number, number, ResourceKind][] = [
      [350, 330, "stone"], [330, 470, "stone"], [220, 360, "stone"],
      [210, 460, "iron"], [110, 340, "stone"], [120, 480, "iron"],
      [260, 295, "iron"], [160, 410, "stone"],
    ];
    for (const [x, y, k] of quarrySpots) pushNode(k, x, y, k === "iron" ? 1 : 2);

    // East Ruins — Balanced Wood / Stone / Iron
    const ruinSpots: [number, number, ResourceKind][] = [
      [1080, 340, "wood"], [1140, 460, "stone"], [1230, 350, "iron"],
      [1290, 440, "stone"], [1350, 330, "iron"], [1360, 480, "wood"],
      [1210, 490, "iron"],
    ];
    for (const [x, y, k] of ruinSpots) pushNode(k, x, y, k === "iron" ? 1 : 2);

    // South Ashlands — Rare Iron & Stone
    const ashSpots: [number, number, ResourceKind][] = [
      [620, 620, "stone"], [820, 620, "iron"], [510, 690, "iron"],
      [930, 690, "stone"], [680, 740, "iron"], [780, 745, "stone"],
      [360, 670, "iron"], [1110, 680, "iron"],
    ];
    for (const [x, y, k] of ashSpots) pushNode(k, x, y, 2);

    // Courtyard starter pickups so players immediately see & feel looting!
    pushNode("wood", FORT.x - 24, FORT.y - 44, 2);
    pushNode("stone", FORT.x + FORT.w + 24, FORT.y - 44, 2);
    pushNode("iron", WW / 2, FORT.y - 76, 1);

    // Treasure chests in outer zones
    const chestSpots: [number, number, number, number, number, number, boolean][] = [
      [720, 72, 55, 3, 2, 1, true],
      [250, 88, 60, 4, 2, 1, false],
      [1210, 86, 60, 3, 2, 2, false],
      [88, 405, 65, 1, 4, 2, true],
      [1355, 405, 65, 2, 3, 2, true],
      [290, 690, 75, 2, 3, 3, false],
      [1140, 690, 75, 2, 3, 3, false],
      [720, 750, 90, 3, 3, 3, true],
    ];
    for (const [x, y, gold, wood, stone, iron, hasPotion] of chestSpots) {
      this.chests.push({
        id: this.chestId++,
        x,
        y,
        opened: false,
        gold,
        wood,
        stone,
        iron,
        hasPotion,
        bobT: Math.random() * 6,
      });
    }

    // Roaming frontier guards near outer chests (do NOT block wave completion)
    const guardSpots: [EnemyType, number, number][] = [
      ["goblin", 720, 105],
      ["archer", 290, 120],
      ["archer", 1180, 120],
      ["orc", 145, 405],
      ["skeleton", 1300, 405],
      ["orc", 330, 665],
      ["archer", 1110, 665],
      ["orc", 720, 710],
    ];
    for (const [type, gx, gy] of guardSpots) {
      const stats = enemyStats(type, Math.max(1, this.level));
      this.enemies.push({
        id: this.enemyId++,
        type,
        x: gx,
        y: gy,
        hp: stats.hp,
        maxHp: stats.hp,
        speed: stats.speed * 0.9,
        r: stats.r,
        scale: stats.scale,
        attackRange: stats.attackRange,
        attackDmg: stats.attackDmg,
        attackCd: 0.8,
        rangedCd: 2.0,
        atkT: 0,
        spawnT: 0,
        hitT: 0,
        walkT: Math.random() * 10,
        wobble: Math.random() * Math.PI * 2,
        isFrontier: true,
        guardX: gx,
        guardY: gy,
      });
    }
  }

  // ── lifecycle ───────────────────────────────────────────────

  run() {
    window.addEventListener("keydown", this.onKeyDown, { passive: false });
    window.addEventListener("keyup", this.onKeyUp);
    document.addEventListener("visibilitychange", this.onVisibility);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    document.removeEventListener("visibilitychange", this.onVisibility);
  }

  startGame(startLevel?: number) {
    const lv = clamp(Math.floor(startLevel ?? this.defaultStartLevel), 1, MAX_CAMPAIGN_LEVEL);
    this.defaultStartLevel = lv;
    this.sfx.ensure();
    this.sfx.uiClick();
    this.score = 0;
    this.gold = 80 + (lv - 1) * 90;
    this.mult = 1;
    this.combo = 0;
    this.comboT = 0;
    this.kills = 0;
    this.fortMax = 100;
    this.fortHp = this.fortMax;
    this.castleLevel = 1;
    this.soldiers = 1;
    this.archerCount = 0;
    this.bladeLvl = 1;
    this.armorLvl = 1;
    this.potions = 1;
    this.repairs = 0;
    this.banners = 0;
    this.bannerActiveT = 0;
    this.carriedWood = 0;
    this.carriedStone = 0;
    this.carriedIron = 0;
    this.vaultWood = 0;
    this.vaultStone = 0;
    this.vaultIron = 0;
    this.allies = [];
    this.archers = [];
    this.arrows = [];
    this.coins = [];
    this.enemies = [];
    this.particles = [];
    this.texts = [];
    this.hearts = [];
    this.player.x = WW / 2;
    this.player.y = FORT.y - 38;
    this.player.hp = this.playerMaxHp();
    this.player.facing = -Math.PI / 2;
    this.player.swingT = 0;
    this.player.swingCd = 0;
    this.player.invulnT = 0;
    this.player.kx = 0;
    this.player.ky = 0;
    this.camX = clamp(this.player.x - W / 2, 0, WW - W);
    this.camY = clamp(this.player.y - H / 2, 0, WH - H);
    this.gameOverReason = null;
    this.phase = "playing";
    this.paused = false;
    this.inventoryOpen = false;
    this.whiteFlash = 0.35;
    this.level = lv;
    this.populateWorld();
    this.startLevel(lv);
  }

  quitToMenu() {
    this.phase = "menu";
    this.paused = false;
    this.inventoryOpen = false;
    this.allies = [];
    this.archers = [];
    this.arrows = [];
    this.coins = [];
    this.enemies = [];
    this.resources = [];
    this.chests = [];
    this.spawnQueue = [];
    this.texts = [];
    this.particles = [];
    this.hearts = [];
    this.banner = null;
    this.camX = clamp(WW / 2 - W / 2, 0, WW - W);
    this.camY = clamp(FORT.y - H / 2, 0, WH - H);
  }

  private currentZoneName(): string {
    const px = this.player.x;
    const py = this.player.y;
    if (py < 270) return "WOODS";
    if (py > 540) return "ASHLANDS";
    if (px < 480) return "QUARRY";
    if (px > 960) return "RUINS";
    return "CASTLE";
  }

  upgradeCastle(): boolean {
    if (this.phase !== "playing" || this.castleLevel >= MAX_CASTLE) return false;
    this.sfx.ensure();
    const cost = CASTLE_COSTS[this.castleLevel - 1];
    if (
      this.gold < cost.gold ||
      this.vaultWood < cost.wood ||
      this.vaultStone < cost.stone ||
      this.vaultIron < cost.iron
    ) {
      this.sfx.deny();
      return false;
    }
    this.gold -= cost.gold;
    this.vaultWood -= cost.wood;
    this.vaultStone -= cost.stone;
    this.vaultIron -= cost.iron;
    this.castleLevel++;
    const hpBonus = 20 + this.castleLevel * 20;
    this.fortMax += hpBonus;
    this.fortHp = Math.min(this.fortMax, this.fortHp + hpBonus);
    this.whiteFlash = 0.28;
    this.shake(0.35, 4);
    this.burst(FORT_CENTER.x, FORT.y + 8, ["#ffd23a", "#9fd3ff", "#eef2fb"], 24, 90, 3);
    this.addText(FORT_CENTER.x, FORT.y - 24, `CASTLE LV ${this.castleLevel}!`, "#ffd23a", 10);
    this.sfx.castleUp();
    this.pushHud();
    return true;
  }

  returnToCastle() {
    if (this.phase !== "playing") return;
    this.sfx.ensure();
    this.sfx.uiClick();
    this.player.x = WW / 2;
    this.player.y = FORT.y - 34;
    this.depositCarried();
    this.burst(this.player.x, this.player.y - 10, ["#ffd23a", "#9fd3ff"], 12, 60, 2);
  }

  private depositCarried() {
    const total = this.carriedWood + this.carriedStone + this.carriedIron;
    if (total <= 0) return;
    const w = this.carriedWood;
    const s = this.carriedStone;
    const ir = this.carriedIron;
    this.vaultWood += w;
    this.vaultStone += s;
    this.vaultIron += ir;
    this.carriedWood = 0;
    this.carriedStone = 0;
    this.carriedIron = 0;
    const bonusGold = total * 2;
    this.gold += bonusGold;
    this.sfx.deposit();
    this.burst(DEPOSIT_SPOT.x, DEPOSIT_SPOT.y, ["#ffd23a", "#6ee07a", "#9fd3ff"], 14, 65, 2);
    const parts: string[] = [];
    if (w > 0) parts.push(`+${w}W`);
    if (s > 0) parts.push(`+${s}S`);
    if (ir > 0) parts.push(`+${ir}I`);
    this.addText(FORT_CENTER.x, FORT.y - 20, `${parts.join(" ")}  +${bonusGold}G`, "#ffd23a", 8);
    this.pushHud();
  }

  private playerMaxHp() {
    return PLAYER.HP + (this.armorLvl - 1) * 25;
  }

  private allyMaxHp() {
    return 75 + (this.armorLvl - 1) * 25;
  }

  private playerDmg() {
    return PLAYER.DMG + (this.bladeLvl - 1);
  }

  private playerRange() {
    return PLAYER.RANGE + (this.bladeLvl - 1) * 4;
  }

  private dmgReduction() {
    return 1 - (this.armorLvl - 1) * 0.08;
  }

  private allyHome(slot: number) {
    const spots = [
      { x: FORT.x + 28, y: FORT.y - 32 },
      { x: FORT.x + FORT.w - 28, y: FORT.y - 32 },
      { x: FORT.x - 16, y: FORT.y + 8 },
      { x: FORT.x + FORT.w + 16, y: FORT.y + 8 },
      { x: FORT_CENTER.x, y: FORT.y - 58 },
    ];
    return spots[slot % spots.length];
  }

  private archerSpot(slot: number) {
    const spots = [
      { x: FORT.x + 21, y: FORT.y - 12 },
      { x: FORT.x + FORT.w - 21, y: FORT.y - 12 },
      { x: FORT_CENTER.x, y: FORT.y - 2 },
    ];
    return spots[slot % spots.length];
  }

  private spawnAlly(slot: number) {
    const home = this.allyHome(slot);
    const maxHp = this.allyMaxHp();
    this.allies.push({
      id: this.allyId++,
      slot,
      x: FORT_CENTER.x,
      y: FORT.y - 10,
      hp: maxHp,
      maxHp,
      facing: -Math.PI / 2,
      walkT: Math.random() * 6,
      swingT: 0,
      swingCd: 0.25,
      swingHit: false,
      swingAlt: false,
      hurtT: 0,
      invulnT: 0.6,
      respawnT: 0,
      kx: 0,
      ky: 0,
    });
    this.burst(home.x, home.y, ["#3b82d6", "#9fd3ff", "#ffd23a"], 10, 55, 2);
    this.addText(FORT_CENTER.x, FORT.y - 24, `ARMY ${this.soldiers}!`, "#9fd3ff", 9);
  }

  private canAffordAnyUpgrade() {
    if (this.soldiers < MAX_SOLDIERS && this.gold >= UPGRADE_COSTS.soldier[this.soldiers - 1]) return true;
    if (this.archerCount < MAX_ARCHERS && this.gold >= UPGRADE_COSTS.archer[this.archerCount]) return true;
    if (this.bladeLvl < MAX_GEAR && this.gold >= UPGRADE_COSTS.blade[this.bladeLvl - 1]) return true;
    if (this.armorLvl < MAX_GEAR && this.gold >= UPGRADE_COSTS.armor[this.armorLvl - 1]) return true;
    if (this.castleLevel < MAX_CASTLE) {
      const c = CASTLE_COSTS[this.castleLevel - 1];
      if (this.gold >= c.gold && this.vaultWood >= c.wood && this.vaultStone >= c.stone && this.vaultIron >= c.iron) {
        return true;
      }
    }
    return false;
  }

  toggleInventory() {
    if (this.phase !== "playing") return;
    this.sfx.ensure();
    this.sfx.uiClick();
    this.inventoryOpen = !this.inventoryOpen;
    this.pushHud();
  }

  closeInventory() {
    if (!this.inventoryOpen) return;
    this.sfx.uiClick();
    this.inventoryOpen = false;
    this.pushHud();
  }

  buyUpgrade(key: UpgradeKey): boolean {
    if (this.phase !== "playing") return false;
    this.sfx.ensure();
    if (key === "soldier") {
      if (this.soldiers >= MAX_SOLDIERS) return false;
      const cost = UPGRADE_COSTS.soldier[this.soldiers - 1];
      if (this.gold < cost) {
        this.sfx.deny();
        return false;
      }
      this.gold -= cost;
      const slot = this.soldiers - 1;
      this.soldiers++;
      this.spawnAlly(slot);
      this.sfx.rally();
      this.pushHud();
      return true;
    }
    if (key === "archer") {
      if (this.archerCount >= MAX_ARCHERS) return false;
      const cost = UPGRADE_COSTS.archer[this.archerCount];
      if (this.gold < cost) {
        this.sfx.deny();
        return false;
      }
      this.gold -= cost;
      const spot = this.archerSpot(this.archerCount);
      this.archers.push({ slot: this.archerCount, x: spot.x, y: spot.y, cd: 0.4, shootT: 0 });
      this.archerCount++;
      this.burst(spot.x, spot.y, ["#3b82d6", "#ffd23a", "#eef2fb"], 10, 48, 2);
      this.addText(spot.x, spot.y - 12, `ARCHER ${this.archerCount}!`, "#9fd3ff", 8);
      this.sfx.buy();
      this.pushHud();
      return true;
    }
    if (key === "blade") {
      if (this.bladeLvl >= MAX_GEAR) return false;
      const cost = UPGRADE_COSTS.blade[this.bladeLvl - 1];
      if (this.gold < cost) {
        this.sfx.deny();
        return false;
      }
      this.gold -= cost;
      this.bladeLvl++;
      this.burst(this.player.x, this.player.y - 10, ["#eef2fb", "#ffd23a"], 12, 65, 2);
      this.addText(this.player.x, this.player.y - 26, `BLADE LV ${this.bladeLvl}`, "#ffd23a", 8);
      this.sfx.buy();
      this.pushHud();
      return true;
    }
    if (key === "armor") {
      if (this.armorLvl >= MAX_GEAR) return false;
      const cost = UPGRADE_COSTS.armor[this.armorLvl - 1];
      if (this.gold < cost) {
        this.sfx.deny();
        return false;
      }
      this.gold -= cost;
      this.armorLvl++;
      this.player.hp = Math.min(this.playerMaxHp(), this.player.hp + 25);
      for (const a of this.allies) {
        a.maxHp = this.allyMaxHp();
        if (a.respawnT <= 0) a.hp = Math.min(a.maxHp, a.hp + 25);
      }
      this.burst(this.player.x, this.player.y - 10, ["#9fd3ff", "#eef2fb"], 12, 60, 2);
      this.addText(this.player.x, this.player.y - 26, `ARMOR LV ${this.armorLvl}`, "#9fd3ff", 8);
      this.sfx.buy();
      this.pushHud();
      return true;
    }
    return false;
  }

  buyItem(key: ItemKey): boolean {
    if (this.phase !== "playing") return false;
    this.sfx.ensure();
    const cost = ITEM_COSTS[key];
    if (this.gold < cost) {
      this.sfx.deny();
      return false;
    }
    this.gold -= cost;
    if (key === "potion") this.potions++;
    else if (key === "repair") this.repairs++;
    else if (key === "banner") this.banners++;
    this.sfx.buy();
    this.pushHud();
    return true;
  }

  useItem(key: ItemKey): boolean {
    if (this.phase !== "playing") return false;
    this.sfx.ensure();
    if (key === "potion") {
      if (this.potions <= 0) {
        this.sfx.deny();
        return false;
      }
      this.potions--;
      this.player.hp = Math.min(this.playerMaxHp(), this.player.hp + 45);
      for (const a of this.allies) {
        if (a.respawnT <= 0) a.hp = Math.min(a.maxHp, a.hp + 30);
      }
      this.burst(this.player.x, this.player.y - 10, ["#6ee07a", "#ffffff"], 12, 55, 2);
      this.addText(this.player.x, this.player.y - 26, "+45 HP", "#6ee07a", 8);
      this.sfx.potion();
      this.pushHud();
      return true;
    }
    if (key === "repair") {
      if (this.repairs <= 0) {
        this.sfx.deny();
        return false;
      }
      this.repairs--;
      this.fortHp = Math.min(this.fortMax, this.fortHp + 35);
      this.burst(FORT_CENTER.x, FORT.y + 8, ["#ffd23a", "#9fd3ff", "#eef2fb"], 14, 65, 2);
      this.addText(FORT_CENTER.x, FORT.y - 14, "KEEP +35", "#6ee07a", 9);
      this.sfx.buy();
      this.pushHud();
      return true;
    }
    if (key === "banner") {
      if (this.banners <= 0) {
        this.sfx.deny();
        return false;
      }
      this.banners--;
      this.bannerActiveT = 10;
      this.whiteFlash = 0.2;
      this.burst(this.player.x, this.player.y - 10, ["#ffd23a", "#ff8a2a", "#ffffff"], 18, 80, 2);
      this.addText(this.player.x, this.player.y - 34, "WAR CRY!", "#ffd23a", 12);
      this.sfx.rally();
      this.pushHud();
      return true;
    }
    return false;
  }

  private startLevel(n: number) {
    this.level = n;
    this.spawnQueue = buildLevel(n);
    this.spawnT = 1.2;
    this.levelClearing = false;
    this.banner = `LEVEL ${n}`;
    this.bannerSub = levelSubtitle(n);
    this.bannerT = 2.2;
    this.sfx.levelUp();
  }

  togglePause() {
    if (this.phase !== "playing") return;
    if (this.inventoryOpen) {
      this.inventoryOpen = false;
      this.sfx.uiClick();
      this.pushHud();
      return;
    }
    this.paused = !this.paused;
    this.sfx.uiClick();
  }

  toggleMute() {
    this.sfx.muted = !this.sfx.muted;
    try {
      localStorage.setItem("stronghold-crusader-muted", this.sfx.muted ? "1" : "0");
    } catch {
      /* ignore */
    }
  }

  // ── input ───────────────────────────────────────────────────

  private onVisibility = () => {
    if (document.hidden && this.phase === "playing") this.paused = true;
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    if (e.repeat) {
      this.keys.add(e.code);
      return;
    }
    this.keys.add(e.code);

    if (e.code === "Enter") {
      if (this.phase === "menu" || this.phase === "gameover") this.startGame();
      else if (this.inventoryOpen) this.closeInventory();
      else if (this.paused) this.togglePause();
    }
    if (e.code === "KeyI" || e.code === "KeyB") this.toggleInventory();
    if (e.code === "KeyC") this.returnToCastle();
    if (e.code === "KeyQ") this.useItem("potion");
    if (e.code === "KeyR") this.useItem("repair");
    if (e.code === "KeyE") this.useItem("banner");
    if (e.code === "Escape") {
      if (this.inventoryOpen) this.closeInventory();
      else this.togglePause();
    }
    if (e.code === "KeyP") this.togglePause();
    if (e.code === "KeyM") this.toggleMute();
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private readInput() {
    const k = this.keys;
    const kx = (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0);
    const ky = (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0) - (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0);
    this.input.keyX = kx;
    this.input.keyY = ky;
    this.input.keyAttack = k.has("Space") || k.has("KeyJ") || k.has("KeyK") || k.has("KeyZ");
  }

  // ── helpers ─────────────────────────────────────────────────

  private shake(dur: number, mag: number) {
    this.shakeT = dur;
    this.shakeDur = dur;
    this.shakeMag = mag;
  }

  private addText(x: number, y: number, text: string, color: string, size = 8) {
    this.texts.push({ x, y, life: 0.9, max: 0.9, text, color, size });
  }

  private burst(x: number, y: number, colors: string[], n: number, speed = 60, size = 3, grav = 0) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 20,
        life: 0.35 + Math.random() * 0.35,
        max: 0.7,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: size + Math.floor(Math.random() * 2),
        grav,
      });
    }
    if (this.particles.length > 260) this.particles.splice(0, this.particles.length - 260);
  }

  private nearestFortPoint(x: number, y: number) {
    const tx = clamp(x, FORT.x + 8, FORT.x + FORT.w - 8);
    const ty = clamp(y, FORT.y, FORT.y + FORT.h);
    return { x: tx, y: ty };
  }

  private spawnEnemy(type: EnemyType) {
    const gate = GATES[Math.floor(Math.random() * GATES.length)];
    const stats = enemyStats(type, this.level);
    const jitterX = type === "ogre" ? 0 : (Math.random() - 0.5) * 20;
    const jitterY = type === "ogre" ? 0 : (Math.random() - 0.5) * 20;
    let sx = gate.x + jitterX;
    let sy = gate.y + jitterY;
    if (Math.abs(gate.x - WW / 2) < 10) {
      sx = gate.x + (Math.random() - 0.5) * 44;
      sy = gate.y + (gate.y < WH / 2 ? 6 : -6);
    } else {
      sx = gate.x + (gate.x < WW / 2 ? 6 : -6);
      sy = gate.y + jitterY;
    }
    this.enemies.push({
      id: this.enemyId++,
      type,
      x: sx,
      y: sy,
      hp: stats.hp,
      maxHp: stats.hp,
      speed: stats.speed * (0.9 + Math.random() * 0.2),
      r: stats.r,
      scale: stats.scale,
      attackRange: stats.attackRange,
      attackDmg: stats.attackDmg,
      attackCd: 0.6 + Math.random() * 0.6,
      rangedCd: 1.5 + Math.random() * 1.4,
      atkT: 0,
      spawnT: 0.45,
      hitT: 0,
      walkT: Math.random() * 10,
      wobble: Math.random() * Math.PI * 2,
    });
    if (type === "ogre") {
      this.shake(0.3, 4);
      this.sfx.bossRoar();
    }
  }

  private damageEnemy(e: Enemy, dmg: number, fromAngle: number) {
    e.hp -= dmg;
    e.hitT = 0.1;
    const kb = e.type === "ogre" ? 3 : 9;
    e.x += Math.cos(fromAngle) * kb;
    e.y += Math.sin(fromAngle) * kb;
    this.sfx.hit();
    this.burst(e.x, e.y - 6, ["#ffffff", "#ffd23a"], 4, 70, 2);
    if (e.hp <= 0) this.killEnemy(e);
  }

  private killEnemy(e: Enemy) {
    this.kills++;
    this.combo++;
    this.comboT = 2.4;
    this.mult = Math.min(5, 1 + Math.floor(this.combo / 6));
    const stats = enemyStats(e.type, this.level);
    const pts = stats.score * this.mult;
    this.score += pts;
    const goldGain = stats.gold;
    this.gold += goldGain;
    this.coins.push({ x: e.x, y: e.y - 10, vy: -34, life: 0.65, max: 0.65 });
    this.addText(e.x, e.y - (e.type === "ogre" ? 46 : 26), `+${goldGain}G`, "#ffd23a", e.type === "ogre" ? 11 : 7);

    const colors =
      e.type === "goblin" ? ["#54b150", "#2e7a33", "#1e4a26"] :
      e.type === "skeleton" ? ["#e8e6d8", "#b3af9c", "#6b685a"] :
      e.type === "archer" ? ["#8e2222", "#4a202a", "#ff8a2a"] :
      e.type === "orc" ? ["#5f8a3b", "#3f5c26", "#f2ecd8"] :
      ["#7d5a8c", "#4e3358", "#ff4a3a"];
    this.burst(e.x, e.y - 6, colors, e.type === "ogre" ? 34 : 12, e.type === "ogre" ? 110 : 80, 3, 160);
    this.sfx.kill();

    if (e.type === "ogre") {
      this.shake(0.5, 6);
      this.whiteFlash = 0.25;
      this.addText(e.x, e.y - 62, "BOSS DOWN!", "#ffffff", 12);
    } else {
      this.shake(0.08, 1.5);
    }

    // heart drop
    if (Math.random() < 0.13 && this.hearts.length < 3) {
      this.hearts.push({ x: e.x, y: e.y, life: 12, t: 0 });
    }

    // occasional resource loot drop (guaranteed for ogre)
    if (e.type === "ogre" || Math.random() < 0.24) {
      const roll = Math.random();
      const kind: ResourceKind =
        e.type === "ogre" ? "iron" : roll < 0.45 ? "wood" : roll < 0.8 ? "stone" : "iron";
      this.resources.push({
        id: this.nodeId++,
        kind,
        x: clamp(e.x + (Math.random() - 0.5) * 14, WALL + 16, WW - WALL - 16),
        y: clamp(e.y + (Math.random() - 0.5) * 10, WALL + 16, WH - WALL - 16),
        amount: e.type === "ogre" ? 3 : 1,
        bobT: Math.random() * 6,
        collected: false,
        respawnT: -1, // one-shot enemy drop
      });
    }

    this.enemies = this.enemies.filter((x) => x.id !== e.id);
  }

  private damageFort(dmg: number) {
    this.fortHp -= dmg;
    this.fortFlash = 0.25;
    this.shake(0.18, 3);
    this.sfx.fortHit();
    this.addText(FORT_CENTER.x + (Math.random() - 0.5) * 40, FORT.y - 10, `-${dmg}`, "#ff5a4a", 8);
    this.burst(FORT_CENTER.x + (Math.random() - 0.5) * 80, FORT.y + 6, ["#7d7d95", "#54546e"], 6, 50, 2, 120);
    if (this.fortHp <= 0) {
      this.fortHp = 0;
      this.gameOver("fort");
    }
  }

  private damagePlayerAt(dmg: number, fromX: number, fromY: number) {
    if (this.player.invulnT > 0) return;
    const finalDmg = Math.max(1, Math.round(dmg * this.dmgReduction()));
    const p = this.player;
    p.hp -= finalDmg;
    p.invulnT = 0.9;
    p.hurtT = 0.12;
    this.redFlash = 0.35;
    this.shake(0.22, 4);
    this.sfx.hurt();
    const ang = Math.atan2(p.y - fromY, p.x - fromX);
    p.kx += Math.cos(ang) * 140;
    p.ky += Math.sin(ang) * 140;
    this.burst(p.x, p.y - 10, ["#d23c3c", "#8e2222"], 8, 90, 2, 140);
    if (p.hp <= 0) {
      p.hp = 0;
      this.gameOver("player");
    }
  }

  private damagePlayer(dmg: number, from: Enemy) {
    this.damagePlayerAt(dmg, from.x, from.y);
  }

  private damageAllyAt(a: Ally, dmg: number, fromX: number, fromY: number) {
    if (a.invulnT > 0 || a.respawnT > 0) return;
    const finalDmg = Math.max(1, Math.round(dmg * this.dmgReduction()));
    a.hp -= finalDmg;
    a.invulnT = 0.55;
    a.hurtT = 0.12;
    const ang = Math.atan2(a.y - fromY, a.x - fromX);
    a.kx += Math.cos(ang) * 85;
    a.ky += Math.sin(ang) * 85;
    this.burst(a.x, a.y - 10, ["#3b82d6", "#9fd3ff"], 5, 70, 2, 120);
    if (a.hp <= 0) {
      a.hp = 0;
      a.respawnT = 6;
      this.addText(a.x, a.y - 22, "RALLYING", "#9fd3ff", 7);
    }
  }

  private damageAlly(a: Ally, dmg: number, from: Enemy) {
    this.damageAllyAt(a, dmg, from.x, from.y);
  }

  private gameOver(reason: "fort" | "player") {
    if (this.phase !== "playing") return;
    this.phase = "gameover";
    this.inventoryOpen = false;
    this.gameOverReason = reason === "fort" ? "THE KEEP HAS FALLEN" : "YOU WERE SLAIN";
    this.best = Math.max(this.best, this.score);
    try {
      localStorage.setItem("stronghold-crusader-best", String(this.best));
    } catch {
      /* ignore */
    }
    this.sfx.gameOver();
    this.banner = null;
    this.whiteFlash = 0;
  }

  // ── update ─────────────────────────────────────────────────

  private update(dt: number) {
    this.ambientT += dt;
    if (this.bannerT > 0) {
      this.bannerT -= dt;
      if (this.bannerT <= 0) {
        this.banner = null;
        this.bannerSub = null;
      }
    }
    if (this.fortFlash > 0) this.fortFlash -= dt;
    if (this.redFlash > 0) this.redFlash -= dt;
    if (this.whiteFlash > 0) this.whiteFlash -= dt;
    if (this.shakeT > 0) this.shakeT -= dt;

    // decay particles/texts in every phase
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.grav * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const t of this.texts) {
      t.life -= dt;
      t.y -= 26 * dt;
    }
    this.texts = this.texts.filter((t) => t.life > 0);
    for (const c of this.coins) {
      c.life -= dt;
      c.y += c.vy * dt;
      c.vy += 45 * dt;
    }
    this.coins = this.coins.filter((c) => c.life > 0);

    if (this.phase !== "playing") return;

    if (this.bannerActiveT > 0) this.bannerActiveT = Math.max(0, this.bannerActiveT - dt);

    // combo timer
    if (this.comboT > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) {
        this.combo = 0;
        this.mult = 1;
      }
    }

    this.readInput();
    this.updatePlayer(dt);
    this.updateAllies(dt);
    this.updateArchers(dt);
    this.updateArrows(dt);
    this.updateEnemies(dt);
    this.updateHearts(dt);
    this.updateResourcesAndChests(dt);

    // passive castle regen from level 3+
    if (this.castleLevel >= 3 && this.fortHp > 0 && this.fortHp < this.fortMax) {
      this.castleRegenT += dt;
      if (this.castleRegenT >= 2.0) {
        this.castleRegenT = 0;
        this.fortHp = Math.min(this.fortMax, this.fortHp + (this.castleLevel - 2));
      }
    }

    // smooth camera follow
    const targetCamX = clamp(this.player.x - W / 2, 0, WW - W);
    const targetCamY = clamp(this.player.y - H / 2, 0, WH - H);
    this.camX += (targetCamX - this.camX) * Math.min(1, 8.5 * dt);
    this.camY += (targetCamY - this.camY) * Math.min(1, 8.5 * dt);

    // smoke when fort is hurt
    if (this.fortHp > 0 && this.fortHp < this.fortMax * 0.45) {
      this.smokeT -= dt;
      if (this.smokeT <= 0) {
        this.smokeT = 0.4;
        this.particles.push({
          x: FORT.x + 20 + Math.random() * (FORT.w - 40),
          y: FORT.y + 4,
          vx: (Math.random() - 0.5) * 6,
          vy: -16 - Math.random() * 10,
          life: 1.1,
          max: 1.1,
          color: "#3a3444",
          size: 5,
          grav: -4,
        });
      }
    }

    // spawn
    if (this.spawnQueue.length > 0) {
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        const type = this.spawnQueue.shift()!;
        this.spawnEnemy(type);
        this.spawnT = spawnInterval(this.level);
      }
    }

    // level clear (exclude roaming frontier guards)
    if (this.phase !== "playing") return;
    const waveEnemiesLeft = this.enemies.filter((e) => !e.isFrontier).length;
    if (!this.levelClearing && this.spawnQueue.length === 0 && waveEnemiesLeft === 0) {
      this.levelClearing = true;
      this.levelClearT = 2.6;
      const bonus = 20 * this.level;
      const goldBonus = 30 + this.level * 15;
      this.score += bonus;
      this.gold += goldBonus;
      this.fortHp = Math.min(this.fortMax, this.fortHp + 12);
      for (const a of this.allies) {
        a.respawnT = 0;
        a.hp = a.maxHp;
      }
      // regrow harvested world resource nodes between waves
      for (const r of this.resources) {
        if (r.collected && r.respawnT >= 0) {
          r.collected = false;
          r.respawnT = 0;
        }
      }
      this.banner = "LEVEL CLEAR";
      this.bannerSub = `+${goldBonus}G  ·  KEEP +12  ·  EXPLORE!`;
      this.bannerT = 2.2;
      this.sfx.levelUp();
    }
    if (this.levelClearing) {
      this.levelClearT -= dt;
      if (this.levelClearT <= 0) {
        this.levelClearing = false;
        this.startLevel(this.level + 1);
      }
    }
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    let mx = this.input.keyX + this.input.touchX;
    let my = this.input.keyY + this.input.touchY;
    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }

    if (len > 0.08) p.facing = Math.atan2(my, mx);

    const buffSpeed = this.bannerActiveT > 0 ? 1.35 : 1;
    const buffCd = this.bannerActiveT > 0 ? 0.65 : 1;
    const speed = PLAYER.SPEED * buffSpeed * (p.swingT > 0 ? 0.55 : 1);
    p.kx *= Math.max(0, 1 - 9 * dt);
    p.ky *= Math.max(0, 1 - 9 * dt);
    p.x += (mx * speed + p.kx) * dt;
    p.y += (my * speed + p.ky) * dt;

    // bounds (open world)
    p.x = clamp(p.x, WALL + 8, WW - WALL - 8);
    p.y = clamp(p.y, WALL + 10, WH - WALL - 2);

    // fort collision (circle vs rect)
    const nx = clamp(p.x, FORT.x, FORT.x + FORT.w);
    const ny = clamp(p.y, FORT.y, FORT.y + FORT.h);
    const d = dist(p.x, p.y, nx, ny);
    if (d < PLAYER.R) {
      const ang = Math.atan2(p.y - ny, p.x - nx);
      const push = PLAYER.R - d;
      p.x += Math.cos(ang) * push;
      p.y += Math.sin(ang) * push;
    }

    // auto-deposit carried resources when returning to the castle courtyard
    if (this.carriedWood + this.carriedStone + this.carriedIron > 0) {
      if (dist(p.x, p.y, DEPOSIT_SPOT.x, DEPOSIT_SPOT.y) <= DEPOSIT_SPOT.r || d < 30) {
        this.depositCarried();
      }
    }

    if (len > 0.08) p.walkT += dt * (0.7 + len * 0.5);

    // swing
    if (p.swingCd > 0) p.swingCd -= dt;
    if (p.swingT > 0) {
      p.swingT -= dt;
      const elapsed = PLAYER.SWING_DUR - p.swingT;
      // small lunge toward facing
      p.x += Math.cos(p.facing) * 26 * dt;
      p.y += Math.sin(p.facing) * 26 * dt;
      if (!p.swingHit && elapsed >= PLAYER.HIT_AT) {
        p.swingHit = true;
        this.doSwingHit();
      }
    }
    if (p.invulnT > 0) p.invulnT -= dt;
    if (p.hurtT > 0) p.hurtT -= dt;

    const attackHeld = this.input.keyAttack || this.input.touchAttack;
    if (attackHeld && p.swingCd <= 0 && this.phase === "playing" && !this.paused && !this.inventoryOpen) {
      p.swingT = PLAYER.SWING_DUR;
      p.swingCd = PLAYER.SWING_CD * buffCd;
      p.swingHit = false;
      p.swingAlt = !p.swingAlt;
      this.sfx.swing();
    }
  }

  private doSwingHit() {
    const p = this.player;
    const range = this.playerRange();
    const dmg = this.playerDmg();
    for (const e of [...this.enemies]) {
      if (e.spawnT > 0.3) continue;
      const d = dist(p.x, p.y, e.x, e.y);
      if (d < range + e.r) {
        const ang = Math.atan2(e.y - p.y, e.x - p.x);
        if (Math.abs(angDiff(ang, p.facing)) < PLAYER.ARC) {
          this.damageEnemy(e, dmg, p.facing);
        }
      }
    }
    for (const c of this.chests) {
      if (!c.opened && dist(p.x, p.y, c.x, c.y) < range + 14) {
        this.openChest(c);
      }
    }
  }

  private updateAllies(dt: number) {
    const buffSpeed = this.bannerActiveT > 0 ? 1.35 : 1;
    const buffCd = this.bannerActiveT > 0 ? 0.65 : 1;
    const range = PLAYER.RANGE * 0.85 + (this.bladeLvl - 1) * 3;
    const dmg = Math.max(1, this.playerDmg() - 0.5);

    for (const a of this.allies) {
      if (a.respawnT > 0) {
        a.respawnT -= dt;
        if (a.respawnT <= 0) {
          a.respawnT = 0;
          a.hp = a.maxHp;
          a.x = FORT_CENTER.x;
          a.y = FORT.y - 12;
          a.invulnT = 0.8;
          this.burst(a.x, a.y - 8, ["#3b82d6", "#9fd3ff"], 8, 45, 2);
          this.addText(a.x, a.y - 24, "BACK!", "#9fd3ff", 7);
        }
        continue;
      }

      if (a.invulnT > 0) a.invulnT -= dt;
      if (a.hurtT > 0) a.hurtT -= dt;
      if (a.swingCd > 0) a.swingCd -= dt;

      // find closest active enemy defending the keep area
      let target: Enemy | null = null;
      let bestD = 220;
      for (const e of this.enemies) {
        if (e.spawnT > 0.25) continue;
        if (e.isFrontier && dist(e.x, e.y, FORT_CENTER.x, FORT_CENTER.y) > 220) continue;
        const d = dist(a.x, a.y, e.x, e.y);
        if (d < bestD) {
          bestD = d;
          target = e;
        }
      }

      const home = this.allyHome(a.slot);
      let mx = 0;
      let my = 0;
      if (target) {
        const d = dist(a.x, a.y, target.x, target.y);
        const ang = Math.atan2(target.y - a.y, target.x - a.x);
        a.facing = ang;
        if (d > target.r + 18) {
          mx = Math.cos(ang);
          my = Math.sin(ang);
        } else if (a.swingCd <= 0) {
          a.swingT = PLAYER.SWING_DUR;
          a.swingCd = 0.62 * buffCd;
          a.swingHit = false;
          a.swingAlt = !a.swingAlt;
          this.sfx.swing();
        }
      } else {
        const dHome = dist(a.x, a.y, home.x, home.y);
        if (dHome > 6) {
          const ang = Math.atan2(home.y - a.y, home.x - a.x);
          a.facing = ang;
          mx = Math.cos(ang);
          my = Math.sin(ang);
        }
      }

      const sp = 68 * buffSpeed * (a.swingT > 0 ? 0.5 : 1);
      a.kx *= Math.max(0, 1 - 9 * dt);
      a.ky *= Math.max(0, 1 - 9 * dt);
      a.x += (mx * sp + a.kx) * dt;
      a.y += (my * sp + a.ky) * dt;

      if (Math.hypot(mx, my) > 0.1) a.walkT += dt * 1.1;

      if (a.swingT > 0) {
        a.swingT -= dt;
        const elapsed = PLAYER.SWING_DUR - a.swingT;
        if (!a.swingHit && elapsed >= PLAYER.HIT_AT) {
          a.swingHit = true;
          for (const e of [...this.enemies]) {
            if (e.spawnT > 0.3) continue;
            const d = dist(a.x, a.y, e.x, e.y);
            if (d < range + e.r) {
              const ang = Math.atan2(e.y - a.y, e.x - a.x);
              if (Math.abs(angDiff(ang, a.facing)) < 1.25) {
                this.damageEnemy(e, dmg, a.facing);
              }
            }
          }
        }
      }

      // keep away from fort & walls
      a.x = clamp(a.x, WALL + 8, WW - WALL - 8);
      a.y = clamp(a.y, WALL + 10, WH - WALL - 2);
      const nx = clamp(a.x, FORT.x, FORT.x + FORT.w);
      const ny = clamp(a.y, FORT.y, FORT.y + FORT.h);
      const dFort = dist(a.x, a.y, nx, ny);
      if (dFort < PLAYER.R) {
        const ang = Math.atan2(a.y - ny, a.x - nx);
        a.x += Math.cos(ang) * (PLAYER.R - dFort);
        a.y += Math.sin(ang) * (PLAYER.R - dFort);
      }
    }

    // soft ally separation
    for (let i = 0; i < this.allies.length; i++) {
      for (let j = i + 1; j < this.allies.length; j++) {
        const a = this.allies[i];
        const b = this.allies[j];
        if (a.respawnT > 0 || b.respawnT > 0) continue;
        const d = dist(a.x, a.y, b.x, b.y);
        if (d > 0 && d < 18) {
          const ang = Math.atan2(b.y - a.y, b.x - a.x);
          const push = (18 - d) * 0.25;
          a.x -= Math.cos(ang) * push;
          a.y -= Math.sin(ang) * push;
          b.x += Math.cos(ang) * push;
          b.y += Math.sin(ang) * push;
        }
      }
    }
  }

  private updateArchers(dt: number) {
    const buffCd = this.bannerActiveT > 0 ? 0.65 : 1;
    const dmg = 1 + Math.floor(this.bladeLvl / 2) + Math.floor((this.castleLevel - 1) / 2);
    const cdBase = Math.max(0.75, 1.35 - (this.castleLevel - 1) * 0.11);
    for (const ar of this.archers) {
      if (ar.shootT > 0) ar.shootT -= dt;
      if (ar.cd > 0) ar.cd -= dt;
      if (ar.cd > 0) continue;

      let target: Enemy | null = null;
      let bestD = 270 + (this.castleLevel - 1) * 14;
      for (const e of this.enemies) {
        if (e.spawnT > 0.2) continue;
        const d = dist(ar.x, ar.y, e.x, e.y);
        if (d < bestD) {
          bestD = d;
          target = e;
        }
      }
      if (target) {
        const ang = Math.atan2(target.y - ar.y, target.x - ar.x);
        const speed = 215;
        this.arrows.push({
          x: ar.x,
          y: ar.y - 6,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          dmg,
          life: 1.5,
          fromEnemy: false,
        });
        ar.cd = cdBase * buffCd;
        ar.shootT = 0.22;
        this.sfx.arrow();
      }
    }
  }

  private updateArrows(dt: number) {
    const p = this.player;
    for (const arrow of this.arrows) {
      arrow.life -= dt;
      arrow.x += arrow.vx * dt;
      arrow.y += arrow.vy * dt;
      if (arrow.x < 0 || arrow.x > WW || arrow.y < 0 || arrow.y > WH) {
        arrow.life = 0;
        continue;
      }

      if (arrow.fromEnemy) {
        // hit player
        if (dist(arrow.x, arrow.y, p.x, p.y - 8) < PLAYER.R + 4) {
          this.damagePlayerAt(arrow.dmg, arrow.x - arrow.vx * 0.05, arrow.y - arrow.vy * 0.05);
          this.burst(arrow.x, arrow.y, ["#ff5a4a", "#ff8a2a"], 4, 55, 2);
          arrow.life = 0;
          continue;
        }
        // hit living ally
        let hitAlly = false;
        for (const a of this.allies) {
          if (a.respawnT > 0) continue;
          if (dist(arrow.x, arrow.y, a.x, a.y - 8) < PLAYER.R + 3) {
            this.damageAllyAt(a, arrow.dmg, arrow.x - arrow.vx * 0.05, arrow.y - arrow.vy * 0.05);
            this.burst(arrow.x, arrow.y, ["#ff5a4a", "#9fd3ff"], 4, 50, 2);
            arrow.life = 0;
            hitAlly = true;
            break;
          }
        }
        if (hitAlly) continue;
        // hit keep wall
        if (arrow.x >= FORT.x && arrow.x <= FORT.x + FORT.w && arrow.y >= FORT.y && arrow.y <= FORT.y + FORT.h) {
          this.damageFort(arrow.dmg);
          this.burst(arrow.x, arrow.y, ["#ff8a2a", "#7d7d95"], 4, 45, 2);
          arrow.life = 0;
        }
      } else {
        for (const e of [...this.enemies]) {
          if (e.spawnT > 0.25) continue;
          if (dist(arrow.x, arrow.y, e.x, e.y - 6) < e.r + 5) {
            const ang = Math.atan2(arrow.vy, arrow.vx);
            this.damageEnemy(e, arrow.dmg, ang);
            arrow.life = 0;
            break;
          }
        }
      }
    }
    this.arrows = this.arrows.filter((a) => a.life > 0);
  }

  private updateEnemies(dt: number) {
    const p = this.player;
    for (const e of [...this.enemies]) {
      if (e.spawnT > 0) e.spawnT -= dt;
      if (e.hitT > 0) e.hitT -= dt;
      if (e.atkT > 0) e.atkT -= dt;
      if (e.attackCd > 0) e.attackCd -= dt;
      if (e.rangedCd > 0) e.rangedCd -= dt;
      e.walkT += dt;
      e.wobble += dt;

      if (e.spawnT > 0) continue; // fading in — no actions

      // frontier guards patrol their outer biome & only engage nearby players
      if (e.isFrontier) {
        const gx = e.guardX ?? e.x;
        const gy = e.guardY ?? e.y;
        const dp = dist(e.x, e.y, p.x, p.y);
        const dg = dist(e.x, e.y, gx, gy);
        if (dp < 145 && dg < 220) {
          if (e.type === "archer") {
            if (dp <= e.attackRange) {
              if (e.attackCd <= 0) {
                const ang = Math.atan2(p.y - e.y, p.x - e.x);
                this.arrows.push({
                  x: e.x,
                  y: e.y - 8,
                  vx: Math.cos(ang) * 130,
                  vy: Math.sin(ang) * 130,
                  dmg: e.attackDmg,
                  life: 1.9,
                  fromEnemy: true,
                });
                e.attackCd = enemyStats(e.type, this.level).attackCd;
                e.atkT = 0.25;
                this.sfx.arrow();
              }
            } else {
              const ang = Math.atan2(p.y - e.y, p.x - e.x);
              e.x += Math.cos(ang) * e.speed * dt;
              e.y += Math.sin(ang) * e.speed * dt;
            }
          } else {
            const range = e.attackRange + e.r + PLAYER.R;
            if (this.level >= 2 && dp > range && e.rangedCd <= 0 && (e.type === "skeleton" || e.type === "orc") && dp > 55 && dp < 150) {
              const ang = Math.atan2(p.y - e.y, p.x - e.x);
              this.arrows.push({
                x: e.x,
                y: e.y - 8,
                vx: Math.cos(ang) * 130,
                vy: Math.sin(ang) * 130,
                dmg: Math.max(5, Math.round(e.attackDmg * 0.65)),
                life: 1.8,
                fromEnemy: true,
              });
              e.rangedCd = 2.9;
              e.atkT = 0.22;
              this.sfx.arrow();
            }
            if (dp <= range) {
              if (e.attackCd <= 0) {
                e.attackCd = enemyStats(e.type, this.level).attackCd;
                e.atkT = 0.3;
                this.damagePlayer(e.attackDmg, e);
              }
            } else {
              const ang = Math.atan2(p.y - e.y, p.x - e.x);
              e.x += Math.cos(ang) * e.speed * dt;
              e.y += Math.sin(ang) * e.speed * dt;
            }
          }
        } else if (dg > 10) {
          const ang = Math.atan2(gy - e.y, gx - e.x);
          e.x += Math.cos(ang) * e.speed * 0.75 * dt;
          e.y += Math.sin(ang) * e.speed * 0.75 * dt;
        }
        continue;
      }

      // ranged enemy archer behavior
      if (e.type === "archer") {
        let tx = this.nearestFortPoint(e.x, e.y).x;
        let ty = this.nearestFortPoint(e.x, e.y).y;
        let bestD = dist(e.x, e.y, tx, ty);

        const dp = dist(e.x, e.y, p.x, p.y);
        if (dp < 155 && dp < bestD + 25) {
          tx = p.x;
          ty = p.y;
          bestD = dp;
        }
        for (const a of this.allies) {
          if (a.respawnT > 0) continue;
          const da = dist(e.x, e.y, a.x, a.y);
          if (da < 145 && da < bestD) {
            tx = a.x;
            ty = a.y;
            bestD = da;
          }
        }

        if (bestD <= e.attackRange) {
          if (e.attackCd <= 0) {
            const ang = Math.atan2(ty - e.y, tx - e.x);
            const speed = 135;
            const spread = this.level >= 4 ? [-0.14, 0.14] : [0];
            for (const off of spread) {
              this.arrows.push({
                x: e.x,
                y: e.y - 8,
                vx: Math.cos(ang + off) * speed,
                vy: Math.sin(ang + off) * speed,
                dmg: e.attackDmg,
                life: 2.0,
                fromEnemy: true,
              });
            }
            e.attackCd = enemyStats(e.type, this.level).attackCd;
            e.atkT = 0.25;
            this.sfx.arrow();
          }
        } else {
          const ang = Math.atan2(ty - e.y, tx - e.x);
          const wob = Math.sin(e.wobble * 3.0) * 0.3;
          e.x += Math.cos(ang + wob * 0.4) * e.speed * dt;
          e.y += Math.sin(ang + wob * 0.4) * e.speed * dt;
        }
        continue;
      }

      // target selection (skeletons chase player; any foe engages very close ally)
      let targetKind: "fort" | "player" | "ally" = "fort";
      let targetAlly: Ally | null = null;
      if (e.type === "skeleton" && dist(e.x, e.y, p.x, p.y) < 130) targetKind = "player";

      let closestAllyD = 42;
      for (const a of this.allies) {
        if (a.respawnT > 0) continue;
        const da = dist(e.x, e.y, a.x, a.y);
        if (da < closestAllyD) {
          closestAllyD = da;
          targetAlly = a;
          targetKind = "ally";
        }
      }

      const tx =
        targetKind === "ally" && targetAlly
          ? targetAlly.x
          : targetKind === "player"
          ? p.x
          : this.nearestFortPoint(e.x, e.y).x;
      const ty =
        targetKind === "ally" && targetAlly
          ? targetAlly.y
          : targetKind === "player"
          ? p.y
          : this.nearestFortPoint(e.x, e.y).y;
      const d = dist(e.x, e.y, tx, ty);
      const range = e.attackRange + e.r + (targetKind === "fort" ? 0 : PLAYER.R);

      // melee enemies also throw/shoot arrows while advancing at range (level 2+)
      if (this.level >= 2 && d > range && e.rangedCd <= 0) {
        if (e.type === "skeleton" && d > 58 && d < 165) {
          const ang = Math.atan2(ty - e.y, tx - e.x);
          this.arrows.push({
            x: e.x,
            y: e.y - 8,
            vx: Math.cos(ang) * 125,
            vy: Math.sin(ang) * 125,
            dmg: Math.max(5, Math.round(e.attackDmg * 0.6)),
            life: 1.8,
            fromEnemy: true,
          });
          e.rangedCd = 2.6 + Math.random() * 0.9;
          e.atkT = 0.22;
          this.sfx.arrow();
        } else if (e.type === "orc" && d > 55 && d < 155) {
          const ang = Math.atan2(ty - e.y, tx - e.x);
          this.arrows.push({
            x: e.x,
            y: e.y - 8,
            vx: Math.cos(ang) * 140,
            vy: Math.sin(ang) * 140,
            dmg: Math.max(7, Math.round(e.attackDmg * 0.7)),
            life: 1.9,
            fromEnemy: true,
          });
          e.rangedCd = 3.0 + Math.random() * 0.9;
          e.atkT = 0.24;
          this.sfx.arrow();
        } else if (e.type === "ogre" && d > 48 && d < 190) {
          const ang = Math.atan2(ty - e.y, tx - e.x);
          for (const off of [-0.22, 0, 0.22]) {
            this.arrows.push({
              x: e.x,
              y: e.y - 12,
              vx: Math.cos(ang + off) * 130,
              vy: Math.sin(ang + off) * 130,
              dmg: Math.max(10, Math.round(e.attackDmg * 0.5)),
              life: 2.1,
              fromEnemy: true,
            });
          }
          e.rangedCd = 2.7 + Math.random() * 0.6;
          e.atkT = 0.28;
          this.sfx.arrow();
        }
      }

      if (d <= range) {
        // attack
        if (e.attackCd <= 0) {
          e.attackCd = enemyStats(e.type, this.level).attackCd;
          e.atkT = 0.3;
          if (targetKind === "ally" && targetAlly) this.damageAlly(targetAlly, e.attackDmg, e);
          else if (targetKind === "player") this.damagePlayer(e.attackDmg, e);
          else this.damageFort(e.attackDmg);
        }
      } else {
        // move toward target with wobble
        const ang = Math.atan2(ty - e.y, tx - e.x);
        const wob = Math.sin(e.wobble * 3.5) * 0.4;
        const sp = e.speed;
        e.x += Math.cos(ang + wob * 0.5) * sp * dt;
        e.y += Math.sin(ang + wob * 0.5) * sp * dt;
      }
    }

    // separation
    for (let i = 0; i < this.enemies.length; i++) {
      for (let j = i + 1; j < this.enemies.length; j++) {
        const a = this.enemies[i];
        const b = this.enemies[j];
        const d = dist(a.x, a.y, b.x, b.y);
        const min = a.r + b.r;
        if (d > 0 && d < min) {
          const push = ((min - d) / d) * 0.5;
          const ang = Math.atan2(b.y - a.y, b.x - a.x);
          a.x -= Math.cos(ang) * push * 2;
          a.y -= Math.sin(ang) * push * 2;
          b.x += Math.cos(ang) * push * 2;
          b.y += Math.sin(ang) * push * 2;
        }
      }
    }

    // keep enemies inside world
    for (const e of this.enemies) {
      e.x = clamp(e.x, WALL + 4, WW - WALL - 4);
      e.y = clamp(e.y, WALL + 4, WH - WALL - 4);
    }
  }

  private openChest(c: Chest) {
    if (c.opened) return;
    c.opened = true;
    this.gold += c.gold;
    this.carriedWood += c.wood;
    this.carriedStone += c.stone;
    this.carriedIron += c.iron;
    if (c.hasPotion) this.potions++;
    this.sfx.chest();
    this.burst(c.x, c.y - 6, ["#ffd23a", "#ff8a2a", "#9fd3ff", "#6ee07a"], 16, 75, 2);
    const parts: string[] = [`+${c.gold}G`];
    if (c.wood > 0) parts.push(`+${c.wood}W`);
    if (c.stone > 0) parts.push(`+${c.stone}S`);
    if (c.iron > 0) parts.push(`+${c.iron}I`);
    if (c.hasPotion) parts.push("+POT");
    this.addText(c.x, c.y - 20, parts.join(" "), "#ffd23a", 7);
    this.pushHud();
  }

  private updateResourcesAndChests(dt: number) {
    const p = this.player;
    for (const r of this.resources) {
      r.bobT += dt;
      if (r.collected) {
        if (r.respawnT >= 0) {
          r.respawnT -= dt;
          if (r.respawnT <= 0) r.collected = false;
        }
        continue;
      }
      if (dist(p.x, p.y, r.x, r.y) < 18) {
        r.collected = true;
        if (r.respawnT >= 0) r.respawnT = 32;
        if (r.kind === "wood") this.carriedWood += r.amount;
        else if (r.kind === "stone") this.carriedStone += r.amount;
        else this.carriedIron += r.amount;
        const label = r.kind === "wood" ? `+${r.amount} WOOD` : r.kind === "stone" ? `+${r.amount} STONE` : `+${r.amount} IRON`;
        const col = r.kind === "wood" ? "#d9a066" : r.kind === "stone" ? "#c9cddb" : "#9fd3ff";
        this.sfx.pickup();
        this.burst(r.x, r.y - 4, [col, "#ffffff"], 7, 45, 2);
        this.addText(r.x, r.y - 16, label, col, 7);
        this.pushHud();
      }
    }
    this.resources = this.resources.filter((r) => !(r.collected && r.respawnT < 0));

    for (const c of this.chests) {
      c.bobT += dt;
      if (!c.opened && dist(p.x, p.y, c.x, c.y) < 20) {
        this.openChest(c);
      }
    }
  }

  private updateHearts(dt: number) {
    const p = this.player;
    const maxHp = this.playerMaxHp();
    for (const h of this.hearts) {
      h.t += dt;
      h.life -= dt;
      if (dist(h.x, h.y, p.x, p.y) < 16) {
        p.hp = Math.min(maxHp, p.hp + 20);
        this.sfx.heart();
        this.addText(p.x, p.y - 24, "+20 HP", "#6ee07a", 8);
        h.life = 0;
      }
    }
    this.hearts = this.hearts.filter((h) => h.life > 0);
  }

  // ── render ─────────────────────────────────────────────────

  private loop = (t: number) => {
    if (this.destroyed) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.033, Math.max(0.001, (t - this.last) / 1000));
    this.last = t;
    if (!this.paused && !this.inventoryOpen) this.update(dt);
    this.render();
    this.pushHud();
  };

  private pushHud() {
    const h: HudState = {
      phase: this.phase,
      paused: this.paused,
      inventoryOpen: this.inventoryOpen,
      score: this.score,
      best: this.best,
      gold: this.gold,
      mult: this.mult,
      level: this.level,
      remaining: this.spawnQueue.length + this.enemies.filter((e) => !e.isFrontier).length,
      fortHp: this.fortHp,
      fortMax: this.fortMax,
      castleLevel: this.castleLevel,
      carriedWood: this.carriedWood,
      carriedStone: this.carriedStone,
      carriedIron: this.carriedIron,
      vaultWood: this.vaultWood,
      vaultStone: this.vaultStone,
      vaultIron: this.vaultIron,
      zoneName: this.currentZoneName(),
      playerHp: this.player.hp,
      playerMax: this.playerMaxHp(),
      army: this.soldiers,
      maxArmy: MAX_SOLDIERS,
      archers: this.archerCount,
      blade: this.bladeLvl,
      armor: this.armorLvl,
      potions: this.potions,
      repairs: this.repairs,
      banners: this.banners,
      bannerActiveT: Math.ceil(this.bannerActiveT),
      canAffordAny: this.canAffordAnyUpgrade(),
      muted: this.sfx.muted,
      banner: this.banner,
      bannerSub: this.bannerSub,
      gameOverReason: this.gameOverReason,
    };
    const key = JSON.stringify(h);
    if (key !== this.lastHudKey) {
      this.lastHudKey = key;
      this.onHud(h);
    }
  }

  private render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (this.shakeT > 0) {
      const m = this.shakeMag * (this.shakeT / this.shakeDur);
      ctx.translate((Math.random() * 2 - 1) * m, (Math.random() * 2 - 1) * m);
    }

    // world camera pass
    ctx.save();
    ctx.translate(Math.round(-this.camX), Math.round(-this.camY));

    ctx.drawImage(this.ground, 0, 0);
    this.drawDepositZone(ctx);
    this.drawTorches(ctx);
    this.drawFort(ctx);
    this.drawArchers(ctx);
    this.drawResources(ctx);
    this.drawChests(ctx);

    // hearts
    for (const h of this.hearts) {
      const bob = Math.sin(h.t * 4) * 2;
      if (h.life < 3 && Math.floor(h.life * 6) % 2 === 0) continue;
      const sprite = this.sprites.heart;
      const w = sprite.width * 2;
      const hh = sprite.height * 2;
      ctx.drawImage(sprite, h.x - w / 2, h.y - 10 + bob - hh / 2, w, hh);
    }

    // entities by y-sort
    const p = this.player;
    const ents: { y: number; draw: () => void }[] = [];
    for (const e of this.enemies) ents.push({ y: e.y, draw: () => this.drawEnemy(ctx, e) });
    for (const a of this.allies) {
      if (a.respawnT > 0) continue;
      ents.push({
        y: a.y,
        draw: () => this.drawAlly(ctx, a),
      });
    }
    if (this.phase !== "menu") {
      ents.push({
        y: p.y,
        draw: () => this.drawKnight(ctx, p, p.swingT > 0 ? 1 - p.swingT / PLAYER.SWING_DUR : 0, true),
      });
    }
    ents.sort((a, b) => a.y - b.y);
    for (const ent of ents) ent.draw();

    // arrows
    for (const ar of this.arrows) {
      const ang = Math.atan2(ar.vy, ar.vx);
      ctx.save();
      ctx.translate(ar.x, ar.y);
      ctx.rotate(ang);
      ctx.fillStyle = PAL.outline;
      ctx.fillRect(-7, -2, 14, 4);
      if (ar.fromEnemy) {
        ctx.fillStyle = "#8e2222";
        ctx.fillRect(-6, -1, 10, 2);
        ctx.fillStyle = "#ff8a2a";
        ctx.fillRect(3, -1, 4, 2);
      } else {
        ctx.fillStyle = "#c89b54";
        ctx.fillRect(-6, -1, 10, 2);
        ctx.fillStyle = "#eef2fb";
        ctx.fillRect(4, -1, 3, 2);
      }
      ctx.restore();
    }

    // coin pops
    for (const c of this.coins) {
      ctx.globalAlpha = clamp(c.life / c.max, 0, 1);
      const sp = this.sprites.coin;
      ctx.drawImage(sp, c.x - sp.width, c.y - sp.height, sp.width * 2, sp.height * 2);
    }
    ctx.globalAlpha = 1;

    // particles
    for (const pt of this.particles) {
      const a = clamp(pt.life / pt.max, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // float texts
    for (const t of this.texts) {
      const a = clamp(t.life / t.max, 0, 1);
      ctx.globalAlpha = a;
      ctx.font = `${t.size}px "Press Start 2P", monospace`;
      ctx.textAlign = "center";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#151021";
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore(); // end world camera pass

    // hurt vignette
    if (this.redFlash > 0) {
      const alpha = clamp(this.redFlash / 0.35, 0, 1) * 0.4;
      const grad = ctx.createRadialGradient(W / 2, H / 2, H / 3, W / 2, H / 2, H / 1.2);
      grad.addColorStop(0, "rgba(210,40,40,0)");
      grad.addColorStop(1, `rgba(210,40,40,${alpha})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }

    // white flash
    if (this.whiteFlash > 0) {
      ctx.fillStyle = `rgba(255,240,220,${clamp(this.whiteFlash / 0.35, 0, 1) * 0.7})`;
      ctx.fillRect(0, 0, W, H);
    }

    // screen-space minimap
    if (this.phase === "playing") {
      this.drawMinimap(ctx);
    }

    ctx.restore();
  }

  private drawDepositZone(ctx: CanvasRenderingContext2D) {
    const carrying = this.carriedWood + this.carriedStone + this.carriedIron > 0;
    const pulse = 0.5 + 0.5 * Math.sin(this.ambientT * 6);
    ctx.save();
    ctx.fillStyle = carrying
      ? `rgba(255,210,58,${0.18 + pulse * 0.16})`
      : "rgba(159,211,255,0.08)";
    ctx.beginPath();
    ctx.ellipse(DEPOSIT_SPOT.x, DEPOSIT_SPOT.y + 4, 30, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = carrying
      ? `rgba(255,210,58,${0.55 + pulse * 0.35})`
      : "rgba(255,255,255,0.16)";
    ctx.lineWidth = carrying ? 2 : 1;
    ctx.beginPath();
    ctx.ellipse(DEPOSIT_SPOT.x, DEPOSIT_SPOT.y + 4, 30, 11, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (carrying) {
      ctx.font = '6px "Press Start 2P", monospace';
      ctx.textAlign = "center";
      ctx.fillStyle = "#151021";
      ctx.fillText("DEPOSIT", DEPOSIT_SPOT.x + 1, DEPOSIT_SPOT.y - 10 + 1);
      ctx.fillStyle = "#ffd23a";
      ctx.fillText("DEPOSIT", DEPOSIT_SPOT.x, DEPOSIT_SPOT.y - 10);
    }
    ctx.restore();
  }

  private drawResources(ctx: CanvasRenderingContext2D) {
    for (const r of this.resources) {
      if (r.collected) continue;
      if (r.x < this.camX - 24 || r.x > this.camX + W + 24 || r.y < this.camY - 24 || r.y > this.camY + H + 24) {
        continue;
      }
      const sp =
        r.kind === "wood"
          ? this.sprites.wood
          : r.kind === "stone"
          ? this.sprites.stoneItem
          : this.sprites.ironItem;
      const bob = Math.sin(r.bobT * 3.8) * 1.8;
      // soft glow ring
      ctx.fillStyle =
        r.kind === "wood"
          ? "rgba(217,160,102,0.22)"
          : r.kind === "stone"
          ? "rgba(201,205,219,0.22)"
          : "rgba(159,211,255,0.28)";
      ctx.beginPath();
      ctx.ellipse(r.x, r.y + 4, 8, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(sp, r.x - sp.width, r.y - sp.height + bob, sp.width * 2, sp.height * 2);
    }
  }

  private drawChests(ctx: CanvasRenderingContext2D) {
    for (const c of this.chests) {
      if (c.x < this.camX - 28 || c.x > this.camX + W + 28 || c.y < this.camY - 28 || c.y > this.camY + H + 28) {
        continue;
      }
      const sp = c.opened ? this.sprites.chestOpen : this.sprites.chestClosed;
      if (!c.opened) {
        const pulse = 0.2 + 0.14 * Math.sin(c.bobT * 5);
        ctx.fillStyle = `rgba(255,210,58,${pulse})`;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y + 4, 13, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.beginPath();
        ctx.ellipse(c.x, c.y + 4, 11, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.drawImage(sp, c.x - sp.width, c.y - sp.height, sp.width * 2, sp.height * 2);
    }
  }

  private drawMinimap(ctx: CanvasRenderingContext2D) {
    const mw = 84;
    const mh = 48;
    const mx = W - mw - 6;
    const my = H - mh - 6;
    const sx = mw / WW;
    const sy = mh / WH;

    ctx.save();
    ctx.fillStyle = "rgba(11,9,18,0.82)";
    ctx.fillRect(mx - 2, my - 2, mw + 4, mh + 4);
    ctx.strokeStyle = "#3a3054";
    ctx.lineWidth = 1;
    ctx.strokeRect(mx - 1.5, my - 1.5, mw + 3, mh + 3);

    // biome quadrants
    ctx.fillStyle = "#264628"; // woods N
    ctx.fillRect(mx, my, mw, mh / 3);
    ctx.fillStyle = "#3f2e3a"; // ashlands S
    ctx.fillRect(mx, my + (mh * 2) / 3, mw, mh / 3);
    ctx.fillStyle = "#3d3f4d"; // quarry W
    ctx.fillRect(mx, my + mh / 3, mw / 3, mh / 3);
    ctx.fillStyle = "#3e463a"; // ruins E
    ctx.fillRect(mx + (mw * 2) / 3, my + mh / 3, mw / 3, mh / 3);
    ctx.fillStyle = "#2d522f"; // center courtyard
    ctx.fillRect(mx + mw / 3, my + mh / 3, mw / 3, mh / 3);

    // castle rect
    ctx.fillStyle = "#d23c3c";
    ctx.fillRect(mx + FORT.x * sx, my + FORT.y * sy, FORT.w * sx, Math.max(3, FORT.h * sy));

    // resources
    for (const r of this.resources) {
      if (r.collected) continue;
      ctx.fillStyle = r.kind === "wood" ? "#d9a066" : r.kind === "stone" ? "#c9cddb" : "#9fd3ff";
      ctx.fillRect(mx + r.x * sx - 1, my + r.y * sy - 1, 2, 2);
    }

    // unopened chests
    ctx.fillStyle = "#ffd23a";
    for (const c of this.chests) {
      if (c.opened) continue;
      ctx.fillRect(mx + c.x * sx - 1.5, my + c.y * sy - 1.5, 3, 3);
    }

    // enemies
    for (const e of this.enemies) {
      ctx.fillStyle = e.isFrontier ? "#ff8a2a" : "#ff4a4a";
      ctx.fillRect(mx + e.x * sx - 1, my + e.y * sy - 1, 2, 2);
    }

    // allies
    ctx.fillStyle = "#69b7ff";
    for (const a of this.allies) {
      if (a.respawnT > 0) continue;
      ctx.fillRect(mx + a.x * sx - 1, my + a.y * sy - 1, 2, 2);
    }

    // player dot
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(mx + this.player.x * sx - 1.5, my + this.player.y * sy - 1.5, 3, 3);
    ctx.restore();
  }

  private drawTorches(ctx: CanvasRenderingContext2D) {
    for (const t of TORCHES) {
      const flicker = Math.sin(this.ambientT * 7 + t.x * 1.7 + t.y) * 1.4;
      // glow
      ctx.fillStyle = "rgba(255,150,40,0.10)";
      ctx.fillRect(t.x - 8, t.y - 10, 16, 16);
      // post
      ctx.fillStyle = "#5a3d2b";
      ctx.fillRect(t.x - 1, t.y + 4, 3, 8);
      // flame
      ctx.fillStyle = "#ff8a2a";
      ctx.fillRect(t.x - 2 + flicker * 0.4, t.y - 2, 5, 7);
      ctx.fillStyle = "#ffd23a";
      ctx.fillRect(t.x - 1 + flicker * 0.5, t.y, 3, 4);
    }
  }

  private drawFort(ctx: CanvasRenderingContext2D) {
    const { x, y, w, h } = FORT;
    const lv = this.castleLevel;
    const trim = lv >= 5 ? "#ffd23a" : lv >= 3 ? "#9fd3ff" : PAL.stone3;
    const bodyCol = lv >= 4 ? "#64697f" : lv >= 2 ? "#73768c" : PAL.stone2;
    const turretLift = (lv - 1) * 3;
    const bannerCol = lv >= 5 ? "#ffd23a" : lv >= 3 ? "#2b6cb0" : PAL.red;

    // shadow
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.fillRect(x - 6, y + h, w + 12, 9);
    // main body
    ctx.fillStyle = bodyCol;
    ctx.fillRect(x, y + 10, w, h - 10);
    // reinforced trim band
    ctx.fillStyle = trim;
    ctx.fillRect(x, y + 10, w, 3);
    // crenellated top
    ctx.fillStyle = bodyCol;
    for (let bx = x; bx < x + w; bx += 18) ctx.fillRect(bx, y, 11, 10);
    // side turrets (grow taller with castleLevel)
    for (const tx of [x + 8, x + w - 34]) {
      ctx.fillStyle = bodyCol;
      ctx.fillRect(tx, y - 6 - turretLift, 26, h + 6 + turretLift);
      for (let bx = tx; bx < tx + 26; bx += 9) ctx.fillRect(bx, y - 12 - turretLift, 6, 7);
      ctx.fillStyle = trim;
      ctx.fillRect(tx, y + 18, 26, 3);
      if (lv >= 4) {
        ctx.fillStyle = "#ffd23a";
        ctx.fillRect(tx + 2, y - 13 - turretLift, 22, 2);
      }
    }
    // royal keep central spire at lv 3+
    if (lv >= 3) {
      ctx.fillStyle = bodyCol;
      ctx.fillRect(FORT_CENTER.x - 18, y - 14 - turretLift, 36, 16 + turretLift);
      ctx.fillStyle = trim;
      ctx.fillRect(FORT_CENTER.x - 18, y - 14 - turretLift, 36, 3);
      ctx.fillStyle = lv >= 5 ? "#ffd23a" : "#9fd3ff";
      ctx.fillRect(FORT_CENTER.x - 6, y - 24 - turretLift, 12, 10);
    }
    // stone texture lines
    ctx.fillStyle = PAL.stone3;
    for (let ry = y + 24; ry < y + h - 4; ry += 12) ctx.fillRect(x + 2, ry, w - 4, 2);
    // pennants on turrets
    for (const tx of [x + 8 + 13, x + w - 34 + 13]) {
      ctx.fillStyle = PAL.outline;
      ctx.fillRect(tx, y - 24 - turretLift, 2, 14);
      ctx.fillStyle = bannerCol;
      ctx.fillRect(tx + 2, y - 24 - turretLift, 8, 5);
    }
    // gate (center)
    const gw = 46;
    const gh = 40;
    const gx = FORT_CENTER.x - gw / 2;
    const gy = y + h - gh;
    ctx.fillStyle = PAL.gate;
    ctx.beginPath();
    ctx.moveTo(gx, y + h);
    ctx.lineTo(gx, gy + 10);
    ctx.quadraticCurveTo(FORT_CENTER.x, gy - 6, gx + gw, gy + 10);
    ctx.lineTo(gx + gw, y + h);
    ctx.closePath();
    ctx.fill();
    // portcullis
    ctx.strokeStyle = lv >= 3 ? "#eef2fb" : PAL.gold;
    ctx.lineWidth = 2;
    for (let px = gx + 8; px < gx + gw; px += 9) {
      ctx.beginPath();
      ctx.moveTo(px, gy + 8);
      ctx.lineTo(px, y + h - 2);
      ctx.stroke();
    }
    // banner with cross
    ctx.fillStyle = bannerCol;
    ctx.fillRect(FORT_CENTER.x - 12, y + 4, 24, 14);
    ctx.fillStyle = lv >= 5 ? "#151021" : "#ffffff";
    ctx.fillRect(FORT_CENTER.x - 2, y + 6, 4, 10);
    ctx.fillRect(FORT_CENTER.x - 8, y + 9, 16, 4);
    // damage flash
    if (this.fortFlash > 0) {
      ctx.fillStyle = `rgba(210,60,60,${(this.fortFlash / 0.25) * 0.45})`;
      ctx.fillRect(x - 2, y - 14 - turretLift, w + 4, h + 16 + turretLift);
    }
  }

  private drawKnight(
    ctx: CanvasRenderingContext2D,
    p: { x: number; y: number; walkT: number; hurtT: number; invulnT: number; swingT: number; swingAlt: boolean; facing: number },
    progress: number,
    isPlayer: boolean
  ) {
    const frame = Math.floor(p.walkT * 3) % 2 === 0;
    const sprite = frame ? this.sprites.knightA : this.sprites.knightB;
    const white = frame ? this.sprites.knightAWhite : this.sprites.knightBWhite;
    // blink while invulnerable
    const blink = isPlayer && p.invulnT > 0 && Math.floor(p.invulnT * 14) % 2 === 0;

    // shadow
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 4, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // war cry golden aura
    if (this.bannerActiveT > 0) {
      const pulse = 1 + Math.sin(this.ambientT * 10) * 0.12;
      ctx.strokeStyle = "rgba(255,210,58,0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 3, 14 * pulse, 6 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (!blink) {
      const scale = 3.0;
      const w = sprite.width * scale;
      const hh = sprite.height * scale;
      const bob = Math.abs(Math.sin(p.walkT * 3)) > 0.1 ? Math.sin(p.walkT * 6) * 1.2 : 0;
      const src = p.hurtT > 0 && isPlayer ? white : sprite;
      ctx.drawImage(src, p.x - w / 2, p.y - hh + 4 + bob, w, hh);
    }

    // sword swing
    if (isPlayer && p.swingT > 0 && progress > 0) {
      const swordSide = p.swingAlt ? 1 : -1;
      const sweep = 1.35;
      const ang = p.facing + swordSide * (-sweep + progress * sweep * 2);
      const bladeLen = 34 + (this.bladeLvl - 1) * 3;
      const bladeColor = this.bladeLvl >= 4 ? "#ffd23a" : this.bladeLvl >= 2 ? "#9fd3ff" : PAL.silver1;

      // arc trail (pixel squares)
      for (let i = 0; i < 5; i++) {
        const t = clamp(progress - i * 0.14, 0, 1);
        const a = p.facing + swordSide * (-sweep + t * sweep * 2);
        const r = bladeLen - 4;
        const alpha = 0.55 * (1 - i * 0.18);
        ctx.fillStyle = `rgba(238,242,251,${alpha})`;
        ctx.fillRect(p.x + Math.cos(a) * r - 2, p.y - 12 + Math.sin(a) * r - 2, 4, 4);
      }

      // blade
      const x1 = p.x + Math.cos(ang) * 8;
      const y1 = p.y - 12 + Math.sin(ang) * 8;
      const x2 = p.x + Math.cos(ang) * bladeLen;
      const y2 = p.y - 12 + Math.sin(ang) * bladeLen;
      ctx.lineWidth = 5;
      ctx.strokeStyle = PAL.outline;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = bladeColor;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      // guard
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(x1 - 2, y1 - 2, 4, 4);
    }
  }

  private drawAlly(ctx: CanvasRenderingContext2D, a: Ally) {
    const frame = Math.floor(a.walkT * 3) % 2 === 0;
    const sprite = frame ? this.sprites.allyA : this.sprites.allyB;
    const white = frame ? this.sprites.allyAWhite : this.sprites.allyBWhite;
    const scale = 2.6;
    const w = sprite.width * scale;
    const hh = sprite.height * scale;
    const bob = Math.abs(Math.sin(a.walkT * 3)) > 0.1 ? Math.sin(a.walkT * 6) * 1.1 : 0;

    // shadow
    ctx.fillStyle = "rgba(0,0,0,0.32)";
    ctx.beginPath();
    ctx.ellipse(a.x, a.y + 4, 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // war cry aura
    if (this.bannerActiveT > 0) {
      ctx.strokeStyle = "rgba(159,211,255,0.75)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(a.x, a.y + 3, 12, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.drawImage(a.hurtT > 0 ? white : sprite, a.x - w / 2, a.y - hh + 4 + bob, w, hh);

    // sword swing
    if (a.swingT > 0) {
      const progress = 1 - a.swingT / PLAYER.SWING_DUR;
      const swordSide = a.swingAlt ? 1 : -1;
      const sweep = 1.25;
      const ang = a.facing + swordSide * (-sweep + progress * sweep * 2);
      const bladeLen = 28 + (this.bladeLvl - 1) * 2.5;
      const x1 = a.x + Math.cos(ang) * 7;
      const y1 = a.y - 10 + Math.sin(ang) * 7;
      const x2 = a.x + Math.cos(ang) * bladeLen;
      const y2 = a.y - 10 + Math.sin(ang) * bladeLen;
      ctx.lineWidth = 4;
      ctx.strokeStyle = PAL.outline;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = this.bladeLvl >= 4 ? "#ffd23a" : "#9fd3ff";
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // mini hp bar when wounded
    if (a.hp < a.maxHp) {
      const bw = 20;
      const bx = a.x - bw / 2;
      const by = a.y - hh - 3;
      ctx.fillStyle = "#151021";
      ctx.fillRect(bx, by, bw, 3);
      ctx.fillStyle = "#3b82d6";
      ctx.fillRect(bx + 1, by + 1, (bw - 2) * clamp(a.hp / a.maxHp, 0, 1), 1);
    }
  }

  private drawArchers(ctx: CanvasRenderingContext2D) {
    for (const ar of this.archers) {
      const sp = ar.shootT > 0 ? this.sprites.archerB : this.sprites.archerA;
      const scale = 2;
      const w = sp.width * scale;
      const h = sp.height * scale;
      ctx.drawImage(sp, ar.x - w / 2, ar.y - h / 2, w, h);
    }
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy) {
    const sprites = this.sprites;
    const flash = e.hitT > 0;
    const frame = Math.floor(e.walkT * 4) % 2 === 0;
    let sprite: HTMLCanvasElement = sprites.goblinA;
    let white: HTMLCanvasElement = sprites.goblinWhite;
    switch (e.type) {
      case "goblin":
        sprite = frame ? sprites.goblinA : sprites.goblinB;
        white = sprites.goblinWhite;
        break;
      case "skeleton":
        sprite = frame ? sprites.skeletonA : sprites.skeletonB;
        white = sprites.skeletonWhite;
        break;
      case "archer":
        sprite = e.atkT > 0 || frame ? sprites.enemyArcherB : sprites.enemyArcherA;
        white = sprites.enemyArcherWhite;
        break;
      case "orc":
        sprite = frame ? sprites.orcA : sprites.orcB;
        white = sprites.orcWhite;
        break;
      case "ogre":
        sprite = frame ? sprites.ogreA : sprites.ogreB;
        white = sprites.ogreWhite;
        break;
    }

    const alpha = e.spawnT > 0 ? 1 - e.spawnT / 0.45 : 1;
    const w = sprite.width * e.scale;
    const h = sprite.height * e.scale;
    const bob = Math.abs(Math.sin(e.walkT * 6)) * 1.5;

    ctx.globalAlpha = clamp(alpha, 0, 1);

    // shadow
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + 3, e.r * 0.9, e.r * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.drawImage(flash ? white : sprite, e.x - w / 2, e.y - h + 4 - bob, w, h);
    ctx.globalAlpha = 1;

    // hp bar
    if (e.hp < e.maxHp && e.spawnT <= 0) {
      const bw = e.type === "ogre" ? 44 : 22;
      const bh = 3;
      const bx = e.x - bw / 2;
      const by = e.y - h - 4;
      ctx.fillStyle = "#151021";
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = e.hp / e.maxHp > 0.5 ? "#6ee07a" : e.hp / e.maxHp > 0.25 ? "#e8b13a" : "#d23c3c";
      ctx.fillRect(bx + 1, by + 1, (bw - 2) * clamp(e.hp / e.maxHp, 0, 1), bh - 2);
    }
  }
}
