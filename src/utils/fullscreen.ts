export interface FullscreenDocumentLike {
  fullscreenEnabled?: boolean;
  webkitFullscreenEnabled?: boolean;
  fullscreenElement?: Element | null;
  webkitFullscreenElement?: Element | null;
  exitFullscreen?: () => Promise<void> | void;
  webkitExitFullscreen?: () => Promise<void> | void;
}

export interface FullscreenElementLike {
  requestFullscreen?: (options?: FullscreenOptions) => Promise<void> | void;
  webkitRequestFullscreen?: () => Promise<void> | void;
}

export type FullscreenActionStatus = 'entered' | 'exited' | 'unsupported' | 'denied';

export function getFullscreenElement(doc?: FullscreenDocumentLike | null): Element | null {
  const target = doc ?? (typeof document !== 'undefined' ? (document as FullscreenDocumentLike) : null);
  if (!target) return null;
  return target.fullscreenElement ?? target.webkitFullscreenElement ?? null;
}

export function isFullscreenActive(doc?: FullscreenDocumentLike | null): boolean {
  return Boolean(getFullscreenElement(doc));
}

export function isFullscreenSupported(
  doc?: FullscreenDocumentLike | null,
  el?: FullscreenElementLike | null
): boolean {
  const targetDoc = doc ?? (typeof document !== 'undefined' ? (document as FullscreenDocumentLike) : null);
  const targetEl =
    el ??
    (typeof document !== 'undefined'
      ? (document.documentElement as unknown as FullscreenElementLike)
      : null);

  if (!targetDoc || !targetEl) return false;
  const enabledFlag = targetDoc.fullscreenEnabled ?? targetDoc.webkitFullscreenEnabled;
  if (enabledFlag === false) return false;

  return (
    typeof targetEl.requestFullscreen === 'function' ||
    typeof targetEl.webkitRequestFullscreen === 'function'
  );
}

export async function requestAppFullscreen(
  el?: FullscreenElementLike | null,
  doc?: FullscreenDocumentLike | null
): Promise<FullscreenActionStatus> {
  const targetDoc = doc ?? (typeof document !== 'undefined' ? (document as FullscreenDocumentLike) : null);
  const targetEl =
    el ??
    (typeof document !== 'undefined'
      ? (document.documentElement as unknown as FullscreenElementLike)
      : null);

  if (!isFullscreenSupported(targetDoc, targetEl) || !targetEl) {
    return 'unsupported';
  }

  try {
    if (typeof targetEl.requestFullscreen === 'function') {
      try {
        await targetEl.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions);
      } catch {
        // Retry without options for browsers that reject navigationUI dictionary
        await targetEl.requestFullscreen();
      }
      return 'entered';
    }
    if (typeof targetEl.webkitRequestFullscreen === 'function') {
      await targetEl.webkitRequestFullscreen();
      return 'entered';
    }
    return 'unsupported';
  } catch {
    return 'denied';
  }
}

export async function exitAppFullscreen(
  doc?: FullscreenDocumentLike | null
): Promise<FullscreenActionStatus> {
  const targetDoc = doc ?? (typeof document !== 'undefined' ? (document as FullscreenDocumentLike) : null);
  if (!targetDoc) return 'unsupported';
  if (!getFullscreenElement(targetDoc)) return 'exited';

  try {
    if (typeof targetDoc.exitFullscreen === 'function') {
      await targetDoc.exitFullscreen();
      return 'exited';
    }
    if (typeof targetDoc.webkitExitFullscreen === 'function') {
      await targetDoc.webkitExitFullscreen();
      return 'exited';
    }
    return 'unsupported';
  } catch {
    return 'denied';
  }
}

export function subscribeFullscreenChange(onChange: (active: boolean) => void): () => void {
  if (typeof document === 'undefined') return () => {};
  const handler = () => onChange(isFullscreenActive());
  document.addEventListener('fullscreenchange', handler);
  document.addEventListener('webkitfullscreenchange', handler);
  return () => {
    document.removeEventListener('fullscreenchange', handler);
    document.removeEventListener('webkitfullscreenchange', handler);
  };
}
