import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Camera, Check, ImagePlus, Plus, Trash2} from 'lucide-react';
import {db, saveProject, type ProjectCoverAction} from '../db/database';
import {useBlobUrl} from '../hooks/useBlobUrl';
import {useI18n} from '../i18n/I18nContext';
import type {ProjectRecord} from '../types/prompt';
import {
  getProjectTypeLabel,
  PROJECT_EMOJI_OPTIONS,
  PROJECT_TYPE_PRESETS,
  SECTION_COLOR_PALETTE,
} from '../utils/constants';
import {processImageFile, type ProcessedImageResult} from '../utils/imageProcessor';
import {detectPlatformInfo} from '../utils/platform';
import {BottomSheet} from './BottomSheet';

interface ProjectFormSheetProps {
  open: boolean;
  editingProject: ProjectRecord | null;
  existingTypes: string[];
  onClose: () => void;
  onSaved: (project: ProjectRecord, isEdit: boolean) => void;
  onNotifyError: (msg: string) => void;
}

export const ProjectFormSheet: React.FC<ProjectFormSheetProps> = ({
  open,
  editingProject,
  existingTypes,
  onClose,
  onSaved,
  onNotifyError,
}) => {
  const {lang, t} = useI18n();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<string>('video_prod');
  const [icon, setIcon] = useState<string>('🎬');
  const [color, setColor] = useState<string>(SECTION_COLOR_PALETTE[0].hex);

  const [addingCustomType, setAddingCustomType] = useState(false);
  const [customTypeInput, setCustomTypeInput] = useState('');

  const [existingCoverBlob, setExistingCoverBlob] = useState<Blob | null>(null);
  const [coverRemoved, setCoverRemoved] = useState(false);
  const [newCover, setNewCover] = useState<{
    processed: ProcessedImageResult;
    name: string;
  } | null>(null);
  const [processingCover, setProcessingCover] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const platform = useMemo(() => detectPlatformInfo(), []);
  const showCameraBtn = platform.isMobileOS || platform.isTouch;

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setAddingCustomType(false);
    setCustomTypeInput('');
    setNewCover(null);
    setCoverRemoved(false);

    if (editingProject) {
      setName(editingProject.name);
      setDescription(editingProject.description);
      setType(editingProject.type || 'custom');
      setIcon(editingProject.icon || '🎬');
      setColor(editingProject.color || SECTION_COLOR_PALETTE[0].hex);

      if (editingProject.coverAttachmentId) {
        db.projectAttachments
          .get(editingProject.coverAttachmentId)
          .then((att) => {
            setExistingCoverBlob(att?.thumbnailBlob || att?.fullBlob || null);
          })
          .catch(() => setExistingCoverBlob(null));
      } else {
        setExistingCoverBlob(null);
      }
    } else {
      setName('');
      setDescription('');
      setType('video_prod');
      setIcon('🎬');
      setColor(SECTION_COLOR_PALETTE[0].hex);
      setExistingCoverBlob(null);
    }
  }, [open, editingProject]);

  const previewBlob = newCover
    ? newCover.processed.thumbnailBlob
    : coverRemoved
      ? null
      : existingCoverBlob;
  const previewUrl = useBlobUrl(previewBlob || undefined);

  const availableTypeKeys = useMemo(() => {
    const presetIds = new Set(PROJECT_TYPE_PRESETS.map((p) => p.id));
    const extras = existingTypes.filter((et) => et && !presetIds.has(et));
    if (type && !presetIds.has(type) && !extras.includes(type)) {
      extras.push(type);
    }
    return [
      ...PROJECT_TYPE_PRESETS.map((p) => p.id),
      ...extras,
    ];
  }, [existingTypes, type]);

  const handleCoverSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setProcessingCover(true);
    try {
      const processed = await processImageFile(file);
      setNewCover({processed, name: file.name});
      setCoverRemoved(false);
    } catch (err) {
      onNotifyError(err instanceof Error ? err.message : t.common.processing);
    } finally {
      setProcessingCover(false);
    }
  };

  const handleAddCustomType = () => {
    const clean = customTypeInput.trim();
    if (!clean) return;
    setType(clean);
    setAddingCustomType(false);
    setCustomTypeInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg(t.projects.nameRequired);
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      let coverAction: ProjectCoverAction = {mode: 'keep'};
      if (newCover) {
        coverAction = {
          mode: 'set',
          processed: newCover.processed,
          name: newCover.name,
        };
      } else if (coverRemoved) {
        coverAction = {mode: 'clear'};
      }

      const saved = await saveProject(
        {
          name,
          description,
          type,
          icon,
          color,
        },
        coverAction,
        editingProject?.id || null
      );
      onSaved(saved, Boolean(editingProject));
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.common.processing;
      setErrorMsg(msg);
      onNotifyError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={editingProject ? t.projects.formEditTitle : t.projects.formCreateTitle}
      zIndexClass="z-[60]"
      footer={
        <div className="flex items-center gap-2.5">
          <button
            type="submit"
            form="project-form"
            disabled={saving || processingCover}
            className="flex-1 min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#D4A73A] text-[#1A1410] font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>
              {saving
                ? t.common.saving
                : editingProject
                  ? t.projects.saveChanges
                  : t.projects.createProject}
            </span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-black/5 dark:bg-white/8 text-sm font-semibold"
          >
            {t.common.cancel}
          </button>
        </div>
      }
    >
      <form
        id="project-form"
        onSubmit={handleSubmit}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !saving && !processingCover) {
            e.preventDefault();
            void handleSubmit(e);
          }
        }}
        className="space-y-4 pb-2"
      >
        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-500/12 border border-red-500/25 text-red-600 dark:text-red-300 text-xs font-medium">
            {errorMsg}
          </div>
        )}

        {/* Project Name */}
        <div className="space-y-1.5">
          <label htmlFor="project-name-input" className="block text-xs font-bold">
            {t.projects.nameLabel} <span className="text-[#D4A73A]">*</span>
          </label>
          <input
            id="project-name-input"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder={t.projects.namePlaceholder}
            className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-black/4 dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/12 text-sm focus:outline-none focus:border-[#D4A73A]"
          />
        </div>

        {/* Project Description */}
        <div className="space-y-1.5">
          <label htmlFor="project-desc-input" className="block text-xs font-bold">
            {t.projects.descLabel}
          </label>
          <textarea
            id="project-desc-input"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t.projects.descPlaceholder}
            className="w-full px-3.5 py-2.5 rounded-xl bg-black/4 dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/12 text-sm leading-relaxed focus:outline-none focus:border-[#D4A73A] resize-y"
          />
        </div>

        {/* Optional Cover Image */}
        <div className="space-y-2">
          <span className="block text-xs font-bold">{t.projects.coverLabel}</span>
          {previewUrl && (
            <div className="relative rounded-2xl overflow-hidden border border-black/10 dark:border-[#F6ECD6]/10 aspect-[16/9] bg-black/5 dark:bg-[#1A1410]">
              <img
                src={previewUrl}
                alt={name || t.projects.coverLabel}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => {
                  setNewCover(null);
                  setCoverRemoved(true);
                }}
                aria-label={t.projects.removeCover}
                className="absolute top-2 end-2 min-h-[38px] px-2.5 rounded-xl bg-black/70 text-white text-xs font-bold inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-400" />
                <span>{t.projects.removeCover}</span>
              </button>
            </div>
          )}

          <div className={`grid gap-2 ${showCameraBtn ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <button
              type="button"
              disabled={processingCover}
              onClick={() => galleryInputRef.current?.click()}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-black/5 dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/10 text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <ImagePlus className="w-4 h-4 text-[#D4A73A]" />
              <span>{processingCover ? t.form.compressing : t.projects.chooseCover}</span>
            </button>
            {showCameraBtn && (
              <button
                type="button"
                disabled={processingCover}
                onClick={() => cameraInputRef.current?.click()}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-black/5 dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/10 text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Camera className="w-4 h-4 text-[#D4A73A]" />
                <span>{t.projects.takeCover}</span>
              </button>
            )}
          </div>
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleCoverSelected}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleCoverSelected}
          />
        </div>

        {/* Project Type */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold">{t.projects.typeLabel}</span>
            <button
              type="button"
              onClick={() => setAddingCustomType((v) => !v)}
              className="text-xs font-bold text-[#B9881E] dark:text-[#D4A73A] inline-flex items-center gap-1 min-h-[34px] px-2 rounded-lg hover:bg-[#D4A73A]/10"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.projects.newTypeBtn}</span>
            </button>
          </div>

          {addingCustomType && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={customTypeInput}
                onChange={(e) => setCustomTypeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomType();
                  }
                }}
                placeholder={t.projects.newTypePlaceholder}
                className="flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-black/4 dark:bg-[#1A1410] border border-[#D4A73A]/50 text-xs focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddCustomType}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#D4A73A] text-[#1A1410] text-xs font-bold"
              >
                {t.common.add}
              </button>
            </div>
          )}

          <div className="flex items-center gap-1.5 flex-wrap">
            {availableTypeKeys.map((typeKey) => {
              const active = type === typeKey;
              return (
                <button
                  key={typeKey}
                  type="button"
                  onClick={() => setType(typeKey)}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                    active
                      ? 'bg-[#D4A73A] text-[#1A1410] border-[#D4A73A]'
                      : 'bg-black/4 dark:bg-[#1A1410] text-[#75624C] dark:text-[#B09A7C] border-black/8 dark:border-[#F6ECD6]/8'
                  }`}
                >
                  {getProjectTypeLabel(typeKey, lang)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Project Icon */}
        <div className="space-y-2">
          <span className="block text-xs font-bold">{t.projects.iconLabel}</span>
          <div className="grid grid-cols-10 gap-1.5">
            {PROJECT_EMOJI_OPTIONS.map((emoji) => {
              const active = icon === emoji;
              return (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => setIcon(emoji)}
                  className={`min-h-[38px] rounded-xl text-lg flex items-center justify-center border transition-transform ${
                    active
                      ? 'border-[#D4A73A] bg-[#D4A73A]/20 scale-105'
                      : 'border-black/6 dark:border-[#F6ECD6]/8 bg-black/3 dark:bg-[#1A1410]'
                  }`}
                >
                  {emoji}
                </button>
              );
            })}
          </div>
        </div>

        {/* Project Color */}
        <div className="space-y-2">
          <span className="block text-xs font-bold">{t.projects.colorLabel}</span>
          <div className="flex items-center gap-2 flex-wrap">
            {SECTION_COLOR_PALETTE.map((c) => {
              const active = color.toLowerCase() === c.hex.toLowerCase();
              return (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setColor(c.hex)}
                  aria-label={c.name}
                  className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-transform ${
                    active
                      ? 'border-[#261C14] dark:border-[#F6ECD6] scale-110'
                      : 'border-transparent'
                  }`}
                  style={{backgroundColor: c.hex}}
                >
                  {active && <Check className="w-4 h-4 text-white drop-shadow" />}
                </button>
              );
            })}
          </div>
        </div>
      </form>
    </BottomSheet>
  );
};
