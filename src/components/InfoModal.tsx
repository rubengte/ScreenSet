import React, { useEffect } from 'react';
import { BatteryCharging, Download, Layers, ShieldCheck, X } from 'lucide-react';

interface InfoModalProps {
  open: boolean;
  onClose: () => void;
  onOpenInstall: () => void;
}

export const InfoModal: React.FC<InfoModalProps> = ({
  open,
  onClose,
  onOpenInstall,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="screenset-info-title"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/15 bg-[#0F131E] p-6 shadow-2xl sm:rounded-3xl"
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-white/15 sm:hidden" />

        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="screenset-info-title"
              className="font-display text-xl font-semibold text-[#F4EFE6]"
            >
              ScreenSet
            </h2>
            <p className="mt-1 text-xs text-[#8D97AB]">
              Version 1.0 · Created by Ruben
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#9AA5B8] transition-colors hover:bg-white/10 hover:text-[#F4EFE6] cursor-pointer"
            aria-label="Close info"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#C6CFE0]">
          Sunset for your screen. Places a customizable Full Moon over your apps so you can turn
          AMOLED pixels pure black with one tap—keeping your phone and active apps awake without
          locking or draining your battery.
        </p>

        <div className="mt-5 space-y-3 text-sm leading-relaxed text-[#C6CFE0]">
          <div className="rounded-2xl border border-white/10 bg-[#0A0E18] p-4">
            <div className="flex items-center gap-2.5 font-medium text-[#F4EFE6]">
              <ShieldCheck className="h-4 w-4 text-[#E8C476]" />
              <span>Safe Opt-In APK Download</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#9AA5B8]">
              Because browsers cannot float controls over other apps, tapping Install App downloads
              the ScreenSet Android APK directly from this server. Zero ads, zero tracking, 100% local.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0A0E18] p-4">
            <div className="flex items-center gap-2.5 font-medium text-[#F4EFE6]">
              <Layers className="h-4 w-4 text-[#E8C476]" />
              <span>1. Allow &ldquo;Display over other apps&rdquo;</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#9AA5B8]">
              Lets the Full Moon float cleanly above maps, trackers, and browsers so you can dim
              your screen without leaving the app you are using.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0A0E18] p-4">
            <div className="flex items-center gap-2.5 font-medium text-[#F4EFE6]">
              <BatteryCharging className="h-4 w-4 text-[#E8C476]" />
              <span>2. Set Battery Saver to &ldquo;No restrictions&rdquo;</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#9AA5B8]">
              On Xiaomi MIUI / Android, setting Battery saver to No restrictions prevents the system
              from closing the floating Full Moon while your phone is in your pocket.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <a
            href="/screenset-host.html"
            download="index.html"
            className="inline-flex min-h-[40px] items-center gap-2 text-xs font-medium text-[#9AA5B8] hover:text-[#F4EFE6] transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-[#E8C476]" />
            Download standalone HTML for WebHostMost
          </a>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenInstall();
            }}
            className="rounded-xl bg-[#E8C476] px-5 py-2.5 text-sm font-semibold text-[#07090F] transition-colors hover:bg-[#F0D38E] cursor-pointer"
          >
            Install App
          </button>
        </div>
      </div>
    </div>
  );
};
