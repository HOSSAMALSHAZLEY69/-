import React, {useEffect, useRef, useState} from 'react';
import {useLiveQuery} from 'dexie-react-hooks';
import {
  Copy,
  CopyPlus,
  Edit3,
  Maximize2,
  Share2,
  Star,
  Trash2,
} from 'lucide-react';
import {db} from '../db/database';
import {useI18n} from '../i18n/I18nContext';
import {getSectionDisplayName} from '../i18n/translations';
import type {PromptRecord, Section} from '../types/prompt';
import {formatArabicDateTime} from '../utils/clipboard';
import {extractPromptVariables} from '../utils/variables';
import {BottomSheet} from './BottomSheet';
import {ConfirmSheet} from './ConfirmSheet';
import {ImageZoomModal} from './ImageZoomModal';
import {PromptTypeIcon} from './PromptTypeIcon';
import {SectionIconBadge} from './SectionIconBadge';

interface PromptDetailSheetProps {
  promptId: string | null;
  sectionsMap: Map<string, Section>;
  onClose: () => void;
  onCopy: (prompt: PromptRecord) => void;
  onEdit: (prompt: PromptRecord) => void;
  onDuplicate: (prompt: PromptRecord) => void;
  onToggleFavorite: (prompt: PromptRecord) => void;
  onShare: (prompt: PromptRecord) => void;
  onDelete: (prompt: PromptRecord) => Promise<void>;
}

export const PromptDetailSheet: React.FC<PromptDetailSheetProps> = ({
  promptId,
  sectionsMap,
  onClose,
  onCopy,
  onEdit,
  onDuplicate,
  onToggleFavorite,
  onShare,
  onDelete,
}) => {
  const {lang, t} = useI18n();
  const prompt = useLiveQuery(
    async () => (promptId ? db.prompts.get(promptId) : undefined),
    [promptId]
  );

  const imageRecords = useLiveQuery(
    async () => {
      if (!promptId) return [];
      return db.promptImages.where('promptId').equals(promptId).sortBy('order');
    },
    [promptId]
  );

  const [fullUrls, setFullUrls] = useState<string[]>([]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [zoomIndex, setZoomIndex] = useState<number | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!imageRecords || imageRecords.length === 0) {
      setFullUrls([]);
      setActiveSlide(0);
      return;
    }
    const urls = imageRecords.map((r) => URL.createObjectURL(r.fullBlob));
    setFullUrls(urls);
    setActiveSlide(0);
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [imageRecords]);

  if (!promptId || !prompt) return null;

  const section = sectionsMap.get(prompt.sectionId);
  const subsection = prompt.subsectionId ? sectionsMap.get(prompt.subsectionId) : undefined;
  const typeMeta = t.promptTypes[prompt.type];
  const variables = extractPromptVariables(prompt.text);

  const sectionName = getSectionDisplayName(section, lang);
  const subName = subsection ? getSectionDisplayName(subsection, lang) : '';

  const handleScroll = () => {
    const el = carouselRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(Math.abs(el.scrollLeft) / el.clientWidth);
    setActiveSlide(Math.min(fullUrls.length - 1, Math.max(0, idx)));
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(prompt);
      setConfirmDeleteOpen(false);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <BottomSheet
        open={Boolean(promptId)}
        onClose={onClose}
        title={prompt.title}
        subtitle={
          <span className="inline-flex items-center gap-1.5 align-middle">
            <SectionIconBadge
              sectionId={section?.id}
              emoji={section?.emoji}
              color={section?.color}
              size="xs"
            />
            <span className="truncate">
              {sectionName}
              {subName ? ` › ${subName}` : ''}
            </span>
          </span>
        }
        headerAction={
          <button
            type="button"
            onClick={() => onToggleFavorite(prompt)}
            aria-label={prompt.isFavorite ? t.detail.removeFavAria : t.detail.addFavAria}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/5"
          >
            <Star
              className={`w-5 h-5 ${
                prompt.isFavorite ? 'fill-[#D4A73A] text-[#D4A73A]' : 'text-[#75624C] dark:text-[#B09A7C]'
              }`}
            />
          </button>
        }
        footer={
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onCopy(prompt)}
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-[#D4A73A] text-[#1A1410] font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
            >
              <Copy className="w-4 h-4" />
              <span>
                {variables.length > 0 ? t.detail.fillAndCopyBtn : t.detail.copyPromptBtn}
              </span>
            </button>

            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(prompt);
                }}
                aria-label={t.common.edit}
                className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl bg-black/4 dark:bg-white/6 hover:bg-black/8 dark:hover:bg-white/10 text-[11px] font-semibold"
              >
                <Edit3 className="w-4 h-4" />
                <span>{t.common.edit}</span>
              </button>
              <button
                type="button"
                onClick={() => onDuplicate(prompt)}
                aria-label={t.common.duplicate}
                className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl bg-black/4 dark:bg-white/6 hover:bg-black/8 dark:hover:bg-white/10 text-[11px] font-semibold"
              >
                <CopyPlus className="w-4 h-4" />
                <span>{t.common.duplicate}</span>
              </button>
              <button
                type="button"
                onClick={() => onShare(prompt)}
                aria-label={t.common.share}
                className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl bg-black/4 dark:bg-white/6 hover:bg-black/8 dark:hover:bg-white/10 text-[11px] font-semibold"
              >
                <Share2 className="w-4 h-4" />
                <span>{t.common.share}</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                aria-label={t.common.delete}
                className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/18 text-[11px] font-semibold"
              >
                <Trash2 className="w-4 h-4" />
                <span>{t.common.delete}</span>
              </button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          {fullUrls.length > 0 && (
            <div className="space-y-2">
              <div className="relative rounded-2xl overflow-hidden bg-[#EFE5D1] dark:bg-[#1A1410] border border-black/8 dark:border-[#F6ECD6]/8">
                <div
                  ref={carouselRef}
                  onScroll={handleScroll}
                  className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar scroll-smooth"
                >
                  {fullUrls.map((url, idx) => (
                    <div
                      key={idx}
                      onClick={() => setZoomIndex(idx)}
                      className="relative w-full shrink-0 snap-center aspect-[16/10] cursor-zoom-in"
                    >
                      <img
                        src={url}
                        alt={`${prompt.title} - ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-2 end-2 px-2 py-1 rounded-lg bg-black/55 text-white text-[11px] flex items-center gap-1">
                        <Maximize2 className="w-3 h-3" />
                        <span>{t.detail.zoomHint}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              {fullUrls.length > 1 && (
                <div className="flex items-center justify-center gap-1.5">
                  {fullUrls.map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === activeSlide
                          ? 'w-5 bg-[#D4A73A]'
                          : 'w-1.5 bg-[#75624C]/30 dark:bg-[#B09A7C]/30'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-[#75624C] dark:text-[#B09A7C]">
            <span className="inline-flex items-center gap-1 font-semibold text-[#261C14] dark:text-[#F6ECD6]">
              <PromptTypeIcon type={prompt.type} className="w-3.5 h-3.5 text-[#D4A73A]" />
              {typeMeta.label}
            </span>
            {prompt.model && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-latin font-medium">{prompt.model}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{t.detail.usedTimes(prompt.usageCount)}</span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#75624C] dark:text-[#B09A7C]">
              <span className="font-bold">{t.detail.promptTextLabel}</span>
              <span className="tabular-nums">
                {prompt.text.length} {t.common.chars}
              </span>
            </div>
            <div
              dir="auto"
              onClick={() => onCopy(prompt)}
              className="p-4 rounded-2xl bg-[#F7F0E1] dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/10 text-sm leading-relaxed text-[#261C14] dark:text-[#F6ECD6] whitespace-pre-wrap select-text font-latin cursor-pointer"
            >
              {prompt.text}
            </div>
            {variables.length > 0 && (
              <p className="text-[11px] text-[#9C7016] dark:text-[#D4A73A]">
                {t.detail.smartVarsNotice(variables.length, variables.join('، '))}
              </p>
            )}
          </div>

          {prompt.notes && (
            <div className="space-y-1">
              <span className="block text-xs font-bold text-[#75624C] dark:text-[#B09A7C]">
                {t.detail.notesLabel}
              </span>
              <p
                dir="auto"
                className="p-3 rounded-xl bg-black/4 dark:bg-white/5 text-xs leading-relaxed text-[#261C14] dark:text-[#F6ECD6] whitespace-pre-wrap"
              >
                {prompt.notes}
              </p>
            </div>
          )}

          {prompt.tags.length > 0 && (
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-[#75624C] dark:text-[#B09A7C]">
                {t.detail.tagsLabel}
              </span>
              <div className="flex flex-wrap gap-1.5 text-xs text-[#75624C] dark:text-[#B09A7C]">
                {prompt.tags.map((tag, idx) => (
                  <React.Fragment key={tag}>
                    <span className="font-medium text-[#261C14] dark:text-[#F6ECD6]">#{tag}</span>
                    {idx < prompt.tags.length - 1 && <span aria-hidden="true">·</span>}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-black/6 dark:border-[#F6ECD6]/8 flex flex-col gap-1 text-[11px] text-[#75624C] dark:text-[#B09A7C] tabular-nums">
            <span>
              {t.detail.createdLabel}: {formatArabicDateTime(prompt.createdAt, lang)}
            </span>
            <span>
              {t.detail.updatedLabel}: {formatArabicDateTime(prompt.updatedAt, lang)}
            </span>
          </div>
        </div>
      </BottomSheet>

      {zoomIndex !== null && (
        <ImageZoomModal
          urls={fullUrls}
          initialIndex={zoomIndex}
          title={prompt.title}
          onClose={() => setZoomIndex(null)}
        />
      )}

      <ConfirmSheet
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        title={t.detail.deleteTitle}
        description={t.detail.deleteDesc(prompt.title)}
        confirmLabel={t.detail.deleteConfirm}
        destructive
        loading={deleting}
      />
    </>
  );
};
