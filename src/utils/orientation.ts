export interface OrientationViewportSnapshot {
  width: number;
  height: number;
  maxTouchPoints: number;
  hasTouchEvent: boolean;
  hasCoarsePointer: boolean;
  hasFinePointer: boolean;
}

export type OrientationLockResult = 'locked' | 'unsupported' | 'denied';

export function isPortraitViewport(width: number, height: number): boolean {
  if (!Number.isFinite(width) || !Number.isFinite(height)) return false;
  if (width <= 0 || height <= 0) return false;
  return height > width;
}

/**
 * Distinguishes touch phones and touch tablets from desktop browsers (including
 * resized narrow desktop windows and large fine-pointer touchscreen laptops).
 * Uses min/max viewport dimensions so rotating a tablet between portrait (768x1024)
 * and landscape (1024x768) keeps its mobile/touch classification consistent.
 */
export function detectMobileTouchDevice(snapshot: OrientationViewportSnapshot): boolean {
  const { width, height, maxTouchPoints, hasTouchEvent, hasCoarsePointer, hasFinePointer } =
    snapshot;
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return false;
  }

  const hasTouchCapability = hasTouchEvent || maxTouchPoints > 0 || hasCoarsePointer;
  if (!hasTouchCapability) {
    return false;
  }

  const minDim = Math.min(width, height);
  const maxDim = Math.max(width, height);

  // Desktop touchscreen monitors / laptops usually have primary fine pointer and large viewport
  if (hasFinePointer && !hasCoarsePointer && maxDim >= 1200) {
    return false;
  }

  return minDim <= 900 && maxDim <= 1368;
}

export function shouldShowLandscapePrompt(isMobileTouch: boolean, isPortrait: boolean): boolean {
  return isMobileTouch && isPortrait;
}

/**
 * Identifies touches originating along the top or bottom browser-chrome edge zone
 * so 3D camera orbit yields subtle vertical swipe gestures to the device browser.
 */
export function isBrowserEdgeTouchGesture(params: {
  clientY: number;
  viewportHeight: number;
  topMarginPx?: number;
  bottomMarginPx?: number;
}): boolean {
  const { clientY, viewportHeight, topMarginPx = 24, bottomMarginPx = 18 } = params;
  if (!Number.isFinite(clientY) || !Number.isFinite(viewportHeight) || viewportHeight <= 0) {
    return false;
  }
  return clientY <= topMarginPx || clientY >= viewportHeight - bottomMarginPx;
}

export function resolveViewportDimensions(params: {
  innerWidth: number;
  innerHeight: number;
  visualWidth?: number | null;
  visualHeight?: number | null;
  visualScale?: number | null;
  isFullscreen?: boolean;
}): { width: number; height: number } {
  const safeInnerW = Math.max(1, Math.round(params.innerWidth || 1));
  const safeInnerH = Math.max(1, Math.round(params.innerHeight || 1));

  if (params.isFullscreen) {
    return { width: safeInnerW, height: safeInnerH };
  }

  const scale = params.visualScale ?? 1;
  const zoomed = Number.isFinite(scale) && Math.abs(scale - 1) > 0.05;
  if (zoomed || !params.visualWidth || !params.visualHeight) {
    return { width: safeInnerW, height: safeInnerH };
  }

  return {
    width: Math.max(1, Math.round(params.visualWidth)),
    height: Math.max(1, Math.round(params.visualHeight)),
  };
}

/**
 * Computes comfortable vertical FOV for desktop and mobile landscape viewports so the
 * 3D museum and couple fill phone screens warmly without vertical cropping or wide-angle shrink.
 */
export function computeResponsiveFov(
  width: number,
  height: number,
  isMobileTouch: boolean
): number {
  if (!isMobileTouch || width <= 0 || height <= 0 || height > width) {
    return 60;
  }
  const aspect = width / height;
  if (height <= 355 && aspect >= 2.25) {
    return 52;
  }
  if (height <= 460 && aspect >= 1.7) {
    return 54;
  }
  if (height <= 540 && aspect >= 1.5) {
    return 56;
  }
  return 58;
}

/**
 * Brings the default third-person follow camera slightly closer on small mobile screens
 * so characters and architecture feel crisp and readable without altering desktop framing.
 */
export function computeMobileCameraDistanceScale(
  width: number,
  height: number,
  isMobileTouch: boolean
): number {
  if (!isMobileTouch || width <= 0 || height <= 0 || height > width) {
    return 1;
  }
  if (height <= 460) {
    return 0.8;
  }
  if (height <= 600) {
    return 0.88;
  }
  return 0.94;
}

export function readBrowserViewportSnapshot(): OrientationViewportSnapshot {
  if (typeof window === 'undefined') {
    return {
      width: 1440,
      height: 900,
      maxTouchPoints: 0,
      hasTouchEvent: false,
      hasCoarsePointer: false,
      hasFinePointer: true,
    };
  }

  const hasCoarsePointer =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false;
  const hasFinePointer =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: fine)').matches
      : false;

  return {
    width: window.innerWidth,
    height: window.innerHeight,
    maxTouchPoints: typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0,
    hasTouchEvent: 'ontouchstart' in window,
    hasCoarsePointer,
    hasFinePointer,
  };
}

export async function tryLockLandscapeOrientation(): Promise<OrientationLockResult> {
  if (typeof window === 'undefined' || typeof screen === 'undefined') {
    return 'unsupported';
  }
  const orientation = screen.orientation as
    | (ScreenOrientation & { lock?: (mode: string) => Promise<void> })
    | undefined;
  if (!orientation || typeof orientation.lock !== 'function') {
    return 'unsupported';
  }
  try {
    const result = await Promise.race<OrientationLockResult>([
      orientation.lock('landscape').then(
        () => 'locked',
        () => 'denied'
      ),
      new Promise<OrientationLockResult>((resolve) => {
        window.setTimeout(() => resolve('denied'), 600);
      }),
    ]);
    return result;
  } catch {
    return 'denied';
  }
}
