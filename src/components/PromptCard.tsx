import React, {useRef} from 'react';
import {useLiveQuery} from 'dexie-react-hooks';
import {Check, Copy, Star} from 'lucide-react';
import {db} from '../db/database';
import {useBlobUrl} from '../hooks/useBlobUrl';
import {useI18n} from '../i18n/I18nContext';
import {getSectionDisplayName} from '../i18n/translations';
import type {PromptRecord, Section, ViewMode} from '../types/prompt';
import {HighlightText} from './HighlightText';
import {PromptTypeIcon} from './PromptTypeIcon';
import {SectionIconBadge} from './SectionIconBadge';

interface PromptCardProps {
  prompt: PromptRecord;
  section?: Section;
  subsection?: Section;
  viewMode: ViewMode;
  searchQuery: string;
  selectionMode: boolean;
  isSelected: boolean;
  onOpen: (prompt: PromptRecord) => void;
  onCopy: (prompt: PromptRecord) => void;
  onToggleFavorite: (prompt: PromptRecord) => void;
  onLongPressSelect: (promptId: string) => void;
  onToggleSelect: (promptId: string) => void;
}

export const PromptCard: React.FC<PromptCardProps> = React.memo(
  ({
    prompt,
    section,
    subsection,
    viewMode,
    searchQuery,
    selectionMode,
    isSelected,
    onOpen,
    onCopy,
    onToggleFavorite,
    onLongPressSelect,
    onToggleSelect,
  }) => {
    const {lang, t} = useI18n();
    const firstImageId = prompt.imageIds[0];
    const firstImage = useLiveQuery(
      async () => {
        if (!firstImageId) return undefined;
        return db.promptImages.get(firstImageId);
      },
      [firstImageId]
    );

    const thumbUrl = useBlobUrl(firstImage?.thumbnailBlob);
    const typeMeta = t.promptTypes[prompt.type];

    // Long press detection without blocking scroll
    const timerRef = useRef<number | null>(null);
    const startPosRef = useRef<{x: number; y: number} | null>(null);
    const didLongPressRef = useRef(false);

    const clearTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const handlePointerDown = (e: React.PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      didLongPressRef.current = false;
      startPosRef.current = {x: e.clientX, y: e.clientY};
      clearTimer();
      timerRef.current = window.setTimeout(() => {
        didLongPressRef.current = true;
        if (navigator.vibrate) navigator.vibrate(25);
        onLongPressSelect(prompt.id);
      }, 450);
    };

    const handlePointerMove = (e: React.PointerEvent) => {
      if (!startPosRef.current) return;
      const dx = Math.abs(e.clientX - startPosRef.current.x);
      const dy = Math.abs(e.clientY - startPosRef.current.y);
      if (dx > 8 || dy > 8) {
        clearTimer();
      }
    };

    const handleCardClick = () => {
      if (didLongPressRef.current) {
        didLongPressRef.current = false;
        return;
      }
      if (selectionMode) {
        onToggleSelect(prompt.id);
      } else {
        onOpen(prompt);
      }
    };

    const sectionColor = section?.color || '#8C6D46';
    const sectionName = getSectionDisplayName(section, lang);
    const subsectionName = subsection ? getSectionDisplayName(subsection, lang) : '';
    const sectionLabel = subsection ? `${sectionName} › ${subsectionName}` : sectionName;

    if (viewMode === 'grid') {
      return (
        <article
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={clearTimer}
          onPointerCancel={clearTimer}
          onClick={handleCardClick}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleCardClick();
            }
          }}
          aria-label={prompt.title}
          className={`group relative flex flex-col rounded-[16px] overflow-hidden cursor-pointer select-none transition-all duration-150 bg-[#FFFDF8] dark:bg-[#2A2118] border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A] ${
            isSelected
              ? 'border-[#D4A73A] ring-2 ring-[#D4A73A]/40'
              : 'border-black/8 dark:border-[#F6ECD6]/8 shadow-sm hover:shadow-md'
          }`}
        >
          {/* Optional Thumbnail */}
          {firstImageId && (
            <div className="relative aspect-[16/10] w-full bg-[#EFE5D1] dark:bg-[#1F1812] overflow-hidden">
              {thumbUrl ? (
                <img
                  src={thumbUrl}
                  alt={prompt.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#B09A7C]">
                  <PromptTypeIcon type={prompt.type} className="w-6 h-6 opacity-50" />
                </div>
              )}
              {selectionMode && (
                <div
                  className={`absolute top-2 start-2 w-6 h-6 rounded-full flex items-center justify-center border-2 ${
                    isSelected
                      ? 'bg-[#D4A73A] border-[#D4A73A] text-[#1A1410]'
                      : 'bg-black/45 border-white/80 text-transparent'
                  }`}
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
              )}
            </div>
          )}

          <div className="p-3 flex-1 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-start justify-between gap-1.5">
                <h3 className="text-sm font-bold leading-snug line-clamp-2 text-[#261C14] dark:text-[#F6ECD6]">
                  <HighlightText text={prompt.title} query={searchQuery} />
                </h3>
                {!firstImageId && selectionMode && (
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border-2 ${
                      isSelected
                        ? 'bg-[#D4A73A] border-[#D4A73A] text-[#1A1410]'
                        : 'border-[#B09A7C]/50 text-transparent'
                    }`}
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                )}
              </div>

              <p
                dir="auto"
                className="mt-1 text-xs leading-relaxed text-[#75624C] dark:text-[#B09A7C] line-clamp-2 font-latin"
              >
                <HighlightText text={prompt.text} query={searchQuery} />
              </p>
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-semibold">
                <span
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg truncate max-w-full"
                  style={{
                    backgroundColor: `${sectionColor}20`,
                    color: sectionColor,
                  }}
                >
                  <SectionIconBadge
                    sectionId={section?.id}
                    emoji={section?.emoji}
                    color={sectionColor}
                    size="xs"
                  />
                  <span className="truncate">{sectionLabel}</span>
                </span>
              </div>

              <div className="flex items-center justify-between gap-1 pt-1 border-t border-black/6 dark:border-[#F6ECD6]/6">
                <span className="inline-flex items-center gap-1 text-[11px] text-[#75624C] dark:text-[#B09A7C] truncate">
                  <PromptTypeIcon type={prompt.type} className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{prompt.model || typeMeta.shortLabel}</span>
                </span>

                {!selectionMode && (
                  <div className="flex items-center shrink-0 -my-1 -me-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(prompt);
                      }}
                      aria-label={prompt.isFavorite ? t.detail.removeFavAria : t.detail.addFavAria}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#B09A7C] hover:text-[#D4A73A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          prompt.isFavorite ? 'fill-[#D4A73A] text-[#D4A73A]' : ''
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCopy(prompt);
                      }}
                      aria-label={t.common.copy}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#B9881E] dark:text-[#D4A73A] hover:bg-[#D4A73A]/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </article>
      );
    }

    // Compact Single-Column List Card
    return (
      <article
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={clearTimer}
        onPointerCancel={clearTimer}
        onClick={handleCardClick}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleCardClick();
          }
        }}
        aria-label={prompt.title}
        className={`relative flex items-stretch gap-3 p-3 rounded-[16px] cursor-pointer select-none transition-all duration-150 bg-[#FFFDF8] dark:bg-[#2A2118] border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A] ${
          isSelected
            ? 'border-[#D4A73A] ring-2 ring-[#D4A73A]/35'
            : 'border-black/8 dark:border-[#F6ECD6]/8 shadow-sm'
        }`}
      >
        {selectionMode && (
          <div className="flex items-center shrink-0">
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-colors ${
                isSelected
                  ? 'bg-[#D4A73A] border-[#D4A73A] text-[#1A1410]'
                  : 'border-[#B09A7C]/60 text-transparent'
              }`}
            >
              <Check className="w-3.5 h-3.5 stroke-[3]" />
            </div>
          </div>
        )}

        {firstImageId && (
          <div className="w-[72px] h-[72px] rounded-xl overflow-hidden bg-[#EFE5D1] dark:bg-[#1F1812] shrink-0 self-center border border-black/5 dark:border-white/5">
            {thumbUrl ? (
              <img
                src={thumbUrl}
                alt={prompt.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#B09A7C]">
                <PromptTypeIcon type={prompt.type} className="w-5 h-5 opacity-50" />
              </div>
            )}
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-[15px] font-bold leading-snug text-[#261C14] dark:text-[#F6ECD6] line-clamp-1">
              <HighlightText text={prompt.title} query={searchQuery} />
            </h3>
          </div>

          <p
            dir="auto"
            className="text-xs leading-relaxed text-[#75624C] dark:text-[#B09A7C] line-clamp-2 font-latin"
          >
            <HighlightText text={prompt.text} query={searchQuery} />
          </p>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-1.5 min-w-0 flex-wrap text-[11px]">
              <span
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg font-semibold max-w-[155px]"
                style={{
                  backgroundColor: `${sectionColor}20`,
                  color: sectionColor,
                }}
              >
                <SectionIconBadge
                  sectionId={section?.id}
                  emoji={section?.emoji}
                  color={sectionColor}
                  size="xs"
                />
                <span className="truncate">{sectionLabel}</span>
              </span>
              <span className="text-[#75624C]/60 dark:text-[#B09A7C]/60" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1 text-[#75624C] dark:text-[#B09A7C] font-medium whitespace-nowrap">
                <PromptTypeIcon type={prompt.type} className="w-3.5 h-3.5" />
                <span>{typeMeta.shortLabel}</span>
              </span>
              {prompt.model && (
                <>
                  <span className="text-[#75624C]/60 dark:text-[#B09A7C]/60" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#75624C] dark:text-[#B09A7C] font-latin truncate max-w-[90px]">
                    <HighlightText text={prompt.model} query={searchQuery} />
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {!selectionMode && (
          <div className="flex flex-col items-center justify-between shrink-0 -my-1 -me-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(prompt);
              }}
              aria-label={prompt.isFavorite ? t.detail.removeFavAria : t.detail.addFavAria}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#B09A7C] hover:text-[#D4A73A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
            >
              <Star
                className={`w-[18px] h-[18px] ${
                  prompt.isFavorite ? 'fill-[#D4A73A] text-[#D4A73A]' : ''
                }`}
              />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCopy(prompt);
              }}
              aria-label={t.common.copy}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#D4A73A]/15 text-[#9C7016] dark:text-[#D4A73A] hover:bg-[#D4A73A]/25 active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
            >
              <Copy className="w-[18px] h-[18px]" />
            </button>
          </div>
        )}
      </article>
    );
  }
);
