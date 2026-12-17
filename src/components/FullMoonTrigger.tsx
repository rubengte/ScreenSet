import React, { useEffect, useRef, useState } from 'react';
import { Moon, Shield } from 'lucide-react';
import { WakeMode } from '../types';
import { FullMoonIcon } from './FullMoonIcon';

interface FullMoonTriggerProps {
  size: number;
  opacity: number;
  wakeMode: WakeMode;
  moonPos: { x: number; y: number };
  stageRef: React.RefObject<HTMLDivElement | null>;
  onDim: () => void;
  onChangeMode: (mode: WakeMode) => void;
  onChangePos: (pos: { x: number; y: number }) => void;
}

const HOLD_DURATION_MS = 460;
const DRAG_THRESHOLD_PX = 14;

export const FullMoonTrigger: React.FC<FullMoonTriggerProps> = ({
  size,
  opacity,
  wakeMode,
  moonPos,
  stageRef,
  onDim,
  onChangeMode,
  onChangePos,
}) => {
  const [isPressing, setIsPressing] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [hoveredOption, setHoveredOption] = useState<WakeMode | null>(null);

  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const holdTriggeredRef = useRef(false);
  const movedRef = useRef(false);
  const suppressNextClickRef = useRef(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const dimOptionRef = useRef<HTMLButtonElement | null>(null);
  const comboOptionRef = useRef<HTMLButtonElement | null>(null);

  const stopHoldLoop = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHoldProgress(0);
    setIsPressing(false);
  };

  useEffect(() => {
    if (!modeMenuOpen) {
      setHoveredOption(null);
      return;
    }
    const handleOutside = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setModeMenuOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [modeMenuOpen]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const hitTestOption = (clientX: number, clientY: number): WakeMode | null => {
    const checkRect = (el: HTMLElement | null): boolean => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return (
        clientX >= r.left - 6 &&
        clientX <= r.right + 6 &&
        clientY >= r.top - 6 &&
        clientY <= r.bottom + 6
      );
    };
    if (checkRect(dimOptionRef.current)) return 'dim';
    if (checkRect(comboOptionRef.current)) return 'combo';
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    activePointerIdRef.current = e.pointerId;
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    holdTriggeredRef.current = false;
    movedRef.current = false;
    suppressNextClickRef.current = false;
    setIsPressing(true);
    setIsDragging(false);

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported
    }

    const startTime = performance.now();
    const tick = (now: number) => {
      if (movedRef.current || holdTriggeredRef.current) return;
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / HOLD_DURATION_MS);
      setHoldProgress(progress);

      if (progress >= 1) {
        holdTriggeredRef.current = true;
        suppressNextClickRef.current = true;
        setHoldProgress(0);
        setIsPressing(false);
        setModeMenuOpen(true);

        // Release pointer capture so user can slide finger directly over Dim or Combo
        if (activePointerIdRef.current !== null) {
          try {
            e.currentTarget.releasePointerCapture(activePointerIdRef.current);
          } catch {
            // Ignore
          }
        }

        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          navigator.vibrate(18);
        }
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    // If menu just opened via hold, let finger slide over Dim / Combo options
    if (holdTriggeredRef.current) {
      setHoveredOption(hitTestOption(e.clientX, e.clientY));
      return;
    }

    if (!pointerStartRef.current) return;
    const dx = e.clientX - pointerStartRef.current.x;
    const dy = e.clientY - pointerStartRef.current.y;
    const dist = Math.hypot(dx, dy);

    if (!movedRef.current && dist > DRAG_THRESHOLD_PX) {
      movedRef.current = true;
      suppressNextClickRef.current = true;
      setIsDragging(true);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setHoldProgress(0);
    }

    if (movedRef.current && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const rawX = ((e.clientX - rect.left) / rect.width) * 100;
      const rawY = ((e.clientY - rect.top) / rect.height) * 100;
      const clampedX = Math.max(16, Math.min(84, rawX));
      const clampedY = Math.max(20, Math.min(80, rawY));
      onChangePos({ x: clampedX, y: clampedY });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const wasMoved = movedRef.current;
    const wasHoldTriggered = holdTriggeredRef.current;
    const pickedBySlide = wasHoldTriggered ? hitTestOption(e.clientX, e.clientY) : null;

    pointerStartRef.current = null;
    activePointerIdRef.current = null;
    setIsDragging(false);
    stopHoldLoop();

    if (wasHoldTriggered) {
      if (pickedBySlide) {
        onChangeMode(pickedBySlide);
        setModeMenuOpen(false);
        setHoveredOption(null);
      }
      // Otherwise keep menu open so the user can tap Dim or Combo freely
      return;
    }

    if (wasMoved) {
      return;
    }

    // Standard tap
    suppressNextClickRef.current = true;
    if (modeMenuOpen) {
      setModeMenuOpen(false);
    } else {
      onDim();
    }
  };

  const handlePointerCancel = () => {
    pointerStartRef.current = null;
    activePointerIdRef.current = null;
    setIsDragging(false);
    setHoveredOption(null);
    stopHoldLoop();
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    // Keyboard / assistive activation fallback when pointer events weren't used
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      e.preventDefault();
      return;
    }
    if (modeMenuOpen) {
      setModeMenuOpen(false);
    } else {
      onDim();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      suppressNextClickRef.current = true;
      onDim();
    } else if (e.key.toLowerCase() === 'm') {
      e.preventDefault();
      setModeMenuOpen((prev) => !prev);
    }
  };

  const ringSize = size + 20;
  const ringRadius = ringSize / 2 - 3;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeOffset = ringCircumference * (1 - holdProgress);

  const openBelow = moonPos.y < 45;

  return (
    <div
      ref={containerRef}
      style={{
        left: `${moonPos.x}%`,
        top: `${moonPos.y}%`,
        transform: 'translate(-50%, -50%)',
      }}
      className="absolute z-20 flex flex-col items-center"
    >
      <div className="relative flex items-center justify-center">
        {/* Hold progress ring */}
        {holdProgress > 0.08 && (
          <svg
            width={ringSize}
            height={ringSize}
            viewBox={`0 0 ${ringSize} ${ringSize}`}
            className="pointer-events-none absolute -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={ringRadius}
              stroke="rgba(244, 239, 230, 0.16)"
              strokeWidth="2.5"
              fill="none"
            />
            <circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={ringRadius}
              stroke="#E8C476"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={strokeOffset}
              fill="none"
            />
          </svg>
        )}

        {/* Full Moon interactive button */}
        <button
          type="button"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onClick={handleClick}
          onKeyDown={handleKeyDown}
          onContextMenu={(e) => {
            // Suppress browser context menu on mobile long-press without toggling modeMenuOpen
            e.preventDefault();
          }}
          aria-label={`Activate ScreenSet blackout (${wakeMode === 'dim' ? 'Dim tap-to-wake' : 'Combo pocket-safe'} mode). Hold to switch mode.`}
          className={`group relative flex items-center justify-center rounded-full touch-none select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E8C476] transition-transform duration-150 ${
            isPressing && !isDragging ? 'scale-95' : 'hover:scale-[1.03]'
          } ${isDragging ? 'cursor-grabbing' : 'cursor-pointer'}`}
          style={{
            minWidth: 48,
            minHeight: 48,
            WebkitTouchCallout: 'none',
            filter: `drop-shadow(0 0 ${Math.round(size * 0.24)}px rgba(244, 239, 230, ${
              0.22 * opacity
            }))`,
          }}
        >
          <FullMoonIcon size={size} opacity={opacity} />
        </button>
      </div>

      {/* Hold-moon quick mode selector (supports both slide-and-release AND tap after release) */}
      {modeMenuOpen && (
        <div
          role="dialog"
          aria-label="Choose wake mode"
          className={`absolute ${
            openBelow ? 'top-full mt-4' : 'bottom-full mb-4'
          } z-30 w-56 rounded-2xl border border-white/20 bg-[#0F131E]/95 p-1.5 shadow-2xl backdrop-blur-md`}
        >
          <button
            ref={dimOptionRef}
            type="button"
            onClick={() => {
              onChangeMode('dim');
              setModeMenuOpen(false);
            }}
            className={`flex w-full min-h-[48px] items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
              hoveredOption === 'dim'
                ? 'bg-[#E8C476]/30 text-[#F4EFE6]'
                : wakeMode === 'dim'
                ? 'bg-[#E8C476]/15 text-[#F4EFE6]'
                : 'text-[#A6B0C3] hover:bg-white/5 hover:text-[#F4EFE6]'
            }`}
          >
            <Moon className="h-4 w-4 shrink-0 text-[#E8C476]" />
            <div className="min-w-0">
              <div className="text-sm font-medium leading-tight">Dim</div>
              <div className="text-xs text-[#8D97AB]">Tap screen to wake</div>
            </div>
          </button>

          <button
            ref={comboOptionRef}
            type="button"
            onClick={() => {
              onChangeMode('combo');
              setModeMenuOpen(false);
            }}
            className={`mt-1 flex w-full min-h-[48px] items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
              hoveredOption === 'combo'
                ? 'bg-[#E8C476]/30 text-[#F4EFE6]'
                : wakeMode === 'combo'
                ? 'bg-[#E8C476]/15 text-[#F4EFE6]'
                : 'text-[#A6B0C3] hover:bg-white/5 hover:text-[#F4EFE6]'
            }`}
          >
            <Shield className="h-4 w-4 shrink-0 text-[#E8C476]" />
            <div className="min-w-0">
              <div className="text-sm font-medium leading-tight">Combo</div>
              <div className="text-xs text-[#8D97AB]">2-finger pocket unlock</div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
};
