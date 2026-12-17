import React, { useEffect, useState } from 'react';
import { BatteryCharging, Download, Layers, ShieldCheck, Smartphone, X } from 'lucide-react';

interface InstallModalProps {
  open: boolean;
  onClose: () => void;
  isPWAInstallable: boolean;
  isPWAInstalled: boolean;
  isIOS: boolean;
  onInstallPWA: () => Promise<boolean>;
}

export const InstallModal: React.FC<InstallModalProps> = ({
  open,
  onClose,
  isPWAInstallable,
  isPWAInstalled,
  isIOS,
  onInstallPWA,
}) => {
  const [downloadState, setDownloadState] = useState<'idle' | 'checking' | 'missing'>('idle');
  const [showIOSSteps, setShowIOSSteps] = useState(false);

  useEffect(() => {
    if (!open) {
      setDownloadState('idle');
      setShowIOSSteps(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleDownloadAPK = async () => {
    setDownloadState('checking');
    try {
      const res = await fetch('/ScreenSet.apk', { method: 'HEAD' });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && !contentType.includes('text/html')) {
        setDownloadState('idle');
        const link = document.createElement('a');
        link.href = '/ScreenSet.apk';
        link.download = 'ScreenSet.apk';
        document.body.appendChild(link);
        link.click();
        link.remove();
        return;
      }
      setDownloadState('missing');
    } catch {
      setDownloadState('missing');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/15 bg-[#0F131E] p-6 shadow-2xl sm:rounded-3xl"
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-white/15 sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="install-modal-title"
              className="font-display text-xl font-semibold text-[#F4EFE6]"
            >
              Install ScreenSet
            </h2>
            <p className="mt-1 text-xs text-[#8D97AB]">
              Android Overlay App · ScreenSet.apk
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#9AA5B8] transition-colors hover:bg-white/10 hover:text-[#F4EFE6] cursor-pointer"
            aria-label="Close install dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#C6CFE0]">
          To float the Full Moon on top of your trackers, maps, and browser without putting them to
          sleep, ScreenSet installs as a lightweight native Android app.
        </p>

        <div className="mt-4 space-y-2.5 rounded-2xl border border-white/10 bg-[#0A0E18] p-4 text-xs leading-relaxed text-[#9AA5B8]">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#E8C476]" />
            <span>
              <strong className="text-[#F4EFE6]">Safe opt-in file:</strong> Downloads directly from
              this host—no ads, no accounts, no tracking.
            </span>
          </div>
          <div className="flex items-start gap-2.5">
            <Layers className="mt-0.5 h-4 w-4 shrink-0 text-[#E8C476]" />
            <span>
              <strong className="text-[#F4EFE6]">After installing:</strong> Allow{' '}
              <em>Display over other apps</em> so the Full Moon floats everywhere.
            </span>
          </div>
          <div className="flex items-start gap-2.5">
            <BatteryCharging className="mt-0.5 h-4 w-4 shrink-0 text-[#E8C476]" />
            <span>
              <strong className="text-[#F4EFE6]">Keep alive in pocket:</strong> Set Battery saver
              to <em>No restrictions</em> on Xiaomi / Android.
            </span>
          </div>
        </div>

        {downloadState === 'missing' && (
          <div className="mt-4 rounded-xl border border-[#E8C476]/30 bg-[#E8C476]/10 px-4 py-3 text-xs leading-relaxed text-[#F4EFE6]">
            <strong>ScreenSet.apk</strong> is not uploaded to this host yet. Once the Android APK
            is compiled and placed alongside this page as <code className="font-mono-tabular">ScreenSet.apk</code>,
            this button will download it directly.
          </div>
        )}

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            disabled={downloadState === 'checking'}
            onClick={() => void handleDownloadAPK()}
            className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#E8C476] px-4 py-3 text-sm font-semibold text-[#07090F] transition-colors hover:bg-[#F0D38E] disabled:opacity-60 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>{downloadState === 'checking' ? 'Checking package…' : 'Download ScreenSet.apk'}</span>
          </button>

          {!isPWAInstalled && isPWAInstallable && (
            <button
              type="button"
              onClick={() => {
                void onInstallPWA().then((ok) => {
                  if (ok) onClose();
                });
              }}
              className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-[#F4EFE6] transition-colors hover:bg-white/10 cursor-pointer"
            >
              <Smartphone className="h-3.5 w-3.5 text-[#E8C476]" />
              <span>Install Web Preview (PWA)</span>
            </button>
          )}

          {!isPWAInstalled && isIOS && (
            <button
              type="button"
              onClick={() => setShowIOSSteps((prev) => !prev)}
              className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-medium text-[#F4EFE6] transition-colors hover:bg-white/10 cursor-pointer"
            >
              <Smartphone className="h-3.5 w-3.5 text-[#E8C476]" />
              <span>iOS Safari Add to Home Screen</span>
            </button>
          )}

          {showIOSSteps && (
            <p className="rounded-xl border border-white/10 bg-[#0A0E18] px-3.5 py-2.5 text-xs leading-relaxed text-[#9AA5B8]">
              1. Tap Share in Safari. 2. Tap Add to Home Screen. (Note: Android APK is required for
              system-wide overlay above other apps.)
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
