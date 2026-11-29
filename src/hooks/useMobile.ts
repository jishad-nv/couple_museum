import { useEffect } from 'react';
import { useGameStore } from '../store/gameStore';
import {
  detectMobileTouchDevice,
  isPortraitViewport,
  readBrowserViewportSnapshot,
  resolveViewportDimensions,
} from '../utils/orientation';
import { isFullscreenActive, subscribeFullscreenChange } from '../utils/fullscreen';

function syncCssViewportDimensions(): { width: number; height: number } {
  const vv = window.visualViewport;
  const dims = resolveViewportDimensions({
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    visualWidth: vv?.width,
    visualHeight: vv?.height,
    visualScale: vv?.scale,
    isFullscreen: isFullscreenActive(),
  });
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--app-width', `${dims.width}px`);
  rootStyle.setProperty('--app-height', `${dims.height}px`);
  return dims;
}

export function useMobile() {
  const setIsMobile = useGameStore((s) => s.setIsMobile);
  const setIsPortrait = useGameStore((s) => s.setIsPortrait);
  const setJoystickInput = useGameStore((s) => s.setJoystickInput);

  useEffect(() => {
    let rafId = 0;
    let settleTimer1 = 0;
    let settleTimer2 = 0;

    const syncViewportState = () => {
      const dims = syncCssViewportDimensions();
      const snap = {
        ...readBrowserViewportSnapshot(),
        width: dims.width,
        height: dims.height,
      };
      const mobile = detectMobileTouchDevice(snap);
      const portrait = isPortraitViewport(snap.width, snap.height);

      setIsMobile(mobile);
      setIsPortrait(portrait);

      if (mobile && portrait) {
        setJoystickInput({ x: 0, y: 0 });
      }
    };

    const scheduleSync = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(syncViewportState);
      window.clearTimeout(settleTimer1);
      window.clearTimeout(settleTimer2);
      settleTimer1 = window.setTimeout(syncViewportState, 140);
      settleTimer2 = window.setTimeout(syncViewportState, 360);
    };

    syncViewportState();

    window.addEventListener('resize', scheduleSync);
    window.addEventListener('orientationchange', scheduleSync);
    window.visualViewport?.addEventListener('resize', scheduleSync);
    window.visualViewport?.addEventListener('scroll', scheduleSync);
    const unsubFs = subscribeFullscreenChange(() => scheduleSync());

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleTimer1);
      window.clearTimeout(settleTimer2);
      window.removeEventListener('resize', scheduleSync);
      window.removeEventListener('orientationchange', scheduleSync);
      window.visualViewport?.removeEventListener('resize', scheduleSync);
      window.visualViewport?.removeEventListener('scroll', scheduleSync);
      unsubFs();
    };
  }, [setIsMobile, setIsPortrait, setJoystickInput]);
}

