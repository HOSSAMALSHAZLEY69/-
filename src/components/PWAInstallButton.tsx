import React, {useState} from 'react';
import {CheckCircle2, Download, Laptop, Share, Smartphone} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {useI18n} from '../i18n/I18nContext';
import {BottomSheet} from './BottomSheet';

interface PWAInstallButtonProps {
  compact?: boolean;
  onInstalledToast?: (msg: string) => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  onInstalledToast,
}) => {
  const {isInstallable, isInstalled, isIOS, platform, install} = usePWAInstall();
  const {lang, t} = useI18n();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const osLabel = platform.osDisplayName[lang];

  if (isInstalled) {
    if (compact) return null;
    return (
      <div className="rounded-2xl p-3.5 bg-[#D4A73A]/12 border border-[#D4A73A]/30 flex items-center gap-2.5 text-xs font-bold text-[#8A6212] dark:text-[#F6ECD6]">
        <CheckCircle2 className="w-4 h-4 text-[#D4A73A] shrink-0" />
        <span>{t.pwa.installedStatus(osLabel)}</span>
      </div>
    );
  }

  const handleInstall = async () => {
    const ok = await install();
    if (ok && onInstalledToast) {
      onInstalledToast(t.pwa.installedToast);
    }
  };

  if (isInstallable) {
    const Icon = platform.isDesktopOS ? Laptop : Download;
    const fullLabel = platform.isDesktopOS ? t.pwa.installDesktopBtn : t.pwa.installBtn;
    return (
      <button
        type="button"
        onClick={handleInstall}
        aria-label={fullLabel}
        className={
          compact
            ? 'min-h-[40px] px-2.5 py-1.5 rounded-xl bg-[#D4A73A] text-[#1A1410] text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-[0.98] transition-transform whitespace-nowrap shrink-0'
            : 'w-full min-h-[48px] px-4 py-3 rounded-2xl bg-[#D4A73A] text-[#1A1410] text-sm font-bold flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform'
        }
      >
        <Icon className="w-4 h-4 shrink-0" />
        <span>{compact ? t.pwa.installCompact : fullLabel}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label={t.pwa.installIOS}
          className={
            compact
              ? 'min-h-[40px] px-2.5 py-1.5 rounded-xl border border-[#D4A73A]/40 text-xs font-semibold text-[#B9881E] dark:text-[#D4A73A] flex items-center gap-1.5 whitespace-nowrap shrink-0'
              : 'w-full min-h-[48px] px-4 py-3 rounded-2xl border border-[#D4A73A]/40 bg-[#D4A73A]/10 text-sm font-semibold text-[#9C7016] dark:text-[#D4A73A] flex items-center justify-center gap-2'
          }
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>{compact ? t.pwa.installIOSCompact : t.pwa.installIOS}</span>
        </button>

        <BottomSheet
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title={t.pwa.iosGuideTitle}
        >
          <div className="space-y-4 text-sm leading-relaxed text-[#75624C] dark:text-[#B09A7C]">
            <p className="flex items-center gap-2 text-[#261C14] dark:text-[#F6ECD6] font-semibold">
              <Share className="w-4 h-4 text-[#D4A73A]" />
              {t.pwa.iosGuideIntro}
            </p>
            <ol className="list-decimal list-inside space-y-2">
              <li>{t.pwa.iosStep1}</li>
              <li>{t.pwa.iosStep2}</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[48px] rounded-2xl bg-[#D4A73A] text-[#1A1410] font-bold text-sm"
            >
              {t.common.understood}
            </button>
          </div>
        </BottomSheet>
      </>
    );
  }

  if (!compact) {
    const osHint =
      platform.os === 'macos'
        ? t.pwa.macosHint
        : platform.os === 'android'
          ? t.pwa.androidHint
          : platform.isDesktopOS
            ? t.pwa.desktopHint
            : t.pwa.fallbackHint;

    return (
      <div className="rounded-2xl p-3.5 bg-black/4 dark:bg-white/5 border border-black/6 dark:border-white/8 text-xs leading-relaxed text-[#75624C] dark:text-[#B09A7C] space-y-1.5">
        <div className="flex items-center gap-1.5 font-bold text-[#261C14] dark:text-[#F6ECD6]">
          {platform.isDesktopOS ? (
            <Laptop className="w-4 h-4 text-[#D4A73A] shrink-0" />
          ) : (
            <Smartphone className="w-4 h-4 text-[#D4A73A] shrink-0" />
          )}
          <span>
            {t.pwa.deviceLabel}: {osLabel}
          </span>
        </div>
        <p>{osHint}</p>
      </div>
    );
  }

  return null;
};
