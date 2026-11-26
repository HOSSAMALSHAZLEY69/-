import React, {useMemo, useState} from 'react';
import {ArrowDownUp, LayoutGrid, List, Search, Star, X} from 'lucide-react';
import {bulkFavoritePrompts, deletePromptsByIds} from '../db/database';
import {BottomSheet} from '../components/BottomSheet';
import {ConfirmSheet} from '../components/ConfirmSheet';
import {PromptCard} from '../components/PromptCard';
import {useI18n} from '../i18n/I18nContext';
import type {PromptRecord, Section, SortOption, ViewMode} from '../types/prompt';
import {SORT_OPTIONS} from '../utils/constants';

interface FavoritesScreenProps {
  prompts: PromptRecord[];
  sectionsMap: Map<string, Section>;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  onOpenPrompt: (prompt: PromptRecord) => void;
  onCopyPrompt: (prompt: PromptRecord) => void;
  onToggleFavorite: (prompt: PromptRecord) => void;
  onGoHome: () => void;
  onToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

export const FavoritesScreen: React.FC<FavoritesScreenProps> = ({
  prompts,
  sectionsMap,
  viewMode,
  onChangeViewMode,
  onOpenPrompt,
  onCopyPrompt,
  onToggleFavorite,
  onGoHome,
  onToast,
}) => {
  const {lang, t} = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [sortSheetOpen, setSortSheetOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const selectionMode = selectedIds.length > 0;

  const favoritePrompts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = prompts.filter((p) => {
      if (!p.isFavorite) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.text.toLowerCase().includes(q) ||
        p.model.toLowerCase().includes(q) ||
        p.notes.toLowerCase().includes(q) ||
        p.tags.join(' ').toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return b.createdAt - a.createdAt;
        case 'oldest':
          return a.createdAt - b.createdAt;
        case 'most_used':
          return b.usageCount - a.usageCount;
        case 'az':
          return a.title.localeCompare(b.title, lang);
      }
    });
    return list;
  }, [prompts, searchQuery, sortBy, lang]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkUnfavorite = async () => {
    await bulkFavoritePrompts(selectedIds, false);
    onToast(t.favorites.unfavoritedToast);
    setSelectedIds([]);
  };

  const handleBulkDelete = async () => {
    const count = selectedIds.length;
    await deletePromptsByIds(selectedIds);
    onToast(t.home.deletedCountToast(count));
    setSelectedIds([]);
    setBulkDeleteOpen(false);
  };

  return (
    <div className="space-y-3 pb-28 lg:pb-10">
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
            placeholder={t.favorites.searchPlaceholder}
            aria-label={t.favorites.searchAria}
            className="w-full min-h-[46px] ps-10 pe-10 py-2.5 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/10 dark:border-[#F6ECD6]/10 text-sm text-[#261C14] dark:text-[#F6ECD6] focus:outline-none focus:ring-2 focus:ring-[#D4A73A]"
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

      <div className="px-4 lg:px-6 flex items-center justify-between">
        <span className="text-xs font-semibold text-[#75624C] dark:text-[#B09A7C] tabular-nums">
          {t.favorites.countLabel(favoritePrompts.length)}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSortSheetOpen(true)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <ArrowDownUp className="w-3.5 h-3.5 text-[#D4A73A]" />
            <span>{t.sortOptions[sortBy]}</span>
          </button>

          <div className="flex items-center p-0.5 rounded-xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8">
            <button
              type="button"
              onClick={() => onChangeViewMode('list')}
              aria-label={t.home.viewListAria}
              className={`min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg ${
                viewMode === 'list' ? 'bg-[#D4A73A] text-[#1A1410]' : 'text-[#75624C] dark:text-[#B09A7C]'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('grid')}
              aria-label={t.home.viewGridAria}
              className={`min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg ${
                viewMode === 'grid' ? 'bg-[#D4A73A] text-[#1A1410]' : 'text-[#75624C] dark:text-[#B09A7C]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {selectionMode && (
        <div className="px-4">
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#D4A73A] text-[#1A1410] font-bold text-xs">
            <span>{t.favorites.selectedCount(selectedIds.length)}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleBulkUnfavorite}
                className="px-2.5 py-1 rounded-lg bg-[#1A1410]/12"
              >
                {t.favorites.unfavorite}
              </button>
              <button
                type="button"
                onClick={() => setBulkDeleteOpen(true)}
                className="px-2.5 py-1 rounded-lg bg-red-600 text-white"
              >
                {t.common.delete}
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

      {favoritePrompts.length === 0 ? (
        <div className="px-4 pt-8">
          <div className="p-6 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#D4A73A]/15 text-[#D4A73A] flex items-center justify-center mx-auto">
              <Star className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold">
              {searchQuery ? t.favorites.emptySearchTitle : t.favorites.emptyTitle}
            </h3>
            <p className="text-xs leading-relaxed text-[#75624C] dark:text-[#B09A7C]">
              {t.favorites.emptyDesc}
            </p>
            <button
              type="button"
              onClick={onGoHome}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D4A73A] text-[#1A1410] text-xs font-bold"
            >
              {t.favorites.browsePrompts}
            </button>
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
          {favoritePrompts.map((prompt) => (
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
              onLongPressSelect={(id) => setSelectedIds((p) => (p.includes(id) ? p : [...p, id]))}
              onToggleSelect={toggleSelect}
            />
          ))}
        </div>
      )}

      <BottomSheet
        open={sortSheetOpen}
        onClose={() => setSortSheetOpen(false)}
        title={t.favorites.sortTitle}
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
                sortBy === opt.value ? 'bg-[#D4A73A]/18 text-[#8A6212] dark:text-[#D4A73A]' : ''
              }`}
            >
              <span>{t.sortOptions[opt.value]}</span>
              {sortBy === opt.value && <span className="text-[#D4A73A]">✓</span>}
            </button>
          ))}
        </div>
      </BottomSheet>

      <ConfirmSheet
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        title={t.favorites.bulkDeleteTitle}
        description={t.favorites.bulkDeleteDesc(selectedIds.length)}
        confirmLabel={t.detail.deleteConfirm}
        destructive
      />
    </div>
  );
};
