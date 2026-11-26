import React, {useMemo, useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Edit3,
  FolderPlus,
  GitMerge,
  GripVertical,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  createSectionRecord,
  deleteSectionAndMovePrompts,
  mergeSections,
  reorderParentSections,
  updateSectionRecord,
} from '../db/database';
import {BottomSheet} from '../components/BottomSheet';
import {ConfirmSheet} from '../components/ConfirmSheet';
import {SectionIconBadge} from '../components/SectionIconBadge';
import {useI18n} from '../i18n/I18nContext';
import {getSectionDisplayName} from '../i18n/translations';
import type {PromptRecord, Section} from '../types/prompt';
import {
  DEFAULT_OTHER_SECTION_ID,
  SECTION_COLOR_PALETTE,
  SECTION_EMOJI_OPTIONS,
} from '../utils/constants';

interface SectionsScreenProps {
  sections: Section[];
  prompts: PromptRecord[];
  onFilterBySection: (sectionId: string, subsectionId: string | null) => void;
  onToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

export const SectionsScreen: React.FC<SectionsScreenProps> = ({
  sections,
  prompts,
  onFilterBySection,
  onToast,
}) => {
  const {lang, isRTL, t} = useI18n();
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<Section | null>(null);
  const [editorParentId, setEditorParentId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formEmoji, setFormEmoji] = useState('🖼️');
  const [formColor, setFormColor] = useState(SECTION_COLOR_PALETTE[0].hex);

  const [mergeSource, setMergeSource] = useState<Section | null>(null);
  const [mergeTargetId, setMergeTargetId] = useState<string>('');
  const [deleteTarget, setDeleteTarget] = useState<Section | null>(null);

  const parentSections = useMemo(
    () => sections.filter((s) => s.parentId === null).sort((a, b) => a.order - b.order),
    [sections]
  );

  const subsectionsByParent = useMemo(() => {
    const map = new Map<string, Section[]>();
    for (const s of sections) {
      if (s.parentId) {
        const list = map.get(s.parentId) || [];
        list.push(s);
        map.set(s.parentId, list);
      }
    }
    for (const [k, list] of map) {
      list.sort((a, b) => a.order - b.order);
      map.set(k, list);
    }
    return map;
  }, [sections]);

  const countBySection = useMemo(() => {
    const parentCounts = new Map<string, number>();
    const subCounts = new Map<string, number>();
    for (const p of prompts) {
      parentCounts.set(p.sectionId, (parentCounts.get(p.sectionId) || 0) + 1);
      if (p.subsectionId) {
        subCounts.set(p.subsectionId, (subCounts.get(p.subsectionId) || 0) + 1);
      }
    }
    return {parentCounts, subCounts};
  }, [prompts]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({...prev, [id]: !prev[id]}));
  };

  const openCreateParent = () => {
    setEditingSection(null);
    setEditorParentId(null);
    setFormName('');
    setFormEmoji('📁');
    setFormColor(SECTION_COLOR_PALETTE[parentSections.length % SECTION_COLOR_PALETTE.length].hex);
    setEditorOpen(true);
  };

  const openCreateSub = (parent: Section) => {
    setEditingSection(null);
    setEditorParentId(parent.id);
    setFormName('');
    setFormEmoji(parent.emoji);
    setFormColor(parent.color);
    setEditorOpen(true);
  };

  const openEditSection = (sec: Section) => {
    setEditingSection(sec);
    setEditorParentId(sec.parentId);
    setFormName(getSectionDisplayName(sec, lang));
    setFormEmoji(sec.emoji);
    setFormColor(sec.color);
    setEditorOpen(true);
  };

  const handleSaveEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      onToast(t.sections.nameRequiredError, 'error');
      return;
    }
    try {
      if (editingSection) {
        await updateSectionRecord(editingSection.id, {
          name: formName,
          emoji: formEmoji,
          color: formColor,
        });
        onToast(t.sections.updatedToast);
      } else {
        await createSectionRecord({
          name: formName,
          emoji: formEmoji,
          color: formColor,
          parentId: editorParentId,
        });
        if (editorParentId) {
          setExpandedIds((prev) => ({...prev, [editorParentId]: true}));
        }
        onToast(t.sections.createdToast);
      }
      setEditorOpen(false);
    } catch (err) {
      onToast(err instanceof Error ? err.message : t.common.processing, 'error');
    }
  };

  const moveParentOrder = async (index: number, delta: number) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= parentSections.length) return;
    const ids = parentSections.map((s) => s.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(targetIdx, 0, moved);
    await reorderParentSections(ids);
  };

  const handleDropOnParent = async (targetId: string) => {
    if (!draggedId || draggedId === targetId) return;
    const ids = parentSections.map((s) => s.id);
    const fromIdx = ids.indexOf(draggedId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, moved);
    setDraggedId(null);
    await reorderParentSections(ids);
    onToast(t.sections.reorderedToast);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteSectionAndMovePrompts(deleteTarget.id);
      onToast(
        deleteTarget.parentId === null
          ? t.sections.deletedParentToast
          : t.sections.deletedSubToast
      );
      setDeleteTarget(null);
    } catch (err) {
      onToast(err instanceof Error ? err.message : t.common.processing, 'error');
    }
  };

  const handleConfirmMerge = async () => {
    if (!mergeSource || !mergeTargetId) return;
    try {
      await mergeSections(mergeSource.id, mergeTargetId);
      onToast(t.sections.mergedToast);
      setMergeSource(null);
    } catch (err) {
      onToast(err instanceof Error ? err.message : t.common.processing, 'error');
    }
  };

  return (
    <div className="space-y-3 pb-28 lg:pb-10 px-4 lg:px-6 pt-2 lg:pt-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold">{t.sections.title}</h2>
          <p className="text-xs text-[#75624C] dark:text-[#B09A7C]">{t.sections.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={openCreateParent}
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#D4A73A] text-[#1A1410] text-xs font-bold inline-flex items-center gap-1.5 shrink-0 shadow-sm active:scale-[0.98]"
        >
          <FolderPlus className="w-4 h-4" />
          <span>{t.sections.newSection}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 lg:gap-3 items-start">
        {parentSections.map((sec, idx) => {
          const subs = subsectionsByParent.get(sec.id) || [];
          const count = countBySection.parentCounts.get(sec.id) || 0;
          const isExpanded = Boolean(expandedIds[sec.id]);
          const isOther = sec.id === DEFAULT_OTHER_SECTION_ID;
          const secDisplayName = getSectionDisplayName(sec, lang);

          return (
            <div
              key={sec.id}
              draggable
              onDragStart={() => setDraggedId(sec.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDropOnParent(sec.id)}
              onDragEnd={() => setDraggedId(null)}
              className={`rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border transition-all overflow-hidden ${
                draggedId === sec.id
                  ? 'border-[#D4A73A] opacity-65'
                  : 'border-black/8 dark:border-[#F6ECD6]/8 shadow-sm'
              }`}
            >
              <div className="p-3 flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="text-[#75624C]/60 dark:text-[#B09A7C]/60 cursor-grab shrink-0"
                >
                  <GripVertical className="w-4 h-4" />
                </span>

                <button
                  type="button"
                  onClick={() => toggleExpand(sec.id)}
                  aria-expanded={isExpanded}
                  className="flex-1 min-w-0 flex items-center gap-3 text-start min-h-[44px]"
                >
                  <SectionIconBadge
                    sectionId={sec.id}
                    emoji={sec.emoji}
                    color={sec.color}
                    size="lg"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{backgroundColor: sec.color}}
                        aria-hidden="true"
                      />
                      <h3 className="text-sm font-bold truncate">{secDisplayName}</h3>
                    </div>
                    <p className="text-xs text-[#75624C] dark:text-[#B09A7C] tabular-nums mt-0.5">
                      {t.sections.subCountLine(count, subs.length)}
                    </p>
                  </div>

                  <ChevronDown
                    className={`w-4 h-4 text-[#75624C] dark:text-[#B09A7C] transition-transform duration-150 shrink-0 ${
                      isExpanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => onFilterBySection(sec.id, null)}
                  aria-label={secDisplayName}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-black/4 dark:bg-white/6 hover:bg-[#D4A73A]/15 text-[#8A6212] dark:text-[#D4A73A]"
                >
                  {isRTL ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
              </div>

              {isExpanded && (
                <div className="px-3 pb-3 pt-1 border-t border-black/6 dark:border-[#F6ECD6]/6 space-y-2.5 bg-black/[0.02] dark:bg-black/15">
                  <div className="flex items-center flex-wrap gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => openCreateSub(sec)}
                      className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-[#D4A73A]/15 text-[#8A6212] dark:text-[#D4A73A] text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t.sections.addSub}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditSection(sec)}
                      className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-black/5 dark:bg-white/8 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{t.common.edit}</span>
                    </button>
                    {!isOther && parentSections.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const firstOther = parentSections.find((p) => p.id !== sec.id);
                          setMergeSource(sec);
                          setMergeTargetId(firstOther?.id || '');
                        }}
                        className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-black/5 dark:bg-white/8 text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <GitMerge className="w-3.5 h-3.5" />
                        <span>{t.sections.merge}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveParentOrder(idx, -1)}
                      aria-label={t.sections.moveUp}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-black/5 dark:bg-white/8 disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === parentSections.length - 1}
                      onClick={() => moveParentOrder(idx, 1)}
                      aria-label={t.sections.moveDown}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-black/5 dark:bg-white/8 disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    {!isOther && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(sec)}
                        aria-label={`${t.common.delete} ${secDisplayName}`}
                        className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 text-xs font-semibold inline-flex items-center gap-1 ms-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t.common.delete}</span>
                      </button>
                    )}
                  </div>

                  {subs.length === 0 ? (
                    <p className="text-xs text-[#75624C] dark:text-[#B09A7C] py-1">
                      {t.sections.noSubsYet}
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {subs.map((sub) => {
                        const subCount = countBySection.subCounts.get(sub.id) || 0;
                        const subName = getSectionDisplayName(sub, lang);
                        return (
                          <div
                            key={sub.id}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/6 dark:border-[#F6ECD6]/8"
                          >
                            <button
                              type="button"
                              onClick={() => onFilterBySection(sec.id, sub.id)}
                              className="flex-1 min-w-0 flex items-center justify-between text-start min-h-[36px]"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <SectionIconBadge
                                  sectionId={sec.id}
                                  emoji={sub.emoji || sec.emoji}
                                  color={sec.color}
                                  size="xs"
                                />
                                <span className="text-xs font-bold truncate">{subName}</span>
                              </div>
                              <span className="text-[11px] text-[#75624C] dark:text-[#B09A7C] tabular-nums shrink-0 ms-2">
                                {subCount}
                              </span>
                            </button>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditSection(sub)}
                                aria-label={`${t.common.edit} ${subName}`}
                                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#75624C] dark:text-[#B09A7C] hover:bg-black/5 dark:hover:bg-white/5"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(sub)}
                                aria-label={`${t.common.delete} ${subName}`}
                                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-red-500 hover:bg-red-500/10"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add / Edit Section Bottom Sheet */}
      <BottomSheet
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={
          editingSection
            ? editorParentId
              ? t.sections.editSubTitle
              : t.sections.editParentTitle
            : editorParentId
              ? t.sections.newSubTitle
              : t.sections.newParentTitle
        }
      >
        <form onSubmit={handleSaveEditor} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="sec-name" className="block text-xs font-bold">
              {t.sections.sectionName}
            </label>
            <input
              id="sec-name"
              type="text"
              dir="auto"
              autoFocus
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder={t.sections.sectionNamePlaceholder}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/4 dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/12 text-sm focus:outline-none focus:ring-2 focus:ring-[#D4A73A]"
            />
          </div>

          {!editorParentId && (
            <>
              <div className="space-y-1.5">
                <span className="block text-xs font-bold">{t.sections.sectionIcon}</span>
                <div className="grid grid-cols-5 gap-1.5">
                  {SECTION_EMOJI_OPTIONS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setFormEmoji(em)}
                      className={`min-h-[48px] p-1.5 rounded-xl flex items-center justify-center border transition-all ${
                        formEmoji === em
                          ? 'bg-[#D4A73A]/20 border-[#D4A73A] ring-2 ring-[#D4A73A]/35 scale-[1.03]'
                          : 'bg-black/4 dark:bg-[#1A1410] border-transparent hover:border-[#D4A73A]/30'
                      }`}
                    >
                      <SectionIconBadge emoji={em} color={formColor} size="md" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-bold">{t.sections.sectionColor}</span>
                <div className="grid grid-cols-5 gap-2">
                  {SECTION_COLOR_PALETTE.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      aria-label={c.name}
                      onClick={() => setFormColor(c.hex)}
                      className={`min-h-[44px] rounded-xl flex items-center justify-center border-2 ${
                        formColor === c.hex
                          ? 'border-[#261C14] dark:border-[#F6ECD6] scale-105'
                          : 'border-transparent'
                      }`}
                      style={{backgroundColor: c.hex}}
                    >
                      {formColor === c.hex && (
                        <span className="text-white font-bold text-sm drop-shadow">✓</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-2xl bg-[#D4A73A] text-[#1A1410] font-bold text-sm"
          >
            {editingSection ? t.sections.saveChanges : t.sections.createSection}
          </button>
        </form>
      </BottomSheet>

      {/* Merge Sections Bottom Sheet */}
      <BottomSheet
        open={Boolean(mergeSource)}
        onClose={() => setMergeSource(null)}
        title={t.sections.mergeTitle(getSectionDisplayName(mergeSource || undefined, lang))}
        subtitle={t.sections.mergeSubtitle}
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="merge-target" className="block text-xs font-bold">
              {t.sections.mergeTargetLabel}
            </label>
            <select
              id="merge-target"
              value={mergeTargetId}
              onChange={(e) => setMergeTargetId(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-black/4 dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/12 text-sm"
            >
              {parentSections
                .filter((p) => p.id !== mergeSource?.id)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.emoji} {getSectionDisplayName(p, lang)}
                  </option>
                ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleConfirmMerge}
            className="w-full min-h-[48px] rounded-2xl bg-[#D4A73A] text-[#1A1410] font-bold text-sm"
          >
            {t.sections.mergeNow}
          </button>
        </div>
      </BottomSheet>

      {/* Delete Confirmation */}
      <ConfirmSheet
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={
          deleteTarget?.parentId ? t.sections.deleteSubTitle : t.sections.deleteParentTitle
        }
        description={
          deleteTarget?.parentId
            ? t.sections.deleteSubDesc(getSectionDisplayName(deleteTarget, lang))
            : t.sections.deleteParentDesc(getSectionDisplayName(deleteTarget || undefined, lang))
        }
        confirmLabel={t.sections.deleteBtn}
        destructive
      />
    </div>
  );
};
