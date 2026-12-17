import React, { useCallback, useEffect, useRef, useState } from 'react';
import { WakeMode } from '../types';

interface BlackoutOverlayProps {
  wakeMode: WakeMode;
  onWake: () => void;
}

const ARM_COOLDOWN_MS = 380;
const TWO_FINGER_HOLD_MS = 1500;
const MOUSE_HOLD_MS = 1400;

export const BlackoutOverlay: React.FC<BlackoutOverlayProps> = ({
  wakeMode,
  onWake,
}) => {
  const [unlockProgress, setUnlockProgress] = useState(0);
  const [ringCenter, setRingCenter] = useState<{ x: number; y: number } | null>(null);
  const [desktopHint, setDesktopHint] = useState(false);

  const mountedAtRef = useRef<number>(performance.now());
  const lastTouchTimeRef = useRef<number>(0);
  const activeTouchesRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const holdRafRef = useRef<number | null>(null);
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const mouseDownRef = useRef(false);
  const hintTimerRef = useRef<number | null>(null);

  const isArmed = () => performance.now() - mountedAtRef.current >= ARM_COOLDOWN_MS;

  const cancelHold = useCallback(() => {
    if (holdRafRef.current !== null) {
      cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    setUnlockProgress(0);
    setRingCenter(null);
  }, []);

  const triggerWake = useCallback(() => {
    cancelHold();
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(20);
    }
    onWake();
  }, [cancelHold, onWake]);

  const startHoldTimer = useCallback(
    (durationMs: number, center: { x: number; y: number }) => {
      cancelHold();
      setRingCenter(center);
      const start = performance.now();

      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / durationMs);
        setUnlockProgress(progress);
        if (progress >= 1) {
          triggerWake();
          return;
        }
        holdRafRef.current = requestAnimationFrame(step);
      };
      holdRafRef.current = requestAnimationFrame(step);
    },
    [cancelHold, triggerWake]
  );

  // Keyboard shortcuts (Dim: Space/Escape; Combo: ArrowUp+ArrowDown or VolumeUp+VolumeDown where passed)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isArmed()) return;
      pressedKeysRef.current.add(e.code);
      pressedKeysRef.current.add(e.key);

      if (wakeMode === 'dim') {
        if (e.key === 'Escape' || e.key === ' ') {
          e.preventDefault();
          triggerWake();
        }
        return;
      }

      const keys = pressedKeysRef.current;
      const bothVolume =
        (keys.has('AudioVolumeUp') && keys.has('AudioVolumeDown')) ||
        (keys.has('VolumeUp') && keys.has('VolumeDown'));
      const bothArrows =
        (keys.has('ArrowUp') && keys.has('ArrowDown')) ||
        (keys.has('ShiftLeft') && keys.has('Space')) ||
        (keys.has('ShiftRight') && keys.has('Space'));

      if (bothVolume || bothArrows) {
        e.preventDefault();
        triggerWake();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      pressedKeysRef.current.delete(e.code);
      pressedKeysRef.current.delete(e.key);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [wakeMode, triggerWake]);

  useEffect(() => {
    return () => {
      cancelHold();
      if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    };
  }, [cancelHold]);

  const computeMidpoint = (touches: Map<number, { x: number; y: number }>) => {
    let sumX = 0;
    let sumY = 0;
    touches.forEach((pt) => {
      sumX += pt.x;
      sumY += pt.y;
    });
    const count = Math.max(1, touches.size);
    return { x: sumX / count, y: sumY / count };
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    lastTouchTimeRef.current = performance.now();
    if (!isArmed()) return;

    if (wakeMode === 'dim') {
      e.preventDefault();
      triggerWake();
      return;
    }

    // Combo mode: strictly 2-finger simultaneous hold (1.5s) — single pocket touches are ignored
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      activeTouchesRef.current.set(t.identifier, { x: t.clientX, y: t.clientY });
    }

    if (activeTouchesRef.current.size >= 2) {
      const center = computeMidpoint(activeTouchesRef.current);
      startHoldTimer(TWO_FINGER_HOLD_MS, center);
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (activeTouchesRef.current.has(t.identifier)) {
        activeTouchesRef.current.set(t.identifier, { x: t.clientX, y: t.clientY });
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    lastTouchTimeRef.current = performance.now();
    for (let i = 0; i < e.changedTouches.length; i++) {
      activeTouchesRef.current.delete(e.changedTouches[i].identifier);
    }

    if (wakeMode === 'combo' && activeTouchesRef.current.size < 2) {
      cancelHold();
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const now = performance.now();
    if (!isArmed()) return;
    if (now - lastTouchTimeRef.current < 800) return;

    if (wakeMode === 'dim') {
      triggerWake();
      return;
    }

    mouseDownRef.current = true;
    setDesktopHint(true);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setDesktopHint(false), 2400);

    startHoldTimer(MOUSE_HOLD_MS, { x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => {
    if (mouseDownRef.current) {
      mouseDownRef.current = false;
      cancelHold();
    }
  };

  const ringRadius = 34;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - unlockProgress);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={
        wakeMode === 'dim'
          ? 'ScreenSet active. Tap anywhere to wake screen.'
          : 'ScreenSet pocket-safe blackout active. Hold two fingers for 1.5 seconds to wake screen.'
      }
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      className="fixed inset-0 z-[100] bg-black select-none touch-none cursor-default focus:outline-none"
    >
      {/* Golden unlock progress ring */}
      {ringCenter && unlockProgress > 0.04 && (
        <div
          style={{
            left: ringCenter.x,
            top: ringCenter.y,
            transform: 'translate(-50%, -50%)',
          }}
          className="pointer-events-none fixed"
          aria-hidden="true"
        >
          <svg width="84" height="84" viewBox="0 0 84 84" className="-rotate-90">
            <circle
              cx="42"
              cy="42"
              r={ringRadius}
              stroke="rgba(232, 196, 118, 0.14)"
              strokeWidth="3"
              fill="none"
            />
            <circle
              cx="42"
              cy="42"
              r={ringRadius}
              stroke="rgba(232, 196, 118, 0.6)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              fill="none"
            />
          </svg>
        </div>
      )}

      {desktopHint && wakeMode === 'combo' && (
        <div className="pointer-events-none fixed bottom-8 left-1/2 -translate-x-1/2 text-center text-xs text-[#6B6559]">
          Combo active — hold click, or press ↑ + ↓ to wake
        </div>
      )}
    </div>
  );
};
