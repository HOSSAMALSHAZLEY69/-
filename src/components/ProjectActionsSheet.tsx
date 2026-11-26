import React, {useState} from 'react';
import {
  Archive,
  ArchiveRestore,
  CopyPlus,
  Download,
  Edit3,
  Pin,
  PinOff,
  Share2,
  Trash2,
} from 'lucide-react';
import {useI18n} from '../i18n/I18nContext';
import type {ProjectRecord} from '../types/prompt';
import {BottomSheet} from './BottomSheet';
import {ConfirmSheet} from './ConfirmSheet';

interface ProjectActionsSheetProps {
  project: ProjectRecord | null;
  onClose: () => void;
  onEdit: (project: ProjectRecord) => void;
  onTogglePin: (project: ProjectRecord) => void;
  onDuplicate: (project: ProjectRecord) => void;
  onShare: (project: ProjectRecord) => void;
  onExportJson: (project: ProjectRecord) => void;
  onToggleArchive: (project: ProjectRecord) => void;
  onDelete: (project: ProjectRecord) => Promise<void> | void;
}

export const ProjectActionsSheet: React.FC<ProjectActionsSheetProps> = ({
  project,
  onClose,
  onEdit,
  onTogglePin,
  onDuplicate,
  onShare,
  onExportJson,
  onToggleArchive,
  onDelete,
}) => {
  const {t} = useI18n();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    if (!project) return;
    setDeleting(true);
    try {
      await onDelete(project);
      setConfirmDeleteOpen(false);
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <BottomSheet
        open={Boolean(project)}
        onClose={onClose}
        title={project ? project.name : t.projects.menuTitle}
        subtitle={t.projects.menuTitle}
        zIndexClass="z-[58]"
      >
        {project && (
          <div className="space-y-1.5 pb-2">
            <button
              type="button"
              onClick={() => {
                const target = project;
                onClose();
                onEdit(target);
              }}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/4 dark:bg-[#1A1410] hover:bg-black/8 dark:hover:bg-white/6 flex items-center gap-3 text-sm font-bold text-start"
            >
              <Edit3 className="w-4 h-4 text-[#D4A73A] shrink-0" />
              <span>{t.common.edit}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const target = project;
                onClose();
                onTogglePin(target);
              }}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/4 dark:bg-[#1A1410] hover:bg-black/8 dark:hover:bg-white/6 flex items-center gap-3 text-sm font-bold text-start"
            >
              {project.isPinned ? (
                <>
                  <PinOff className="w-4 h-4 text-[#D4A73A] shrink-0" />
                  <span>{t.projects.unpinAction}</span>
                </>
              ) : (
                <>
                  <Pin className="w-4 h-4 text-[#D4A73A] shrink-0" />
                  <span>{t.projects.pinAction}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                const target = project;
                onClose();
                onDuplicate(target);
              }}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/4 dark:bg-[#1A1410] hover:bg-black/8 dark:hover:bg-white/6 flex items-center gap-3 text-sm font-bold text-start"
            >
              <CopyPlus className="w-4 h-4 text-[#D4A73A] shrink-0" />
              <span>{t.common.duplicate}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const target = project;
                onClose();
                onShare(target);
              }}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/4 dark:bg-[#1A1410] hover:bg-black/8 dark:hover:bg-white/6 flex items-center gap-3 text-sm font-bold text-start"
            >
              <Share2 className="w-4 h-4 text-[#D4A73A] shrink-0" />
              <span>{t.common.share}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const target = project;
                onClose();
                onExportJson(target);
              }}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/4 dark:bg-[#1A1410] hover:bg-black/8 dark:hover:bg-white/6 flex items-center gap-3 text-sm font-bold text-start"
            >
              <Download className="w-4 h-4 text-[#D4A73A] shrink-0" />
              <span>{t.projects.exportJsonAction}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const target = project;
                onClose();
                onToggleArchive(target);
              }}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-black/4 dark:bg-[#1A1410] hover:bg-black/8 dark:hover:bg-white/6 flex items-center gap-3 text-sm font-bold text-start"
            >
              {project.isArchived ? (
                <>
                  <ArchiveRestore className="w-4 h-4 text-[#D4A73A] shrink-0" />
                  <span>{t.projects.unarchiveAction}</span>
                </>
              ) : (
                <>
                  <Archive className="w-4 h-4 text-[#D4A73A] shrink-0" />
                  <span>{t.projects.archiveAction}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/18 text-red-600 dark:text-red-400 flex items-center gap-3 text-sm font-bold text-start mt-1"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>{t.common.delete}</span>
            </button>
          </div>
        )}
      </BottomSheet>

      <ConfirmSheet
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        title={t.projects.deleteTitle}
        description={t.projects.deleteDesc(project?.name || '')}
        confirmLabel={t.projects.deleteConfirm}
        destructive
        loading={deleting}
      />
    </>
  );
};
