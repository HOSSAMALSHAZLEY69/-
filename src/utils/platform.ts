export type OperatingSystem =
  | 'ios'
  | 'ipados'
  | 'android'
  | 'windows'
  | 'macos'
  | 'linux'
  | 'other';

export type DeviceFormFactor = 'mobile' | 'tablet' | 'desktop';

export interface PlatformInfo {
  os: OperatingSystem;
  formFactor: DeviceFormFactor;
  isMobileOS: boolean;
  isDesktopOS: boolean;
  isApple: boolean;
  isIOSLike: boolean;
  isTouch: boolean;
  isStandalone: boolean;
  modifierSymbol: '⌘' | 'Ctrl';
  osDisplayName: {ar: string; en: string};
}

export function detectPlatformInfo(): PlatformInfo {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      os: 'other',
      formFactor: 'desktop',
      isMobileOS: false,
      isDesktopOS: true,
      isApple: false,
      isIOSLike: false,
      isTouch: false,
      isStandalone: false,
      modifierSymbol: 'Ctrl',
      osDisplayName: {ar: 'الكمبيوتر', en: 'Desktop'},
    };
  }

  const ua = navigator.userAgent || '';
  const uaLower = ua.toLowerCase();
  const maxTouch = navigator.maxTouchPoints || 0;
  const isTouch = 'ontouchstart' in window || maxTouch > 0;

  let os: OperatingSystem = 'other';
  if (/iphone|ipod/.test(uaLower)) {
    os = 'ios';
  } else if (/ipad/.test(uaLower) || (/macintosh/.test(uaLower) && maxTouch > 1)) {
    os = 'ipados';
  } else if (/android/.test(uaLower)) {
    os = 'android';
  } else if (/win32|win64|windows|wow64/.test(uaLower)) {
    os = 'windows';
  } else if (/macintosh|mac os x/.test(uaLower)) {
    os = 'macos';
  } else if (/linux|x11|cros/.test(uaLower)) {
    os = 'linux';
  }

  const isIOSLike = os === 'ios' || os === 'ipados';
  const isMobileOS = os === 'ios' || os === 'ipados' || os === 'android';
  const isDesktopOS = os === 'windows' || os === 'macos' || os === 'linux' || os === 'other';
  const isApple = os === 'ios' || os === 'ipados' || os === 'macos';

  const width = window.innerWidth;
  let formFactor: DeviceFormFactor = 'desktop';
  if (os === 'ios' || (os === 'android' && /mobile/.test(uaLower)) || width < 640) {
    formFactor = 'mobile';
  } else if (os === 'ipados' || (os === 'android' && !/mobile/.test(uaLower)) || width < 1024) {
    formFactor = 'tablet';
  }

  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    window.matchMedia?.('(display-mode: window-controls-overlay)')?.matches ||
    (navigator as Navigator & {standalone?: boolean}).standalone === true;

  const osLabels: Record<OperatingSystem, {ar: string; en: string}> = {
    ios: {ar: 'iPhone (iOS)', en: 'iPhone (iOS)'},
    ipados: {ar: 'iPad (iPadOS)', en: 'iPad (iPadOS)'},
    android: {ar: 'Android', en: 'Android'},
    windows: {ar: 'Windows', en: 'Windows'},
    macos: {ar: 'macOS', en: 'macOS'},
    linux: {ar: 'Linux', en: 'Linux'},
    other: {ar: 'المتصفح', en: 'Web Browser'},
  };

  return {
    os,
    formFactor,
    isMobileOS,
    isDesktopOS,
    isApple,
    isIOSLike,
    isTouch,
    isStandalone,
    modifierSymbol: isApple ? '⌘' : 'Ctrl',
    osDisplayName: osLabels[os],
  };
}

export function triggerHaptic(durationMs = 15): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(durationMs);
    }
  } catch {
    // Safely ignored on unsupported OS/browsers (e.g. iOS Safari, Desktop)
  }
}
