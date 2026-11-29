import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMobileCameraDistanceScale,
  computeResponsiveFov,
  detectMobileTouchDevice,
  isBrowserEdgeTouchGesture,
  isPortraitViewport,
  resolveViewportDimensions,
  shouldShowLandscapePrompt,
} from './orientation';

test('detectMobileTouchDevice identifies phones and touch tablets in both portrait and landscape', () => {
  // Phone portrait & landscape
  assert.equal(
    detectMobileTouchDevice({
      width: 390,
      height: 844,
      maxTouchPoints: 5,
      hasTouchEvent: true,
      hasCoarsePointer: true,
      hasFinePointer: false,
    }),
    true
  );
  assert.equal(
    detectMobileTouchDevice({
      width: 844,
      height: 390,
      maxTouchPoints: 5,
      hasTouchEvent: true,
      hasCoarsePointer: true,
      hasFinePointer: false,
    }),
    true
  );

  // Touch tablet portrait & landscape (keeps mobile status across rotation)
  assert.equal(
    detectMobileTouchDevice({
      width: 768,
      height: 1024,
      maxTouchPoints: 5,
      hasTouchEvent: true,
      hasCoarsePointer: true,
      hasFinePointer: false,
    }),
    true
  );
  assert.equal(
    detectMobileTouchDevice({
      width: 1024,
      height: 768,
      maxTouchPoints: 5,
      hasTouchEvent: true,
      hasCoarsePointer: true,
      hasFinePointer: false,
    }),
    true
  );
});

test('detectMobileTouchDevice never forces desktop browsers or fine-pointer laptops into mobile mode', () => {
  // Standard desktop
  assert.equal(
    detectMobileTouchDevice({
      width: 1440,
      height: 900,
      maxTouchPoints: 0,
      hasTouchEvent: false,
      hasCoarsePointer: false,
      hasFinePointer: true,
    }),
    false
  );

  // Narrow non-touch desktop browser window
  assert.equal(
    detectMobileTouchDevice({
      width: 390,
      height: 844,
      maxTouchPoints: 0,
      hasTouchEvent: false,
      hasCoarsePointer: false,
      hasFinePointer: true,
    }),
    false
  );

  // Large touchscreen laptop with mouse/trackpad primary pointer
  assert.equal(
    detectMobileTouchDevice({
      width: 1440,
      height: 900,
      maxTouchPoints: 10,
      hasTouchEvent: true,
      hasCoarsePointer: false,
      hasFinePointer: true,
    }),
    false
  );
});

test('isPortraitViewport and shouldShowLandscapePrompt enforce landscape-only on mobile touch devices', () => {
  assert.equal(isPortraitViewport(390, 844), true);
  assert.equal(isPortraitViewport(844, 390), false);
  assert.equal(isPortraitViewport(1440, 900), false);

  assert.equal(shouldShowLandscapePrompt(true, true), true);
  assert.equal(shouldShowLandscapePrompt(true, false), false);
  assert.equal(shouldShowLandscapePrompt(false, true), false);
  assert.equal(shouldShowLandscapePrompt(false, false), false);
});

test('computeResponsiveFov and computeMobileCameraDistanceScale frame mobile screens closer while keeping desktop unchanged', () => {
  assert.equal(computeResponsiveFov(1440, 900, false), 60);
  assert.equal(computeResponsiveFov(844, 320, true), 52);
  assert.equal(computeResponsiveFov(844, 390, true), 54);
  assert.equal(computeResponsiveFov(915, 412, true), 54);
  assert.equal(computeResponsiveFov(1024, 768, true), 58);

  assert.equal(computeMobileCameraDistanceScale(1440, 900, false), 1);
  assert.equal(computeMobileCameraDistanceScale(844, 390, true), 0.8);
  assert.equal(computeMobileCameraDistanceScale(1024, 768, true), 0.94);
});

test('resolveViewportDimensions prefers full inner dimensions in fullscreen or pinch-zoom and visualViewport otherwise', () => {
  assert.deepEqual(
    resolveViewportDimensions({
      innerWidth: 844,
      innerHeight: 390,
      visualWidth: 844,
      visualHeight: 320,
      visualScale: 1,
      isFullscreen: true,
    }),
    { width: 844, height: 390 }
  );

  assert.deepEqual(
    resolveViewportDimensions({
      innerWidth: 844,
      innerHeight: 390,
      visualWidth: 422,
      visualHeight: 195,
      visualScale: 2,
      isFullscreen: false,
    }),
    { width: 844, height: 390 }
  );

  assert.deepEqual(
    resolveViewportDimensions({
      innerWidth: 844,
      innerHeight: 390,
      visualWidth: 844,
      visualHeight: 332,
      visualScale: 1,
      isFullscreen: false,
    }),
    { width: 844, height: 332 }
  );
});

test('isBrowserEdgeTouchGesture yields top and bottom edge swipes to browser chrome while keeping center canvas active', () => {
  assert.equal(isBrowserEdgeTouchGesture({ clientY: 8, viewportHeight: 390 }), true);
  assert.equal(isBrowserEdgeTouchGesture({ clientY: 24, viewportHeight: 390 }), true);
  assert.equal(isBrowserEdgeTouchGesture({ clientY: 375, viewportHeight: 390 }), true);
  assert.equal(isBrowserEdgeTouchGesture({ clientY: 195, viewportHeight: 390 }), false);
  assert.equal(isBrowserEdgeTouchGesture({ clientY: 25, viewportHeight: 390 }), false);
  assert.equal(isBrowserEdgeTouchGesture({ clientY: 10, viewportHeight: 0 }), false);
});

