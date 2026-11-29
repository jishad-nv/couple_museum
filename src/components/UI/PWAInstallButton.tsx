import { useState } from 'react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { COLORS } from '../../utils/constants';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { canInstallPrompt, isIosInstallable, isStandalone, triggerInstall } = usePWAInstall();
  const [showIosGuide, setShowIosGuide] = useState(false);

  if (isStandalone || (!canInstallPrompt && !isIosInstallable)) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        data-testid="btn-pwa-install"
        aria-label="Install Our Love Museum app"
        title="Install Our Love Museum for fullscreen app mode"
        onClick={() => {
          if (canInstallPrompt) {
            void triggerInstall();
          } else {
            setShowIosGuide(true);
          }
        }}
        style={{
          height: compact ? 32 : 34,
          padding: compact ? '0 10px' : '0 14px',
          borderRadius: 18,
          background: 'rgba(28, 16, 36, 0.88)',
          border: `1px solid rgba(200, 165, 90, 0.45)`,
          color: '#f5dfa6',
          fontSize: compact ? 11 : 11.5,
          fontFamily: 'Georgia, serif',
          letterSpacing: 0.6,
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          whiteSpace: 'nowrap',
          boxShadow: '0 6px 18px rgba(0, 0, 0, 0.35)',
        }}
      >
        <span aria-hidden="true">📲</span>
        <span>{compact ? 'App' : 'Install App'}</span>
      </button>

      {showIosGuide && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="ios-pwa-guide-modal"
          className="ui-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1400,
            background: 'rgba(12, 8, 18, 0.84)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            pointerEvents: 'auto',
          }}
          onClick={() => setShowIosGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(90vw, 360px)',
              background: '#FBF7EE',
              color: '#241917',
              borderRadius: 14,
              border: `1.5px solid ${COLORS.gold}`,
              padding: '20px 22px',
              fontFamily: 'Georgia, serif',
              textAlign: 'center',
              boxShadow: '0 22px 60px rgba(0, 0, 0, 0.58)',
            }}
          >
            <div style={{ fontSize: 10.5, letterSpacing: 2, color: '#8C6828', marginBottom: 6 }}>
              FULLSCREEN APP MODE
            </div>
            <h3 style={{ margin: '0 0 10px', fontSize: 18, fontWeight: 500 }}>
              Add to Home Screen
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: 13, lineHeight: 1.55, color: '#5A4843' }}>
              Tap the Safari <strong>Share</strong> icon and choose{' '}
              <strong>Add to Home Screen</strong> to launch Our Love Museum without browser toolbars.
            </p>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              style={{
                padding: '8px 22px',
                borderRadius: 18,
                border: `1px solid ${COLORS.gold}`,
                background: 'linear-gradient(135deg, #8F2544, #681730)',
                color: '#fff9f2',
                fontSize: 12.5,
                fontFamily: 'Georgia, serif',
                cursor: 'pointer',
              }}
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const { isOnline } = usePWAInstall();
  if (isOnline) return null;

  return (
    <div
      role="status"
      data-testid="offline-indicator"
      style={{
        position: 'fixed',
        top: 'calc(8px + env(safe-area-inset-top))',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 1500,
        padding: '5px 14px',
        borderRadius: 14,
        background: 'rgba(64, 24, 34, 0.94)',
        border: `1px solid ${COLORS.gold}`,
        color: '#ffe8d8',
        fontSize: 11.5,
        fontFamily: 'Georgia, serif',
        letterSpacing: 0.4,
        pointerEvents: 'none',
        boxShadow: '0 8px 20px rgba(0, 0, 0, 0.4)',
      }}
    >
      Offline mode — cached museum active
    </div>
  );
}
