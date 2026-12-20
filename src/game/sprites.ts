// ─────────────────────────────────────────────────────────────
// Pixel-art sprite baking. Sprites are defined as string grids
// and baked once onto offscreen canvases for fast blitting.
// ─────────────────────────────────────────────────────────────

export const PAL = {
  outline: "#151021",
  silver1: "#eef2fb",
  silver2: "#b8c2d6",
  silver3: "#74809a",
  red: "#d23c3c",
  redDark: "#8e2222",
  blue: "#3b82d6",
  blueDark: "#214e8a",
  gold: "#e8b13a",
  orange: "#ff8a2a",
  yellow: "#f5d854",
  // goblin
  goblin: "#54b150",
  goblinDark: "#2e7a33",
  // skeleton
  bone: "#e8e6d8",
  boneDark: "#b3af9c",
  // orc
  orc: "#5f8a3b",
  orcDark: "#3f5c26",
  tusk: "#f2ecd8",
  // ogre (boss)
  ogre: "#7d5a8c",
  ogreDark: "#4e3358",
  horn: "#e8ddc8",
  // stones
  stone1: "#7d7d95",
  stone2: "#54546e",
  stone3: "#35354c",
  gate: "#1b1524",
};

export function bake(rows: string[], palette: Record<string, string>): HTMLCanvasElement {
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  rows.forEach((row, y) => {
    const off = Math.floor((w - row.length) / 2);
    for (let x = 0; x < row.length; x++) {
      const col = palette[row[x]];
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(x + off, y, 1, 1);
      }
    }
  });
  return c;
}

// A white-silhouette version of a sprite (for hit flashes)
export function whiteVersion(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

// ── Sprites ─────────────────────────────────────────────────

const KNIGHT_A = [
  "....oooo....",
  "..ooSSSSoo..",
  ".oSSSSSSSSo.",
  ".oSSSSSSSSo.",
  ".oSSKKKKSSo.",
  ".oSSSSSSSSo.",
  ".oGGGGGGGGo.",
  ".oSSSSSSSSo.",
  "oSoSSCCCSSo.",
  "oSoSSCCCSSo.",
  ".oSSCCCCSSo.",
  ".oSSo..oSSo.",
  "oSSo...oSSo.",
];

const KNIGHT_B = [
  "....oooo....",
  "..ooSSSSoo..",
  ".oSSSSSSSSo.",
  ".oSSSSSSSSo.",
  ".oSSKKKKSSo.",
  ".oSSSSSSSSo.",
  ".oGGGGGGGGo.",
  ".oSSSSSSSSo.",
  "oSoSSCCCSSo.",
  "oSoSSCCCSSo.",
  ".oSSCCCCSSo.",
  "..oSSooSSo..",
  "..oSSooSSo..",
];

const KNIGHT_PAL: Record<string, string> = {
  o: PAL.outline,
  S: PAL.silver1,
  s: PAL.silver3,
  K: PAL.outline,
  C: PAL.red,
  G: PAL.gold,
};

const ALLY_PAL: Record<string, string> = {
  o: PAL.outline,
  S: PAL.silver2,
  s: PAL.silver3,
  K: PAL.outline,
  C: PAL.blue,
  G: "#9fd3ff",
};

const ARCHER_A = [
  "...oooo...",
  "..oBBBBoo.",
  ".oBBBBBBBo",
  ".oBSSSSSBo",
  ".oBSKSKSBo",
  "..oSSSSSo.",
  ".oBGGGGGBo",
  "oGBBBBBBG.",
  ".oBGBBBGBo",
  "..oBo.oBo.",
  "..oBo.oBo.",
];

const ARCHER_B = [
  "...oooo...",
  "..oBBBBoo.",
  ".oBBBBBBBo",
  ".oBSSSSSBo",
  ".oBSKSKSBo",
  "..oSSSSSo.",
  ".oBGGGGGBo",
  ".GBBBBBGGo",
  ".oBGBBBGBo",
  "..oBo.oBo.",
  "..oBo.oBo.",
];

const ARCHER_PAL: Record<string, string> = {
  o: PAL.outline,
  B: PAL.blue,
  G: PAL.gold,
  S: "#f0c89c",
  K: PAL.outline,
};

const COIN = [
  "..ooo..",
  ".oYYYo.",
  "oYGGGYo",
  "oYGYGYo",
  "oYGGGYo",
  ".oYYYo.",
  "..ooo..",
];

const COIN_PAL: Record<string, string> = {
  o: PAL.outline,
  Y: PAL.yellow,
  G: PAL.gold,
};

const WOOD_LOG = [
  "...ooooo..",
  "..oBBBBBo.",
  ".oBbbBBbBo",
  "oBbbBBBBbo",
  "oBBBBbbBBo",
  ".oBBBBbBo.",
  "..oooooo..",
];

const WOOD_PAL: Record<string, string> = {
  o: PAL.outline,
  B: "#9b6436",
  b: "#663c1c",
};

const STONE_ITEM = [
  "...oooo...",
  "..oSSSSo..",
  ".oSSWWSSo.",
  "oSSWWSSsSo",
  "oSSSSssSSo",
  ".osssssso.",
  "..oooooo..",
];

const STONE_ITEM_PAL: Record<string, string> = {
  o: PAL.outline,
  S: "#8a8ea8",
  W: "#cfd6e8",
  s: "#50546b",
};

const IRON_ITEM = [
  "...ooooo..",
  "..oIIIIo..",
  ".oIWWWWIo.",
  "oIWWIIIiIo",
  "oIIiiiiIIo",
  ".oiiiiio..",
  "..oooooo..",
];

const IRON_PAL: Record<string, string> = {
  o: PAL.outline,
  I: "#5aa2e6",
  W: "#d8f0ff",
  i: "#2c5a8c",
};

const CHEST_CLOSED = [
  ".oooooooooo.",
  "oBBBBBBBBBB.",
  "oBGGGGGGGGBo",
  "oBBBBYYBBBB.",
  "oGGGGYYGGGGo",
  "oBBBBYYBBBB.",
  "obbbbbbbbbbo",
  ".oooooooooo.",
];

const CHEST_OPEN = [
  ".oooooooooo.",
  "oYYBBBBBBYYo",
  "oBYYYYYYYYBo",
  "oGGGGGGGGGG.",
  "oBBBBYYBBBBo",
  "obbbbbbbbbbo",
  "obbbbbbbbbbo",
  ".oooooooooo.",
];

const CHEST_PAL: Record<string, string> = {
  o: PAL.outline,
  B: "#8f5428",
  b: "#593012",
  G: PAL.gold,
  Y: PAL.yellow,
};

const PINE_TREE = [
  "......oo......",
  ".....oGGoo....",
  "....oGgGGGo...",
  "...oGGGGgGGo..",
  "....oGggGGo...",
  "..ooGGGGGGoo..",
  ".oGGgGGGGgGGo.",
  "oGGGGgGGgGGGGo",
  ".oGGGggggGGGo.",
  ".ooGGGGGGGGoo.",
  "oGGgGGggGGgGGo",
  "oGGGGggggGGGGo",
  "..oooooooooo..",
  ".....oBBoo....",
  ".....oBBo.....",
  ".....oooo.....",
];

const PINE_PAL: Record<string, string> = {
  o: PAL.outline,
  G: "#2f753a",
  g: "#1f5228",
  B: "#6b4122",
};

const GOBLIN_A = [
  "..oo....oo..",
  "..oGo..oGo..",
  "..oGGGGGGo..",
  "..oGKGgKGo..",
  "..oGGGGGGo..",
  "..oGGGGGGo..",
  "...oGGGGo...",
  "..oGGGGGGo..",
  ".oGGgGGgGGo.",
  ".oGoGGGGGoGo",
  "..oGGo.oGGo.",
  "..oGo...oGo.",
];

const GOBLIN_B = [
  "..oo....oo..",
  "..oGo..oGo..",
  "..oGGGGGGo..",
  "..oGKGgKGo..",
  "..oGGGGGGo..",
  "..oGGGGGGo..",
  "...oGGGGo...",
  "..oGGGGGGo..",
  ".oGGgGGgGGo.",
  "oGoGGGGGGoGo",
  "..oGGGoGGGo.",
  "..oGo..oGo..",
];

const GOBLIN_PAL: Record<string, string> = {
  o: PAL.outline,
  G: PAL.goblin,
  g: PAL.goblinDark,
  K: PAL.yellow,
};

const SKELETON_A = [
  "...oooo...",
  "..oWWWWo..",
  "..oWkWWo..",
  "..oWWWWo..",
  "..oWKWWo..",
  "...oWWo...",
  "..oWWWWo..",
  ".oWWoWWo.o",
  ".oWWWWWWo.",
  "..oWoWo...",
  "..oWo.oWo.",
  "..oWo.oWo.",
];

const SKELETON_B = [
  "...oooo...",
  "..oWWWWo..",
  "..oWkWWo..",
  "..oWWWWo..",
  "..oWKWWo..",
  "...oWWo...",
  "..oWWWWo..",
  ".oWoooWo.o",
  ".oWWWWWWo.",
  ".oWo.oWo..",
  ".oWo...oWo",
  ".oWo...oWo",
];

const SKELETON_PAL: Record<string, string> = {
  o: PAL.outline,
  W: PAL.bone,
  k: PAL.outline,
  K: PAL.outline,
};

const ORC_A = [
  "....oooo....",
  "..ooPPPPOo..",
  ".oPPPPPPPPPo",
  ".oPPKPPKPPPo",
  ".oPPPPPPPPPo",
  ".oPWWPPWWPo.",
  "..oPPPPPPPo.",
  "..oPGGGGPo..",
  "o.oGGGGGGo.o",
  "o.oGGGGGGo.o",
  "..oGGGGGGo..",
  "..oGGooGGo..",
  "..oGGooGGo..",
];

const ORC_B = [
  "....oooo....",
  "..ooPPPPOo..",
  ".oPPPPPPPPPo",
  ".oPPKPPKPPPo",
  ".oPPPPPPPPPo",
  ".oPWWPPWWPo.",
  "..oPPPPPPPo.",
  "..oPGGGGPo..",
  "o.oGGGGGGo.o",
  ".oGGGGGGGo..",
  "..oGGGGGGo..",
  "..oGG..GGo..",
  "..oGo..oGo..",
];

const ENEMY_ARCHER_A = [
  "...oooo...",
  "..oRRRRo..",
  ".oRRRRRRo.",
  ".oRKKKKRo.",
  ".oRKYKYRo.",
  "..oRRRRo..",
  ".oRDDDDRo.",
  "oBRDDDDDo.",
  ".oBDDDDDo.",
  "..oDo.oDo.",
  "..oDo.oDo.",
];

const ENEMY_ARCHER_B = [
  "...oooo...",
  "..oRRRRo..",
  ".oRRRRRRo.",
  ".oRKKKKRo.",
  ".oRKYKYRo.",
  "..oRRRRo..",
  ".oRDDDDRo.",
  ".BRDDDDDo.",
  ".oBDDDDDo.",
  ".oDo...oDo",
  ".oDo...oDo",
];

const ENEMY_ARCHER_PAL: Record<string, string> = {
  o: PAL.outline,
  R: PAL.redDark,
  D: "#4a202a",
  B: "#a86d3c",
  K: PAL.outline,
  Y: PAL.orange,
};

const ORC_PAL: Record<string, string> = {
  o: PAL.outline,
  P: PAL.orc,
  G: PAL.orcDark,
  W: PAL.tusk,
  K: PAL.outline,
};

const OGRE_A = [
  ".......oooooo.......",
  ".....ooPPPPPPoo.....",
  "....oHPPPPPPPHPo....",
  "....oPPPPPPPPPPo....",
  ".....oPRPPPPRPo.....",
  "....oPPPPPPPPPo.....",
  ".....oPHHHHPHPo.....",
  "...ooPPPPPPPPPoo....",
  "..oPPPPPPPPPPPPo....",
  "..oPGGPPPPPPPGPo....",
  "..oPGGPPPPPPPGPo....",
  ".oPPPPPPPPPPPPPPo...",
  ".oPPPPPPPPPPPPPPo...",
  "..oPPPPPPPPPPPPo....",
  "...oPPPo...oPPPo....",
  "...oPPo...oPPo......",
  "...oPPo...oPPo......",
];

const OGRE_B = [
  ".......oooooo.......",
  ".....ooPPPPPPoo.....",
  "....oHPPPPPPPHPo....",
  "....oPPPPPPPPPPo....",
  ".....oPRPPPPRPo.....",
  "....oPPPPPPPPPo.....",
  ".....oPHHHHPHPo.....",
  "...ooPPPPPPPPPoo....",
  "..oPPPPPPPPPPPPo....",
  "..oPGGPPPPPPPGPo....",
  ".oPPPPPPPPPPPPPPo...",
  "..oPPPPPPPPPPPPo....",
  "...oPPPPPPPPPPPo....",
  "...oPPPPPPPPPPPo....",
  "....oPPPooPPPo......",
  "....oPPo...oPPo.....",
  "....oPPo...oPPo.....",
];

const OGRE_PAL: Record<string, string> = {
  o: PAL.outline,
  P: PAL.ogre,
  G: PAL.ogreDark,
  R: "#ff4a3a",
  H: PAL.horn,
};

const HEART = [
  "..oo..oo..",
  ".oRRo.oRRo.",
  "oRRRRoRRRRo",
  "oRRRRRRRRRo",
  "oRRRRRRRRRo",
  ".oRRRRRRRo.",
  "..oRRRRRo..",
  "...oRRo....",
  "....oo.....",
];

const HEART_PAL: Record<string, string> = {
  o: PAL.outline,
  R: PAL.red,
};

// ── Decor ───────────────────────────────────────────────────

const ROCK_A = [
  "...oooo...",
  "..oSSSSo..",
  ".oSSSSWSo.",
  "oSSSSSSSSo",
  "oSSoSSSSo.",
  ".oSSSo...",
  "..oooo....",
];

const ROCK_B = [
  "....oooo..",
  "..ooSSSSo.",
  ".oSSSSSSo.",
  "oSSSSSSWo.",
  "oSSSSoSSo.",
  "oSSSSSSSo.",
  ".oSSSo....",
  "..oooo....",
];

const DECOR_PAL: Record<string, string> = {
  o: PAL.outline,
  S: PAL.stone2,
  W: PAL.stone1,
};

// ── Baked sprite set ───────────────────────────────────────

export interface SpriteSet {
  knightA: HTMLCanvasElement;
  knightB: HTMLCanvasElement;
  knightAWhite: HTMLCanvasElement;
  knightBWhite: HTMLCanvasElement;
  allyA: HTMLCanvasElement;
  allyB: HTMLCanvasElement;
  allyAWhite: HTMLCanvasElement;
  allyBWhite: HTMLCanvasElement;
  archerA: HTMLCanvasElement;
  archerB: HTMLCanvasElement;
  coin: HTMLCanvasElement;
  goblinA: HTMLCanvasElement;
  goblinB: HTMLCanvasElement;
  goblinWhite: HTMLCanvasElement;
  skeletonA: HTMLCanvasElement;
  skeletonB: HTMLCanvasElement;
  skeletonWhite: HTMLCanvasElement;
  orcA: HTMLCanvasElement;
  orcB: HTMLCanvasElement;
  orcWhite: HTMLCanvasElement;
  ogreA: HTMLCanvasElement;
  ogreB: HTMLCanvasElement;
  ogreWhite: HTMLCanvasElement;
  enemyArcherA: HTMLCanvasElement;
  enemyArcherB: HTMLCanvasElement;
  enemyArcherWhite: HTMLCanvasElement;
  heart: HTMLCanvasElement;
  rock: HTMLCanvasElement;
  rockDark: HTMLCanvasElement;
  wood: HTMLCanvasElement;
  stoneItem: HTMLCanvasElement;
  ironItem: HTMLCanvasElement;
  chestClosed: HTMLCanvasElement;
  chestOpen: HTMLCanvasElement;
  pineTree: HTMLCanvasElement;
}

export function buildSprites(): SpriteSet {
  const knightA = bake(KNIGHT_A, KNIGHT_PAL);
  const knightB = bake(KNIGHT_B, KNIGHT_PAL);
  const allyA = bake(KNIGHT_A, ALLY_PAL);
  const allyB = bake(KNIGHT_B, ALLY_PAL);
  const archerA = bake(ARCHER_A, ARCHER_PAL);
  const archerB = bake(ARCHER_B, ARCHER_PAL);
  const coin = bake(COIN, COIN_PAL);
  const goblinA = bake(GOBLIN_A, GOBLIN_PAL);
  const goblinB = bake(GOBLIN_B, GOBLIN_PAL);
  const goblinBase = goblinA;
  const skeletonA = bake(SKELETON_A, SKELETON_PAL);
  const skeletonB = bake(SKELETON_B, SKELETON_PAL);
  const skeletonBase = skeletonA;
  const orcA = bake(ORC_A, ORC_PAL);
  const orcB = bake(ORC_B, ORC_PAL);
  const orcBase = orcA;
  const ogreA = bake(OGRE_A, OGRE_PAL);
  const ogreB = bake(OGRE_B, OGRE_PAL);
  const ogreBase = ogreA;
  const enemyArcherA = bake(ENEMY_ARCHER_A, ENEMY_ARCHER_PAL);
  const enemyArcherB = bake(ENEMY_ARCHER_B, ENEMY_ARCHER_PAL);
  const heart = bake(HEART, HEART_PAL);
  const rock = bake(ROCK_A, DECOR_PAL);
  const rockDark = bake(ROCK_B, {
    o: PAL.outline,
    S: PAL.stone3,
    W: PAL.stone2,
  });
  const wood = bake(WOOD_LOG, WOOD_PAL);
  const stoneItem = bake(STONE_ITEM, STONE_ITEM_PAL);
  const ironItem = bake(IRON_ITEM, IRON_PAL);
  const chestClosed = bake(CHEST_CLOSED, CHEST_PAL);
  const chestOpen = bake(CHEST_OPEN, CHEST_PAL);
  const pineTree = bake(PINE_TREE, PINE_PAL);
  return {
    knightA,
    knightB,
    knightAWhite: whiteVersion(knightA),
    knightBWhite: whiteVersion(knightB),
    allyA,
    allyB,
    allyAWhite: whiteVersion(allyA),
    allyBWhite: whiteVersion(allyB),
    archerA,
    archerB,
    coin,
    goblinA,
    goblinB,
    goblinWhite: whiteVersion(goblinBase),
    skeletonA,
    skeletonB,
    skeletonWhite: whiteVersion(skeletonBase),
    orcA,
    orcB,
    orcWhite: whiteVersion(orcBase),
    ogreA,
    ogreB,
    ogreWhite: whiteVersion(ogreBase),
    enemyArcherA,
    enemyArcherB,
    enemyArcherWhite: whiteVersion(enemyArcherA),
    heart,
    rock,
    rockDark,
    wood,
    stoneItem,
    ironItem,
    chestClosed,
    chestOpen,
    pineTree,
  };
}
