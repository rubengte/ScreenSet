import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Info, Maximize2, Moon, RotateCcw, Shield, SunMedium } from 'lucide-react';
import { BlackoutOverlay } from './components/BlackoutOverlay';
import { FullMoonTrigger } from './components/FullMoonTrigger';
import { InfoModal } from './components/InfoModal';
import { InstallModal } from './components/InstallModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { StarfieldBackground } from './components/StarfieldStage';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useWakeLock } from './hooks/useWakeLock';
import { DEFAULT_SETTINGS, ScreenSetSettings, WakeMode } from './types';

const STORAGE_KEY = 'screenset:settings:v1';

function loadSettings(): ScreenSetSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ScreenSetSettings>;
    return {
      moonSize: typeof parsed.moonSize === 'number' ? parsed.moonSize : DEFAULT_SETTINGS.moonSize,
      moonOpacity:
        typeof parsed.moonOpacity === 'number' ? parsed.moonOpacity : DEFAULT_SETTINGS.moonOpacity,
      wakeMode: parsed.wakeMode === 'combo' ? 'combo' : 'dim',
      keepWakeLock:
        typeof parsed.keepWakeLock === 'boolean' ? parsed.keepWakeLock : DEFAULT_SETTINGS.keepWakeLock,
      enterFullscreen:
        typeof parsed.enterFullscreen === 'boolean'
          ? parsed.enterFullscreen
          : DEFAULT_SETTINGS.enterFullscreen,
      moonPos: {
        x: typeof parsed.moonPos?.x === 'number' ? parsed.moonPos.x : DEFAULT_SETTINGS.moonPos.x,
        y: typeof parsed.moonPos?.y === 'number' ? parsed.moonPos.y : DEFAULT_SETTINGS.moonPos.y,
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function App() {
  const [settings, setSettings] = useState<ScreenSetSettings>(loadSettings);
  const [isDimmed, setIsDimmed] = useState(false);
  const [lastDimSeconds, setLastDimSeconds] = useState<number | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);

  const dimStartedAtRef = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pwaInstall = usePWAInstall();

  const wakeLock = useWakeLock(settings.keepWakeLock);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  const enterBlackout = useCallback(async () => {
    dimStartedAtRef.current = performance.now();
    setIsDimmed(true);
    if (settings.keepWakeLock) {
      void wakeLock.requestNow();
    }
    if (
      settings.enterFullscreen &&
      document.documentElement.requestFullscreen &&
      !document.fullscreenElement
    ) {
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        // Fullscreen may be blocked outside standalone or certain browsers; blackout still engages
      }
    }
  }, [settings.enterFullscreen, settings.keepWakeLock, wakeLock]);

  const exitBlackout = useCallback(async () => {
    setIsDimmed(false);
    if (dimStartedAtRef.current !== null) {
      const elapsed = Math.max(1, Math.round((performance.now() - dimStartedAtRef.current) / 1000));
      setLastDimSeconds(elapsed);
      dimStartedAtRef.current = null;
    }
    if (document.fullscreenElement && document.exitFullscreen) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore fullscreen exit errors
      }
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && isDimmed && settings.wakeMode === 'dim') {
        void exitBlackout();
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, [isDimmed, settings.wakeMode, exitBlackout]);

  const updateSetting = <K extends keyof ScreenSetSettings>(
    key: K,
    value: ScreenSetSettings[K]
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="min-h-screen bg-[#07090F] text-[#F4EFE6] flex flex-col">
      {/* Top Bar Contract: 3 clean zones (Brand — Nav — 1 Primary Action) */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#07090F]/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          <a
            href="#stage"
            className="font-display text-lg font-semibold tracking-tight text-[#F4EFE6] whitespace-nowrap shrink-0"
          >
            ScreenSet
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm text-[#A6B0C3]">
            <a
              href="#stage"
              className="hover:text-[#F4EFE6] transition-colors whitespace-nowrap shrink-0"
            >
              Full Moon
            </a>
            <a
              href="#controls"
              className="hover:text-[#F4EFE6] transition-colors whitespace-nowrap shrink-0"
            >
              Controls
            </a>
            <button
              type="button"
              onClick={() => setInfoOpen(true)}
              className="hover:text-[#F4EFE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              About
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setInstallOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#E8C476] px-4 py-2 text-xs font-semibold text-[#07090F] transition-colors hover:bg-[#F0D38E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Install App
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-10">
        {/* Intro header */}
        <section className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F4EFE6] sm:text-4xl [text-wrap:balance]">
              Sunset for your screen.
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#9AA5B8] sm:text-base">
              Tap the Full Moon to turn AMOLED pixels pure black while keeping your phone awake.
              Hold the moon to switch between instant tap wake and pocket-safe 2-finger unlock.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#8D97AB] shrink-0">
            <span>{settings.wakeMode === 'dim' ? 'Dim mode' : 'Combo · 2-finger wake'}</span>
            <span aria-hidden="true">·</span>
            <span>
              {wakeLock.isActive
                ? 'Wake Lock active'
                : wakeLock.fallbackActive
                ? 'Keep-awake active'
                : 'Wake Lock ready'}
            </span>
          </div>
        </section>

        {/* Two-column workspace: Starry Moon Stage + Minimal Controls */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left: Full Moon Starry Stage */}
          <section id="stage" className="lg:col-span-7 flex flex-col">
            <div
              ref={stageRef}
              className="relative min-h-[380px] sm:min-h-[460px] lg:flex-1 overflow-hidden rounded-3xl border border-white/10 bg-[#05070D]"
            >
              <StarfieldBackground />

              <FullMoonTrigger
                size={settings.moonSize}
                opacity={settings.moonOpacity}
                wakeMode={settings.wakeMode}
                moonPos={settings.moonPos}
                stageRef={stageRef}
                onDim={() => void enterBlackout()}
                onChangeMode={(mode: WakeMode) => updateSetting('wakeMode', mode)}
                onChangePos={(pos) => updateSetting('moonPos', pos)}
              />

              {/* Subtle quiet bottom guidance inside stage */}
              <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-4">
                <p className="text-center text-xs text-[#8D97AB]/90">
                  Tap moon to dim · Hold moon to switch Dim / Combo · Drag to place
                </p>
              </div>
            </div>
          </section>

          {/* Right: Essential Controls */}
          <aside
            id="controls"
            className="lg:col-span-5 flex flex-col justify-between gap-6 rounded-3xl border border-white/10 bg-[#0F131E] p-6"
          >
            <div className="space-y-6">
              {/* Control deck heading with clean Info circle trigger */}
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-medium text-[#F4EFE6]">Moon Controls</h2>
                <button
                  type="button"
                  onClick={() => setInfoOpen(true)}
                  aria-label="About ScreenSet and Android setup"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[#9AA5B8] transition-colors hover:bg-white/10 hover:text-[#F4EFE6] cursor-pointer"
                >
                  <Info className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Size Slider */}
              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="moon-size-slider" className="font-medium text-[#F4EFE6]">
                    Moon Size
                  </label>
                  <span className="font-mono-tabular text-xs text-[#E8C476]">
                    {settings.moonSize} px
                  </span>
                </div>
                <input
                  id="moon-size-slider"
                  type="range"
                  min={56}
                  max={168}
                  step={2}
                  value={settings.moonSize}
                  onChange={(e) => updateSetting('moonSize', Number(e.target.value))}
                  className="lunar-slider mt-2"
                />
              </div>

              {/* Opacity Slider */}
              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="moon-opacity-slider" className="font-medium text-[#F4EFE6]">
                    Moon Opacity
                  </label>
                  <span className="font-mono-tabular text-xs text-[#E8C476]">
                    {Math.round(settings.moonOpacity * 100)}%
                  </span>
                </div>
                <input
                  id="moon-opacity-slider"
                  type="range"
                  min={0.15}
                  max={1}
                  step={0.05}
                  value={settings.moonOpacity}
                  onChange={(e) => updateSetting('moonOpacity', Number(e.target.value))}
                  className="lunar-slider mt-2"
                />
              </div>

              <hr className="border-white/10" />

              {/* Wake Mode Segmented Control */}
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#F4EFE6]">Wake Mode</span>
                  <span className="text-xs text-[#8D97AB]">Or hold the moon</span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl bg-[#07090F] p-1 border border-white/10">
                  <button
                    type="button"
                    onClick={() => updateSetting('wakeMode', 'dim')}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      settings.wakeMode === 'dim'
                        ? 'bg-[#1A2133] text-[#F4EFE6]'
                        : 'text-[#8D97AB] hover:text-[#F4EFE6]'
                    }`}
                  >
                    <Moon className="h-4 w-4 text-[#E8C476]" />
                    <span>Dim</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => updateSetting('wakeMode', 'combo')}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      settings.wakeMode === 'combo'
                        ? 'bg-[#1A2133] text-[#F4EFE6]'
                        : 'text-[#8D97AB] hover:text-[#F4EFE6]'
                    }`}
                  >
                    <Shield className="h-4 w-4 text-[#E8C476]" />
                    <span>Combo</span>
                  </button>
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-[#9AA5B8]">
                  {settings.wakeMode === 'dim'
                    ? 'Tap anywhere on the black screen to turn it back on instantly.'
                    : 'Pocket-safe: single touches stay black. Hold 2 fingers for 1.5s to wake.'}
                </p>
              </div>

              <hr className="border-white/10" />

              {/* Essential System Toggles */}
              <div className="space-y-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.keepWakeLock}
                  onClick={() => {
                    const next = !settings.keepWakeLock;
                    updateSetting('keepWakeLock', next);
                    if (next) {
                      void wakeLock.requestNow();
                    }
                  }}
                  className="flex w-full min-h-[44px] items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <SunMedium className="h-4 w-4 shrink-0 text-[#E8C476]" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#F4EFE6]">Keep Screen Awake</div>
                      <div className="text-xs text-[#8D97AB] font-mono-tabular">
                        {wakeLock.isActive
                          ? `Wake Lock active · ${formatDuration(wakeLock.activeSeconds)}${
                              lastDimSeconds !== null ? ` · Last dim ${formatDuration(lastDimSeconds)}` : ''
                            }`
                          : wakeLock.fallbackActive
                          ? `Keep-awake fallback · ${formatDuration(wakeLock.activeSeconds)}${
                              wakeLock.isInIframe ? ' (preview frame)' : ''
                            }`
                          : wakeLock.isInIframe && wakeLock.error
                          ? 'Blocked in preview frame — test on live URL'
                          : wakeLock.error
                          ? `Unavailable (${wakeLock.error})`
                          : wakeLock.isSupported
                          ? 'Prevents sleep & lock while open'
                          : 'Wake Lock unavailable in this view'}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      settings.keepWakeLock ? 'bg-[#E8C476]' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-[#07090F] transition-transform ${
                        settings.keepWakeLock ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </span>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.enterFullscreen}
                  onClick={() => updateSetting('enterFullscreen', !settings.enterFullscreen)}
                  className="flex w-full min-h-[44px] items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Maximize2 className="h-4 w-4 shrink-0 text-[#E8C476]" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#F4EFE6]">Fullscreen Blackout</div>
                      <div className="text-xs text-[#8D97AB]">
                        Covers browser bars during sunset
                      </div>
                    </div>
                  </div>
                  <span
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      settings.enterFullscreen ? 'bg-[#E8C476]' : 'bg-white/15'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-[#07090F] transition-transform ${
                        settings.enterFullscreen ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </span>
                </button>
              </div>
            </div>

            {/* Footer actions inside control panel */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  updateSetting('moonPos', DEFAULT_SETTINGS.moonPos);
                  updateSetting('moonSize', DEFAULT_SETTINGS.moonSize);
                  updateSetting('moonOpacity', DEFAULT_SETTINGS.moonOpacity);
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[#9AA5B8] hover:text-[#F4EFE6] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset moon
              </button>

              <button
                type="button"
                onClick={() => setInstallOpen(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[#E8C476] hover:text-[#F0D38E] transition-colors cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Get Android APK
              </button>
            </div>
          </aside>
        </div>
      </main>

      {/* Pure AMOLED Blackout Overlay */}
      {isDimmed && (
        <BlackoutOverlay
          wakeMode={settings.wakeMode}
          onWake={() => void exitBlackout()}
        />
      )}

      {/* Info Modal (ⓘ) */}
      <InfoModal
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        onOpenInstall={() => setInstallOpen(true)}
      />

      {/* APK Install Modal */}
      <InstallModal
        open={installOpen}
        onClose={() => setInstallOpen(false)}
        isPWAInstallable={pwaInstall.isInstallable}
        isPWAInstalled={pwaInstall.isInstalled}
        isIOS={pwaInstall.isIOS}
        onInstallPWA={pwaInstall.install}
      />

      {/* Offline Status */}
      <OfflineIndicator />
    </div>
  );
}
