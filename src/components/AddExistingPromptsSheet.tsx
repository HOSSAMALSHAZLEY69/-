import React, {useEffect, useMemo, useState} from 'react';
import {Check, Folder, Search, X} from 'lucide-react';
import {linkPromptsToProject} from '../db/database';
import {useI18n} from '../i18n/I18nContext';
import {getSectionDisplayName} from '../i18n/translations';
import type {ProjectFolder, PromptRecord, Section} from '../types/prompt';
import {BottomSheet} from './BottomSheet';
import {PromptTypeIcon} from './PromptTypeIcon';

interface AddExistingPromptsSheetProps {
  open: boolean;
  projectId: string;
  folders: ProjectFolder[];
  defaultFolderId: string | null;
  existingLinkedPromptIds: Set<string>;
  prompts: PromptRecord[];
  sectionsMap: Map<string, Section>;
  onClose: () => void;
  onAdded: (addedCount: number) => void;
  onNotifyError: (msg: string) => void;
}

export const AddExistingPromptsSheet: React.FC<AddExistingPromptsSheetProps> = ({
  open,
  projectId,
  folders,
  defaultFolderId,
  existingLinkedPromptIds,
  prompts,
  sectionsMap,
  onClose,
  onAdded,
  onNotifyError,
}) => {
  const {lang, t} = useI18n();
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [targetFolderId, setTargetFolderId] = useState<string | null>(defaultFolderId);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSearch('');
    setSelectedIds(new Set());
    setTargetFolderId(defaultFolderId);
  }, [open, defaultFolderId]);

  const filteredPrompts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...prompts].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!q) return sorted;
    return sorted.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.text.toLowerCase().includes(q) ||
        p.model.toLowerCase().includes(q) ||
        p.tags.some((tg) => tg.toLowerCase().includes(q))
    );
  }, [prompts, search]);

  const toggleSelect = (promptId: string) => {
    if (existingLinkedPromptIds.has(promptId)) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(promptId)) next.delete(promptId);
      else next.add(promptId);
      return next;
    });
  };

  const handleConfirm = async () => {
    if (selectedIds.size === 0) return;
    setSaving(true);
    try {
      const added = await linkPromptsToProject(
        projectId,
        Array.from(selectedIds),
        targetFolderId
      );
      onAdded(added);
    } catch (err) {
      onNotifyError(err instanceof Error ? err.message : t.common.processing);
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t.projects.addExistingTitle}
      zIndexClass="z-[60]"
      footer={
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={selectedIds.size === 0 || saving}
            onClick={handleConfirm}
            className="flex-1 min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#D4A73A] text-[#1A1410] font-bold text-sm disabled:opacity-50 active:scale-[0.98] transition-transform"
          >
            {saving ? t.common.saving : t.projects.addSelectedBtn(selectedIds.size)}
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
      <div className="space-y-3 pb-2">
        {/* Search bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#75624C] dark:text-[#B09A7C] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.projects.addExistingSearch}
            className="w-full min-h-[44px] ps-10 pe-10 py-2 rounded-xl bg-black/4 dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/12 text-xs focus:outline-none focus:border-[#D4A73A]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label={t.common.searchClear}
              className="absolute top-1/2 -translate-y-1/2 end-1.5 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full text-[#75624C] dark:text-[#B09A7C]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Target Folder Picker */}
        {folders.length > 0 && (
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[#75624C] dark:text-[#B09A7C] flex items-center gap-1.5">
              <Folder className="w-3.5 h-3.5 text-[#D4A73A]" />
              <span>{t.projects.addExistingTargetFolder}</span>
            </label>
            <select
              value={targetFolderId || ''}
              onChange={(e) => setTargetFolderId(e.target.value || null)}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-black/4 dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/12 text-xs font-semibold focus:outline-none focus:border-[#D4A73A]"
            >
              <option value="">{t.projects.unfiledTab}</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Prompt list */}
        {filteredPrompts.length === 0 ? (
          <p className="text-center text-xs text-[#75624C] dark:text-[#B09A7C] py-8">
            {t.projects.addExistingEmpty}
          </p>
        ) : (
          <div className="space-y-2">
            {filteredPrompts.map((p) => {
              const already = existingLinkedPromptIds.has(p.id);
              const checked = selectedIds.has(p.id);
              const sec = sectionsMap.get(p.sectionId);
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={already}
                  onClick={() => toggleSelect(p.id)}
                  className={`w-full p-3 rounded-2xl border text-start flex items-start gap-3 transition-colors ${
                    already
                      ? 'opacity-55 bg-black/3 dark:bg-[#1A1410]/60 border-black/5 dark:border-[#F6ECD6]/5 cursor-not-allowed'
                      : checked
                        ? 'bg-[#D4A73A]/12 border-[#D4A73A]'
                        : 'bg-black/3 dark:bg-[#1A1410] border-black/8 dark:border-[#F6ECD6]/8'
                  }`}
                >
                  <div
                    className={`w-5 h-5 mt-0.5 rounded-md flex items-center justify-center shrink-0 border-2 ${
                      already || checked
                        ? 'bg-[#D4A73A] border-[#D4A73A] text-[#1A1410]'
                        : 'border-[#B09A7C]/60 text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold truncate">{p.title}</span>
                      {already && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-black/8 dark:bg-white/10 text-[#75624C] dark:text-[#B09A7C] shrink-0">
                          {t.projects.alreadyLinked}
                        </span>
                      )}
                    </div>
                    <p
                      dir="auto"
                      className="text-[11px] text-[#75624C] dark:text-[#B09A7C] line-clamp-1 mt-0.5 font-latin"
                    >
                      {p.text}
                    </p>
                    <div className="flex items-center gap-2 mt-1 text-[10px] text-[#75624C] dark:text-[#B09A7C]">
                      <span className="inline-flex items-center gap-1">
                        <PromptTypeIcon type={p.type} className="w-3 h-3" />
                        <span>{p.model || t.promptTypes[p.type].shortLabel}</span>
                      </span>
                      {sec && (
                        <span>
                          · {sec.emoji} {getSectionDisplayName(sec, lang)}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </BottomSheet>
  );
};
