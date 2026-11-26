import React, {useMemo, useState} from 'react';
import {useLiveQuery} from 'dexie-react-hooks';
import {
  Archive,
  ArrowUpDown,
  Calendar,
  FileText,
  FolderOpen,
  LayoutGrid,
  List,
  MoreVertical,
  Paperclip,
  Pin,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {BottomSheet} from '../components/BottomSheet';
import {HighlightText} from '../components/HighlightText';
import {db} from '../db/database';
import {useBlobUrl} from '../hooks/useBlobUrl';
import {useI18n} from '../i18n/I18nContext';
import type {ProjectRecord, ProjectSortOption, ViewMode} from '../types/prompt';
import {formatArabicDate} from '../utils/clipboard';
import {getProjectTypeLabel, PROJECT_SORT_OPTIONS} from '../utils/constants';

interface ProjectsScreenProps {
  projects: ProjectRecord[];
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  onOpenProject: (project: ProjectRecord) => void;
  onOpenNewProject: () => void;
  onOpenProjectMenu: (project: ProjectRecord) => void;
}

const ProjectCoverImage: React.FC<{
  coverAttachmentId: string | null;
  project: ProjectRecord;
  variant: 'list' | 'grid';
}> = ({coverAttachmentId, project, variant}) => {
  const att = useLiveQuery(
    async () => {
      if (!coverAttachmentId) return undefined;
      return db.projectAttachments.get(coverAttachmentId);
    },
    [coverAttachmentId]
  );
  const url = useBlobUrl(att?.thumbnailBlob || att?.fullBlob);

  if (variant === 'grid') {
    return (
      <div
        className="relative aspect-[16/9] w-full overflow-hidden flex items-center justify-center"
        style={{
          background: url
            ? undefined
            : `linear-gradient(135deg, ${project.color}30, ${project.color}12)`,
        }}
      >
        {url ? (
          <img
            src={url}
            alt={project.name}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-3xl select-none" aria-hidden="true">
            {project.icon || '🎬'}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className="w-[74px] h-[74px] rounded-xl overflow-hidden shrink-0 self-center flex items-center justify-center border border-black/6 dark:border-white/8"
      style={{
        background: url
          ? undefined
          : `linear-gradient(135deg, ${project.color}32, ${project.color}14)`,
      }}
    >
      {url ? (
        <img
          src={url}
          alt={project.name}
          loading="lazy"
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="text-2xl select-none" aria-hidden="true">
          {project.icon || '🎬'}
        </span>
      )}
    </div>
  );
};

export const ProjectsScreen: React.FC<ProjectsScreenProps> = ({
  projects,
  viewMode,
  onChangeViewMode,
  onOpenProject,
  onOpenNewProject,
  onOpenProjectMenu,
}) => {
  const {lang, t} = useI18n();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [showArchived, setShowArchived] = useState(false);
  const [sortBy, setSortBy] = useState<ProjectSortOption>('newest');
  const [sortSheetOpen, setSortSheetOpen] = useState(false);

  const allLinks = useLiveQuery(() => db.projectPrompts.toArray(), []) ?? [];
  const allAttachments = useLiveQuery(() => db.projectAttachments.toArray(), []) ?? [];

  const promptCountByProject = useMemo(() => {
    const map = new Map<string, number>();
    for (const lnk of allLinks) {
      map.set(lnk.projectId, (map.get(lnk.projectId) || 0) + 1);
    }
    return map;
  }, [allLinks]);

  const attachmentCountByProject = useMemo(() => {
    const map = new Map<string, number>();
    for (const att of allAttachments) {
      if (att.kind === 'cover') continue;
      map.set(att.projectId, (map.get(att.projectId) || 0) + 1);
    }
    return map;
  }, [allAttachments]);

  const activeCount = useMemo(
    () => projects.filter((p) => !p.isArchived).length,
    [projects]
  );
  const archivedCount = useMemo(
    () => projects.filter((p) => p.isArchived).length,
    [projects]
  );

  const availableTypes = useMemo(() => {
    const set = new Set<string>();
    for (const p of projects) {
      if (p.isArchived === showArchived && p.type) {
        set.add(p.type);
      }
    }
    return Array.from(set);
  }, [projects, showArchived]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = projects.filter((p) => {
      if (p.isArchived !== showArchived) return false;
      if (selectedType !== 'all' && p.type !== selectedType) return false;
      if (q) {
        const typeLabel = getProjectTypeLabel(p.type, lang).toLowerCase();
        const match =
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.type.toLowerCase().includes(q) ||
          typeLabel.includes(q);
        if (!match) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (a.isPinned !== b.isPinned) {
        return a.isPinned ? -1 : 1;
      }
      switch (sortBy) {
        case 'oldest':
          return a.createdAt - b.createdAt;
        case 'az':
          return a.name.localeCompare(b.name, lang);
        case 'newest':
        default:
          return b.updatedAt - a.updatedAt;
      }
    });

    return list;
  }, [projects, showArchived, selectedType, searchQuery, sortBy, lang]);

  const hasFilters = Boolean(searchQuery.trim() || selectedType !== 'all');

  return (
    <div className="space-y-3 pb-28 lg:pb-10">
      {/* Sticky Search + Controls */}
      <div className="sticky top-[calc(52px+env(safe-area-inset-top))] lg:top-[56px] z-20 bg-[#F7F0E1]/94 dark:bg-[#1A1410]/94 backdrop-blur-md px-4 lg:px-6 pt-2 lg:pt-3 pb-2.5 border-b border-black/6 dark:border-[#F6ECD6]/6 space-y-2.5">
        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#75624C] dark:text-[#B09A7C] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.projects.searchPlaceholder}
            aria-label={t.projects.searchAria}
            className="w-full min-h-[46px] ps-10 pe-10 py-2.5 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/10 text-sm placeholder:text-[#75624C]/70 dark:placeholder:text-[#B09A7C]/70 focus:outline-none focus:border-[#D4A73A] shadow-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={t.common.searchClear}
              className="absolute top-1/2 -translate-y-1/2 end-1.5 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full text-[#75624C] dark:text-[#B09A7C]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Active vs Archive Switcher + Sort + View Mode */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-black/5 dark:bg-[#2A2118] border border-black/6 dark:border-[#F6ECD6]/8">
            <button
              type="button"
              onClick={() => {
                setShowArchived(false);
                setSelectedType('all');
              }}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition-colors ${
                !showArchived
                  ? 'bg-[#D4A73A] text-[#1A1410]'
                  : 'text-[#75624C] dark:text-[#B09A7C]'
              }`}
            >
              {t.projects.activeTab} ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => {
                setShowArchived(true);
                setSelectedType('all');
              }}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-colors ${
                showArchived
                  ? 'bg-[#D4A73A] text-[#1A1410]'
                  : 'text-[#75624C] dark:text-[#B09A7C]'
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
              <span>
                {t.projects.archiveTab} ({archivedCount})
              </span>
            </button>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setSortSheetOpen(true)}
              aria-label={t.projects.sortSheetTitle}
              className="min-h-[40px] px-2.5 rounded-xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/10 text-xs font-bold inline-flex items-center gap-1.5 text-[#75624C] dark:text-[#B09A7C]"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#D4A73A]" />
              <span className="hidden xs:inline">{t.projects.sortOptions[sortBy]}</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeViewMode(viewMode === 'list' ? 'grid' : 'list')}
              aria-label={viewMode === 'list' ? t.home.viewGridAria : t.home.viewListAria}
              className="min-h-[40px] min-w-[40px] rounded-xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/10 flex items-center justify-center text-[#75624C] dark:text-[#B09A7C]"
            >
              {viewMode === 'list' ? (
                <LayoutGrid className="w-4 h-4" />
              ) : (
                <List className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Type Filter Chips */}
        {availableTypes.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedType('all')}
              className={`min-h-[34px] px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                selectedType === 'all'
                  ? 'bg-[#D4A73A] text-[#1A1410]'
                  : 'bg-[#FFFDF8] dark:bg-[#2A2118] text-[#75624C] dark:text-[#B09A7C] border border-black/8 dark:border-[#F6ECD6]/8'
              }`}
            >
              {t.common.all}
            </button>
            {availableTypes.map((typeKey) => {
              const active = selectedType === typeKey;
              return (
                <button
                  key={typeKey}
                  type="button"
                  onClick={() => setSelectedType(typeKey)}
                  className={`min-h-[34px] px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#D4A73A] text-[#1A1410]'
                      : 'bg-[#FFFDF8] dark:bg-[#2A2118] text-[#75624C] dark:text-[#B09A7C] border border-black/8 dark:border-[#F6ECD6]/8'
                  }`}
                >
                  {getProjectTypeLabel(typeKey, lang)}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="px-4 lg:px-6">
        {filteredProjects.length === 0 ? (
          <div className="py-14 px-5 text-center space-y-4 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 mt-2">
            <div className="w-14 h-14 rounded-2xl bg-[#D4A73A]/15 text-[#B9881E] dark:text-[#D4A73A] flex items-center justify-center mx-auto">
              {showArchived ? (
                <Archive className="w-7 h-7" />
              ) : (
                <FolderOpen className="w-7 h-7" />
              )}
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-extrabold">
                {hasFilters
                  ? t.projects.emptySearchTitle
                  : showArchived
                    ? t.projects.emptyArchiveTitle
                    : t.projects.emptyTitle}
              </h2>
              <p className="text-xs leading-relaxed text-[#75624C] dark:text-[#B09A7C] max-w-xs mx-auto">
                {hasFilters
                  ? t.home.emptyFilteredDesc
                  : showArchived
                    ? t.projects.emptyArchiveDesc
                    : t.projects.emptyDesc}
              </p>
            </div>

            {hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedType('all');
                }}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-black/5 dark:bg-white/8 text-xs font-bold inline-flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t.home.resetFilters}</span>
              </button>
            ) : !showArchived ? (
              <button
                type="button"
                onClick={onOpenNewProject}
                className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#D4A73A] text-[#1A1410] text-xs font-extrabold inline-flex items-center gap-2 shadow-sm active:scale-[0.98] transition-transform"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>{t.projects.createFirstBtn}</span>
              </button>
            ) : null}
          </div>
        ) : (
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3'
                : 'grid grid-cols-1 xl:grid-cols-2 gap-3'
            }
          >
            {filteredProjects.map((project) => {
              const pCount = promptCountByProject.get(project.id) || 0;
              const aCount = attachmentCountByProject.get(project.id) || 0;
              const typeLabel = getProjectTypeLabel(project.type, lang);

              if (viewMode === 'grid') {
                return (
                  <article
                    key={project.id}
                    onClick={() => onOpenProject(project)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenProject(project);
                      }
                    }}
                    className="group relative flex flex-col rounded-[16px] overflow-hidden cursor-pointer bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 shadow-sm hover:shadow-md transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
                  >
                    <div className="relative">
                      <ProjectCoverImage
                        coverAttachmentId={project.coverAttachmentId}
                        project={project}
                        variant="grid"
                      />
                      {project.isPinned && (
                        <span className="absolute top-2 start-2 px-2 py-0.5 rounded-lg bg-[#D4A73A] text-[#1A1410] text-[10px] font-extrabold inline-flex items-center gap-1 shadow">
                          <Pin className="w-3 h-3 fill-current" />
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenProjectMenu(project);
                        }}
                        aria-label={t.projects.menuTitle}
                        className="absolute top-1.5 end-1.5 min-h-[38px] min-w-[38px] rounded-xl bg-black/45 text-white flex items-center justify-center backdrop-blur-sm"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          {project.coverAttachmentId && (
                            <span
                              className="w-6 h-6 rounded-lg flex items-center justify-center text-xs shrink-0"
                              style={{backgroundColor: `${project.color}22`}}
                              aria-hidden="true"
                            >
                              {project.icon}
                            </span>
                          )}
                          <h3 className="text-sm font-bold line-clamp-1">
                            <HighlightText text={project.name} query={searchQuery} />
                          </h3>
                        </div>

                        {project.description && (
                          <p className="mt-1 text-xs text-[#75624C] dark:text-[#B09A7C] line-clamp-2 leading-relaxed">
                            <HighlightText text={project.description} query={searchQuery} />
                          </p>
                        )}
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold max-w-full truncate"
                          style={{
                            backgroundColor: `${project.color}20`,
                            color: project.color,
                          }}
                        >
                          <span className="truncate">{typeLabel}</span>
                        </span>

                        <div className="flex items-center justify-between gap-2 text-[10px] text-[#75624C] dark:text-[#B09A7C] pt-1 border-t border-black/6 dark:border-[#F6ECD6]/6">
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <FileText className="w-3 h-3 text-[#D4A73A]" />
                            {pCount}
                          </span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Paperclip className="w-3 h-3 text-[#D4A73A]" />
                            {aCount}
                          </span>
                          <span className="truncate tabular-nums">
                            {formatArabicDate(project.createdAt, lang)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              }

              // List Card
              return (
                <article
                  key={project.id}
                  onClick={() => onOpenProject(project)}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenProject(project);
                    }
                  }}
                  className="relative flex items-stretch gap-3 p-3 rounded-[16px] cursor-pointer bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 shadow-sm transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
                >
                  <ProjectCoverImage
                    coverAttachmentId={project.coverAttachmentId}
                    project={project}
                    variant="list"
                  />

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5">
                    <div className="flex items-start justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {project.isPinned && (
                          <Pin className="w-3.5 h-3.5 text-[#D4A73A] fill-[#D4A73A] shrink-0" />
                        )}
                        <h3 className="text-[15px] font-bold leading-snug line-clamp-1">
                          <HighlightText text={project.name} query={searchQuery} />
                        </h3>
                      </div>
                    </div>

                    {project.description && (
                      <p className="text-xs text-[#75624C] dark:text-[#B09A7C] line-clamp-2 leading-relaxed">
                        <HighlightText text={project.description} query={searchQuery} />
                      </p>
                    )}

                    <div className="flex items-center gap-2 flex-wrap text-[11px] pt-0.5">
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg font-bold max-w-[140px]"
                        style={{
                          backgroundColor: `${project.color}20`,
                          color: project.color,
                        }}
                      >
                        <span aria-hidden="true">{project.icon}</span>
                        <span className="truncate">{typeLabel}</span>
                      </span>

                      <span className="inline-flex items-center gap-1 text-[#75624C] dark:text-[#B09A7C] tabular-nums">
                        <FileText className="w-3 h-3 text-[#D4A73A]" />
                        {t.projects.promptsStat(pCount)}
                      </span>

                      <span className="inline-flex items-center gap-1 text-[#75624C] dark:text-[#B09A7C] tabular-nums">
                        <Paperclip className="w-3 h-3 text-[#D4A73A]" />
                        {t.projects.attachmentsStat(aCount)}
                      </span>

                      <span className="inline-flex items-center gap-1 text-[#75624C] dark:text-[#B09A7C] tabular-nums">
                        <Calendar className="w-3 h-3" />
                        {formatArabicDate(project.createdAt, lang)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenProjectMenu(project);
                    }}
                    aria-label={t.projects.menuTitle}
                    className="min-h-[44px] min-w-[44px] -me-1 self-start flex items-center justify-center rounded-xl text-[#75624C] dark:text-[#B09A7C] hover:bg-black/5 dark:hover:bg-white/6 shrink-0"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Sort Bottom Sheet */}
      <BottomSheet
        open={sortSheetOpen}
        onClose={() => setSortSheetOpen(false)}
        title={t.projects.sortSheetTitle}
      >
        <div className="space-y-1.5 pb-2">
          {PROJECT_SORT_OPTIONS.map((opt) => {
            const active = sortBy === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setSortBy(opt);
                  setSortSheetOpen(false);
                }}
                className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl flex items-center justify-between text-sm font-bold ${
                  active
                    ? 'bg-[#D4A73A] text-[#1A1410]'
                    : 'bg-black/4 dark:bg-[#1A1410] text-[#261C14] dark:text-[#F6ECD6]'
                }`}
              >
                <span>{t.projects.sortOptions[opt]}</span>
              </button>
            );
          })}
        </div>
      </BottomSheet>
    </div>
  );
};
