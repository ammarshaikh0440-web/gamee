import { PAL, buildSprites, type SpriteSet } from "./sprites";
import { Sfx } from "./audio";

// ─── Types ───────────────────────────────────────────────────

export type Phase = "menu" | "playing" | "gameover";
export type EnemyType = "goblin" | "skeleton" | "orc" | "ogre";

export interface HudState {
  phase: Phase;
  paused: boolean;
  score: number;
  best: number;
  mult: number;
  level: number;
  remaining: number;
  fortHp: number;
  fortMax: number;
  playerHp: number;
  playerMax: number;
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
  atkT: number;
  spawnT: number;
  hitT: number;
  walkT: number;
  wobble: number;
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

// ─── Constants ───────────────────────────────────────────────

const W = 480;
const H = 270;
const WALL = 14;
const FORT = { x: W / 2 - 78, y: H - WALL - 58, w: 156, h: 58 };
const FORT_CENTER = { x: W / 2, y: FORT.y + FORT.h / 2 };

const PLAYER = {
  SPEED: 86,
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
  { x: WALL + 6, y: 104 },
  { x: W - WALL - 6, y: 104 },
  { x: W / 2, y: WALL + 4 },
];

const TORCHES = [
  { x: 28, y: 84 },
  { x: 28, y: 126 },
  { x: W - 28, y: 84 },
  { x: W - 28, y: 126 },
  { x: W / 2 - 34, y: 30 },
  { x: W / 2 + 34, y: 30 },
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
  switch (type) {
    case "goblin":
      return { hp: 1 + Math.floor((level - 1) / 4), speed: 31 + level * 2.2, r: 9, attackRange: 10, attackDmg: 4, attackCd: 1.1, score: 10, scale: 2 };
    case "skeleton":
      return { hp: 2 + Math.floor(level / 3), speed: 47 + level * 2.4, r: 9, attackRange: 14, attackDmg: 10, attackCd: 1.0, score: 15, scale: 2 };
    case "orc":
      return { hp: 4 + Math.floor(level * 0.8), speed: 24 + level * 1.4, r: 11, attackRange: 14, attackDmg: 9, attackCd: 1.4, score: 25, scale: 2 };
    case "ogre":
      return { hp: 12 + 5 * Math.floor(level / 5), speed: 17, r: 19, attackRange: 22, attackDmg: 24, attackCd: 1.9, score: 150, scale: 3 };
  }
}

function buildLevel(level: number): EnemyType[] {
  const list: EnemyType[] = [];
  const goblins = 6 + level * 3;
  const skeletons = level >= 2 ? 2 + level * 2 : 0;
  const orcs = level >= 3 ? (level - 2) * 2 : 0;
  for (let i = 0; i < goblins; i++) list.push("goblin");
  for (let i = 0; i < skeletons; i++) list.push("skeleton");
  for (let i = 0; i < orcs; i++) list.push("orc");

  if (level % 5 === 0) {
    shuffle(list);
    const bossAt = Math.floor(list.length * 0.55);
    list.splice(bossAt, 0, "ogre");
    const escorts = 3 + Math.floor(level / 5);
    for (let i = 0; i < escorts; i++) list.splice(bossAt + 1 + i, 0, level % 5 === 0 && i % 2 === 0 ? "orc" : "skeleton");
  } else {
    shuffle(list);
  }
  return list;
}

function spawnInterval(level: number) {
  return Math.max(0.42, 1.35 - level * 0.09);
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
  score = 0;
  best = 0;
  mult = 1;
  combo = 0;
  comboT = 0;
  level = 0;
  kills = 0;
  fortHp = 100;
  fortMax = 100;
  gameOverReason: string | null = null;

  // banner
  banner: string | null = null;
  bannerSub: string | null = null;
  private bannerT = 0;

  // player
  private player = {
    x: W / 2,
    y: FORT.y - 34,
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

  private enemies: Enemy[] = [];
  private particles: Particle[] = [];
  private texts: FloatText[] = [];
  private hearts: HeartDrop[] = [];
  private spawnQueue: EnemyType[] = [];
  private spawnT = 0;
  private levelClearing = false;
  private levelClearT = 0;
  private enemyId = 0;
  private smokeT = 0;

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
    g.width = W;
    g.height = H;
    const ctx = g.getContext("2d")!;

    // base
    ctx.fillStyle = "#201d2f";
    ctx.fillRect(0, 0, W, H);

    // flagstone cells
    const rng = mulberry32(7);
    const cell = 24;
    for (let ty = 0; ty < H / cell; ty++) {
      for (let tx = 0; tx < W / cell; tx++) {
        const v = rng();
        ctx.fillStyle = v < 0.5 ? "#242139" : "#212035";
        ctx.fillRect(tx * cell, ty * cell, cell, cell);
        if (v < 0.35) {
          ctx.fillStyle = "#2c2744";
          ctx.fillRect(tx * cell + 3 + Math.floor(rng() * 14), ty * cell + 3 + Math.floor(rng() * 14), 3, 3);
        }
        if (v > 0.85) {
          ctx.fillStyle = "#1a1826";
          ctx.fillRect(tx * cell + 5 + Math.floor(rng() * 10), ty * cell + 5 + Math.floor(rng() * 10), 5, 2);
        }
      }
    }

    // dirt paths (toward the keep)
    ctx.fillStyle = "#2b2540";
    ctx.fillRect(W / 2 - 14, WALL, 28, FORT.y - WALL);
    ctx.fillRect(WALL, 90, FORT.x - WALL - 2, 28);
    ctx.fillRect(FORT.x + FORT.w + 2, 90, W - WALL - FORT.x - FORT.w - 2, 28);
    ctx.fillStyle = "#2e2846";
    for (let i = 0; i < 40; i++) {
      const px = W / 2 - 12 + Math.floor(rng() * 24);
      const py = WALL + Math.floor(rng() * (FORT.y - WALL - 6));
      ctx.fillRect(px, py, 3, 2);
    }

    // wall frame
    ctx.fillStyle = "#2e2c42";
    ctx.fillRect(0, 0, W, WALL);
    ctx.fillRect(0, 0, WALL, H);
    ctx.fillRect(W - WALL, 0, WALL, H);
    ctx.fillRect(0, H - WALL, W, WALL);
    ctx.fillStyle = "#3e3c5a";
    for (let x = 2; x < W; x += 16) ctx.fillRect(x, WALL, 9, 5);
    ctx.fillStyle = "#3e3c5a";
    for (let y = 2; y < H; y += 16) {
      ctx.fillRect(WALL, y, 5, 9);
      ctx.fillRect(W - WALL - 5, y, 5, 9);
    }
    ctx.fillStyle = "#3e3c5a";
    for (let x = 2; x < W; x += 16) ctx.fillRect(x, H - WALL - 5, 9, 5);

    // gate openings
    ctx.fillStyle = PAL.gate;
    for (const gGate of GATES) {
      if (gGate.y < 50) {
        ctx.fillRect(gGate.x - 16, 0, 32, WALL + 6);
      } else {
        const left = gGate.x < W / 2;
        ctx.fillRect(left ? 0 : W - WALL - 6, gGate.y - 18, WALL + 6, 36);
      }
    }

    // decor rocks
    const decorRng = mulberry32(99);
    for (let i = 0; i < 14; i++) {
      const x = 30 + decorRng() * (W - 60);
      const y = 40 + decorRng() * (H - 190);
      if (Math.abs(x - W / 2) < 34 && y < FORT.y + 10) continue; // keep path clear
      if (y > FORT.y - 14) continue;
      const rock = decorRng() > 0.5 ? this.sprites.rock : this.sprites.rockDark;
      const scl = 2 + Math.floor(decorRng() * 2);
      ctx.globalAlpha = 0.85;
      ctx.drawImage(rock, x - rock.width, y - rock.height, rock.width * scl, rock.height * scl);
      ctx.globalAlpha = 1;
    }

    return g;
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

  startGame() {
    this.sfx.ensure();
    this.sfx.uiClick();
    this.score = 0;
    this.mult = 1;
    this.combo = 0;
    this.comboT = 0;
    this.kills = 0;
    this.fortHp = this.fortMax;
    this.enemies = [];
    this.particles = [];
    this.texts = [];
    this.hearts = [];
    this.player.x = W / 2;
    this.player.y = FORT.y - 34;
    this.player.hp = PLAYER.HP;
    this.player.facing = -Math.PI / 2;
    this.player.swingT = 0;
    this.player.swingCd = 0;
    this.player.invulnT = 0;
    this.player.kx = 0;
    this.player.ky = 0;
    this.gameOverReason = null;
    this.phase = "playing";
    this.paused = false;
    this.whiteFlash = 0.35;
    this.startLevel(1);
  }

  quitToMenu() {
    this.phase = "menu";
    this.paused = false;
    this.enemies = [];
    this.spawnQueue = [];
    this.texts = [];
    this.particles = [];
    this.hearts = [];
    this.banner = null;
  }

  private startLevel(n: number) {
    this.level = n;
    this.spawnQueue = buildLevel(n);
    this.spawnT = 1.2;
    this.levelClearing = false;
    this.banner = `LEVEL ${n}`;
    this.bannerSub = n % 5 === 0 ? "A BOSS APPROACHES" : "SURVIVE THE HORDE";
    this.bannerT = 2.2;
    this.sfx.levelUp();
  }

  togglePause() {
    if (this.phase !== "playing") return;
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
      else if (this.paused) this.togglePause();
    }
    if (e.code === "KeyP" || e.code === "Escape") this.togglePause();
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
    if (gate.y < 50) {
      sx = gate.x + (Math.random() - 0.5) * 40;
      sy = gate.y + 4;
    } else {
      sx = gate.x + (gate.x < W / 2 ? 6 : -6);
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
    this.addText(e.x, e.y - (e.type === "ogre" ? 46 : 26), `+${pts}`, e.type === "ogre" ? "#ffffff" : "#ffd23a", e.type === "ogre" ? 12 : 8);

    const colors =
      e.type === "goblin" ? ["#54b150", "#2e7a33", "#1e4a26"] :
      e.type === "skeleton" ? ["#e8e6d8", "#b3af9c", "#6b685a"] :
      e.type === "orc" ? ["#5f8a3b", "#3f5c26", "#f2ecd8"] :
      ["#7d5a8c", "#4e3358", "#ff4a3a"];
    this.burst(e.x, e.y - 6, colors, e.type === "ogre" ? 34 : 12, e.type === "ogre" ? 110 : 80, 3, 160);
    this.sfx.kill();

    if (e.type === "ogre") {
      this.shake(0.5, 6);
      this.whiteFlash = 0.25;
      this.addText(W / 2, 90, "BOSS DOWN!", "#ffffff", 14);
    } else {
      this.shake(0.08, 1.5);
    }

    // heart drop
    if (Math.random() < 0.13 && this.hearts.length < 3) {
      this.hearts.push({ x: e.x, y: e.y, life: 12, t: 0 });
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

  private damagePlayer(dmg: number, from: Enemy) {
    if (this.player.invulnT > 0) return;
    const p = this.player;
    p.hp -= dmg;
    p.invulnT = 0.9;
    p.hurtT = 0.12;
    this.redFlash = 0.35;
    this.shake(0.22, 4);
    this.sfx.hurt();
    const ang = Math.atan2(p.y - from.y, p.x - from.x);
    p.kx += Math.cos(ang) * 150;
    p.ky += Math.sin(ang) * 150;
    this.burst(p.x, p.y - 10, ["#d23c3c", "#8e2222"], 8, 90, 2, 140);
    if (p.hp <= 0) {
      p.hp = 0;
      this.gameOver("player");
    }
  }

  private gameOver(reason: "fort" | "player") {
    if (this.phase !== "playing") return;
    this.phase = "gameover";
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

    if (this.phase !== "playing") return;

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
    this.updateEnemies(dt);
    this.updateHearts(dt);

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

    // level clear
    if (this.phase !== "playing") return;
    if (!this.levelClearing && this.spawnQueue.length === 0 && this.enemies.length === 0) {
      this.levelClearing = true;
      this.levelClearT = 2.6;
      const bonus = 20 * this.level;
      this.score += bonus;
      this.fortHp = Math.min(this.fortMax, this.fortHp + 12);
      this.banner = "LEVEL CLEAR";
      this.bannerSub = `+${bonus} BONUS  ·  KEEP +12`;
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

    const speed = PLAYER.SPEED * (p.swingT > 0 ? 0.55 : 1);
    p.kx *= Math.max(0, 1 - 9 * dt);
    p.ky *= Math.max(0, 1 - 9 * dt);
    p.x += (mx * speed + p.kx) * dt;
    p.y += (my * speed + p.ky) * dt;

    // bounds
    p.x = clamp(p.x, WALL + 8, W - WALL - 8);
    p.y = clamp(p.y, WALL + 10, H - WALL - 2);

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
    if (attackHeld && p.swingCd <= 0 && this.phase === "playing" && !this.paused) {
      p.swingT = PLAYER.SWING_DUR;
      p.swingCd = PLAYER.SWING_CD;
      p.swingHit = false;
      p.swingAlt = !p.swingAlt;
      this.sfx.swing();
    }
  }

  private doSwingHit() {
    const p = this.player;
    for (const e of [...this.enemies]) {
      if (e.spawnT > 0.3) continue;
      const d = dist(p.x, p.y, e.x, e.y);
      if (d < PLAYER.RANGE + e.r) {
        const ang = Math.atan2(e.y - p.y, e.x - p.x);
        if (Math.abs(angDiff(ang, p.facing)) < PLAYER.ARC) {
          this.damageEnemy(e, PLAYER.DMG, p.facing);
        }
      }
    }
  }

  private updateEnemies(dt: number) {
    const p = this.player;
    for (const e of [...this.enemies]) {
      if (e.spawnT > 0) e.spawnT -= dt;
      if (e.hitT > 0) e.hitT -= dt;
      if (e.atkT > 0) e.atkT -= dt;
      if (e.attackCd > 0) e.attackCd -= dt;
      e.walkT += dt;
      e.wobble += dt;

      if (e.spawnT > 0) continue; // fading in — no actions

      // target selection
      let targetFort = true;
      if (e.type === "skeleton" && dist(e.x, e.y, p.x, p.y) < 130) targetFort = false;

      const tx = targetFort ? this.nearestFortPoint(e.x, e.y).x : p.x;
      const ty = targetFort ? this.nearestFortPoint(e.x, e.y).y : p.y;
      const d = dist(e.x, e.y, tx, ty);
      const range = e.attackRange + e.r + (targetFort ? 0 : PLAYER.R);

      if (d <= range) {
        // attack
        if (e.attackCd <= 0) {
          e.attackCd = enemyStats(e.type, this.level).attackCd;
          e.atkT = 0.3;
          if (targetFort) this.damageFort(e.attackDmg);
          else this.damagePlayer(e.attackDmg, e);
        }
      } else {
        // move toward target with wobble
        const ang = Math.atan2(ty - e.y, tx - e.x);
        const wob = Math.sin(e.wobble * 3.5) * 0.4;
        const sp = e.speed;
        e.x += (Math.cos(ang + wob * 0.5) * sp) * dt;
        e.y += (Math.sin(ang + wob * 0.5) * sp) * dt;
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

    // keep enemies inside arena
    for (const e of this.enemies) {
      e.x = clamp(e.x, WALL + 4, W - WALL - 4);
      e.y = clamp(e.y, WALL + 4, H - WALL - 4);
    }
  }

  private updateHearts(dt: number) {
    const p = this.player;
    for (const h of this.hearts) {
      h.t += dt;
      h.life -= dt;
      if (dist(h.x, h.y, p.x, p.y) < 16) {
        p.hp = Math.min(PLAYER.HP, p.hp + 20);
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
    if (!this.paused) this.update(dt);
    this.render();
    this.pushHud();
  };

  private pushHud() {
    const h: HudState = {
      phase: this.phase,
      paused: this.paused,
      score: this.score,
      best: this.best,
      mult: this.mult,
      level: this.level,
      remaining: this.spawnQueue.length + this.enemies.length,
      fortHp: this.fortHp,
      fortMax: this.fortMax,
      playerHp: this.player.hp,
      playerMax: PLAYER.HP,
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

    ctx.drawImage(this.ground, 0, 0);
    this.drawTorches(ctx);
    this.drawFort(ctx);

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
    if (this.phase !== "menu") {
      ents.push({
        y: p.y,
        draw: () => this.drawKnight(ctx, p, p.swingT > 0 ? 1 - p.swingT / PLAYER.SWING_DUR : 0, true),
      });
    }
    ents.sort((a, b) => a.y - b.y);
    for (const ent of ents) ent.draw();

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
    // shadow
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.fillRect(x - 6, y + h, w + 12, 9);
    // main body
    ctx.fillStyle = PAL.stone2;
    ctx.fillRect(x, y + 10, w, h - 10);
    // crenellated top
    for (let bx = x; bx < x + w; bx += 18) ctx.fillRect(bx, y, 11, 10);
    // side turrets
    for (const tx of [x + 8, x + w - 34]) {
      ctx.fillStyle = PAL.stone2;
      ctx.fillRect(tx, y - 6, 26, h + 6);
      for (let bx = tx; bx < tx + 26; bx += 9) ctx.fillRect(bx, y - 12, 6, 7);
      ctx.fillStyle = PAL.stone3;
      ctx.fillRect(tx, y + 18, 26, 3);
    }
    // stone texture lines
    ctx.fillStyle = PAL.stone3;
    for (let ry = y + 24; ry < y + h - 4; ry += 12) ctx.fillRect(x + 2, ry, w - 4, 2);
    // red pennants on turrets
    for (const tx of [x + 8 + 13, x + w - 34 + 13]) {
      ctx.fillStyle = PAL.outline;
      ctx.fillRect(tx, y - 24, 2, 14);
      ctx.fillStyle = PAL.red;
      ctx.fillRect(tx + 2, y - 24, 8, 5);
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
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 2;
    for (let px = gx + 8; px < gx + gw; px += 9) {
      ctx.beginPath();
      ctx.moveTo(px, gy + 8);
      ctx.lineTo(px, y + h - 2);
      ctx.stroke();
    }
    // banner with cross
    ctx.fillStyle = PAL.red;
    ctx.fillRect(FORT_CENTER.x - 12, y + 4, 24, 14);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(FORT_CENTER.x - 2, y + 6, 4, 10);
    ctx.fillRect(FORT_CENTER.x - 8, y + 9, 16, 4);
    // damage flash
    if (this.fortFlash > 0) {
      ctx.fillStyle = `rgba(210,60,60,${(this.fortFlash / 0.25) * 0.45})`;
      ctx.fillRect(x - 2, y - 14, w + 4, h + 16);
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

      // arc trail (pixel squares)
      for (let i = 0; i < 5; i++) {
        const t = clamp(progress - i * 0.14, 0, 1);
        const a = p.facing + swordSide * (-sweep + t * sweep * 2);
        const r = 30;
        const alpha = 0.55 * (1 - i * 0.18);
        ctx.fillStyle = `rgba(238,242,251,${alpha})`;
        ctx.fillRect(p.x + Math.cos(a) * r - 2, p.y - 12 + Math.sin(a) * r - 2, 4, 4);
      }

      // blade
      const x1 = p.x + Math.cos(ang) * 8;
      const y1 = p.y - 12 + Math.sin(ang) * 8;
      const x2 = p.x + Math.cos(ang) * 34;
      const y2 = p.y - 12 + Math.sin(ang) * 34;
      ctx.lineWidth = 5;
      ctx.strokeStyle = PAL.outline;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = PAL.silver1;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      // guard
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(x1 - 2, y1 - 2, 4, 4);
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
