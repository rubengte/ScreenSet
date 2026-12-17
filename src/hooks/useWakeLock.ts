import { useCallback, useEffect, useRef, useState } from 'react';

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener: (type: 'release', listener: () => void) => void;
  removeEventListener: (type: 'release', listener: () => void) => void;
}

export function useWakeLock(shouldHold: boolean) {
  const isSupported =
    typeof navigator !== 'undefined' && 'wakeLock' in navigator;

  const isInIframe =
    typeof window !== 'undefined' && window.self !== window.top;

  const [isActive, setIsActive] = useState(false);
  const [fallbackActive, setFallbackActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeSeconds, setActiveSeconds] = useState(0);

  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);

  const stopVideoFallback = useCallback(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (videoRef.current) {
      try {
        videoRef.current.pause();
        const stream = videoRef.current.srcObject as MediaStream | null;
        stream?.getTracks().forEach((track) => track.stop());
        videoRef.current.srcObject = null;
        videoRef.current.remove();
      } catch {
        // Ignore cleanup errors
      }
      videoRef.current = null;
    }
    setFallbackActive(false);
  }, []);

  const startVideoFallback = useCallback(async () => {
    if (videoRef.current) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 2;
      canvas.height = 2;
      const ctx = canvas.getContext('2d');
      const drawDot = () => {
        if (!ctx) return;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, 2, 2);
      };
      drawDot();

      const capture = (
        canvas as HTMLCanvasElement & { captureStream?: (fps?: number) => MediaStream }
      ).captureStream;
      if (!capture) return;

      const stream = capture.call(canvas, 1);
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.loop = true;
      video.srcObject = stream;
      video.setAttribute('aria-hidden', 'true');
      video.style.position = 'fixed';
      video.style.width = '1px';
      video.style.height = '1px';
      video.style.opacity = '0.001';
      video.style.pointerEvents = 'none';
      video.style.bottom = '0';
      video.style.right = '0';
      document.body.appendChild(video);

      fallbackTimerRef.current = window.setInterval(drawDot, 1000);
      await video.play();
      videoRef.current = video;
      setFallbackActive(true);
    } catch {
      stopVideoFallback();
    }
  }, [stopVideoFallback]);

  const releaseWakeLock = useCallback(async () => {
    if (sentinelRef.current && !sentinelRef.current.released) {
      try {
        await sentinelRef.current.release();
      } catch {
        // Ignore release errors when document is already hidden
      }
    }
    sentinelRef.current = null;
    setIsActive(false);
    stopVideoFallback();
  }, [stopVideoFallback]);

  const requestWakeLock = useCallback(async () => {
    if (document.visibilityState !== 'visible') return;

    if (isSupported) {
      if (sentinelRef.current && !sentinelRef.current.released) {
        setIsActive(true);
        setError(null);
        return;
      }

      try {
        const wakeLockApi = (navigator as unknown as {
          wakeLock: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
        }).wakeLock;
        const sentinel = await wakeLockApi.request('screen');
        sentinelRef.current = sentinel;
        setIsActive(true);
        setError(null);
        stopVideoFallback();

        const handleRelease = () => {
          sentinelRef.current = null;
          setIsActive(false);
        };
        sentinel.addEventListener('release', handleRelease);
        return;
      } catch (err) {
        setIsActive(false);
        setError(err instanceof Error ? err.message : 'Wake lock blocked');
      }
    } else {
      setError('Wake Lock API unsupported');
    }

    // Fallback when native Wake Lock is blocked (e.g. iframe policy) or unsupported
    await startVideoFallback();
  }, [isSupported, startVideoFallback, stopVideoFallback]);

  useEffect(() => {
    if (shouldHold) {
      void requestWakeLock();
    } else {
      void releaseWakeLock();
    }
  }, [shouldHold, requestWakeLock, releaseWakeLock]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && shouldHold) {
        void requestWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [shouldHold, requestWakeLock]);

  useEffect(() => {
    return () => {
      void releaseWakeLock();
    };
  }, [releaseWakeLock]);

  useEffect(() => {
    if (!isActive && !fallbackActive) {
      setActiveSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setActiveSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isActive, fallbackActive]);

  return {
    isSupported,
    isActive,
    fallbackActive,
    isInIframe,
    error,
    activeSeconds,
    requestNow: requestWakeLock,
  };
}
