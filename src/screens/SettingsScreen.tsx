import React, {useEffect, useRef, useState} from 'react';
import {
  BarChart3,
  Database,
  Download,
  Globe,
  HardDrive,
  Info,
  Keyboard,
  LayoutGrid,
  List,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  clearAllVaultData,
  exportBackupJson,
  getStorageStats,
  importBackupJson,
  updateAppSettings,
} from '../db/database';
import {ConfirmSheet} from '../components/ConfirmSheet';
import {PWAInstallButton} from '../components/PWAInstallButton';
import {useFirebaseAuth} from '../context/FirebaseAuthContext';
import {useI18n} from '../i18n/I18nContext';
import {TRANSLATIONS} from '../i18n/translations';
import type {AppSettings, LanguageMode, ThemeMode, ViewMode} from '../types/prompt';
import {formatBytes} from '../utils/clipboard';
import {APP_PROFILE_IMAGE} from '../utils/constants';
import {detectPlatformInfo} from '../utils/platform';

interface SettingsScreenProps {
  settings: AppSettings;
  promptCount: number;
  onOpenAnalytics: () => void;
  onToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  promptCount,
  onOpenAnalytics,
  onToast,
}) => {
  const {lang, t} = useI18n();
  const {user, isAdmin, signingIn, myVisitCount, signInWithGoogle, signOutUser} =
    useFirebaseAuth();
  const platform = detectPlatformInfo();
  const modKey = platform.modifierSymbol;

  const [stats, setStats] = useState<{
    promptCount: number;
    projectCount: number;
    imageCount: number;
    sectionCount: number;
    mediaBytes: number;
    quotaBytes: number | null;
    usedBytes: number | null;
  } | null>(null);

  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);

  const [clearStep1Open, setClearStep1Open] = useState(false);
  const [clearStep2Open, setClearStep2Open] = useState(false);
  const [clearing, setClearing] = useState(false);

  const importInputRef = useRef<HTMLInputElement | null>(null);

  const refreshStats = async () => {
    try {
      const res = await getStorageStats();
      setStats(res);
    } catch {
      // Ignore stats error
    }
  };

  useEffect(() => {
    refreshStats();
  }, [promptCount]);

  const handleThemeChange = async (theme: ThemeMode) => {
    await updateAppSettings({theme});
    onToast(t.theme.updatedToast);
  };

  const handleLanguageChange = async (language: LanguageMode) => {
    await updateAppSettings({language});
    onToast(TRANSLATIONS[language].language.updatedToast);
  };

  const handleDefaultViewChange = async (defaultView: ViewMode) => {
    await updateAppSettings({defaultView});
    onToast(t.settings.viewUpdatedToast);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const json = await exportBackupJson();
      const blob = new Blob([json], {type: 'application/json;charset=utf-8'});
      const url = URL.createObjectURL(blob);
      const dateStamp = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.href = url;
      a.download = `khaznat-al-prompts-${dateStamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onToast(t.settings.exportedToast);
    } catch (err) {
      onToast(err instanceof Error ? err.message : t.common.processing, 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImporting(true);
    try {
      const text = await file.text();
      const summary = await importBackupJson(text);
      await refreshStats();
      onToast(t.settings.importedToast(summary.importedPrompts, summary.skippedDuplicates));
    } catch (err) {
      onToast(err instanceof Error ? err.message : t.common.processing, 'error');
    } finally {
      setImporting(false);
    }
  };

  const handleConfirmClearFinal = async () => {
    setClearing(true);
    try {
      await clearAllVaultData();
      await refreshStats();
      setClearStep2Open(false);
      onToast(t.settings.clearedToast);
    } catch (err) {
      onToast(err instanceof Error ? err.message : t.common.processing, 'error');
    } finally {
      setClearing(false);
    }
  };

  const handleGoogleSignIn = async () => {
    const result = await signInWithGoogle();
    if (result === 'ok') {
      onToast(t.account.signedInToast);
    } else if (result === 'error') {
      onToast(t.account.signInErrorToast, 'error');
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    onToast(t.account.signedOutToast, 'info');
  };

  return (
    <div className="pb-28 lg:pb-10 px-4 lg:px-6 pt-2 lg:pt-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start max-w-5xl">
      {/* Account & Usage Analytics */}
      <section className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#D4A73A]" />
            <h2 className="text-sm font-bold">{t.account.sectionTitle}</h2>
          </div>
          {isAdmin && (
            <span className="px-2 py-0.5 rounded-lg bg-[#D4A73A]/20 text-[#9C7016] dark:text-[#D4A73A] text-[10.5px] font-extrabold">
              {t.account.ownerBadge}
            </span>
          )}
        </div>

        {user ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || user.email || ''}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-full object-cover border border-[#D4A73A]/45 shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-[#D4A73A]/20 text-[#9C7016] dark:text-[#D4A73A] font-extrabold text-sm flex items-center justify-center shrink-0">
                  {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
                </div>
              )}

              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">{user.displayName || user.email}</p>
                <p className="text-[11px] font-latin text-[#75624C] dark:text-[#B09A7C] truncate">
                  {user.email}
                </p>
                {myVisitCount !== null && (
                  <p className="text-[11px] text-[#9C7016] dark:text-[#D4A73A] font-semibold mt-0.5 tabular-nums">
                    {t.account.myVisitsLabel(myVisitCount)}
                  </p>
                )}
              </div>
            </div>

            <div className={`grid gap-2 ${isAdmin ? 'grid-cols-1' : 'grid-cols-1'}`}>
              {isAdmin && (
                <button
                  type="button"
                  onClick={onOpenAnalytics}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#D4A73A] text-[#1A1410] font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform"
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>{t.account.openAnalyticsBtn}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleSignOut}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-black/5 dark:bg-white/8 text-xs font-bold flex items-center justify-center gap-1.5 text-[#75624C] dark:text-[#B09A7C]"
              >
                <LogOut className="w-4 h-4" />
                <span>{t.account.signOutBtn}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-[#75624C] dark:text-[#B09A7C]">
              {t.account.signInDesc}
            </p>
            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleSignIn}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#D4A73A] text-[#1A1410] font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 active:scale-[0.98] transition-transform"
            >
              <LogIn className="w-4 h-4" />
              <span>{signingIn ? t.account.signingIn : t.account.signInGoogleBtn}</span>
            </button>
          </div>
        )}
      </section>

      {/* Theme Selection */}
      <section className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 space-y-3">
        <h2 className="text-sm font-bold">{t.theme.sectionTitle}</h2>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              {value: 'system', label: t.theme.system, Icon: Monitor},
              {value: 'dark', label: t.theme.dark, Icon: Moon},
              {value: 'light', label: t.theme.light, Icon: Sun},
            ] as const
          ).map(({value, label, Icon}) => {
            const active = settings.theme === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => handleThemeChange(value)}
                className={`min-h-[48px] px-2 py-2 rounded-xl flex items-center justify-center gap-1.5 text-xs font-bold border transition-colors ${
                  active
                    ? 'bg-[#D4A73A] text-[#1A1410] border-[#D4A73A]'
                    : 'bg-black/4 dark:bg-[#1A1410] text-[#75624C] dark:text-[#B09A7C] border-black/6 dark:border-[#F6ECD6]/8'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Language Selection (Arabic & English) */}
      <section className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 space-y-3">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-[#D4A73A]" />
          <h2 className="text-sm font-bold">{t.language.sectionTitle}</h2>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleLanguageChange('ar')}
            className={`min-h-[48px] px-3 py-2 rounded-xl flex items-center justify-center text-xs font-bold border transition-colors ${
              lang === 'ar'
                ? 'bg-[#D4A73A] text-[#1A1410] border-[#D4A73A]'
                : 'bg-black/4 dark:bg-[#1A1410] text-[#75624C] dark:text-[#B09A7C] border-black/6 dark:border-[#F6ECD6]/8'
            }`}
          >
            {t.language.arabic}
          </button>
          <button
            type="button"
            onClick={() => handleLanguageChange('en')}
            className={`min-h-[48px] px-3 py-2 rounded-xl flex items-center justify-center text-xs font-bold font-latin border transition-colors ${
              lang === 'en'
                ? 'bg-[#D4A73A] text-[#1A1410] border-[#D4A73A]'
                : 'bg-black/4 dark:bg-[#1A1410] text-[#75624C] dark:text-[#B09A7C] border-black/6 dark:border-[#F6ECD6]/8'
            }`}
          >
            {t.language.english}
          </button>
        </div>
      </section>

      {/* Default View Mode */}
      <section className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 space-y-3">
        <h2 className="text-sm font-bold">{t.settings.defaultViewTitle}</h2>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleDefaultViewChange('list')}
            className={`min-h-[48px] px-3 py-2 rounded-xl flex items-center justify-center gap-2 text-xs font-bold border ${
              settings.defaultView === 'list'
                ? 'bg-[#D4A73A] text-[#1A1410] border-[#D4A73A]'
                : 'bg-black/4 dark:bg-[#1A1410] text-[#75624C] dark:text-[#B09A7C] border-black/6 dark:border-[#F6ECD6]/8'
            }`}
          >
            <List className="w-4 h-4" />
            <span>{t.settings.listView}</span>
          </button>
          <button
            type="button"
            onClick={() => handleDefaultViewChange('grid')}
            className={`min-h-[48px] px-3 py-2 rounded-xl flex items-center justify-center gap-2 text-xs font-bold border ${
              settings.defaultView === 'grid'
                ? 'bg-[#D4A73A] text-[#1A1410] border-[#D4A73A]'
                : 'bg-black/4 dark:bg-[#1A1410] text-[#75624C] dark:text-[#B09A7C] border-black/6 dark:border-[#F6ECD6]/8'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>{t.settings.gridView}</span>
          </button>
        </div>
      </section>

      {/* PWA Install */}
      <section className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 space-y-3">
        <h2 className="text-sm font-bold">{t.settings.pwaTitle}</h2>
        <PWAInstallButton onInstalledToast={(m) => onToast(m)} />
      </section>

      {/* Desktop Keyboard Shortcuts Card */}
      <section className="hidden lg:block p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 space-y-3">
        <div className="flex items-center gap-2">
          <Keyboard className="w-4 h-4 text-[#D4A73A]" />
          <h2 className="text-sm font-bold">{t.pwa.shortcutsTitle}</h2>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/4 dark:bg-[#1A1410]">
            <span className="text-[#75624C] dark:text-[#B09A7C]">{t.pwa.shortcutSearch}</span>
            <kbd className="px-1.5 py-0.5 rounded-md bg-black/8 dark:bg-white/10 font-latin font-bold text-[11px]">
              {modKey}+K
            </kbd>
          </div>
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/4 dark:bg-[#1A1410]">
            <span className="text-[#75624C] dark:text-[#B09A7C]">{t.pwa.shortcutNew}</span>
            <kbd className="px-1.5 py-0.5 rounded-md bg-black/8 dark:bg-white/10 font-latin font-bold text-[11px]">
              {modKey}+N
            </kbd>
          </div>
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/4 dark:bg-[#1A1410]">
            <span className="text-[#75624C] dark:text-[#B09A7C]">{t.pwa.shortcutSave}</span>
            <kbd className="px-1.5 py-0.5 rounded-md bg-black/8 dark:bg-white/10 font-latin font-bold text-[11px]">
              {modKey}+Enter
            </kbd>
          </div>
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/4 dark:bg-[#1A1410]">
            <span className="text-[#75624C] dark:text-[#B09A7C]">{t.pwa.shortcutTabs}</span>
            <kbd className="px-1.5 py-0.5 rounded-md bg-black/8 dark:bg-white/10 font-latin font-bold text-[11px]">
              Alt+1–5
            </kbd>
          </div>
        </div>
      </section>

      {/* Backup Export & Import */}
      <section className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 space-y-3">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-[#D4A73A]" />
          <h2 className="text-sm font-bold">{t.settings.backupTitle}</h2>
        </div>
        <p className="text-xs leading-relaxed text-[#75624C] dark:text-[#B09A7C]">
          {t.settings.backupDesc}
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#D4A73A] text-[#1A1410] text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            <span>{exporting ? t.settings.exporting : t.settings.exportBtn}</span>
          </button>

          <button
            type="button"
            disabled={importing}
            onClick={() => importInputRef.current?.click()}
            className="min-h-[48px] px-3 py-2.5 rounded-xl bg-black/5 dark:bg-white/8 text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            <Upload className="w-4 h-4 text-[#D4A73A]" />
            <span>{importing ? t.settings.importing : t.settings.importBtn}</span>
          </button>
        </div>

        <input
          ref={importInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={handleImportFile}
        />
      </section>

      {/* Storage Usage Indicator */}
      <section className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 space-y-3">
        <div className="flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-[#D4A73A]" />
          <h2 className="text-sm font-bold">{t.settings.storageTitle}</h2>
        </div>

        {stats ? (
          <div className="space-y-2.5 text-xs">
            <div className="grid grid-cols-4 gap-1.5 text-center">
              <div className="p-2 rounded-xl bg-black/4 dark:bg-[#1A1410]">
                <div className="text-base font-bold tabular-nums text-[#D4A73A]">
                  {stats.promptCount}
                </div>
                <div className="text-[10.5px] text-[#75624C] dark:text-[#B09A7C] truncate">
                  {t.settings.promptLabel}
                </div>
              </div>
              <div className="p-2 rounded-xl bg-black/4 dark:bg-[#1A1410]">
                <div className="text-base font-bold tabular-nums text-[#D4A73A]">
                  {stats.projectCount}
                </div>
                <div className="text-[10.5px] text-[#75624C] dark:text-[#B09A7C] truncate">
                  {t.projects.title}
                </div>
              </div>
              <div className="p-2 rounded-xl bg-black/4 dark:bg-[#1A1410]">
                <div className="text-base font-bold tabular-nums text-[#D4A73A]">
                  {stats.imageCount}
                </div>
                <div className="text-[10.5px] text-[#75624C] dark:text-[#B09A7C] truncate">
                  {t.settings.imageLabel}
                </div>
              </div>
              <div className="p-2 rounded-xl bg-black/4 dark:bg-[#1A1410]">
                <div className="text-sm font-bold tabular-nums text-[#D4A73A] leading-6">
                  {formatBytes(stats.mediaBytes, lang)}
                </div>
                <div className="text-[10.5px] text-[#75624C] dark:text-[#B09A7C] truncate">
                  {t.settings.mediaSizeLabel}
                </div>
              </div>
            </div>

            {stats.usedBytes !== null && stats.quotaBytes !== null && stats.quotaBytes > 0 && (
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-[#75624C] dark:text-[#B09A7C] tabular-nums">
                  <span>
                    {t.settings.usedLabel}: {formatBytes(stats.usedBytes, lang)}
                  </span>
                  <span>
                    {t.settings.quotaLabel}: {formatBytes(stats.quotaBytes, lang)}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#D4A73A]"
                    style={{
                      width: `${Math.min(100, Math.max(2, (stats.usedBytes / stats.quotaBytes) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-[#75624C] dark:text-[#B09A7C]">{t.settings.calculating}</p>
        )}
      </section>

      {/* Danger Zone */}
      <section className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-red-500/20 space-y-2.5">
        <h2 className="text-sm font-bold text-red-600 dark:text-red-400">
          {t.settings.dangerTitle}
        </h2>
        <p className="text-xs text-[#75624C] dark:text-[#B09A7C]">{t.settings.dangerDesc}</p>
        <button
          type="button"
          onClick={() => setClearStep1Open(true)}
          className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-red-600/12 text-red-600 dark:text-red-400 font-bold text-xs flex items-center justify-center gap-2 hover:bg-red-600/18"
        >
          <Trash2 className="w-4 h-4" />
          <span>{t.settings.clearAllBtn}</span>
        </button>
      </section>

      {/* About Block */}
      <section className="p-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 space-y-2.5 text-center">
        <img
          src={APP_PROFILE_IMAGE}
          alt={t.app.logoAlt}
          className="w-16 h-16 rounded-2xl mx-auto object-cover border border-[#D4A73A]/40 shadow-sm"
        />
        <div className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#B9881E] dark:text-[#D4A73A]">
          <Info className="w-4 h-4" />
          <span>{t.settings.aboutTitle}</span>
        </div>
        <h3 className="text-base font-extrabold">{t.appName}</h3>
        <p className="text-xs leading-relaxed text-[#75624C] dark:text-[#B09A7C]">
          {t.settings.aboutDesc}
        </p>
        <div className="pt-2 border-t border-black/6 dark:border-[#F6ECD6]/8 text-xs font-bold text-[#261C14] dark:text-[#F6ECD6]">
          {t.settings.authorCredit}
        </div>
      </section>
      </div>

      <ConfirmSheet
        open={clearStep1Open}
        onClose={() => setClearStep1Open(false)}
        onConfirm={() => {
          setClearStep1Open(false);
          setClearStep2Open(true);
        }}
        title={t.settings.clearStep1Title}
        description={t.settings.clearStep1Desc}
        confirmLabel={t.settings.clearStep1Btn}
        destructive
      />

      <ConfirmSheet
        open={clearStep2Open}
        onClose={() => setClearStep2Open(false)}
        onConfirm={handleConfirmClearFinal}
        title={t.settings.clearStep2Title}
        description={t.settings.clearStep2Desc}
        confirmLabel={t.settings.clearStep2Btn}
        destructive
        loading={clearing}
      />
    </div>
  );
};
