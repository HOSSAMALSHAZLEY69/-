import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  CheckSquare,
  FolderInput,
  LayoutGrid,
  List,
  Plus,
  Search,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  bulkAddTagToPrompts,
  bulkFavoritePrompts,
  bulkMovePromptsToSection,
  deletePromptsByIds,
} from '../db/database';
import {BottomSheet} from '../components/BottomSheet';
import {ConfirmSheet} from '../components/ConfirmSheet';
import {PromptCard} from '../components/PromptCard';
import {PromptTypeIcon} from '../components/PromptTypeIcon';
import {SectionIconBadge} from '../components/SectionIconBadge';
import {useI18n} from '../i18n/I18nContext';
import {getSectionDisplayName} from '../i18n/translations';
import type {PromptRecord, PromptType, Section, SortOption, ViewMode} from '../types/prompt';
import {DEFAULT_OTHER_SECTION_ID, PROMPT_TYPE_ORDER, SORT_OPTIONS} from '../utils/constants';

interface HomeScreenProps {
  prompts: PromptRecord[];
  sections: Section[];
  sectionsMap: Map<string, Section>;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  activeSectionFilter: {sectionId: string; subsectionId: string | null} | null;
  onClearSectionFilter: () => void;
  onOpenPrompt: (prompt: PromptRecord) => void;
  onCopyPrompt: (prompt: PromptRecord) => void;
  onToggleFavorite: (prompt: PromptRecord) => void;
  onOpenNewPrompt: () => void;
  onToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

const PAGE_BATCH_SIZE = 30;

export const HomeScreen: React.FC<HomeScreenProps> = ({
  prompts,
  sections,
  sectionsMap,
  viewMode,
  onChangeViewMode,
  activeSectionFilter,
  onClearSectionFilter,
  onOpenPrompt,
  onCopyPrompt,
  onToggleFavorite,
  onOpenNewPrompt,
  onToast,
}) => {
  const {lang, isRTL, t} = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<PromptType | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [sortSheetOpen, setSortSheetOpen] = useState(false);

  const [visibleLimit, setVisibleLimit] = useState(PAGE_BATCH_SIZE);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selectionMode = selectedIds.length > 0;
  const [bulkMoveOpen, setBulkMoveOpen] = useState(false);
  const [bulkTagOpen, setBulkTagOpen] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [moveTargetSec, setMoveTargetSec] = useState(DEFAULT_OTHER_SECTION_ID);
  const [moveTargetSub, setMoveTargetSub] = useState<string | null>(null);
  const [bulkTagValue, setBulkTagValue] = useState('');

  const parentSections = useMemo(
    () => sections.filter((s) => s.parentId === null).sort((a, b) => a.order - b.order),
    [sections]
  );

  const filteredPrompts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = prompts.filter((p) => {
      if (activeSectionFilter) {
        if (p.sectionId !== activeSectionFilter.sectionId) return false;
        if (activeSectionFilter.subsectionId && p.subsectionId !== activeSectionFilter.subsectionId) {
          return false;
        }
      }

      if (typeFilter !== 'all' && p.type !== typeFilter) return false;

      if (q) {
        const hayTitle = p.title.toLowerCase();
        const hayText = p.text.toLowerCase();
        const hayModel = p.model.toLowerCase();
        const hayNotes = p.notes.toLowerCase();
        const hayTags = p.tags.join(' ').toLowerCase();
        if (
          !hayTitle.includes(q) &&
          !hayText.includes(q) &&
          !hayModel.includes(q) &&
          !hayNotes.includes(q) &&
          !hayTags.includes(q)
        ) {
          return false;
        }
      }

      return true;
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return b.createdAt - a.createdAt;
        case 'oldest':
          return a.createdAt - b.createdAt;
        case 'most_used':
          return b.usageCount - a.usageCount || b.createdAt - a.createdAt;
        case 'az':
          return a.title.localeCompare(b.title, lang);
      }
    });

    return list;
  }, [prompts, activeSectionFilter, typeFilter, searchQuery, sortBy, lang]);

  useEffect(() => {
    setVisibleLimit(PAGE_BATCH_SIZE);
  }, [searchQuery, typeFilter, sortBy, activeSectionFilter]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleLimit((prev) => Math.min(filteredPrompts.length, prev + PAGE_BATCH_SIZE));
        }
      },
      {rootMargin: '200px'}
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [filteredPrompts.length]);

  const visiblePrompts = useMemo(
    () => filteredPrompts.slice(0, visibleLimit),
    [filteredPrompts, visibleLimit]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleLongPressSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const activeParentSection = activeSectionFilter
    ? sectionsMap.get(activeSectionFilter.sectionId)
    : undefined;
  const activeSubSection = activeSectionFilter?.subsectionId
    ? sectionsMap.get(activeSectionFilter.subsectionId)
    : undefined;

  const currentSortLabel = t.sortOptions[sortBy];

  const handleBulkMove = async () => {
    try {
      await bulkMovePromptsToSection(selectedIds, moveTargetSec, moveTargetSub);
      onToast(t.home.movedToast(selectedIds.length));
      setSelectedIds([]);
      setBulkMoveOpen(false);
    } catch (err) {
      onToast(err instanceof Error ? err.message : t.common.processing, 'error');
    }
  };

  const handleBulkAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkTagValue.trim()) return;
    try {
      await bulkAddTagToPrompts(selectedIds, bulkTagValue);
      onToast(t.home.tagAddedToast);
      setBulkTagValue('');
      setSelectedIds([]);
      setBulkTagOpen(false);
    } catch (err) {
      onToast(err instanceof Error ? err.message : t.common.processing, 'error');
    }
  };

  const handleBulkFavorite = async () => {
    try {
      await bulkFavoritePrompts(selectedIds, true);
      onToast(t.home.favoritedToast);
      setSelectedIds([]);
    } catch (err) {
      onToast(err instanceof Error ? err.message : t.common.processing, 'error');
    }
  };

  const handleBulkDelete = async () => {
    try {
      const count = selectedIds.length;
      await deletePromptsByIds(selectedIds);
      onToast(t.home.deletedCountToast(count));
      setSelectedIds([]);
      setBulkDeleteOpen(false);
    } catch (err) {
      onToast(err instanceof Error ? err.message : t.common.processing, 'error');
    }
  };

  return (
    <div className="space-y-3 pb-28 lg:pb-10">
      {/* Search Bar */}
      <div className="px-4 lg:px-6 pt-2 lg:pt-4">
        <div className="relative flex items-center">
          <Search
            className="w-4 h-4 text-[#75624C] dark:text-[#B09A7C] absolute start-3.5 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            dir="auto"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.home.searchPlaceholder}
            aria-label={t.home.searchAria}
            className="w-full min-h-[46px] ps-10 pe-10 py-2.5 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/10 dark:border-[#F6ECD6]/10 text-sm text-[#261C14] dark:text-[#F6ECD6] placeholder:text-[#75624C]/70 dark:placeholder:text-[#B09A7C]/65 focus:outline-none focus:ring-2 focus:ring-[#D4A73A]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={t.common.searchClear}
              className="absolute end-1 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#75624C] dark:text-[#B09A7C]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Section Breadcrumb */}
      {activeSectionFilter && (
        <div className="px-4">
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-[#D4A73A]/14 border border-[#D4A73A]/30">
            <div className="flex items-center gap-2 min-w-0 text-xs font-bold text-[#261C14] dark:text-[#F6ECD6]">
              <SectionIconBadge
                sectionId={activeParentSection?.id}
                emoji={activeParentSection?.emoji || '📁'}
                color={activeParentSection?.color}
                size="sm"
              />
              <span className="truncate">
                {getSectionDisplayName(activeParentSection, lang)}
                {activeSubSection ? ` › ${getSectionDisplayName(activeSubSection, lang)}` : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={onClearSectionFilter}
              aria-label={t.home.allSections}
              className="min-h-[36px] px-2.5 py-1 rounded-xl bg-[#FFFDF8]/80 dark:bg-[#2A2118]/90 text-xs font-semibold text-[#8A6212] dark:text-[#D4A73A] inline-flex items-center gap-1 shrink-0"
            >
              {isRTL ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
              <span>{t.home.allSections}</span>
            </button>
          </div>
        </div>
      )}

      {/* Horizontal Type Filter Buttons */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-4 lg:px-6 py-0.5">
        <button
          type="button"
          onClick={() => setTypeFilter('all')}
          className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 border transition-colors ${
            typeFilter === 'all'
              ? 'bg-[#D4A73A] text-[#1A1410] border-[#D4A73A]'
              : 'bg-[#FFFDF8] dark:bg-[#2A2118] text-[#75624C] dark:text-[#B09A7C] border-black/8 dark:border-[#F6ECD6]/8'
          }`}
        >
          {t.common.all}
        </button>
        {PROMPT_TYPE_ORDER.map((pt) => {
          const active = typeFilter === pt;
          const meta = t.promptTypes[pt];
          return (
            <button
              key={pt}
              type="button"
              onClick={() => setTypeFilter(pt)}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-colors ${
                active
                  ? 'bg-[#D4A73A] text-[#1A1410] border-[#D4A73A] font-bold'
                  : 'bg-[#FFFDF8] dark:bg-[#2A2118] text-[#75624C] dark:text-[#B09A7C] border-black/8 dark:border-[#F6ECD6]/8'
              }`}
            >
              <PromptTypeIcon type={pt} className="w-3.5 h-3.5" />
              <span>{meta.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Toolbar */}
      <div className="px-4 lg:px-6 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#75624C] dark:text-[#B09A7C] tabular-nums">
          {t.common.promptsCount(filteredPrompts.length)}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSortSheetOpen(true)}
            aria-label={t.home.sortAria}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 text-xs font-semibold text-[#261C14] dark:text-[#F6ECD6] inline-flex items-center gap-1.5"
          >
            <ArrowDownUp className="w-3.5 h-3.5 text-[#D4A73A]" />
            <span>{currentSortLabel}</span>
          </button>

          <div
            className="flex items-center p-0.5 rounded-xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8"
            role="group"
            aria-label={t.settings.defaultViewTitle}
          >
            <button
              type="button"
              onClick={() => onChangeViewMode('list')}
              aria-label={t.home.viewListAria}
              aria-pressed={viewMode === 'list'}
              className={`min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg transition-colors ${
                viewMode === 'list'
                  ? 'bg-[#D4A73A] text-[#1A1410]'
                  : 'text-[#75624C] dark:text-[#B09A7C]'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('grid')}
              aria-label={t.home.viewGridAria}
              aria-pressed={viewMode === 'grid'}
              className={`min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[#D4A73A] text-[#1A1410]'
                  : 'text-[#75624C] dark:text-[#B09A7C]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Multi-Select Top Banner */}
      {selectionMode && (
        <div className="px-4">
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#D4A73A] text-[#1A1410] font-bold text-xs shadow-sm">
            <span className="tabular-nums">{t.home.selectedCount(selectedIds.length)}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedIds(filteredPrompts.map((p) => p.id))}
                className="px-2.5 py-1 rounded-lg bg-[#1A1410]/10 hover:bg-[#1A1410]/15 inline-flex items-center gap-1"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>{t.home.selectAll}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-2.5 py-1 rounded-lg bg-[#1A1410] text-[#F6ECD6]"
              >
                {t.common.cancel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Prompt List / Grid */}
      {filteredPrompts.length === 0 ? (
        <div className="px-4 pt-8">
          <div className="p-6 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#D4A73A]/15 text-[#D4A73A] flex items-center justify-center mx-auto text-xl">
              ✨
            </div>
            <h3 className="text-base font-bold">
              {searchQuery || typeFilter !== 'all' || activeSectionFilter
                ? t.home.emptyFilteredTitle
                : t.home.emptyVaultTitle}
            </h3>
            <p className="text-xs leading-relaxed text-[#75624C] dark:text-[#B09A7C]">
              {searchQuery || typeFilter !== 'all' || activeSectionFilter
                ? t.home.emptyFilteredDesc
                : t.home.emptyVaultDesc}
            </p>
            <div className="pt-1 flex items-center justify-center gap-2">
              {(searchQuery || typeFilter !== 'all' || activeSectionFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setTypeFilter('all');
                    onClearSectionFilter();
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-black/6 dark:bg-white/8 text-xs font-bold"
                >
                  {t.home.resetFilters}
                </button>
              )}
              <button
                type="button"
                onClick={onOpenNewPrompt}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D4A73A] text-[#1A1410] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>{t.home.addPrompt}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          className={`px-4 lg:px-6 ${
            viewMode === 'grid'
              ? 'grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5 lg:gap-3.5'
              : 'grid grid-cols-1 xl:grid-cols-2 gap-2.5 lg:gap-3'
          }`}
        >
          {visiblePrompts.map((prompt) => (
            <PromptCard
              key={prompt.id}
              prompt={prompt}
              section={sectionsMap.get(prompt.sectionId)}
              subsection={prompt.subsectionId ? sectionsMap.get(prompt.subsectionId) : undefined}
              viewMode={viewMode}
              searchQuery={searchQuery}
              selectionMode={selectionMode}
              isSelected={selectedIds.includes(prompt.id)}
              onOpen={onOpenPrompt}
              onCopy={onCopyPrompt}
              onToggleFavorite={onToggleFavorite}
              onLongPressSelect={handleLongPressSelect}
              onToggleSelect={toggleSelect}
            />
          ))}
          {visibleLimit < filteredPrompts.length && (
            <div ref={sentinelRef} className="col-span-full py-4 text-center text-xs text-[#B09A7C]">
              {t.home.loadingMore}
            </div>
          )}
        </div>
      )}

      {/* Multi-Select Floating Bulk Action Bar */}
      {selectionMode && (
        <div className="fixed bottom-[calc(76px+env(safe-area-inset-bottom))] lg:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-[460px]">
          <div className="p-2 rounded-2xl bg-[#2A2118] dark:bg-[#F6ECD6] text-[#F6ECD6] dark:text-[#1A1410] shadow-xl border border-[#D4A73A]/40 grid grid-cols-4 gap-1">
            <button
              type="button"
              onClick={() => {
                setMoveTargetSec(parentSections[0]?.id || DEFAULT_OTHER_SECTION_ID);
                setMoveTargetSub(null);
                setBulkMoveOpen(true);
              }}
              className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl hover:bg-white/10 dark:hover:bg-black/10 text-[11px] font-semibold"
            >
              <FolderInput className="w-4 h-4 text-[#D4A73A] dark:text-[#9C7016]" />
              <span>{t.home.moveToSection}</span>
            </button>
            <button
              type="button"
              onClick={() => setBulkTagOpen(true)}
              className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl hover:bg-white/10 dark:hover:bg-black/10 text-[11px] font-semibold"
            >
              <Tag className="w-4 h-4 text-[#D4A73A] dark:text-[#9C7016]" />
              <span>{t.home.addTag}</span>
            </button>
            <button
              type="button"
              onClick={handleBulkFavorite}
              className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl hover:bg-white/10 dark:hover:bg-black/10 text-[11px] font-semibold"
            >
              <Star className="w-4 h-4 text-[#D4A73A] dark:text-[#9C7016]" />
              <span>{t.home.favorite}</span>
            </button>
            <button
              type="button"
              onClick={() => setBulkDeleteOpen(true)}
              className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-red-300 dark:text-red-700 hover:bg-red-500/20 text-[11px] font-semibold"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t.common.delete}</span>
            </button>
          </div>
        </div>
      )}

      {/* Sort Bottom Sheet */}
      <BottomSheet
        open={sortSheetOpen}
        onClose={() => setSortSheetOpen(false)}
        title={t.home.sortSheetTitle}
      >
        <div className="space-y-1.5">
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                setSortBy(opt.value);
                setSortSheetOpen(false);
              }}
              className={`w-full min-h-[48px] px-4 rounded-xl flex items-center justify-between text-sm font-semibold ${
                sortBy === opt.value
                  ? 'bg-[#D4A73A]/18 text-[#8A6212] dark:text-[#D4A73A]'
                  : 'hover:bg-black/4 dark:hover:bg-white/5'
              }`}
            >
              <span>{t.sortOptions[opt.value]}</span>
              {sortBy === opt.value && <span className="text-[#D4A73A]">✓</span>}
            </button>
          ))}
        </div>
      </BottomSheet>

      {/* Bulk Move Sheet */}
      <BottomSheet
        open={bulkMoveOpen}
        onClose={() => setBulkMoveOpen(false)}
        title={t.home.moveSheetTitle(selectedIds.length)}
      >
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs font-bold">{t.home.mainSection}</label>
            <select
              value={moveTargetSec}
              onChange={(e) => {
                setMoveTargetSec(e.target.value);
                setMoveTargetSub(null);
              }}
              className="w-full min-h-[44px] px-3 rounded-xl bg-black/4 dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/12 text-sm"
            >
              {parentSections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.emoji} {getSectionDisplayName(s, lang)}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold">{t.home.subSection}</label>
            <select
              value={moveTargetSub || ''}
              onChange={(e) => setMoveTargetSub(e.target.value || null)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-black/4 dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/12 text-sm"
            >
              <option value="">{t.home.noSubSection}</option>
              {sections
                .filter((s) => s.parentId === moveTargetSec)
                .map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {getSectionDisplayName(sub, lang)}
                  </option>
                ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleBulkMove}
            className="w-full min-h-[48px] rounded-2xl bg-[#D4A73A] text-[#1A1410] font-bold text-sm"
          >
            {t.home.moveNow}
          </button>
        </div>
      </BottomSheet>

      {/* Bulk Add Tag Sheet */}
      <BottomSheet
        open={bulkTagOpen}
        onClose={() => setBulkTagOpen(false)}
        title={t.home.tagSheetTitle(selectedIds.length)}
      >
        <form onSubmit={handleBulkAddTag} className="space-y-3">
          <input
            type="text"
            dir="auto"
            autoFocus
            value={bulkTagValue}
            onChange={(e) => setBulkTagValue(e.target.value)}
            placeholder={t.home.tagInputPlaceholder}
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/4 dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/12 text-sm"
          />
          <button
            type="submit"
            className="w-full min-h-[48px] rounded-2xl bg-[#D4A73A] text-[#1A1410] font-bold text-sm"
          >
            {t.home.addTag}
          </button>
        </form>
      </BottomSheet>

      {/* Bulk Delete Confirmation */}
      <ConfirmSheet
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        title={t.home.bulkDeleteTitle}
        description={t.home.bulkDeleteDesc(selectedIds.length)}
        confirmLabel={t.home.bulkDeleteBtn}
        destructive
      />
    </div>
  );
};
