import { useEffect, useRef, useState } from "react";
import {
  Swords,
  Heart,
  Skull,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Home,
  Castle,
  Trophy,
  Keyboard,
  Pointer,
  Smartphone,
  Maximize2,
  Minimize2,
  Backpack,
  Coins,
  Users,
  FlaskConical,
  Hammer,
  Flag,
  ChevronLeft,
  ChevronRight,
  MapPin,
  CornerDownLeft,
} from "lucide-react";
import { Engine, MAX_CAMPAIGN_LEVEL, MAX_SOLDIERS, type HudState, type ItemKey, type UpgradeKey } from "../game/engine";
import ApkModal, { type BeforeInstallPromptEvent } from "./ApkModal";
import InventoryModal from "./InventoryModal";

const initialHud: HudState = {
  phase: "menu",
  paused: false,
  inventoryOpen: false,
  score: 0,
  best: 0,
  gold: 80,
  mult: 1,
  level: 1,
  remaining: 0,
  fortHp: 100,
  fortMax: 100,
  castleLevel: 1,
  carriedWood: 0,
  carriedStone: 0,
  carriedIron: 0,
  vaultWood: 0,
  vaultStone: 0,
  vaultIron: 0,
  zoneName: "CASTLE",
  playerHp: 100,
  playerMax: 100,
  army: 1,
  maxArmy: MAX_SOLDIERS,
  archers: 0,
  blade: 1,
  armor: 1,
  potions: 1,
  repairs: 0,
  banners: 0,
  bannerActiveT: 0,
  canAffordAny: true,
  muted: false,
  banner: null,
  bannerSub: null,
  gameOverReason: null,
};

interface Joystick {
  active: boolean;
  ox: number;
  oy: number;
  dx: number;
  dy: number;
}

export default function Game() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<Engine | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const joyZoneRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);
  const [hud, setHud] = useState<HudState>(initialHud);
  const [touchMode, setTouchMode] = useState(false);
  const [joy, setJoy] = useState<Joystick>({ active: false, ox: 0, oy: 0, dx: 0, dy: 0 });
  const [apkOpen, setApkOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState(1);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new Engine(canvas, (h) => setHud(h));
    engineRef.current = engine;
    engine.run();
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const enable = () => setTouchMode(true);
    const mq = window.matchMedia("(pointer: coarse)");
    if (mq.matches) enable();
    window.addEventListener("touchstart", enable, { once: true, passive: true });
    return () => window.removeEventListener("touchstart", enable);
  }, []);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches;
    if (standalone) setIsInstalled(true);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
      document.removeEventListener("fullscreenchange", onFsChange);
    };
  }, []);

  const triggerInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setIsInstalled(true);
      setInstallPrompt(null);
    }
  };

  const toggleFullscreen = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    if (!document.fullscreenElement) {
      void frameRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  };

  const engine = () => engineRef.current;

  const onJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== null) return;
    const frame = frameRef.current;
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    joyPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    setJoy({ active: true, ox: relX, oy: relY, dx: 0, dy: 0 });
  };

  const onJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    const rect = frameRef.current?.getBoundingClientRect();
    if (!rect) return;
    const max = 46;
    setJoy((prev) => {
      if (!prev.active) return prev;
      let dx = e.clientX - (rect.left + prev.ox);
      let dy = e.clientY - (rect.top + prev.oy);
      const len = Math.hypot(dx, dy);
      if (len > max) {
        dx = (dx / len) * max;
        dy = (dy / len) * max;
      }
      const eng = engine();
      if (eng) {
        eng.input.touchX = dx / max;
        eng.input.touchY = dy / max;
      }
      return { ...prev, dx, dy };
    });
  };

  const onJoyEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = null;
    setJoy({ active: false, ox: 0, oy: 0, dx: 0, dy: 0 });
    const eng = engine();
    if (eng) {
      eng.input.touchX = 0;
      eng.input.touchY = 0;
    }
  };

  const [attackHeld, setAttackHeld] = useState(false);
  const setAttack = (v: boolean) => {
    setAttackHeld(v);
    const eng = engine();
    if (eng) eng.input.touchAttack = v;
  };

  useEffect(() => {
    if (engineRef.current) engineRef.current.defaultStartLevel = selectedLevel;
  }, [selectedLevel]);

  const startGame = (e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.currentTarget.blur();
    engine()?.startGame(selectedLevel);
  };

  const toggleMute = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    engine()?.toggleMute();
  };

  const togglePause = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    engine()?.togglePause();
  };

  const quitToMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    engine()?.quitToMenu();
  };

  const toggleInventory = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    engine()?.toggleInventory();
  };

  const buyUpgrade = (key: UpgradeKey) => {
    engine()?.buyUpgrade(key);
  };

  const buyItem = (key: ItemKey) => {
    engine()?.buyItem(key);
  };

  const useItem = (key: ItemKey, e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.currentTarget.blur();
    engine()?.useItem(key);
  };

  const fortPct = Math.max(0, (hud.fortHp / hud.fortMax) * 100);
  const hpPct = Math.max(0, (hud.playerHp / hud.playerMax) * 100);
  const carriedTotal = hud.carriedWood + hud.carriedStone + hud.carriedIron;

  return (
    <div className="flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#0b0912] p-2 sm:p-4">
      {/* ambient glow */}
      <div className="pointer-events-none fixed inset-0" style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(88,52,140,0.22), transparent 60%)" }} />

      <div className="relative w-full max-w-[980px]">
        {/* game frame */}
        <div
          ref={frameRef}
          className="relative w-full overflow-hidden rounded-md border-4 border-[#2a2340] shadow-[0_0_0_4px_#120e1f,0_0_60px_rgba(120,60,200,0.35)]"
          style={{ aspectRatio: "16 / 9", touchAction: "none" }}
        >
          <canvas ref={canvasRef} className="pixelated block h-full w-full" />

          {/* CRT scanlines + vignette */}
          <div
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              background: "repeating-linear-gradient(0deg, rgba(8,6,14,0.28) 0px, rgba(8,6,14,0.28) 1px, transparent 1px, transparent 3px)",
            }}
          />
          <div
            className="pointer-events-none absolute inset-0 z-20"
            style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(5,3,10,0.55) 100%)" }}
          />

          {/* ── HUD ── */}
          <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between p-2 sm:p-3">
            {/* top row */}
            <div className="flex items-start justify-between gap-2">
              {/* score + gold + army */}
              <div className="panel px-2 py-1.5 sm:px-3">
                <div className="font-pixel text-[7px] tracking-wider text-[#9d8fc4] sm:text-[8px]">SCORE</div>
                <div className="font-pixel text-sm text-[#ffd23a] sm:text-lg" style={{ textShadow: "2px 2px 0 #000" }}>
                  {String(hud.score).padStart(6, "0")}
                </div>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="flex items-center gap-1">
                    <Coins className="h-3 w-3 text-[#ffd23a]" strokeWidth={2.5} />
                    <span className="font-pixel text-[7px] text-[#ffd23a] sm:text-[8px]">{hud.gold}G</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="h-3 w-3 text-[#9fd3ff]" strokeWidth={2.5} />
                    <span className="font-pixel text-[7px] text-[#9fd3ff] sm:text-[8px]">
                      {hud.army}/{hud.maxArmy}
                    </span>
                  </span>
                </div>
              </div>

              {/* keep bar */}
              <div className="panel flex min-w-0 flex-1 flex-col items-center px-3 py-1.5 sm:max-w-[300px]">
                <div className="flex items-center gap-1.5">
                  <Castle className="h-3 w-3 text-[#d23c3c]" strokeWidth={2.5} />
                  <span className="font-pixel text-[7px] tracking-wider text-[#d7c9f2] sm:text-[9px]">
                    KEEP LV{hud.castleLevel}
                  </span>
                  <span className="font-pixel text-[8px] text-[#ff8a7a] sm:text-[10px]">{Math.ceil(hud.fortHp)}</span>
                </div>
                <div className="mt-1 h-3 w-full border-2 border-[#151021] bg-[#241d33] p-[2px]">
                  <div
                    className="h-full transition-[width] duration-200"
                    style={{
                      width: `${fortPct}%`,
                      background: "repeating-linear-gradient(90deg,#d23c3c 0 6px,#a32424 6px 8px)",
                    }}
                  />
                </div>
                {hud.phase === "playing" && (
                  <div className="mt-1 flex items-center gap-2 font-pixel text-[6px] sm:text-[7px]">
                    <span className="flex items-center gap-1 text-[#c9b8e8]">
                      <MapPin className="h-2.5 w-2.5 text-[#6ee07a]" />
                      {hud.zoneName}
                    </span>
                    <span className="flex items-center gap-1 text-[#9d8fc4]">
                      <span className="text-[#d9a066]">{hud.vaultWood}W</span>
                      <span className="text-[#c9cddb]">{hud.vaultStone}S</span>
                      <span className="text-[#9fd3ff]">{hud.vaultIron}I</span>
                    </span>
                  </div>
                )}
              </div>

              {/* level + foes + buttons */}
              <div className="flex items-start gap-1.5">
                <div className="panel px-2 py-1.5 text-right sm:px-3">
                  <div className="font-pixel text-[7px] tracking-wider text-[#9d8fc4] sm:text-[8px]">LEVEL</div>
                  <div className="font-pixel text-sm text-[#f2ead9] sm:text-lg" style={{ textShadow: "2px 2px 0 #000" }}>
                    {String(hud.level).padStart(2, "0")}
                  </div>
                  <div className="mt-0.5 flex items-center justify-end gap-1">
                    <Skull className="h-3 w-3 text-[#b8a9d6]" strokeWidth={2.5} />
                    <span className="font-pixel text-[7px] text-[#b8a9d6] sm:text-[9px]">{hud.remaining}</span>
                  </div>
                </div>
                <div className="pointer-events-auto flex flex-col gap-1.5">
                  {hud.phase === "playing" && (
                    <button
                      onClick={toggleInventory}
                      className="pixel-btn relative flex h-7 w-7 items-center justify-center bg-[#3a2a14] p-0 text-[#ffd23a] sm:h-8 sm:w-8"
                      aria-label="Inventory"
                      title="Inventory (I)"
                    >
                      <Backpack className="h-3.5 w-3.5" />
                      {hud.canAffordAny && !hud.inventoryOpen && (
                        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 border border-[#0e0b18] bg-[#6ee07a]" />
                      )}
                    </button>
                  )}
                  <button onClick={toggleMute} className="pixel-btn flex h-7 w-7 items-center justify-center bg-[#231c38] p-0 text-[#e6dcf8] sm:h-8 sm:w-8" aria-label="Mute">
                    {hud.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  </button>
                  <button onClick={toggleFullscreen} className="pixel-btn flex h-7 w-7 items-center justify-center bg-[#231c38] p-0 text-[#e6dcf8] sm:h-8 sm:w-8" aria-label="Fullscreen">
                    {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                  </button>
                  {hud.phase === "playing" && (
                    <button onClick={togglePause} className="pixel-btn flex h-7 w-7 items-center justify-center bg-[#231c38] p-0 text-[#e6dcf8] sm:h-8 sm:w-8" aria-label="Pause">
                      {hud.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* bottom row */}
            <div className="flex items-end justify-between gap-2">
              <div className="flex flex-wrap items-end gap-1.5">
                <div className="panel flex items-center gap-2 px-2 py-1.5 sm:px-3">
                  <Heart className="h-3.5 w-3.5 shrink-0 text-[#ff5a6a]" strokeWidth={2.5} fill="#ff5a6a" />
                  <div className="h-3 w-20 border-2 border-[#151021] bg-[#241d33] p-[2px] sm:w-32">
                    <div
                      className="h-full transition-[width] duration-150"
                      style={{ width: `${hpPct}%`, background: "repeating-linear-gradient(90deg,#6ee07a 0 6px,#3f9e4d 6px 8px)" }}
                    />
                  </div>
                  <span className="font-pixel text-[8px] text-[#c9b8e8] sm:text-[9px]">{Math.ceil(hud.playerHp)}</span>
                </div>

                {hud.phase === "playing" && !touchMode && (
                  <div className="pointer-events-auto flex items-center gap-1">
                    <button
                      onClick={(e) => useItem("potion", e)}
                      disabled={hud.potions <= 0}
                      className={`panel flex items-center gap-1 px-1.5 py-1 text-[7px] font-pixel transition-opacity ${hud.potions > 0 ? "cursor-pointer text-[#ff8a96] hover:brightness-115" : "cursor-default opacity-45 text-[#8a7ba8]"}`}
                      title="Health Potion (Q)"
                    >
                      <FlaskConical className="h-3 w-3" />
                      <span>{hud.potions}</span>
                      <span className="text-[#8a7ba8]">Q</span>
                    </button>
                    <button
                      onClick={(e) => useItem("repair", e)}
                      disabled={hud.repairs <= 0}
                      className={`panel flex items-center gap-1 px-1.5 py-1 text-[7px] font-pixel transition-opacity ${hud.repairs > 0 ? "cursor-pointer text-[#9fd3ff] hover:brightness-115" : "cursor-default opacity-45 text-[#8a7ba8]"}`}
                      title="Repair Kit (R)"
                    >
                      <Hammer className="h-3 w-3" />
                      <span>{hud.repairs}</span>
                      <span className="text-[#8a7ba8]">R</span>
                    </button>
                    <button
                      onClick={(e) => useItem("banner", e)}
                      disabled={hud.banners <= 0}
                      className={`panel flex items-center gap-1 px-1.5 py-1 text-[7px] font-pixel transition-opacity ${hud.banners > 0 ? "cursor-pointer text-[#ffd23a] hover:brightness-115" : "cursor-default opacity-45 text-[#8a7ba8]"}`}
                      title="War Banner (E)"
                    >
                      <Flag className="h-3 w-3" />
                      <span>{hud.banners}</span>
                      <span className="text-[#8a7ba8]">E</span>
                    </button>
                  </div>
                )}

                {hud.phase === "playing" && (carriedTotal > 0 || hud.zoneName !== "CASTLE") && (
                  <button
                    onClick={(e) => {
                      e.currentTarget.blur();
                      engine()?.returnToCastle();
                    }}
                    className={`pointer-events-auto panel flex cursor-pointer items-center gap-1.5 px-2 py-1 font-pixel text-[6px] hover:brightness-115 sm:text-[7px] ${
                      carriedTotal > 0 ? "text-[#ffd23a]" : "text-[#9fd3ff]"
                    }`}
                    title="Return to Castle & deposit carried loot (C)"
                  >
                    <CornerDownLeft className="h-3 w-3" />
                    {carriedTotal > 0 ? (
                      <span>
                        PACK {hud.carriedWood}W {hud.carriedStone}S {hud.carriedIron}I · [C]
                      </span>
                    ) : (
                      <span>KEEP [C]</span>
                    )}
                  </button>
                )}
              </div>

              <div className="mb-14 flex items-center gap-1.5 sm:mb-[110px]">
                {hud.bannerActiveT > 0 && hud.phase === "playing" && (
                  <div className="panel animate-pulse px-2.5 py-1.5">
                    <span className="font-pixel text-[8px] text-[#ffd23a] sm:text-[9px]">
                      RAGE {hud.bannerActiveT}S
                    </span>
                  </div>
                )}
                {hud.mult > 1 && !touchMode && (
                  <div className="panel animate-pulse px-3 py-1.5">
                    <span className="font-pixel text-[10px] text-[#ffd23a] sm:text-xs" style={{ textShadow: "2px 2px 0 #000" }}>
                      COMBO x{hud.mult}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ── combo chip (touch) ── */}
          {hud.mult > 1 && touchMode && hud.phase === "playing" && (
            <div className="pointer-events-none absolute left-1/2 top-20 z-30 -translate-x-1/2">
              <div className="panel animate-pulse px-3 py-1.5">
                <span className="font-pixel text-[9px] text-[#ffd23a]" style={{ textShadow: "2px 2px 0 #000" }}>COMBO x{hud.mult}</span>
              </div>
            </div>
          )}

          {/* ── banner ── */}
          {hud.banner && hud.phase === "playing" && !hud.paused && !hud.inventoryOpen && (
            <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center">
              <div className="animate-banner text-center">
                <div className="font-pixel text-2xl tracking-wider text-[#f2ead9] sm:text-4xl" style={{ textShadow: "3px 3px 0 #7a1f1f, 6px 6px 0 rgba(0,0,0,.7)" }}>
                  {hud.banner}
                </div>
                {hud.bannerSub && (
                  <div className="font-pixel mt-3 text-[9px] tracking-widest text-[#c9b8e8] sm:text-[11px]" style={{ textShadow: "2px 2px 0 #000" }}>
                    {hud.bannerSub}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── touch controls ── */}
          {touchMode && hud.phase === "playing" && !hud.paused && !hud.inventoryOpen && (
            <>
              <div
                ref={joyZoneRef}
                className="absolute bottom-0 left-0 z-40 h-[70%] w-[58%]"
                style={{ touchAction: "none" }}
                onPointerDown={onJoyDown}
                onPointerMove={onJoyMove}
                onPointerUp={onJoyEnd}
                onPointerCancel={onJoyEnd}
              />
              {joy.active && (
                <div className="pointer-events-none absolute z-40" style={{ left: joy.ox - 52, top: joy.oy - 52 }}>
                  <div className="h-[104px] w-[104px] rounded-full border-4 border-[#4a3f66] bg-[#1c1630]/60" />
                  <div
                    className="absolute h-12 w-12 rounded-full border-2 border-[#171224] bg-[#6ee07a]/80"
                    style={{ left: 26 + joy.dx, top: 26 + joy.dy, boxShadow: "2px 2px 0 #000" }}
                  />
                </div>
              )}
              <button
                className="absolute bottom-6 right-5 z-40 flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#171224] text-[#ffe9b0] sm:h-24 sm:w-24"
                style={{
                  background: attackHeld ? "#c94a3a" : "#8e2222",
                  boxShadow: attackHeld ? "0 1px 0 #000" : "0 4px 0 #4a0f0f",
                  transform: attackHeld ? "translateY(3px)" : "none",
                  touchAction: "none",
                }}
                aria-label="Attack"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setAttack(true);
                }}
                onPointerUp={() => setAttack(false)}
                onPointerCancel={() => setAttack(false)}
                onPointerLeave={() => setAttack(false)}
                onContextMenu={(e) => e.preventDefault()}
              >
                <Swords className="h-9 w-9 sm:h-11 sm:w-11" strokeWidth={2.2} />
              </button>
            </>
          )}

          {/* ── menu overlay ── */}
          {hud.phase === "menu" && (
            <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-2 bg-[#0b0912]/72 p-4 backdrop-blur-[1px] sm:gap-3">
              <img src="/assets/emblem.png" alt="" className="pixelated w-28 sm:w-40 animate-float" />
              <h1 className="text-center font-pixel text-xl leading-relaxed text-[#f2ead9] sm:text-3xl" style={{ textShadow: "3px 3px 0 #7a1f1f, 6px 6px 0 #000" }}>
                STRONGHOLD
                <br />
                <span className="text-[#d23c3c]">CRUSADER</span>
              </h1>
              <p className="font-pixel text-[7px] tracking-widest text-[#9d8fc4] sm:text-[10px]">DEFEND THE KEEP · SURVIVE THE HORDE</p>

              <div className="panel flex items-center gap-2 px-2 py-1">
                <button
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setSelectedLevel((lv) => Math.max(1, lv - 1));
                  }}
                  disabled={selectedLevel <= 1}
                  className="pixel-btn flex h-6 w-6 items-center justify-center bg-[#2a2340] p-0 text-[#f2ead9] disabled:opacity-40"
                  aria-label="Previous level"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="font-pixel min-w-[104px] text-center text-[8px] text-[#ffd23a] sm:text-[9px]">
                  LEVEL {String(selectedLevel).padStart(2, "0")}/{MAX_CAMPAIGN_LEVEL}
                </span>
                <button
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setSelectedLevel((lv) => Math.min(MAX_CAMPAIGN_LEVEL, lv + 1));
                  }}
                  disabled={selectedLevel >= MAX_CAMPAIGN_LEVEL}
                  className="pixel-btn flex h-6 w-6 items-center justify-center bg-[#2a2340] p-0 text-[#f2ead9] disabled:opacity-40"
                  aria-label="Next level"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-1 flex flex-wrap items-center justify-center gap-2 sm:mt-1 sm:gap-3">
                <button onClick={startGame} className="pixel-btn bg-[#d23c3c] px-6 py-2.5 text-xs text-white sm:px-9 sm:py-3.5 sm:text-base">
                  BEGIN THE CRUSADE
                </button>
                <button
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setApkOpen(true);
                  }}
                  className="pixel-btn flex items-center gap-2 bg-[#2c4f33] px-4 py-2.5 text-[9px] text-[#d6ffdd] sm:px-5 sm:py-3.5 sm:text-[10px]"
                >
                  <Smartphone className="h-4 w-4 text-[#6ee07a]" />
                  <span>GET APK</span>
                </button>
              </div>
              <p className="font-pixel animate-blink text-[7px] text-[#8a7ba8] sm:text-[8px]">PRESS ENTER</p>

              <div className="mt-1 flex flex-col gap-2 sm:flex-row sm:gap-6">
                <div className="panel flex items-center gap-2 px-3 py-2">
                  <Keyboard className="h-4 w-4 text-[#b8a9d6]" />
                  <span className="font-pixel text-[7px] leading-relaxed text-[#c9b8e8] sm:text-[8px]">
                    WASD / ARROWS — MOVE
                    <br />
                    SPACE — ATTACK · I — INVENTORY
                  </span>
                </div>
                {touchMode && (
                  <div className="panel flex items-center gap-2 px-3 py-2">
                    <Pointer className="h-4 w-4 text-[#b8a9d6]" />
                    <span className="font-pixel text-[7px] leading-relaxed text-[#c9b8e8] sm:text-[8px]">
                      DRAG LEFT SIDE — MOVE
                      <br />
                      TAP SWORD — ATTACK
                    </span>
                  </div>
                )}
              </div>

              {hud.best > 0 && (
                <div className="mt-1 flex items-center gap-2">
                  <Trophy className="h-3.5 w-3.5 text-[#ffd23a]" />
                  <span className="font-pixel text-[8px] text-[#ffd23a]">BEST {String(hud.best).padStart(6, "0")}</span>
                </div>
              )}
            </div>
          )}

          {/* ── pause overlay ── */}
          {hud.phase === "playing" && hud.paused && !hud.inventoryOpen && (
            <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-[#0b0912]/80 p-4">
              <div className="font-pixel text-xl text-[#f2ead9] sm:text-2xl" style={{ textShadow: "3px 3px 0 #000" }}>PAUSED</div>
              <div className="flex flex-col items-center gap-2.5 sm:flex-row">
                <button onClick={togglePause} className="pixel-btn bg-[#3f9e4d] px-6 py-2.5 text-xs text-white">RESUME</button>
                <button onClick={startGame} className="pixel-btn bg-[#4a3f66] px-6 py-2.5 text-xs text-white">RESTART</button>
                <button onClick={quitToMenu} className="pixel-btn bg-[#2a2340] px-6 py-2.5 text-xs text-white">MENU</button>
              </div>
            </div>
          )}

          {/* ── inventory overlay ── */}
          <InventoryModal
            hud={hud}
            onClose={() => engine()?.closeInventory()}
            onBuyUpgrade={buyUpgrade}
            onBuyItem={buyItem}
            onUseItem={(k) => useItem(k)}
            onUpgradeCastle={() => engine()?.upgradeCastle()}
            onReturnCastle={() => engine()?.returnToCastle()}
          />

          {/* ── game over overlay ── */}
          {hud.phase === "gameover" && (
            <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-[#140909]/82 p-4 sm:gap-4">
              <div className="font-pixel text-center text-lg leading-relaxed text-[#ff5a4a] sm:text-2xl" style={{ textShadow: "3px 3px 0 #000" }}>
                {hud.gameOverReason ?? "GAME OVER"}
              </div>
              <p className="font-pixel text-[7px] tracking-widest text-[#b58a8a] sm:text-[9px]">LEVEL {hud.level} · {hud.remaining} FOES REMAIN</p>

              <div className="panel flex flex-col items-center px-8 py-3">
                <div className="font-pixel text-[7px] tracking-widest text-[#9d8fc4]">FINAL SCORE</div>
                <div className="font-pixel text-2xl text-[#ffd23a] sm:text-3xl" style={{ textShadow: "2px 2px 0 #000" }}>
                  {String(hud.score).padStart(6, "0")}
                </div>
                {hud.score >= hud.best && hud.score > 0 && (
                  <div className="font-pixel mt-1 animate-pulse text-[8px] text-[#6ee07a]">NEW BEST!</div>
                )}
                <div className="font-pixel mt-1 flex items-center gap-1.5 text-[7px] text-[#8a7ba8]">
                  <Trophy className="h-3 w-3" /> BEST {String(hud.best).padStart(6, "0")}
                </div>
              </div>

              <div className="flex flex-col items-center gap-2.5 sm:flex-row">
                <button onClick={startGame} className="pixel-btn flex items-center gap-2 bg-[#d23c3c] px-6 py-3 text-xs text-white">
                  <RotateCcw className="h-4 w-4" /> PLAY AGAIN
                </button>
                <button onClick={quitToMenu} className="pixel-btn flex items-center gap-2 bg-[#2a2340] px-6 py-3 text-xs text-white">
                  <Home className="h-4 w-4" /> MENU
                </button>
              </div>
              <p className="font-pixel animate-blink text-[7px] text-[#8a7ba8]">PRESS ENTER TO RETRY</p>
            </div>
          )}
        </div>

        {/* footer */}
        <div className="font-pixel mt-3 flex flex-wrap items-center justify-center gap-3 text-[7px] tracking-wider text-[#5c4f7e] sm:gap-4 sm:text-[8px]">
          {!touchMode && (
            <>
              <span>WASD — MOVE</span>
              <span>SPACE — ATTACK</span>
              <span>C — CASTLE</span>
              <span>I — INVENTORY</span>
              <span>P — PAUSE</span>
              <span>M — MUTE</span>
            </>
          )}
          <button
            onClick={() => setApkOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 text-[#6ee07a] hover:underline"
          >
            <Smartphone className="h-3 w-3" /> ANDROID / APK PACKAGER
          </button>
        </div>
      </div>

      <ApkModal
        open={apkOpen}
        onClose={() => setApkOpen(false)}
        installPrompt={installPrompt}
        onTriggerInstall={triggerInstall}
        isInstalled={isInstalled}
      />
    </div>
  );
}
