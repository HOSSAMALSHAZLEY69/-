import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useLiveQuery} from 'dexie-react-hooks';
import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  FolderKanban,
  Home,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Settings as SettingsIcon,
  Star,
  Sun,
  UserRound,
} from 'lucide-react';
import {
  db,
  deleteProject,
  deletePromptsByIds,
  duplicateProject,
  duplicatePrompt,
  ensureDatabaseInitialized,
  exportSingleProjectJson,
  incrementPromptUsage,
  linkPromptsToProject,
  toggleProjectArchived,
  toggleProjectPinned,
  togglePromptFavorite,
  updateAppSettings,
} from './db/database';
import {OfflineIndicator} from './components/OfflineIndicator';
import {ProjectActionsSheet} from './components/ProjectActionsSheet';
import {ProjectFormSheet} from './components/ProjectFormSheet';
import {PromptDetailSheet} from './components/PromptDetailSheet';
import {PromptFormSheet} from './components/PromptFormSheet';
import {PWAInstallButton} from './components/PWAInstallButton';
import {ToastBar, type ToastMessage} from './components/ToastBar';
import {UsageAnalyticsSheet} from './components/UsageAnalyticsSheet';
import {VariableFillSheet} from './components/VariableFillSheet';
import {FirebaseAuthProvider, useFirebaseAuth} from './context/FirebaseAuthContext';
import {resolveIsDark, useLanguageSync, useThemeSync} from './hooks/useTheme';
import {I18nProvider} from './i18n/I18nContext';
import {TRANSLATIONS} from './i18n/translations';
import {FavoritesScreen} from './screens/FavoritesScreen';
import {HomeScreen} from './screens/HomeScreen';
import {ProjectDetailScreen} from './screens/ProjectDetailScreen';
import {ProjectsScreen} from './screens/ProjectsScreen';
import {SectionsScreen} from './screens/SectionsScreen';
import {SettingsScreen} from './screens/SettingsScreen';
import type {
  AppSettings,
  LanguageMode,
  ProjectRecord,
  PromptRecord,
  Section,
  TabId,
  ViewMode,
} from './types/prompt';
import {copyTextToClipboard} from './utils/clipboard';
import {APP_PROFILE_IMAGE, getProjectTypeLabel} from './utils/constants';
import {detectPlatformInfo, triggerHaptic} from './utils/platform';
import {extractPromptVariables} from './utils/variables';

const DEFAULT_SETTINGS: AppSettings = {
  id: 'app-settings',
  theme: 'system',
  language: 'ar',
  defaultView: 'list',
  initialized: false,
};

function AppContent() {
  const {user, isAdmin, signInWithGoogle, syncVaultMetrics} = useFirebaseAuth();
  const [initReady, setInitReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [sectionFilter, setSectionFilter] = useState<{
    sectionId: string;
    subsectionId: string | null;
  } | null>(null);

  // Prompt sheets
  const [detailPromptId, setDetailPromptId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingPrompt, setEditingPrompt] = useState<PromptRecord | null>(null);
  const [variablePrompt, setVariablePrompt] = useState<PromptRecord | null>(null);
  const [linkingProjectContext, setLinkingProjectContext] = useState<{
    projectId: string;
    folderId: string | null;
  } | null>(null);

  // Projects state & sheets
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [projectFormOpen, setProjectFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectRecord | null>(null);
  const [menuProject, setMenuProject] = useState<ProjectRecord | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (text: string, tone: 'success' | 'error' | 'info' = 'success') => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({id: Date.now(), text, tone});
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 2800);
    },
    []
  );

  const bootDb = useCallback(async () => {
    setInitError(null);
    try {
      await ensureDatabaseInitialized();
      setInitReady(true);
    } catch (err) {
      setInitError(
        err instanceof Error
          ? err.message
          : 'تعذّر فتح قاعدة البيانات المحلية IndexedDB.'
      );
    }
  }, []);

  useEffect(() => {
    bootDb();
  }, [bootDb]);

  const settingsRecord = useLiveQuery(() => db.settings.get('app-settings'), []);
  const settings: AppSettings = useMemo(
    () => ({
      ...DEFAULT_SETTINGS,
      ...settingsRecord,
      language: settingsRecord?.language || 'ar',
    }),
    [settingsRecord]
  );

  const lang: LanguageMode = settings.language;
  const t = TRANSLATIONS[lang];
  const isDark = resolveIsDark(settings.theme);

  useThemeSync(settings.theme);
  useLanguageSync(lang);

  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const syncedDefaultViewRef = useRef(false);
  useEffect(() => {
    if (settingsRecord?.initialized && !syncedDefaultViewRef.current) {
      setViewMode(settingsRecord.defaultView);
      syncedDefaultViewRef.current = true;
    }
  }, [settingsRecord]);

  const sections = useLiveQuery(() => db.sections.orderBy('order').toArray(), []) ?? [];
  const prompts = useLiveQuery(() => db.prompts.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];

  useEffect(() => {
    if (!initReady) return;
    syncVaultMetrics({
      language: lang,
      promptsCount: prompts.length,
      projectsCount: projects.length,
    });
  }, [initReady, lang, prompts.length, projects.length, syncVaultMetrics]);

  const sectionsMap = useMemo(() => {
    const map = new Map<string, Section>();
    for (const s of sections) map.set(s.id, s);
    return map;
  }, [sections]);

  const existingProjectTypes = useMemo(
    () => Array.from(new Set(projects.map((p) => p.type).filter(Boolean))),
    [projects]
  );

  const favoritesCount = useMemo(
    () => prompts.filter((p) => p.isFavorite).length,
    [prompts]
  );

  const platform = useMemo(() => detectPlatformInfo(), []);
  const modKey = platform.modifierSymbol;

  const focusGlobalSearch = useCallback(() => {
    if (activeTab === 'sections' || activeTab === 'settings') {
      setActiveTab('home');
      setActiveProjectId(null);
    }
    window.requestAnimationFrame(() => {
      const input = document.querySelector<HTMLInputElement>('input[type="search"]');
      if (input) {
        input.focus();
        input.select();
      }
    });
  }, [activeTab]);

  // Handle PWA OS launch shortcuts (?action=new-prompt, ?tab=projects|favorites|sections|settings)
  const handledLaunchParamsRef = useRef(false);
  useEffect(() => {
    if (!initReady || handledLaunchParamsRef.current) return;
    handledLaunchParamsRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    const actionParam = params.get('action');

    if (
      tabParam === 'home' ||
      tabParam === 'projects' ||
      tabParam === 'sections' ||
      tabParam === 'favorites' ||
      tabParam === 'settings'
    ) {
      setActiveTab(tabParam);
    }
    if (actionParam === 'new-prompt') {
      setLinkingProjectContext(null);
      setEditingPrompt(null);
      setFormOpen(true);
    }
    if (tabParam || actionParam) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [initReady]);

  // Global desktop keyboard shortcuts (Ctrl/Cmd+K, /, Ctrl/Cmd+N, Alt+1..5)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable)
      );
      const hasPrimaryMod = e.metaKey || e.ctrlKey;

      // Ctrl/Cmd + K or "/" focuses search
      if ((hasPrimaryMod && e.key.toLowerCase() === 'k') || (!isTyping && !hasPrimaryMod && !e.altKey && e.key === '/')) {
        e.preventDefault();
        focusGlobalSearch();
        return;
      }

      // Ctrl/Cmd + N creates a new prompt or project
      if (hasPrimaryMod && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'n') {
        if (formOpen || projectFormOpen || detailPromptId || analyticsOpen) return;
        e.preventDefault();
        if (activeTab === 'projects' && !activeProjectId) {
          setEditingProject(null);
          setProjectFormOpen(true);
        } else {
          setLinkingProjectContext(null);
          setEditingPrompt(null);
          setFormOpen(true);
        }
        return;
      }

      // Alt + 1..5 switches navigation tabs
      if (e.altKey && !hasPrimaryMod && !isTyping) {
        const tabMap: Record<string, TabId> = {
          '1': 'home',
          '2': 'projects',
          '3': 'sections',
          '4': 'favorites',
          '5': 'settings',
        };
        const nextTab = tabMap[e.key];
        if (nextTab) {
          e.preventDefault();
          setActiveTab(nextTab);
          if (nextTab !== 'projects') {
            setActiveProjectId(null);
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, activeProjectId, analyticsOpen, detailPromptId, focusGlobalSearch, formOpen, projectFormOpen]);

  // Android hardware back button / browser back support for overlays & project detail
  const hasActiveOverlay = Boolean(
    detailPromptId ||
      formOpen ||
      projectFormOpen ||
      analyticsOpen ||
      menuProject ||
      variablePrompt ||
      activeProjectId
  );
  const pushedHistoryRef = useRef(false);

  useEffect(() => {
    if (hasActiveOverlay && !pushedHistoryRef.current) {
      try {
        window.history.pushState({vaultOverlay: true}, '');
        pushedHistoryRef.current = true;
      } catch {
        // Ignore restricted history API environments
      }
    } else if (!hasActiveOverlay) {
      pushedHistoryRef.current = false;
    }
  }, [hasActiveOverlay]);

  useEffect(() => {
    const onPopState = () => {
      if (!hasActiveOverlay) {
        pushedHistoryRef.current = false;
        return;
      }

      let remainingCount = 0;
      if (variablePrompt) {
        setVariablePrompt(null);
        remainingCount = Number(Boolean(menuProject)) + Number(analyticsOpen) + Number(projectFormOpen) + Number(formOpen) + Number(Boolean(detailPromptId)) + Number(Boolean(activeProjectId));
      } else if (menuProject) {
        setMenuProject(null);
        remainingCount = Number(analyticsOpen) + Number(projectFormOpen) + Number(formOpen) + Number(Boolean(detailPromptId)) + Number(Boolean(activeProjectId));
      } else if (analyticsOpen) {
        setAnalyticsOpen(false);
        remainingCount = Number(projectFormOpen) + Number(formOpen) + Number(Boolean(detailPromptId)) + Number(Boolean(activeProjectId));
      } else if (projectFormOpen) {
        setProjectFormOpen(false);
        setEditingProject(null);
        remainingCount = Number(formOpen) + Number(Boolean(detailPromptId)) + Number(Boolean(activeProjectId));
      } else if (formOpen) {
        setFormOpen(false);
        setEditingPrompt(null);
        setLinkingProjectContext(null);
        remainingCount = Number(Boolean(detailPromptId)) + Number(Boolean(activeProjectId));
      } else if (detailPromptId) {
        setDetailPromptId(null);
        remainingCount = Number(Boolean(activeProjectId));
      } else if (activeProjectId) {
        setActiveProjectId(null);
        remainingCount = 0;
      }

      if (remainingCount > 0) {
        try {
          window.history.pushState({vaultOverlay: true}, '');
          pushedHistoryRef.current = true;
        } catch {
          pushedHistoryRef.current = false;
        }
      } else {
        pushedHistoryRef.current = false;
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [
    activeProjectId,
    analyticsOpen,
    detailPromptId,
    formOpen,
    hasActiveOverlay,
    menuProject,
    projectFormOpen,
    variablePrompt,
  ]);

  const handleQuickToggleTheme = async () => {
    const nextTheme = isDark ? 'light' : 'dark';
    await updateAppSettings({theme: nextTheme});
    showToast(t.theme.updatedToast);
  };

  const handleQuickToggleLanguage = async () => {
    const nextLang: LanguageMode = lang === 'ar' ? 'en' : 'ar';
    await updateAppSettings({language: nextLang});
    showToast(TRANSLATIONS[nextLang].language.updatedToast);
  };

  const performCopyAndIncrement = useCallback(
    async (finalText: string, promptId: string) => {
      const ok = await copyTextToClipboard(finalText);
      if (!ok) {
        showToast(t.app.copyErrorToast, 'error');
        return;
      }
      try {
        await incrementPromptUsage(promptId);
      } catch {
        // Non-blocking usage increment
      }
      showToast(t.app.copiedToast);
    },
    [showToast, t.app.copiedToast, t.app.copyErrorToast]
  );

  const handleCopyPrompt = useCallback(
    async (prompt: PromptRecord) => {
      const vars = extractPromptVariables(prompt.text);
      if (vars.length > 0) {
        setVariablePrompt(prompt);
        return;
      }
      await performCopyAndIncrement(prompt.text, prompt.id);
    },
    [performCopyAndIncrement]
  );

  const handleToggleFavorite = useCallback(
    async (prompt: PromptRecord) => {
      try {
        const next = await togglePromptFavorite(prompt.id);
        showToast(next ? t.app.favAddedToast : t.app.favRemovedToast);
      } catch (err) {
        showToast(err instanceof Error ? err.message : t.common.processing, 'error');
      }
    },
    [showToast, t.app.favAddedToast, t.app.favRemovedToast, t.common.processing]
  );

  const handleDuplicate = useCallback(
    async (prompt: PromptRecord) => {
      try {
        const cloned = await duplicatePrompt(prompt.id);
        setDetailPromptId(cloned.id);
        showToast(t.app.duplicatedToast);
      } catch (err) {
        showToast(err instanceof Error ? err.message : t.common.processing, 'error');
      }
    },
    [showToast, t.app.duplicatedToast, t.common.processing]
  );

  const handleShare = useCallback(
    async (prompt: PromptRecord) => {
      const shareText = `${prompt.title}\n\n${prompt.text}`;
      if (typeof navigator !== 'undefined' && navigator.share) {
        try {
          await navigator.share({
            title: prompt.title,
            text: shareText,
          });
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') return;
        }
      }
      const ok = await copyTextToClipboard(shareText);
      if (ok) {
        showToast(t.app.sharedCopyToast);
      } else {
        showToast(t.app.shareErrorToast, 'error');
      }
    },
    [showToast, t.app.shareErrorToast, t.app.sharedCopyToast]
  );

  const handleDeletePrompt = useCallback(
    async (prompt: PromptRecord) => {
      await deletePromptsByIds([prompt.id]);
      showToast(t.app.deletedToast);
    },
    [showToast, t.app.deletedToast]
  );

  const handleFilterBySection = useCallback(
    (sectionId: string, subsectionId: string | null) => {
      setSectionFilter({sectionId, subsectionId});
      setActiveTab('home');
      setActiveProjectId(null);
    },
    []
  );

  // Project Action Handlers
  const handleTogglePinProject = useCallback(
    async (project: ProjectRecord) => {
      try {
        const next = await toggleProjectPinned(project.id);
        showToast(next ? t.projects.pinnedToast : t.projects.unpinnedToast);
      } catch (err) {
        showToast(err instanceof Error ? err.message : t.common.processing, 'error');
      }
    },
    [showToast, t.projects.pinnedToast, t.projects.unpinnedToast, t.common.processing]
  );

  const handleToggleArchiveProject = useCallback(
    async (project: ProjectRecord) => {
      try {
        const next = await toggleProjectArchived(project.id);
        showToast(next ? t.projects.archivedToast : t.projects.unarchivedToast);
      } catch (err) {
        showToast(err instanceof Error ? err.message : t.common.processing, 'error');
      }
    },
    [showToast, t.projects.archivedToast, t.projects.unarchivedToast, t.common.processing]
  );

  const handleDuplicateProject = useCallback(
    async (project: ProjectRecord) => {
      try {
        const suffix = lang === 'en' ? '(Copy)' : '(نسخة)';
        const cloned = await duplicateProject(project.id, suffix);
        setActiveProjectId(cloned.id);
        showToast(t.projects.duplicatedToast);
      } catch (err) {
        showToast(err instanceof Error ? err.message : t.common.processing, 'error');
      }
    },
    [lang, showToast, t.projects.duplicatedToast, t.common.processing]
  );

  const handleShareProject = useCallback(
    async (project: ProjectRecord) => {
      const links = await db.projectPrompts.where('projectId').equals(project.id).sortBy('order');
      const linkedPromptsRaw = await db.prompts.bulkGet(links.map((l) => l.promptId));
      const linkedPrompts = linkedPromptsRaw.filter((p): p is PromptRecord => Boolean(p));

      const typeLabel = getProjectTypeLabel(project.type, lang);
      const lines = [
        `${project.icon} ${project.name} (${typeLabel})`,
        project.description ? project.description : '',
        linkedPrompts.length > 0
          ? `\n--- (${linkedPrompts.length}) ---\n` +
            linkedPrompts.map((p, idx) => `${idx + 1}. ${p.title}\n${p.text}`).join('\n\n')
          : '',
      ].filter(Boolean);

      const shareText = lines.join('\n');
      if (typeof navigator !== 'undefined' && navigator.share) {
        try {
          await navigator.share({title: project.name, text: shareText});
          return;
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') return;
        }
      }
      const ok = await copyTextToClipboard(shareText);
      if (ok) showToast(t.projects.sharedToast);
      else showToast(t.app.shareErrorToast, 'error');
    },
    [lang, showToast, t.projects.sharedToast, t.app.shareErrorToast]
  );

  const handleExportSingleProject = useCallback(
    async (project: ProjectRecord) => {
      try {
        const json = await exportSingleProjectJson(project.id);
        const blob = new Blob([json], {type: 'application/json;charset=utf-8'});
        const url = URL.createObjectURL(blob);
        const safeName = project.name.trim().replace(/[^\w\u0600-\u06FF-]+/g, '-') || 'project';
        const a = document.createElement('a');
        a.href = url;
        a.download = `${safeName}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast(t.projects.exportedToast);
      } catch (err) {
        showToast(err instanceof Error ? err.message : t.common.processing, 'error');
      }
    },
    [showToast, t.projects.exportedToast, t.common.processing]
  );

  const handleDeleteProject = useCallback(
    async (project: ProjectRecord) => {
      await deleteProject(project.id);
      if (activeProjectId === project.id) {
        setActiveProjectId(null);
      }
      showToast(t.projects.deletedToast);
    },
    [activeProjectId, showToast, t.projects.deletedToast]
  );

  const pageTitle = useMemo(() => {
    switch (activeTab) {
      case 'home':
        return t.appName;
      case 'projects':
        return t.tabs.projects;
      case 'sections':
        return t.tabs.sections;
      case 'favorites':
        return t.tabs.favorites;
      case 'settings':
        return t.tabs.settings;
    }
  }, [activeTab, t]);

  const showFloatingAdd =
    activeTab === 'home' ||
    activeTab === 'favorites' ||
    (activeTab === 'projects' && !activeProjectId);

  const navItems = useMemo(
    () =>
      [
        {id: 'home', label: t.tabs.home, Icon: Home, count: prompts.length},
        {id: 'projects', label: t.tabs.projects, Icon: Briefcase, count: projects.length},
        {id: 'sections', label: t.tabs.sections, Icon: FolderKanban, count: sections.length},
        {id: 'favorites', label: t.tabs.favorites, Icon: Star, count: favoritesCount},
        {id: 'settings', label: t.tabs.settings, Icon: SettingsIcon, count: null},
      ] as const,
    [favoritesCount, projects.length, prompts.length, sections.length, t.tabs]
  );

  const handlePrimaryCreate = () => {
    triggerHaptic(12);
    if (activeTab === 'projects' && !activeProjectId) {
      setEditingProject(null);
      setProjectFormOpen(true);
    } else {
      setLinkingProjectContext(null);
      setEditingPrompt(null);
      setFormOpen(true);
    }
  };

  const handleAccountAction = async () => {
    if (isAdmin) {
      setAnalyticsOpen(true);
      return;
    }
    if (user) {
      setActiveTab('settings');
    } else {
      const res = await signInWithGoogle();
      if (res === 'ok') showToast(t.account.signedInToast);
      else if (res === 'error') showToast(t.account.signInErrorToast, 'error');
    }
  };

  return (
    <I18nProvider lang={lang}>
      <div className="min-h-[100dvh] bg-[#F7F0E1] dark:bg-[#1A1410] text-[#261C14] dark:text-[#F6ECD6] transition-colors">
        <div className="relative mx-auto w-full max-w-[1440px] min-h-[100dvh] flex flex-col lg:flex-row">
          {/* Desktop Sidebar Navigation (>= 1024px) */}
          <aside
            aria-label={t.app.mainNavAria}
            className="hidden lg:flex lg:flex-col lg:w-[252px] xl:w-[268px] lg:shrink-0 lg:sticky lg:top-0 lg:h-[100dvh] bg-[#FFFDF8] dark:bg-[#221A13] border-e border-black/8 dark:border-[#F6ECD6]/8 p-4 justify-between gap-4"
          >
            <div className="space-y-4">
              {/* Brand Header */}
              <div className="flex items-center gap-2.5 px-1">
                <img
                  src={APP_PROFILE_IMAGE}
                  alt={t.app.logoAlt}
                  className="w-10 h-10 rounded-xl object-cover shrink-0 border border-[#D4A73A]/45 shadow-xs"
                />
                <div className="min-w-0">
                  <div className="text-[15px] font-extrabold tracking-tight truncate">
                    {t.appName}
                  </div>
                  <div className="text-[11px] font-medium text-[#75624C] dark:text-[#B09A7C] truncate font-latin">
                    {platform.osDisplayName[lang]}
                  </div>
                </div>
              </div>

              {/* Primary Create CTA */}
              <button
                type="button"
                onClick={handlePrimaryCreate}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#D4A73A] hover:bg-[#c89b2f] active:scale-[0.98] text-[#1A1410] text-sm font-extrabold shadow-md shadow-[#D4A73A]/20 flex items-center justify-between gap-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <Plus className="w-4 h-4 stroke-[2.6] shrink-0" />
                  <span className="truncate">
                    {activeTab === 'projects' && !activeProjectId
                      ? t.projects.newProjectBtn
                      : t.home.addPrompt}
                  </span>
                </span>
                <kbd className="font-latin text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-black/10 text-[#1A1410] shrink-0">
                  {modKey}+N
                </kbd>
              </button>

              {/* Vertical Navigation */}
              <nav className="space-y-1">
                {navItems.map(({id, label, Icon, count}) => {
                  const active = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setActiveTab(id);
                        if (id !== 'projects' || activeTab === 'projects') {
                          setActiveProjectId(null);
                        }
                      }}
                      aria-current={active ? 'page' : undefined}
                      className={`w-full min-h-[44px] px-3 rounded-xl flex items-center justify-between gap-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A] ${
                        active
                          ? 'bg-[#D4A73A]/18 text-[#9C7016] dark:text-[#D4A73A] font-bold'
                          : 'text-[#6A5742] dark:text-[#B09A7C] hover:bg-black/5 dark:hover:bg-white/5 font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-[19px] h-[19px] shrink-0 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                        <span className="truncate">{label}</span>
                      </span>
                      {count !== null && (
                        <span
                          className={`text-[11px] font-bold font-latin px-2 py-0.5 rounded-lg ${
                            active
                              ? 'bg-[#D4A73A]/20 text-[#9C7016] dark:text-[#D4A73A]'
                              : 'bg-black/5 dark:bg-white/8 text-[#75624C] dark:text-[#B09A7C]'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Sidebar Bottom Controls */}
            <div className="space-y-2 pt-3 border-t border-black/8 dark:border-[#F6ECD6]/8">
              <button
                type="button"
                onClick={handleAccountAction}
                className={`w-full min-h-[42px] px-3 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A] ${
                  isAdmin
                    ? 'bg-[#D4A73A]/16 hover:bg-[#D4A73A]/25 text-[#9C7016] dark:text-[#D4A73A]'
                    : 'bg-black/5 dark:bg-white/6 hover:bg-black/8 dark:hover:bg-white/10 text-[#261C14] dark:text-[#F6ECD6]'
                }`}
              >
                {isAdmin ? (
                  <>
                    <BarChart3 className="w-4 h-4 shrink-0" />
                    <span className="truncate">{t.account.openAnalyticsBtn}</span>
                  </>
                ) : user?.photoURL ? (
                  <>
                    <img
                      src={user.photoURL}
                      alt={user.displayName || ''}
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 rounded-full object-cover border border-[#D4A73A]/50 shrink-0"
                    />
                    <span className="truncate">{user.displayName || user.email}</span>
                  </>
                ) : (
                  <>
                    <UserRound className="w-4 h-4 shrink-0 text-[#75624C] dark:text-[#B09A7C]" />
                    <span className="truncate">{t.account.signInGoogleBtn}</span>
                  </>
                )}
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleQuickToggleLanguage}
                  aria-label={t.language.toggleLabel}
                  className="min-h-[40px] px-2.5 rounded-xl bg-black/5 dark:bg-white/6 hover:bg-black/10 dark:hover:bg-white/12 text-xs font-extrabold text-[#261C14] dark:text-[#F6ECD6] flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
                >
                  <span className="font-latin">{lang === 'ar' ? 'EN' : 'عربي'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleQuickToggleTheme}
                  aria-label={isDark ? t.theme.toLight : t.theme.toDark}
                  className="min-h-[40px] px-2.5 rounded-xl bg-black/5 dark:bg-white/6 hover:bg-black/10 dark:hover:bg-white/12 text-xs font-bold text-[#B9881E] dark:text-[#D4A73A] flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
                >
                  {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  <span>{isDark ? t.theme.light : t.theme.dark}</span>
                </button>
              </div>
            </div>
          </aside>

          {/* Main Content Column */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Mobile & Tablet Top App Bar (< 1024px) with iOS/Android safe-area-inset-top */}
            <header className="lg:hidden sticky top-0 z-30 pt-[env(safe-area-inset-top)] bg-[#F7F0E1]/92 dark:bg-[#1A1410]/92 backdrop-blur-md border-b border-black/8 dark:border-[#F6ECD6]/8">
              <div className="h-[52px] px-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={APP_PROFILE_IMAGE}
                    alt={t.app.logoAlt}
                    className="w-8 h-8 rounded-xl object-cover shrink-0 border border-[#D4A73A]/40 shadow-xs"
                  />
                  <h1 className="text-[15px] font-extrabold tracking-tight truncate">
                    {pageTitle}
                  </h1>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <PWAInstallButton compact onInstalledToast={(m) => showToast(m)} />

                  {/* Owner Analytics Quick Button or User Sign-In / Profile Trigger */}
                  {isAdmin ? (
                    <button
                      type="button"
                      onClick={() => setAnalyticsOpen(true)}
                      aria-label={t.account.headerAccountAria}
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-[#D4A73A]/18 hover:bg-[#D4A73A]/28 text-[#9C7016] dark:text-[#D4A73A] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
                    >
                      <BarChart3 className="w-[18px] h-[18px]" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleAccountAction}
                      aria-label={user ? t.account.sectionTitle : t.account.headerSignInAria}
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-black/5 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/12 flex items-center justify-center overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
                    >
                      {user?.photoURL ? (
                        <img
                          src={user.photoURL}
                          alt={user.displayName || ''}
                          referrerPolicy="no-referrer"
                          className="w-6 h-6 rounded-full object-cover border border-[#D4A73A]/50"
                        />
                      ) : (
                        <UserRound className="w-[18px] h-[18px] text-[#75624C] dark:text-[#B09A7C]" />
                      )}
                    </button>
                  )}

                  {/* Instant Language Switcher (AR / EN) */}
                  <button
                    type="button"
                    onClick={handleQuickToggleLanguage}
                    aria-label={t.language.toggleLabel}
                    className="min-h-[40px] min-w-[40px] px-2 rounded-xl bg-black/5 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/12 text-xs font-extrabold font-latin text-[#261C14] dark:text-[#F6ECD6] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
                  >
                    {lang === 'ar' ? 'EN' : 'ع'}
                  </button>

                  {/* Instant Light / Dark Mode Switcher */}
                  <button
                    type="button"
                    onClick={handleQuickToggleTheme}
                    aria-label={isDark ? t.theme.toLight : t.theme.toDark}
                    className="min-h-[40px] min-w-[40px] rounded-xl bg-black/5 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/12 text-[#B9881E] dark:text-[#D4A73A] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
                  >
                    {isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
                  </button>
                </div>
              </div>
            </header>

            {/* Desktop Top Bar (>= 1024px) */}
            <header className="hidden lg:flex sticky top-0 z-30 h-[56px] px-6 items-center justify-between gap-4 bg-[#F7F0E1]/92 dark:bg-[#1A1410]/92 backdrop-blur-md border-b border-black/8 dark:border-[#F6ECD6]/8">
              <h1 className="text-[17px] font-extrabold tracking-tight truncate">
                {pageTitle}
              </h1>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={focusGlobalSearch}
                  className="min-h-[38px] px-3 rounded-xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/10 dark:border-[#F6ECD6]/12 hover:border-[#D4A73A]/50 text-xs text-[#75624C] dark:text-[#B09A7C] flex items-center gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Search className="w-3.5 h-3.5" />
                    <span>{t.pwa.shortcutSearch}</span>
                  </span>
                  <kbd className="font-latin text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-black/5 dark:bg-white/8 text-[#261C14] dark:text-[#F6ECD6]">
                    {modKey}+K
                  </kbd>
                </button>

                <PWAInstallButton compact onInstalledToast={(m) => showToast(m)} />
              </div>
            </header>

            <OfflineIndicator />

            <main className="flex-1 w-full">
            {initError ? (
              <div className="p-6 text-center space-y-4 mt-8">
                <div className="w-12 h-12 rounded-2xl bg-red-500/15 text-red-500 flex items-center justify-center mx-auto">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <h2 className="text-base font-bold">{t.app.initErrorTitle}</h2>
                <p className="text-xs leading-relaxed text-[#75624C] dark:text-[#B09A7C]">
                  {initError}
                </p>
                <button
                  type="button"
                  onClick={bootDb}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D4A73A] text-[#1A1410] text-xs font-bold inline-flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>{t.common.retry}</span>
                </button>
              </div>
            ) : !initReady ? (
              <div className="p-8 text-center text-xs text-[#75624C] dark:text-[#B09A7C]">
                {t.app.loadingVault}
              </div>
            ) : (
              <>
                {activeTab === 'home' && (
                  <HomeScreen
                    prompts={prompts}
                    sections={sections}
                    sectionsMap={sectionsMap}
                    viewMode={viewMode}
                    onChangeViewMode={setViewMode}
                    activeSectionFilter={sectionFilter}
                    onClearSectionFilter={() => setSectionFilter(null)}
                    onOpenPrompt={(p) => setDetailPromptId(p.id)}
                    onCopyPrompt={handleCopyPrompt}
                    onToggleFavorite={handleToggleFavorite}
                    onOpenNewPrompt={() => {
                      setLinkingProjectContext(null);
                      setEditingPrompt(null);
                      setFormOpen(true);
                    }}
                    onToast={showToast}
                  />
                )}

                {activeTab === 'projects' &&
                  (activeProjectId ? (
                    <ProjectDetailScreen
                      projectId={activeProjectId}
                      allPrompts={prompts}
                      sectionsMap={sectionsMap}
                      onBack={() => setActiveProjectId(null)}
                      onEditProject={(prj) => {
                        setEditingProject(prj);
                        setProjectFormOpen(true);
                      }}
                      onOpenProjectMenu={(prj) => setMenuProject(prj)}
                      onOpenPrompt={(p) => setDetailPromptId(p.id)}
                      onCopyPrompt={handleCopyPrompt}
                      onCreatePromptInProject={(prjId, folderId) => {
                        setLinkingProjectContext({projectId: prjId, folderId});
                        setEditingPrompt(null);
                        setFormOpen(true);
                      }}
                      onToast={showToast}
                    />
                  ) : (
                    <ProjectsScreen
                      projects={projects}
                      viewMode={viewMode}
                      onChangeViewMode={setViewMode}
                      onOpenProject={(prj) => setActiveProjectId(prj.id)}
                      onOpenNewProject={() => {
                        setEditingProject(null);
                        setProjectFormOpen(true);
                      }}
                      onOpenProjectMenu={(prj) => setMenuProject(prj)}
                    />
                  ))}

                {activeTab === 'sections' && (
                  <SectionsScreen
                    sections={sections}
                    prompts={prompts}
                    onFilterBySection={handleFilterBySection}
                    onToast={showToast}
                  />
                )}

                {activeTab === 'favorites' && (
                  <FavoritesScreen
                    prompts={prompts}
                    sectionsMap={sectionsMap}
                    viewMode={viewMode}
                    onChangeViewMode={setViewMode}
                    onOpenPrompt={(p) => setDetailPromptId(p.id)}
                    onCopyPrompt={handleCopyPrompt}
                    onToggleFavorite={handleToggleFavorite}
                    onGoHome={() => setActiveTab('home')}
                    onToast={showToast}
                  />
                )}

                {activeTab === 'settings' && (
                  <SettingsScreen
                    settings={settings}
                    promptCount={prompts.length}
                    onOpenAnalytics={() => setAnalyticsOpen(true)}
                    onToast={showToast}
                  />
                )}
              </>
            )}
          </main>

            {/* Mobile & Tablet Gold Floating "+" Button (< 1024px) */}
            {showFloatingAdd && (
              <div className="lg:hidden fixed bottom-[calc(76px+env(safe-area-inset-bottom))] inset-x-0 pointer-events-none z-30 px-4 flex justify-end">
                <button
                  type="button"
                  onClick={handlePrimaryCreate}
                  aria-label={
                    activeTab === 'projects' ? t.projects.newProjectBtn : t.app.addPromptAria
                  }
                  className="pointer-events-auto w-14 h-14 rounded-2xl bg-[#D4A73A] text-[#1A1410] shadow-[0_8px_24px_rgba(212,167,58,0.4)] flex items-center justify-center active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6ECD6]"
                >
                  <Plus className="w-7 h-7 stroke-[2.5]" />
                </button>
              </div>
            )}

            {/* Mobile & Tablet Fixed Bottom Navigation (5 Tabs, proper safe-area-inset-bottom) */}
            <nav
              aria-label={t.app.mainNavAria}
              className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFDF8]/94 dark:bg-[#2A2118]/94 backdrop-blur-md border-t border-black/8 dark:border-[#F6ECD6]/8 pb-[env(safe-area-inset-bottom)]"
            >
              <div className="h-16 max-w-[680px] mx-auto grid grid-cols-5 items-center">
                {navItems.map(({id, label, Icon}) => {
                  const active = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        triggerHaptic(8);
                        setActiveTab(id);
                        if (id !== 'projects' || activeTab === 'projects') {
                          setActiveProjectId(null);
                        }
                      }}
                      aria-current={active ? 'page' : undefined}
                      className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A] ${
                        active
                          ? 'text-[#B9881E] dark:text-[#D4A73A] font-bold'
                          : 'text-[#75624C] dark:text-[#B09A7C] font-medium'
                      }`}
                    >
                      <Icon
                        className={`w-[20px] h-[20px] ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`}
                      />
                      <span className="text-[10.5px] leading-none truncate max-w-full px-0.5">
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </nav>
          </div>

          <PromptDetailSheet
            promptId={detailPromptId}
            sectionsMap={sectionsMap}
            onClose={() => setDetailPromptId(null)}
            onCopy={handleCopyPrompt}
            onEdit={(p) => {
              setLinkingProjectContext(null);
              setEditingPrompt(p);
              setFormOpen(true);
            }}
            onDuplicate={handleDuplicate}
            onToggleFavorite={handleToggleFavorite}
            onShare={handleShare}
            onDelete={handleDeletePrompt}
          />

          <PromptFormSheet
            open={formOpen}
            editingPrompt={editingPrompt}
            sections={sections}
            existingPrompts={prompts}
            initialSectionId={sectionFilter?.sectionId}
            initialSubsectionId={sectionFilter?.subsectionId}
            onClose={() => {
              setFormOpen(false);
              setEditingPrompt(null);
              setLinkingProjectContext(null);
            }}
            onSaved={async (saved, isEdit) => {
              const ctx = linkingProjectContext;
              setFormOpen(false);
              setEditingPrompt(null);
              setLinkingProjectContext(null);
              if (!isEdit && ctx) {
                try {
                  await linkPromptsToProject(ctx.projectId, [saved.id], ctx.folderId);
                } catch {
                  // Non-blocking fallback
                }
              }
              showToast(t.app.savedToast);
            }}
            onNotifyError={(msg) => showToast(msg, 'error')}
          />

          <ProjectFormSheet
            open={projectFormOpen}
            editingProject={editingProject}
            existingTypes={existingProjectTypes}
            onClose={() => {
              setProjectFormOpen(false);
              setEditingProject(null);
            }}
            onSaved={(saved, isEdit) => {
              setProjectFormOpen(false);
              setEditingProject(null);
              if (!isEdit) {
                setActiveProjectId(saved.id);
                showToast(t.projects.createdToast);
              } else {
                showToast(t.projects.updatedToast);
              }
            }}
            onNotifyError={(msg) => showToast(msg, 'error')}
          />

          <ProjectActionsSheet
            project={menuProject}
            onClose={() => setMenuProject(null)}
            onEdit={(prj) => {
              setEditingProject(prj);
              setProjectFormOpen(true);
            }}
            onTogglePin={handleTogglePinProject}
            onDuplicate={handleDuplicateProject}
            onShare={handleShareProject}
            onExportJson={handleExportSingleProject}
            onToggleArchive={handleToggleArchiveProject}
            onDelete={handleDeleteProject}
          />

          <VariableFillSheet
            prompt={variablePrompt}
            onClose={() => setVariablePrompt(null)}
            onConfirmCopy={async (finalText, promptId) => {
              setVariablePrompt(null);
              await performCopyAndIncrement(finalText, promptId);
            }}
          />

          <UsageAnalyticsSheet
            open={analyticsOpen}
            onClose={() => setAnalyticsOpen(false)}
          />

          <ToastBar toast={toast} />
        </div>
      </div>
    </I18nProvider>
  );
}

export default function App() {
  return (
    <FirebaseAuthProvider>
      <AppContent />
    </FirebaseAuthProvider>
  );
}
