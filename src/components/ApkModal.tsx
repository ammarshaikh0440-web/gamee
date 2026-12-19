import { useState } from "react";
import { X, Smartphone, Download, Copy, Check, Terminal, Globe, ShieldCheck } from "lucide-react";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface ApkModalProps {
  open: boolean;
  onClose: () => void;
  installPrompt: BeforeInstallPromptEvent | null;
  onTriggerInstall: () => Promise<void>;
  isInstalled: boolean;
}

const CAPACITOR_CONFIG = `{
  "appId": "com.strongholdcrusader.retro",
  "appName": "Stronghold Crusader",
  "webDir": "dist",
  "bundledWebRuntime": false,
  "android": {
    "backgroundColor": "#0b0912",
    "allowMixedContent": false,
    "captureInput": true
  }
}
`;

const BUILD_APK_SH = `#!/usr/bin/env bash
set -euo pipefail

echo "Building Stronghold Crusader web bundle..."
npm install
npm run build

echo "Installing Capacitor Android..."
npm install @capacitor/core @capacitor/cli @capacitor/android

if [ ! -d "android" ]; then
  npx cap add android
fi
npx cap sync android

echo "Compiling Android APK via Gradle..."
cd android
chmod +x gradlew
./gradlew assembleDebug

echo ""
echo "Done! Your APK is ready at:"
echo "  android/app/build/outputs/apk/debug/app-debug.apk"
`;

const GITHUB_WORKFLOW_YML = `name: Build Android APK

on:
  push:
    branches: [main, master]
  workflow_dispatch:

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - uses: actions/setup-java@v4
        with:
          distribution: "temurin"
          java-version: "21"
      - uses: android-actions/setup-android@v3
      - name: Build web app & APK
        run: |
          npm install
          npm run build
          npm install @capacitor/core @capacitor/cli @capacitor/android
          npx cap add android
          npx cap sync android
          cd android && chmod +x gradlew && ./gradlew assembleDebug
      - uses: actions/upload-artifact@v4
        with:
          name: StrongholdCrusader-APK
          path: android/app/build/outputs/apk/debug/app-debug.apk
`;

const CLI_SNIPPET = `npm install
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android && npx cap sync android
cd android && ./gradlew assembleDebug`;

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function ApkModal({
  open,
  onClose,
  installPrompt,
  onTriggerInstall,
  isInstalled,
}: ApkModalProps) {
  const [tab, setTab] = useState<"pwa" | "online" | "capacitor">("pwa");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!open) return null;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      /* clipboard blocked */
    }
  };

  const currentUrl = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06040b]/85 p-3 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="panel relative flex max-h-[92vh] w-full max-w-[600px] flex-col overflow-hidden text-[#e6dcf8]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#2e2545] bg-[#161126] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Smartphone className="h-4 w-4 text-[#6ee07a]" />
            <h2 className="font-pixel text-[10px] tracking-wider text-[#ffd23a] sm:text-xs">
              ANDROID &amp; APK PACKAGER
            </h2>
          </div>
          <button
            onClick={onClose}
            className="pixel-btn flex h-7 w-7 items-center justify-center bg-[#2a2340] p-0 text-[#d7c9f2]"
            aria-label="Close"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Status strip */}
        <div className="flex flex-wrap items-center gap-2 border-b-2 border-[#231c36] bg-[#120d20] px-4 py-2 text-[9px] text-[#9d8fc4]">
          <span className="inline-flex items-center gap-1 rounded bg-[#1d2e22] px-2 py-0.5 font-sans text-[11px] font-medium text-[#6ee07a]">
            <ShieldCheck className="h-3.5 w-3.5" /> PWA Manifest Ready
          </span>
          <span className="inline-flex items-center gap-1 rounded bg-[#1d2e22] px-2 py-0.5 font-sans text-[11px] font-medium text-[#6ee07a]">
            Offline SW Ready
          </span>
          <span className="inline-flex items-center gap-1 rounded bg-[#1d2e22] px-2 py-0.5 font-sans text-[11px] font-medium text-[#6ee07a]">
            Android Icons (192/512)
          </span>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 border-b-2 border-[#2e2545] bg-[#151024]">
          <button
            onClick={() => setTab("pwa")}
            className={`flex items-center justify-center gap-1.5 px-2 py-2.5 font-pixel text-[7px] transition-colors sm:text-[8px] ${
              tab === "pwa"
                ? "border-b-2 border-[#6ee07a] bg-[#211a36] text-[#6ee07a]"
                : "text-[#8a7ba8] hover:text-[#d7c9f2]"
            }`}
          >
            <Smartphone className="h-3.5 w-3.5 shrink-0" />
            <span>ANDROID APP</span>
          </button>
          <button
            onClick={() => setTab("online")}
            className={`flex items-center justify-center gap-1.5 px-2 py-2.5 font-pixel text-[7px] transition-colors sm:text-[8px] ${
              tab === "online"
                ? "border-b-2 border-[#ffd23a] bg-[#211a36] text-[#ffd23a]"
                : "text-[#8a7ba8] hover:text-[#d7c9f2]"
            }`}
          >
            <Globe className="h-3.5 w-3.5 shrink-0" />
            <span>WEB TO APK</span>
          </button>
          <button
            onClick={() => setTab("capacitor")}
            className={`flex items-center justify-center gap-1.5 px-2 py-2.5 font-pixel text-[7px] transition-colors sm:text-[8px] ${
              tab === "capacitor"
                ? "border-b-2 border-[#ff8a7a] bg-[#211a36] text-[#ff8a7a]"
                : "text-[#8a7ba8] hover:text-[#d7c9f2]"
            }`}
          >
            <Terminal className="h-3.5 w-3.5 shrink-0" />
            <span>BUILD .APK</span>
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto p-4 font-sans text-sm leading-relaxed text-[#d7c9f2]">
          {tab === "pwa" && (
            <div className="space-y-3.5">
              <p className="text-xs text-[#b8a9d6]">
                Stronghold Crusader is configured as an <strong className="text-white">installable fullscreen Android app</strong> with offline caching, landscape layout, and launcher icons.
              </p>

              {isInstalled ? (
                <div className="rounded border-2 border-[#2d5e37] bg-[#16291b] p-3 text-center font-pixel text-[9px] text-[#6ee07a]">
                  INSTALLED AS STANDALONE APP
                </div>
              ) : installPrompt ? (
                <button
                  onClick={onTriggerInstall}
                  className="pixel-btn flex w-full items-center justify-center gap-2 bg-[#3f9e4d] py-3 text-[10px] text-white"
                >
                  <Download className="h-4 w-4" /> INSTALL ON THIS DEVICE
                </button>
              ) : (
                <div className="rounded border-2 border-[#352b52] bg-[#171226] p-3 text-xs space-y-2">
                  <div className="font-pixel text-[8px] text-[#ffd23a]">HOW TO INSTALL ON ANDROID CHROME:</div>
                  <ol className="list-decimal space-y-1 pl-4 text-[#c9b8e8]">
                    <li>Open this game URL in <strong>Chrome on Android</strong>.</li>
                    <li>Tap the <strong>⋮ menu</strong> (top-right corner).</li>
                    <li>Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
                    <li>Launch <strong>Crusader</strong> from your home screen — runs fullscreen &amp; offline!</li>
                  </ol>
                </div>
              )}
            </div>
          )}

          {tab === "online" && (
            <div className="space-y-3.5">
              <p className="text-xs text-[#b8a9d6]">
                Because this app includes a valid <code className="text-[#6ee07a]">manifest.json</code>, <code className="text-[#6ee07a]">sw.js</code>, and 192/512 pixel icons, you can generate a signed Android <strong className="text-white">.apk</strong> online in ~60 seconds with <strong className="text-[#ffd23a]">PWABuilder</strong> (no Android Studio needed):
              </p>

              <div className="rounded border-2 border-[#352b52] bg-[#171226] p-3 text-xs space-y-2">
                <ol className="list-decimal space-y-1.5 pl-4 text-[#c9b8e8]">
                  <li>Copy your live deployed game URL below.</li>
                  <li>
                    Open{" "}
                    <a
                      href="https://www.pwabuilder.com"
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-[#ffd23a] underline"
                    >
                      pwabuilder.com
                    </a>{" "}
                    and paste the URL.
                  </li>
                  <li>
                    Click <strong>Package for Stores → Android → Generate Package</strong>.
                  </li>
                  <li>
                    Download the zip — install the included <code className="text-[#6ee07a]">.apk</code> on your Android phone!
                  </li>
                </ol>
              </div>

              <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1 truncate rounded border-2 border-[#2a2340] bg-[#0f0b1a] px-2.5 py-2 font-mono text-xs text-[#9d8fc4]">
                  {currentUrl}
                </div>
                <button
                  onClick={() => copyText("url", currentUrl)}
                  className="pixel-btn flex shrink-0 items-center gap-1.5 bg-[#4a3f66] px-3 py-2 text-[8px] text-white"
                >
                  {copiedKey === "url" ? <Check className="h-3.5 w-3.5 text-[#6ee07a]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === "url" ? "COPIED" : "COPY URL"}
                </button>
              </div>
            </div>
          )}

          {tab === "capacitor" && (
            <div className="space-y-3">
              <p className="text-xs text-[#b8a9d6]">
                A native Android APK binary requires Java + Android SDK/Gradle (not available inside a browser sandbox). This project already includes <code className="text-[#6ee07a]">capacitor.config.json</code> and a GitHub Actions cloud APK builder:
              </p>

              <div className="relative rounded border-2 border-[#352b52] bg-[#0e0a18] p-2.5">
                <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-[#6ee07a]">
                  {CLI_SNIPPET}
                </pre>
                <button
                  onClick={() => copyText("cli", CLI_SNIPPET)}
                  className="pixel-btn absolute right-2 top-2 flex items-center gap-1 bg-[#2a2340] px-2 py-1 text-[7px] text-[#e6dcf8]"
                >
                  {copiedKey === "cli" ? <Check className="h-3 w-3 text-[#6ee07a]" /> : <Copy className="h-3 w-3" />}
                  {copiedKey === "cli" ? "COPIED" : "COPY"}
                </button>
              </div>

              <div className="font-pixel text-[7px] tracking-wider text-[#9d8fc4]">DOWNLOAD APK BUILD FILES:</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  onClick={() => downloadTextFile("capacitor.config.json", CAPACITOR_CONFIG)}
                  className="pixel-btn flex items-center justify-center gap-1.5 bg-[#2a2340] px-2 py-2 text-[7px] text-[#e6dcf8]"
                >
                  <Download className="h-3.5 w-3.5 text-[#ffd23a]" /> capacitor.config
                </button>
                <button
                  onClick={() => downloadTextFile("build-apk.sh", BUILD_APK_SH)}
                  className="pixel-btn flex items-center justify-center gap-1.5 bg-[#2a2340] px-2 py-2 text-[7px] text-[#e6dcf8]"
                >
                  <Download className="h-3.5 w-3.5 text-[#6ee07a]" /> build-apk.sh
                </button>
                <button
                  onClick={() => downloadTextFile("build-apk.yml", GITHUB_WORKFLOW_YML)}
                  className="pixel-btn flex items-center justify-center gap-1.5 bg-[#2a2340] px-2 py-2 text-[7px] text-[#e6dcf8]"
                >
                  <Download className="h-3.5 w-3.5 text-[#ff8a7a]" /> GitHub Actions
                </button>
              </div>
              <p className="text-[11px] text-[#8a7ba8]">
                Tip: Push this repo to GitHub and open the <strong>Actions</strong> tab — the included <code className="text-[#c9b8e8]">.github/workflows/build-apk.yml</code> automatically compiles and attaches <strong>StrongholdCrusader-APK</strong> for download!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
