import React, {useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit2,
  Film,
  FolderPlus,
  Trash2,
  X,
} from 'lucide-react';
import {
  applyFilmStagesToProject,
  createProjectFolder,
  deleteProjectFolder,
  renameProjectFolder,
  reorderProjectFolders,
} from '../db/database';
import {useI18n} from '../i18n/I18nContext';
import type {ProjectFolder} from '../types/prompt';
import {FILM_STAGE_TEMPLATES} from '../utils/constants';
import {BottomSheet} from './BottomSheet';
import {ConfirmSheet} from './ConfirmSheet';

interface ProjectFoldersSheetProps {
  open: boolean;
  projectId: string;
  folders: ProjectFolder[];
  onClose: () => void;
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export const ProjectFoldersSheet: React.FC<ProjectFoldersSheetProps> = ({
  open,
  projectId,
  folders,
  onClose,
  onToast,
}) => {
  const {lang, t} = useI18n();
  const [newName, setNewName] = useState('');
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [confirmDeleteFolder, setConfirmDeleteFolder] = useState<ProjectFolder | null>(null);
  const [busy, setBusy] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setBusy(true);
    try {
      await createProjectFolder(projectId, newName);
      setNewName('');
      onToast(t.projects.folderCreatedToast);
    } catch (err) {
      onToast(err instanceof Error ? err.message : t.common.processing, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleApplyFilmStages = async () => {
    setBusy(true);
    try {
      await applyFilmStagesToProject(projectId, FILM_STAGE_TEMPLATES[lang]);
      onToast(t.projects.filmStagesAppliedToast);
    } catch (err) {
      onToast(err instanceof Error ? err.message : t.common.processing, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveRename = async (folderId: string) => {
    if (!editingName.trim()) return;
    setBusy(true);
    try {
      await renameProjectFolder(projectId, folderId, editingName);
      setEditingFolderId(null);
      setEditingName('');
      onToast(t.projects.folderRenamedToast);
    } catch (err) {
      onToast(err instanceof Error ? err.message : t.common.processing, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleMove = async (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= folders.length) return;
    const ids = folders.map((f) => f.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(targetIdx, 0, moved);
    await reorderProjectFolders(ids);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteFolder) return;
    setBusy(true);
    try {
      await deleteProjectFolder(projectId, confirmDeleteFolder.id);
      setConfirmDeleteFolder(null);
      onToast(t.projects.folderDeletedToast);
    } catch (err) {
      onToast(err instanceof Error ? err.message : t.common.processing, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <BottomSheet
        open={open}
        onClose={onClose}
        title={t.projects.foldersSheetTitle}
        zIndexClass="z-[60]"
      >
        <div className="space-y-4 pb-2">
          {/* Add folder form */}
          <form onSubmit={handleAdd} className="flex items-center gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={t.projects.newFolderPlaceholder}
              className="flex-1 min-h-[46px] px-3.5 py-2 rounded-xl bg-black/4 dark:bg-[#1A1410] border border-black/10 dark:border-[#F6ECD6]/12 text-xs focus:outline-none focus:border-[#D4A73A]"
            />
            <button
              type="submit"
              disabled={busy || !newName.trim()}
              className="min-h-[46px] px-4 rounded-xl bg-[#D4A73A] text-[#1A1410] text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <FolderPlus className="w-4 h-4" />
              <span>{t.common.add}</span>
            </button>
          </form>

          {/* 1-Tap Film Production Stages Preset */}
          <button
            type="button"
            disabled={busy}
            onClick={handleApplyFilmStages}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#D4A73A]/14 text-[#9C7016] dark:text-[#D4A73A] border border-[#D4A73A]/30 text-xs font-bold flex items-center justify-center gap-2"
          >
            <Film className="w-4 h-4 shrink-0" />
            <span>{t.projects.applyFilmStagesBtn}</span>
          </button>

          {/* Folder List */}
          {folders.length === 0 ? (
            <p className="text-center text-xs text-[#75624C] dark:text-[#B09A7C] py-6">
              {t.projects.emptyFolderDesc}
            </p>
          ) : (
            <div className="space-y-2">
              {folders.map((folder, index) => {
                const isEditing = editingFolderId === folder.id;
                return (
                  <div
                    key={folder.id}
                    className="p-2.5 rounded-2xl bg-black/4 dark:bg-[#1A1410] border border-black/8 dark:border-[#F6ECD6]/8 flex items-center gap-2"
                  >
                    {isEditing ? (
                      <>
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveRename(folder.id);
                            }
                          }}
                          placeholder={t.projects.renameFolderPlaceholder}
                          autoFocus
                          className="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-[#D4A73A] text-xs focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveRename(folder.id)}
                          aria-label={t.common.save}
                          className="min-h-[40px] min-w-[40px] rounded-xl bg-[#D4A73A] text-[#1A1410] flex items-center justify-center"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingFolderId(null);
                            setEditingName('');
                          }}
                          aria-label={t.common.cancel}
                          className="min-h-[40px] min-w-[40px] rounded-xl bg-black/6 dark:bg-white/8 flex items-center justify-center"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="flex-1 text-xs font-bold px-1.5 truncate">
                          {folder.name}
                        </span>
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => handleMove(index, -1)}
                          aria-label={t.sections.moveUp}
                          className="min-h-[38px] min-w-[38px] rounded-xl bg-black/5 dark:bg-white/6 flex items-center justify-center disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={index === folders.length - 1}
                          onClick={() => handleMove(index, 1)}
                          aria-label={t.sections.moveDown}
                          className="min-h-[38px] min-w-[38px] rounded-xl bg-black/5 dark:bg-white/6 flex items-center justify-center disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingFolderId(folder.id);
                            setEditingName(folder.name);
                          }}
                          aria-label={t.common.edit}
                          className="min-h-[38px] min-w-[38px] rounded-xl bg-black/5 dark:bg-white/6 flex items-center justify-center text-[#B9881E] dark:text-[#D4A73A]"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteFolder(folder)}
                          aria-label={t.common.delete}
                          className="min-h-[38px] min-w-[38px] rounded-xl bg-red-500/10 flex items-center justify-center text-red-600 dark:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </BottomSheet>

      <ConfirmSheet
        open={Boolean(confirmDeleteFolder)}
        onClose={() => setConfirmDeleteFolder(null)}
        onConfirm={handleConfirmDelete}
        title={t.projects.deleteFolderTitle}
        description={t.projects.deleteFolderDesc(confirmDeleteFolder?.name || '')}
        confirmLabel={t.common.delete}
        destructive
        loading={busy}
      />
    </>
  );
};
