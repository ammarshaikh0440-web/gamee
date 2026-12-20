import {
  X,
  Users,
  Crosshair,
  Swords,
  Shield,
  Coins,
  FlaskConical,
  Hammer,
  Flag,
  Castle,
  CornerDownLeft,
} from "lucide-react";
import {
  CASTLE_COSTS,
  ITEM_COSTS,
  MAX_ARCHERS,
  MAX_CASTLE,
  MAX_GEAR,
  UPGRADE_COSTS,
  type HudState,
  type ItemKey,
  type UpgradeKey,
} from "../game/engine";

interface InventoryModalProps {
  hud: HudState;
  onClose: () => void;
  onBuyUpgrade: (key: UpgradeKey) => void;
  onBuyItem: (key: ItemKey) => void;
  onUseItem: (key: ItemKey) => void;
  onUpgradeCastle: () => void;
  onReturnCastle: () => void;
}

export default function InventoryModal({
  hud,
  onClose,
  onBuyUpgrade,
  onBuyItem,
  onUseItem,
  onUpgradeCastle,
  onReturnCastle,
}: InventoryModalProps) {
  if (!hud.inventoryOpen || hud.phase !== "playing") return null;

  const castleMaxed = hud.castleLevel >= MAX_CASTLE;
  const castleCost = castleMaxed ? null : CASTLE_COSTS[hud.castleLevel - 1];
  const carriedTotal = hud.carriedWood + hud.carriedStone + hud.carriedIron;
  const canUpgradeCastle =
    castleCost !== null &&
    hud.gold >= castleCost.gold &&
    hud.vaultWood >= castleCost.wood &&
    hud.vaultStone >= castleCost.stone &&
    hud.vaultIron >= castleCost.iron;

  const upgrades: {
    key: UpgradeKey;
    label: string;
    stat: string;
    current: number;
    max: number;
    cost: number | null;
    progressLabel: string;
    accent: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: "soldier",
      label: "SOLDIER",
      stat: "ARMY KNIGHT",
      current: hud.army,
      max: hud.maxArmy,
      cost: hud.army < hud.maxArmy ? UPGRADE_COSTS.soldier[hud.army - 1] : null,
      progressLabel:
        hud.army < hud.maxArmy ? `${hud.army} -> ${hud.army + 1}` : `${hud.army}/${hud.maxArmy} MAX`,
      accent: "text-[#9fd3ff]",
      icon: <Users className="h-4 w-4 text-[#9fd3ff]" strokeWidth={2.4} />,
    },
    {
      key: "archer",
      label: "ARCHER",
      stat: "KEEP BOW",
      current: hud.archers,
      max: MAX_ARCHERS,
      cost: hud.archers < MAX_ARCHERS ? UPGRADE_COSTS.archer[hud.archers] : null,
      progressLabel:
        hud.archers < MAX_ARCHERS
          ? `${hud.archers} -> ${hud.archers + 1}`
          : `${hud.archers}/${MAX_ARCHERS} MAX`,
      accent: "text-[#6ee07a]",
      icon: <Crosshair className="h-4 w-4 text-[#6ee07a]" strokeWidth={2.4} />,
    },
    {
      key: "blade",
      label: "BLADE",
      stat: "+1 DMG +4 RNG",
      current: hud.blade,
      max: MAX_GEAR,
      cost: hud.blade < MAX_GEAR ? UPGRADE_COSTS.blade[hud.blade - 1] : null,
      progressLabel:
        hud.blade < MAX_GEAR ? `LV ${hud.blade} -> ${hud.blade + 1}` : `LV ${hud.blade} MAX`,
      accent: "text-[#ffd23a]",
      icon: <Swords className="h-4 w-4 text-[#ffd23a]" strokeWidth={2.4} />,
    },
    {
      key: "armor",
      label: "ARMOR",
      stat: "+25 HP -8% DMG",
      current: hud.armor,
      max: MAX_GEAR,
      cost: hud.armor < MAX_GEAR ? UPGRADE_COSTS.armor[hud.armor - 1] : null,
      progressLabel:
        hud.armor < MAX_GEAR ? `LV ${hud.armor} -> ${hud.armor + 1}` : `LV ${hud.armor} MAX`,
      accent: "text-[#c9b8e8]",
      icon: <Shield className="h-4 w-4 text-[#c9b8e8]" strokeWidth={2.4} />,
    },
  ];

  const items: {
    key: ItemKey;
    label: string;
    hotkey: string;
    desc: string;
    count: number;
    cost: number;
    icon: React.ReactNode;
    useBg: string;
  }[] = [
    {
      key: "potion",
      label: "POTION",
      hotkey: "Q",
      desc: "+45 HP",
      count: hud.potions,
      cost: ITEM_COSTS.potion,
      icon: <FlaskConical className="h-3.5 w-3.5 text-[#ff6b7a]" strokeWidth={2.4} />,
      useBg: "bg-[#8e2222]",
    },
    {
      key: "repair",
      label: "REPAIR",
      hotkey: "R",
      desc: "+35 KEEP",
      count: hud.repairs,
      cost: ITEM_COSTS.repair,
      icon: <Hammer className="h-3.5 w-3.5 text-[#9fd3ff]" strokeWidth={2.4} />,
      useBg: "bg-[#2a5c8a]",
    },
    {
      key: "banner",
      label: "BANNER",
      hotkey: "E",
      desc: "10S RAGE",
      count: hud.banners,
      cost: ITEM_COSTS.banner,
      icon: <Flag className="h-3.5 w-3.5 text-[#ffd23a]" strokeWidth={2.4} />,
      useBg: "bg-[#9c6a16]",
    },
  ];

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#07050d]/80 p-2 backdrop-blur-[1px] sm:p-3"
      onClick={onClose}
    >
      <div
        className="panel relative flex max-h-full w-full max-w-[660px] flex-col overflow-hidden text-[#f2ead9]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* header */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#3a3054] bg-[#140f22] px-3 py-2 sm:px-4">
          <div className="flex items-center gap-3">
            <h2
              className="font-pixel text-[9px] tracking-wider text-[#f2ead9] sm:text-xs"
              style={{ textShadow: "2px 2px 0 #000" }}
            >
              INVENTORY
            </h2>
            <div className="flex items-center gap-1.5 border-2 border-[#0e0b18] bg-[#211a34] px-2 py-1">
              <Coins className="h-3 w-3 text-[#ffd23a]" />
              <span className="font-pixel text-[8px] text-[#ffd23a] sm:text-[9px]">{hud.gold}G</span>
            </div>
            <div className="hidden items-center gap-1.5 border-2 border-[#0e0b18] bg-[#211a34] px-2 py-1 sm:flex">
              <Users className="h-3 w-3 text-[#9fd3ff]" />
              <span className="font-pixel text-[8px] text-[#9fd3ff]">
                ARMY {hud.army}/{hud.maxArmy}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="pixel-btn flex h-7 w-7 items-center justify-center bg-[#2a2340] p-0 text-[#e6dcf8]"
            aria-label="Close inventory"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* scrollable body */}
        <div className="overflow-y-auto p-2.5 sm:p-3.5">
          {/* Castle Keep Upgrade */}
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-pixel text-[7px] tracking-widest text-[#ffd23a] sm:text-[8px]">
              CASTLE STRONGHOLD
            </span>
            <span className="font-pixel text-[6px] text-[#6e618d] sm:text-[7px]">
              GAME PAUSED · [I] CLOSE
            </span>
          </div>

          <div
            className="mb-3 border-2 border-[#0e0b18] bg-[#1e1830] p-2 sm:p-2.5"
            style={{ boxShadow: "inset 0 0 0 1px #32284c" }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#0e0b18] bg-[#120e1f]">
                  <Castle className="h-4 w-4 text-[#ffd23a]" strokeWidth={2.4} />
                </div>
                <div>
                  <div className="font-pixel text-[8px] text-[#f2ead9] sm:text-[9px]">
                    CASTLE LV {hud.castleLevel}/{MAX_CASTLE}
                  </div>
                  <div className="font-pixel mt-0.5 text-[6px] text-[#9d8fc4]">
                    {castleMaxed ? "ROYAL CITADEL MAXED" : "+HP · +BOW DMG · LV3+ REGEN"}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="border border-[#0e0b18] bg-[#120e1f] px-2 py-1">
                  <div className="font-pixel text-[5px] text-[#8a7ba8]">VAULT</div>
                  <div className="font-pixel mt-0.5 flex items-center gap-1.5 text-[6px] sm:text-[7px]">
                    <span className="text-[#d9a066]">{hud.vaultWood}W</span>
                    <span className="text-[#c9cddb]">{hud.vaultStone}S</span>
                    <span className="text-[#9fd3ff]">{hud.vaultIron}I</span>
                  </div>
                </div>

                {(carriedTotal > 0 || hud.zoneName !== "CASTLE") && (
                  <button
                    onClick={() => {
                      onReturnCastle();
                      onClose();
                    }}
                    className="pixel-btn flex items-center gap-1 bg-[#2a5c8a] px-2 py-1.5 text-[6px] text-white sm:text-[7px]"
                    title="Return to Castle & deposit pack (C)"
                  >
                    <CornerDownLeft className="h-3 w-3" />
                    <span>{carriedTotal > 0 ? `DEPOSIT ${carriedTotal}` : "RETURN"}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="my-2 flex gap-1">
              {Array.from({ length: MAX_CASTLE }).map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1.5 flex-1 border border-[#0e0b18] ${
                    idx < hud.castleLevel ? "bg-[#ffd23a]" : "bg-[#120e1f]"
                  }`}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-pixel text-[6px] text-[#c9b8e8] sm:text-[7px]">
                {castleCost ? (
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[#8a7ba8]">NEED:</span>
                    <span className={hud.vaultWood >= castleCost.wood ? "text-[#6ee07a]" : "text-[#d9a066]"}>
                      {castleCost.wood}W
                    </span>
                    <span className={hud.vaultStone >= castleCost.stone ? "text-[#6ee07a]" : "text-[#c9cddb]"}>
                      {castleCost.stone}S
                    </span>
                    <span className={hud.vaultIron >= castleCost.iron ? "text-[#6ee07a]" : "text-[#9fd3ff]"}>
                      {castleCost.iron}I
                    </span>
                    <span className={hud.gold >= castleCost.gold ? "text-[#6ee07a]" : "text-[#ffd23a]"}>
                      {castleCost.gold}G
                    </span>
                  </span>
                ) : (
                  <span className="text-[#ffd23a]">ALL DEFENSES AT MAXIMUM</span>
                )}
              </div>

              <button
                onClick={onUpgradeCastle}
                disabled={!canUpgradeCastle}
                className={`pixel-btn px-3 py-1.5 text-[7px] sm:text-[8px] ${
                  castleMaxed
                    ? "cursor-default bg-[#282238] text-[#6e618d] opacity-75"
                    : canUpgradeCastle
                    ? "bg-[#d4961a] text-[#151021]"
                    : "cursor-not-allowed bg-[#2c2540] text-[#7c6f98] opacity-80"
                }`}
              >
                {castleMaxed ? "MAXED" : `UPGRADE LV ${hud.castleLevel + 1}`}
              </button>
            </div>
          </div>

          {/* Army & Gear */}
          <div className="mb-1.5 flex items-center justify-between">
            <span className="font-pixel text-[7px] tracking-widest text-[#9d8fc4] sm:text-[8px]">
              ARMY &amp; GEAR
            </span>
            {carriedTotal > 0 && (
              <span className="font-pixel text-[6px] text-[#ffd23a] sm:text-[7px]">
                PACK: {hud.carriedWood}W {hud.carriedStone}S {hud.carriedIron}I
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
            {upgrades.map((u) => {
              const maxed = u.cost === null;
              const canBuy = u.cost !== null && hud.gold >= u.cost;
              return (
                <div
                  key={u.key}
                  className="flex flex-col justify-between border-2 border-[#0e0b18] bg-[#1e1830] p-2 sm:p-2.5"
                  style={{ boxShadow: "inset 0 0 0 1px #32284c" }}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center border-2 border-[#0e0b18] bg-[#120e1f] sm:h-8 sm:w-8">
                        {u.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="font-pixel truncate text-[8px] text-[#f2ead9] sm:text-[9px]">
                          {u.label}
                        </div>
                        <div className="font-pixel mt-0.5 truncate text-[6px] text-[#9d8fc4] sm:text-[7px]">
                          {u.stat}
                        </div>
                      </div>
                    </div>
                    <div className={`font-pixel shrink-0 text-[7px] sm:text-[8px] ${u.accent}`}>
                      {u.progressLabel}
                    </div>
                  </div>

                  {/* level pips */}
                  <div className="my-2 flex gap-1">
                    {Array.from({ length: u.max }).map((_, idx) => (
                      <div
                        key={idx}
                        className={`h-1.5 flex-1 border border-[#0e0b18] ${
                          idx < u.current ? "bg-[#6ee07a]" : "bg-[#120e1f]"
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    onClick={() => onBuyUpgrade(u.key)}
                    disabled={!canBuy}
                    className={`pixel-btn w-full py-1.5 text-[7px] sm:py-2 sm:text-[8px] ${
                      maxed
                        ? "cursor-default bg-[#282238] text-[#6e618d] opacity-75"
                        : canBuy
                        ? "bg-[#3f9e4d] text-white"
                        : "cursor-not-allowed bg-[#2c2540] text-[#7c6f98] opacity-80"
                    }`}
                  >
                    {maxed ? "MAXED" : `UPGRADE · ${u.cost}G`}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Item Bag */}
          <div className="mb-1.5 mt-3 flex items-center justify-between">
            <span className="font-pixel text-[7px] tracking-widest text-[#9d8fc4] sm:text-[8px]">
              ITEM BAG
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {items.map((item) => {
              const canBuy = hud.gold >= item.cost;
              const canUse = item.count > 0;
              return (
                <div
                  key={item.key}
                  className="flex flex-col justify-between border-2 border-[#0e0b18] bg-[#1e1830] p-2"
                  style={{ boxShadow: "inset 0 0 0 1px #32284c" }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5">
                      {item.icon}
                      <span className="font-pixel text-[7px] text-[#f2ead9] sm:text-[8px]">
                        {item.label}
                      </span>
                    </div>
                    <span className="font-pixel border border-[#0e0b18] bg-[#120e1f] px-1 py-0.5 text-[7px] text-[#ffd23a]">
                      x{item.count}
                    </span>
                  </div>
                  <div className="font-pixel my-1.5 text-[6px] text-[#9d8fc4] sm:text-[7px]">
                    {item.desc} · [{item.hotkey}]
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      onClick={() => onUseItem(item.key)}
                      disabled={!canUse}
                      className={`pixel-btn px-1 py-1 text-[6px] sm:text-[7px] ${
                        canUse
                          ? `${item.useBg} text-white`
                          : "cursor-not-allowed bg-[#241e33] text-[#6a5f82] opacity-75"
                      }`}
                    >
                      USE
                    </button>
                    <button
                      onClick={() => onBuyItem(item.key)}
                      disabled={!canBuy}
                      className={`pixel-btn px-1 py-1 text-[6px] sm:text-[7px] ${
                        canBuy
                          ? "bg-[#3f9e4d] text-white"
                          : "cursor-not-allowed bg-[#241e33] text-[#6a5f82] opacity-75"
                      }`}
                    >
                      {item.cost}G
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
