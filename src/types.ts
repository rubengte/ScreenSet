export type WakeMode = 'dim' | 'combo';

export interface ScreenSetSettings {
  moonSize: number; // 56 to 168 px
  moonOpacity: number; // 0.15 to 1.0
  wakeMode: WakeMode;
  keepWakeLock: boolean;
  enterFullscreen: boolean;
  moonPos: { x: number; y: number }; // percentage 16..84 within stage
}

export const DEFAULT_SETTINGS: ScreenSetSettings = {
  moonSize: 108,
  moonOpacity: 0.9,
  wakeMode: 'dim',
  keepWakeLock: true,
  enterFullscreen: true,
  moonPos: { x: 50, y: 48 },
};
