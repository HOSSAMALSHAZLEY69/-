import React from 'react';
import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {useI18n} from '../i18n/I18nContext';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const {t} = useI18n();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="mx-4 mt-2 px-3 py-2 rounded-xl bg-[#D4A73A]/15 border border-[#D4A73A]/35 flex items-center justify-center gap-2 text-xs font-semibold text-[#7A5710] dark:text-[#F6ECD6]"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#D4A73A] shrink-0" />
      <span>{t.offline.banner}</span>
    </div>
  );
};
