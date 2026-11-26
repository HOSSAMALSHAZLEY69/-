import {useEffect, useMemo, useState} from 'react';
import {detectPlatformInfo, type PlatformInfo} from '../utils/platform';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [platform, setPlatform] = useState<PlatformInfo>(() => detectPlatformInfo());
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectPlatformInfo().isStandalone);

  useEffect(() => {
    const info = detectPlatformInfo();
    setPlatform(info);
    setIsInstalled(info.isStandalone);

    const standaloneMq = window.matchMedia?.('(display-mode: standalone)');
    const handleDisplayModeChange = () => {
      const updated = detectPlatformInfo();
      setPlatform(updated);
      setIsInstalled(updated.isStandalone);
    };

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    standaloneMq?.addEventListener?.('change', handleDisplayModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      standaloneMq?.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const {outcome} = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return useMemo(
    () => ({
      isInstallable: Boolean(deferredPrompt),
      isInstalled,
      isIOS: platform.isIOSLike,
      platform,
      install,
    }),
    [deferredPrompt, isInstalled, platform]
  );
}
