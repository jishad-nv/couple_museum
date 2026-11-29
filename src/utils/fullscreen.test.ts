import test from 'node:test';
import assert from 'node:assert/strict';
import {
  enterMobileImmersiveLandscape,
  exitAppFullscreen,
  isFullscreenActive,
  isFullscreenSupported,
  requestAppFullscreen,
} from './fullscreen';

test('isFullscreenSupported detects standard, webkit, disabled, and missing APIs accurately', () => {
  assert.equal(
    isFullscreenSupported(
      { fullscreenEnabled: true },
      { requestFullscreen: async () => {} }
    ),
    true
  );
  assert.equal(
    isFullscreenSupported(
      { webkitFullscreenEnabled: true },
      { webkitRequestFullscreen: async () => {} }
    ),
    true
  );
  assert.equal(
    isFullscreenSupported(
      { fullscreenEnabled: false },
      { requestFullscreen: async () => {} }
    ),
    false
  );
  assert.equal(isFullscreenSupported({ fullscreenEnabled: true }, {}), false);
});

test('requestAppFullscreen and exitAppFullscreen handle supported, webkit, and denied states cleanly', async () => {
  let entered = false;
  const status1 = await requestAppFullscreen(
    {
      requestFullscreen: async () => {
        entered = true;
      },
    },
    { fullscreenEnabled: true }
  );
  assert.equal(status1, 'entered');
  assert.equal(entered, true);

  const statusUnsupported = await requestAppFullscreen({}, { fullscreenEnabled: false });
  assert.equal(statusUnsupported, 'unsupported');

  const statusDenied = await requestAppFullscreen(
    {
      requestFullscreen: async () => {
        throw new Error('User gesture required');
      },
    },
    { fullscreenEnabled: true }
  );
  assert.equal(statusDenied, 'denied');

  let exited = false;
  const fakeEl = {} as Element;
  assert.equal(isFullscreenActive({ fullscreenElement: fakeEl }), true);
  const exitStatus = await exitAppFullscreen({
    fullscreenElement: fakeEl,
    exitFullscreen: async () => {
      exited = true;
    },
  });
  assert.equal(exitStatus, 'exited');
  assert.equal(exited, true);
});

test('enterMobileImmersiveLandscape requests fullscreen before locking landscape orientation', async () => {
  const callOrder: string[] = [];
  const res = await enterMobileImmersiveLandscape({
    isCurrentlyFullscreen: () => false,
    requestFullscreen: async () => {
      callOrder.push('fullscreen');
      return 'entered';
    },
    lockLandscape: async () => {
      callOrder.push('lock');
      return 'locked';
    },
  });

  assert.deepEqual(callOrder, ['fullscreen', 'lock']);
  assert.deepEqual(res, { fullscreen: 'entered', orientation: 'locked' });

  const alreadyOrder: string[] = [];
  const resAlready = await enterMobileImmersiveLandscape({
    isCurrentlyFullscreen: () => true,
    requestFullscreen: async () => {
      alreadyOrder.push('fullscreen');
      return 'entered';
    },
    lockLandscape: async () => {
      alreadyOrder.push('lock');
      return 'locked';
    },
  });

  assert.deepEqual(alreadyOrder, ['lock']);
  assert.deepEqual(resAlready, { fullscreen: 'entered', orientation: 'locked' });
});

