import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  Camera,
  ChevronLeft,
  ChevronRight,
  FolderPlus,
  GripVertical,
  ImagePlus,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  clearDraftPrompt,
  createSectionRecord,
  db,
  saveDraftPrompt,
  savePromptWithImages,
} from '../db/database';
import {useI18n} from '../i18n/I18nContext';
import {getSectionDisplayName} from '../i18n/translations';
import type {
  DraftImageItem,
  DraftPrompt,
  PromptRecord,
  PromptType,
  Section,
} from '../types/prompt';
import {generateId} from '../utils/clipboard';
import {
  DEFAULT_OTHER_SECTION_ID,
  MODEL_SUGGESTIONS,
  PROMPT_TYPE_ORDER,
  SECTION_COLOR_PALETTE,
} from '../utils/constants';
import {processImageFile} from '../utils/imageProcessor';
import {detectPlatformInfo} from '../utils/platform';
import {normalizePromptText} from '../utils/variables';
import {BottomSheet} from './BottomSheet';
import {PromptTypeIcon} from './PromptTypeIcon';

interface PromptFormSheetProps {
  open: boolean;
  editingPrompt: PromptRecord | null;
  sections: Section[];
  existingPrompts: PromptRecord[];
  initialSectionId?: string;
  initialSubsectionId?: string | null;
  onClose: () => void;
  onSaved: (prompt: PromptRecord, isEdit: boolean) => void;
  onNotifyError: (message: string) => void;
}

const ThumbnailPreview: React.FC<{blob: Blob; alt: string}> = ({blob, alt}) => {
  const [src, setSrc] = useState<string>('');
  useEffect(() => {
    const u = URL.createObjectURL(blob);
    setSrc(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);

  if (!src) return null;
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className="w-full h-full object-cover pointer-events-none"
    />
  );
};

export const PromptFormSheet: React.FC<PromptFormSheetProps> = ({
  open,
  editingPrompt,
  sections,
  existingPrompts,
  initialSectionId,
  initialSubsectionId,
  onClose,
  onSaved,
  onNotifyError,
}) => {
  const {lang, isRTL, t} = useI18n();

  const parentSections = useMemo(
    () => sections.filter((s) => s.parentId === null).sort((a, b) => a.order - b.order),
    [sections]
  );

  const defaultSectionId = useMemo(() => {
    if (initialSectionId && parentSections.some((s) => s.id === initialSectionId)) {
      return initialSectionId;
    }
    return parentSections[0]?.id || DEFAULT_OTHER_SECTION_ID;
  }, [initialSectionId, parentSections]);

  const [title, setTitle] = useState('');
  const [type, setType] = useState<PromptType>('image');
  const [sectionId, setSectionId] = useState(defaultSectionId);
  const [subsectionId, setSubsectionId] = useState<string | null>(initialSubsectionId ?? null);
  const [model, setModel] = useState('');
  const [text, setText] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [notes, setNotes] = useState('');
  const [images, setImages] = useState<DraftImageItem[]>([]);

  const [restoredDraftBanner, setRestoredDraftBanner] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [processingImages, setProcessingImages] = useState(false);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const platform = useMemo(() => detectPlatformInfo(), []);
  const showCameraBtn = platform.isMobileOS || platform.isTouch;

  const [showNewSectionInput, setShowNewSectionInput] = useState(false);
  const [newSectionName, setNewSectionName] = useState('');
  const [showNewSubInput, setShowNewSubInput] = useState(false);
  const [newSubName, setNewSubName] = useState('');

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const draftHydratedRef = useRef(false);

  const subsectionsForSelected = useMemo(
    () =>
      sections
        .filter((s) => s.parentId === sectionId)
        .sort((a, b) => a.order - b.order),
    [sections, sectionId]
  );

  useEffect(() => {
    if (!open) {
      draftHydratedRef.current = false;
      setFormError(null);
      setRestoredDraftBanner(false);
      setShowNewSectionInput(false);
      setShowNewSubInput(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        if (editingPrompt) {
          const existingImgs = await db.promptImages
            .where('promptId')
            .equals(editingPrompt.id)
            .sortBy('order');

          const draftForEdit = await db.drafts.get('active-prompt-draft');
          if (cancelled) return;

          if (draftForEdit && draftForEdit.editingPromptId === editingPrompt.id) {
            setTitle(draftForEdit.title);
            setType(draftForEdit.type);
            setSectionId(draftForEdit.sectionId);
            setSubsectionId(draftForEdit.subsectionId);
            setModel(draftForEdit.model);
            setText(draftForEdit.text);
            setTags(draftForEdit.tags);
            setNotes(draftForEdit.notes);
            setImages(draftForEdit.images);
            setRestoredDraftBanner(true);
          } else {
            setTitle(editingPrompt.title);
            setType(editingPrompt.type);
            setSectionId(editingPrompt.sectionId);
            setSubsectionId(editingPrompt.subsectionId);
            setModel(editingPrompt.model);
            setText(editingPrompt.text);
            setTags(editingPrompt.tags);
            setNotes(editingPrompt.notes);
            setImages(
              existingImgs.map((img) => ({
                tempId: img.id,
                existingImageId: img.id,
                thumbnailBlob: img.thumbnailBlob,
                fullBlob: img.fullBlob,
                width: img.width,
                height: img.height,
                sizeBytes: img.sizeBytes,
              }))
            );
            setRestoredDraftBanner(false);
          }
        } else {
          const savedDraft = await db.drafts.get('active-prompt-draft');
          if (cancelled) return;

          if (
            savedDraft &&
            savedDraft.editingPromptId === null &&
            (savedDraft.title.trim() ||
              savedDraft.text.trim() ||
              savedDraft.notes.trim() ||
              savedDraft.tags.length > 0 ||
              savedDraft.images.length > 0)
          ) {
            setTitle(savedDraft.title);
            setType(savedDraft.type);
            setSectionId(savedDraft.sectionId || defaultSectionId);
            setSubsectionId(savedDraft.subsectionId);
            setModel(savedDraft.model);
            setText(savedDraft.text);
            setTags(savedDraft.tags);
            setNotes(savedDraft.notes);
            setImages(savedDraft.images);
            setRestoredDraftBanner(true);
          } else {
            setTitle('');
            setType('image');
            setSectionId(defaultSectionId);
            setSubsectionId(initialSubsectionId ?? null);
            setModel('');
            setText('');
            setTags([]);
            setTagInput('');
            setNotes('');
            setImages([]);
            setRestoredDraftBanner(false);
          }
        }
      } finally {
        if (!cancelled) {
          draftHydratedRef.current = true;
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, editingPrompt, defaultSectionId, initialSubsectionId]);

  useEffect(() => {
    if (!open || !draftHydratedRef.current) return;

    const timer = window.setTimeout(() => {
      const hasContent =
        title.trim().length > 0 ||
        text.trim().length > 0 ||
        notes.trim().length > 0 ||
        tags.length > 0 ||
        images.length > 0;

      if (!hasContent && !editingPrompt) {
        clearDraftPrompt().catch(() => {});
        return;
      }

      const draft: DraftPrompt = {
        id: 'active-prompt-draft',
        editingPromptId: editingPrompt?.id || null,
        title,
        text,
        type,
        sectionId,
        subsectionId,
        model,
        tags,
        notes,
        images,
        updatedAt: Date.now(),
      };
      saveDraftPrompt(draft).catch(() => {});
    }, 250);

    return () => window.clearTimeout(timer);
  }, [
    open,
    editingPrompt,
    title,
    type,
    sectionId,
    subsectionId,
    model,
    text,
    tags,
    notes,
    images,
  ]);

  const duplicateMatch = useMemo(() => {
    const norm = normalizePromptText(text);
    if (!norm || norm.length < 6) return null;
    return (
      existingPrompts.find(
        (p) => p.id !== editingPrompt?.id && p.normalizedText === norm
      ) || null
    );
  }, [text, existingPrompts, editingPrompt]);

  const handleAddTag = (raw: string) => {
    const cleaned = raw.replace(/[,،]/g, '').trim();
    if (!cleaned) return;
    if (!tags.includes(cleaned)) {
      setTags((prev) => [...prev, cleaned]);
    }
    setTagInput('');
  };

  const handleFilesSelected = async (fileList: FileList | File[] | null) => {
    if (!fileList || fileList.length === 0) return;
    const filesArray = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (filesArray.length === 0) return;
    setProcessingImages(true);
    setFormError(null);
    const added: DraftImageItem[] = [];
    const errors: string[] = [];

    for (let i = 0; i < filesArray.length; i++) {
      try {
        const processed = await processImageFile(filesArray[i]);
        added.push({
          tempId: generateId('draftimg'),
          ...processed,
        });
      } catch (err) {
        errors.push(err instanceof Error ? err.message : t.common.processing);
      }
    }

    if (added.length > 0) {
      setImages((prev) => [...prev, ...added]);
    }
    if (errors.length > 0) {
      onNotifyError(errors[0]);
    }
    setProcessingImages(false);
  };

  const handleFormPaste = (e: React.ClipboardEvent) => {
    const items = Array.from(e.clipboardData?.items || []);
    const pastedImages: File[] = [];
    for (const item of items) {
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) pastedImages.push(file);
      }
    }
    if (pastedImages.length > 0) {
      e.preventDefault();
      void handleFilesSelected(pastedImages);
    }
  };

  const handleFormKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !saving && !processingImages) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const moveImage = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= images.length || fromIdx === toIdx) return;
    setImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const handleQuickCreateSection = async () => {
    const name = newSectionName.trim();
    if (!name) return;
    try {
      const color = SECTION_COLOR_PALETTE[parentSections.length % SECTION_COLOR_PALETTE.length].hex;
      const created = await createSectionRecord({
        name,
        emoji: '📁',
        color,
        parentId: null,
      });
      setSectionId(created.id);
      setSubsectionId(null);
      setNewSectionName('');
      setShowNewSectionInput(false);
    } catch (err) {
      onNotifyError(err instanceof Error ? err.message : t.sections.nameRequiredError);
    }
  };

  const handleQuickCreateSub = async () => {
    const name = newSubName.trim();
    if (!name || !sectionId) return;
    try {
      const parent = sections.find((s) => s.id === sectionId);
      const created = await createSectionRecord({
        name,
        emoji: parent?.emoji || '📁',
        color: parent?.color || '#D4A73A',
        parentId: sectionId,
      });
      setSubsectionId(created.id);
      setNewSubName('');
      setShowNewSubInput(false);
    } catch (err) {
      onNotifyError(err instanceof Error ? err.message : t.sections.nameRequiredError);
    }
  };

  const handleDiscardDraft = async () => {
    await clearDraftPrompt();
    if (editingPrompt) {
      const existingImgs = await db.promptImages
        .where('promptId')
        .equals(editingPrompt.id)
        .sortBy('order');
      setTitle(editingPrompt.title);
      setType(editingPrompt.type);
      setSectionId(editingPrompt.sectionId);
      setSubsectionId(editingPrompt.subsectionId);
      setModel(editingPrompt.model);
      setText(editingPrompt.text);
      setTags(editingPrompt.tags);
      setNotes(editingPrompt.notes);
      setImages(
        existingImgs.map((img) => ({
          tempId: img.id,
          existingImageId: img.id,
          thumbnailBlob: img.thumbnailBlob,
          fullBlob: img.fullBlob,
          width: img.width,
          height: img.height,
          sizeBytes: img.sizeBytes,
        }))
      );
    } else {
      setTitle('');
      setType('image');
      setSectionId(defaultSectionId);
      setSubsectionId(null);
      setModel('');
      setText('');
      setTags([]);
      setNotes('');
      setImages([]);
    }
    setRestoredDraftBanner(false);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!title.trim()) {
      setFormError(t.form.titleRequired);
      return;
    }
    if (!text.trim()) {
      setFormError(t.form.textRequired);
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      const finalTags = tagInput.trim() ? [...tags, tagInput.trim()] : tags;
      const saved = await savePromptWithImages(
        {
          title,
          text,
          type,
          sectionId,
          subsectionId,
          model,
          tags: finalTags,
          notes,
        },
        images,
        editingPrompt?.id || null
      );
      onSaved(saved, Boolean(editingPrompt));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t.common.processing);
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={editingPrompt ? t.form.editTitle : t.form.newTitle}
      subtitle={t.form.autoDraftSubtitle}
      zIndexClass="z-[60]"
      footer={
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={saving || processingImages}
            onClick={() => handleSubmit()}
            className="flex-1 min-h-[48px] px-4 py-3 rounded-2xl bg-[#D4A73A] text-[#1A1410] font-bold text-sm shadow-sm active:scale-[0.98] transition-transform disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
          >
            {saving
              ? t.common.saving
              : editingPrompt
                ? t.form.saveEdits
                : t.form.savePrompt}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] px-4 py-3 rounded-2xl bg-black/5 dark:bg-white/8 text-sm font-semibold text-[#75624C] dark:text-[#B09A7C]"
          >
            {t.common.cancel}
          </button>
        </div>
      }
    >
      <form
        onSubmit={handleSubmit}
        onPaste={handleFormPaste}
        onKeyDown={handleFormKeyDown}
        className="space-y-4"
      >
        {restoredDraftBanner && (
          <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#D4A73A]/15 border border-[#D4A73A]/30 text-xs">
            <span className="font-semibold text-[#8A6212] dark:text-[#F6ECD6]">
              {t.form.draftRestored}
            </span>
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="inline-flex items-center gap-1 font-bold text-[#B9881E] dark:text-[#D4A73A] hover:underline shrink-0 py-1 px-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.form.discardDraft}</span>
            </button>
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-red-500/12 border border-red-500/25 text-xs font-semibold text-red-700 dark:text-red-300"
          >
            {formError}
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="prompt-title" className="block text-xs font-bold">
            {t.form.titleLabel} <span className="text-red-500">*</span>
          </label>
          <input
            id="prompt-title"
            type="text"
            dir="auto"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.form.titlePlaceholder}
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-black/4 dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/12 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4A73A]"
          />
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-bold">{t.form.typeLabel}</span>
          <div className="grid grid-cols-5 gap-1.5">
            {PROMPT_TYPE_ORDER.map((pt) => {
              const active = type === pt;
              const meta = t.promptTypes[pt];
              return (
                <button
                  key={pt}
                  type="button"
                  onClick={() => setType(pt)}
                  className={`min-h-[54px] px-1 py-2 rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-semibold border transition-colors ${
                    active
                      ? 'bg-[#D4A73A] text-[#1A1410] border-[#D4A73A]'
                      : 'bg-black/4 dark:bg-[#1A1410] text-[#75624C] dark:text-[#B09A7C] border-black/8 dark:border-[#F6ECD6]/10'
                  }`}
                >
                  <PromptTypeIcon type={pt} className="w-4 h-4" />
                  <span className="truncate max-w-full">{meta.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5 p-3 rounded-2xl bg-black/3 dark:bg-[#1A1410]/70 border border-black/8 dark:border-[#F6ECD6]/8">
          <div className="flex items-center justify-between">
            <label htmlFor="prompt-section" className="text-xs font-bold">
              {t.form.mainSectionLabel}
            </label>
            <button
              type="button"
              onClick={() => setShowNewSectionInput((v) => !v)}
              className="text-xs font-semibold text-[#B9881E] dark:text-[#D4A73A] inline-flex items-center gap-1 py-1 px-2 rounded-lg hover:bg-[#D4A73A]/10"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>{t.form.newSectionBtn}</span>
            </button>
          </div>

          <select
            id="prompt-section"
            value={sectionId}
            onChange={(e) => {
              setSectionId(e.target.value);
              setSubsectionId(null);
            }}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/10 dark:border-[#F6ECD6]/12 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4A73A]"
          >
            {parentSections.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.emoji} {getSectionDisplayName(sec, lang)}
              </option>
            ))}
          </select>

          {showNewSectionInput && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                dir="auto"
                value={newSectionName}
                onChange={(e) => setNewSectionName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleQuickCreateSection();
                  }
                }}
                placeholder={t.form.newSectionPlaceholder}
                className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-[#D4A73A]/40 text-xs focus:outline-none focus:ring-2 focus:ring-[#D4A73A]"
              />
              <button
                type="button"
                onClick={handleQuickCreateSection}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#D4A73A] text-[#1A1410] text-xs font-bold"
              >
                {t.common.add}
              </button>
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <label
              htmlFor="prompt-subsection"
              className="text-xs font-semibold text-[#75624C] dark:text-[#B09A7C]"
            >
              {t.form.subSectionLabel}
            </label>
            <button
              type="button"
              onClick={() => setShowNewSubInput((v) => !v)}
              className="text-xs font-semibold text-[#B9881E] dark:text-[#D4A73A] inline-flex items-center gap-1 py-1 px-2 rounded-lg hover:bg-[#D4A73A]/10"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.form.newSubBtn}</span>
            </button>
          </div>

          <select
            id="prompt-subsection"
            value={subsectionId || ''}
            onChange={(e) => setSubsectionId(e.target.value || null)}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/10 dark:border-[#F6ECD6]/12 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4A73A]"
          >
            <option value="">{t.form.noSubOption}</option>
            {subsectionsForSelected.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {getSectionDisplayName(sub, lang)}
              </option>
            ))}
          </select>

          {showNewSubInput && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                dir="auto"
                value={newSubName}
                onChange={(e) => setNewSubName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleQuickCreateSub();
                  }
                }}
                placeholder={t.form.newSubPlaceholder}
                className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-[#D4A73A]/40 text-xs focus:outline-none focus:ring-2 focus:ring-[#D4A73A]"
              />
              <button
                type="button"
                onClick={handleQuickCreateSub}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#D4A73A] text-[#1A1410] text-xs font-bold"
              >
                {t.common.add}
              </button>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prompt-model" className="block text-xs font-bold">
            {t.form.modelLabel}
          </label>
          <input
            id="prompt-model"
            type="text"
            dir="auto"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder={t.form.modelPlaceholder}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-black/4 dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/12 text-sm font-latin focus:outline-none focus:ring-2 focus:ring-[#D4A73A]"
          />
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
            {MODEL_SUGGESTIONS.map((m) => {
              const selected = model.toLowerCase() === m.toLowerCase();
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModel(selected ? '' : m)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-latin font-medium whitespace-nowrap shrink-0 border transition-colors ${
                    selected
                      ? 'bg-[#D4A73A] text-[#1A1410] border-[#D4A73A] font-semibold'
                      : 'bg-black/4 dark:bg-white/5 text-[#75624C] dark:text-[#B09A7C] border-black/8 dark:border-[#F6ECD6]/8'
                  }`}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="prompt-text" className="text-xs font-bold">
              {t.form.promptTextLabel} <span className="text-red-500">*</span>
            </label>
            <span className="text-[11px] text-[#75624C] dark:text-[#B09A7C] tabular-nums">
              {text.length} {t.common.chars}
            </span>
          </div>
          <textarea
            id="prompt-text"
            dir="auto"
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t.form.promptTextPlaceholder}
            className="w-full p-3.5 rounded-2xl bg-black/4 dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/12 text-sm leading-relaxed font-latin focus:outline-none focus:ring-2 focus:ring-[#D4A73A]"
          />
          {duplicateMatch && (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-500/12 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
              <span>{t.form.duplicateWarning(duplicateMatch.title)}</span>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prompt-tags" className="block text-xs font-bold">
            {t.form.tagsLabel}
          </label>
          <div className="flex items-center gap-2">
            <input
              id="prompt-tags"
              type="text"
              dir="auto"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',' || e.key === '،') {
                  e.preventDefault();
                  handleAddTag(tagInput);
                }
              }}
              placeholder={t.form.tagsPlaceholder}
              className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-black/4 dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/12 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4A73A]"
            />
            <button
              type="button"
              onClick={() => handleAddTag(tagInput)}
              aria-label={t.form.addTagAria}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-black/6 dark:bg-white/8 text-[#261C14] dark:text-[#F6ECD6]"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#D4A73A]/15 text-[#8A6212] dark:text-[#F6ECD6] text-xs font-semibold"
                >
                  <span>#{tag}</span>
                  <button
                    type="button"
                    aria-label={tag}
                    onClick={() => setTags((prev) => prev.filter((item) => item !== tag))}
                    className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="prompt-notes" className="block text-xs font-bold">
            {t.form.notesLabel}
          </label>
          <textarea
            id="prompt-notes"
            dir="auto"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.form.notesPlaceholder}
            className="w-full p-3 rounded-xl bg-black/4 dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/12 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#D4A73A]"
          />
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">{t.form.imagesLabel(images.length)}</span>
            <span className="text-[11px] text-[#75624C] dark:text-[#B09A7C]">
              {t.form.imagesHint}
            </span>
          </div>

          <div
            onDragOver={(e) => {
              if (Array.from(e.dataTransfer.types || []).includes('Files')) {
                e.preventDefault();
                setIsDraggingFiles(true);
              }
            }}
            onDragLeave={() => setIsDraggingFiles(false)}
            onDrop={(e) => {
              if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                e.preventDefault();
                setIsDraggingFiles(false);
                void handleFilesSelected(e.dataTransfer.files);
              }
            }}
            className={`space-y-2 rounded-2xl transition-colors ${
              isDraggingFiles
                ? 'p-2.5 bg-[#D4A73A]/15 border-2 border-dashed border-[#D4A73A]'
                : ''
            }`}
          >
            <div className={`grid gap-2 ${showCameraBtn ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <button
                type="button"
                disabled={processingImages}
                onClick={() => galleryInputRef.current?.click()}
                className="min-h-[44px] px-3 py-2.5 rounded-xl bg-black/5 dark:bg-white/6 hover:bg-black/8 dark:hover:bg-white/10 text-xs font-semibold flex items-center justify-center gap-2"
              >
                <ImagePlus className="w-4 h-4 text-[#D4A73A]" />
                <span>
                  {processingImages
                    ? t.form.compressing
                    : showCameraBtn
                      ? t.form.fromGallery
                      : t.form.chooseFilesDesktop}
                </span>
              </button>
              {showCameraBtn && (
                <button
                  type="button"
                  disabled={processingImages}
                  onClick={() => cameraInputRef.current?.click()}
                  className="min-h-[44px] px-3 py-2.5 rounded-xl bg-black/5 dark:bg-white/6 hover:bg-black/8 dark:hover:bg-white/10 text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <Camera className="w-4 h-4 text-[#D4A73A]" />
                  <span>{t.form.takePhoto}</span>
                </button>
              )}
            </div>
            {!showCameraBtn && (
              <p className="text-[11px] text-center text-[#75624C] dark:text-[#B09A7C]">
                {t.form.dropOrPasteHint} ({platform.modifierSymbol}+V)
              </p>
            )}
          </div>

          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />

          {images.length > 0 && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              {images.map((img, idx) => (
                <div
                  key={img.tempId}
                  draggable
                  onDragStart={() => setDraggedIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedIndex !== null) moveImage(draggedIndex, idx);
                    setDraggedIndex(null);
                  }}
                  onDragEnd={() => setDraggedIndex(null)}
                  className={`relative aspect-square rounded-xl overflow-hidden bg-[#EFE5D1] dark:bg-[#1A1410] border ${
                    draggedIndex === idx
                      ? 'border-[#D4A73A] opacity-60'
                      : 'border-black/10 dark:border-[#F6ECD6]/12'
                  }`}
                >
                  <ThumbnailPreview blob={img.thumbnailBlob} alt={`${idx + 1}`} />

                  <span
                    aria-hidden="true"
                    className="absolute top-1 start-1 p-1 rounded-md bg-black/55 text-white"
                  >
                    <GripVertical className="w-3 h-3" />
                  </span>

                  <button
                    type="button"
                    aria-label={t.form.deleteImgAria(idx + 1)}
                    onClick={() =>
                      setImages((prev) => prev.filter((item) => item.tempId !== img.tempId))
                    }
                    className="absolute top-1 end-1 w-7 h-7 rounded-lg bg-red-600/90 text-white flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  {images.length > 1 && (
                    <div className="absolute bottom-1 inset-x-1 flex items-center justify-between">
                      <button
                        type="button"
                        disabled={idx === 0}
                        aria-label={t.form.movePrevAria}
                        onClick={() => moveImage(idx, idx - 1)}
                        className="w-7 h-7 rounded-md bg-black/60 text-white flex items-center justify-center disabled:opacity-30"
                      >
                        {isRTL ? (
                          <ChevronRight className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronLeft className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        aria-label={t.form.moveNextAria}
                        onClick={() => moveImage(idx, idx + 1)}
                        className="w-7 h-7 rounded-md bg-black/60 text-white flex items-center justify-center disabled:opacity-30"
                      >
                        {isRTL ? (
                          <ChevronLeft className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </form>
    </BottomSheet>
  );
};
