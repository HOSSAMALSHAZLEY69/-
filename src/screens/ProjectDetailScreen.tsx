import React, {useMemo, useRef, useState} from 'react';
import {useLiveQuery} from 'dexie-react-hooks';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Calendar,
  Copy,
  Download,
  Edit3,
  File as FileIcon,
  FolderCog,
  FolderInput,
  GripVertical,
  ImagePlus,
  Library,
  MoreVertical,
  Paperclip,
  Pin,
  Plus,
  Trash2,
  Unlink,
  ZoomIn,
} from 'lucide-react';
import {AddExistingPromptsSheet} from '../components/AddExistingPromptsSheet';
import {ConfirmSheet} from '../components/ConfirmSheet';
import {ImageZoomModal} from '../components/ImageZoomModal';
import {ProjectFoldersSheet} from '../components/ProjectFoldersSheet';
import {PromptTypeIcon} from '../components/PromptTypeIcon';
import {SectionIconBadge} from '../components/SectionIconBadge';
import {
  addProjectReferenceFiles,
  addProjectReferenceImages,
  db,
  deleteProjectAttachment,
  moveProjectPromptToFolder,
  reorderProjectAttachments,
  reorderProjectPrompts,
  unlinkPromptFromProject,
} from '../db/database';
import {useBlobUrl} from '../hooks/useBlobUrl';
import {useI18n} from '../i18n/I18nContext';
import {getSectionDisplayName} from '../i18n/translations';
import type {
  ProjectAttachmentRecord,
  ProjectPromptLink,
  ProjectRecord,
  PromptRecord,
  Section,
} from '../types/prompt';
import {formatArabicDate, formatBytes} from '../utils/clipboard';
import {getProjectTypeLabel} from '../utils/constants';
import {processImageFile} from '../utils/imageProcessor';

interface ProjectDetailScreenProps {
  projectId: string;
  allPrompts: PromptRecord[];
  sectionsMap: Map<string, Section>;
  onBack: () => void;
  onEditProject: (project: ProjectRecord) => void;
  onOpenProjectMenu: (project: ProjectRecord) => void;
  onOpenPrompt: (prompt: PromptRecord) => void;
  onCopyPrompt: (prompt: PromptRecord) => void;
  onCreatePromptInProject: (projectId: string, folderId: string | null) => void;
  onToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

const RefImageTile: React.FC<{
  attachment: ProjectAttachmentRecord;
  index: number;
  total: number;
  isRTL: boolean;
  onZoom: () => void;
  onMovePrev: () => void;
  onMoveNext: () => void;
  onDelete: () => void;
}> = ({attachment, index, total, isRTL, onZoom, onMovePrev, onMoveNext, onDelete}) => {
  const {t} = useI18n();
  const url = useBlobUrl(attachment.thumbnailBlob || attachment.fullBlob);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-black/8 dark:border-[#F6ECD6]/10 bg-black/5 dark:bg-[#1A1410] aspect-square group">
      {url && (
        <button
          type="button"
          onClick={onZoom}
          className="w-full h-full block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A73A]"
        >
          <img
            src={url}
            alt={attachment.name}
            className="w-full h-full object-cover"
          />
          <span className="absolute bottom-1.5 start-1.5 px-1.5 py-0.5 rounded-md bg-black/60 text-white text-[10px] inline-flex items-center gap-1">
            <ZoomIn className="w-3 h-3" />
          </span>
        </button>
      )}

      <div className="absolute top-1.5 end-1.5 flex items-center gap-1">
        {index > 0 && (
          <button
            type="button"
            onClick={onMovePrev}
            aria-label={t.form.movePrevAria}
            className="w-7 h-7 rounded-lg bg-black/65 text-white flex items-center justify-center"
          >
            {isRTL ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
          </button>
        )}
        {index < total - 1 && (
          <button
            type="button"
            onClick={onMoveNext}
            aria-label={t.form.moveNextAria}
            className="w-7 h-7 rounded-lg bg-black/65 text-white flex items-center justify-center"
          >
            {isRTL ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
          </button>
        )}
        <button
          type="button"
          onClick={onDelete}
          aria-label={t.common.delete}
          className="w-7 h-7 rounded-lg bg-red-600/85 text-white flex items-center justify-center"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const ProjectDetailScreen: React.FC<ProjectDetailScreenProps> = ({
  projectId,
  allPrompts,
  sectionsMap,
  onBack,
  onEditProject,
  onOpenProjectMenu,
  onOpenPrompt,
  onCopyPrompt,
  onCreatePromptInProject,
  onToast,
}) => {
  const {lang, isRTL, t} = useI18n();

  const project = useLiveQuery(() => db.projects.get(projectId), [projectId]);
  const folders =
    useLiveQuery(
      () => db.projectFolders.where('projectId').equals(projectId).sortBy('order'),
      [projectId]
    ) ?? [];
  const links =
    useLiveQuery(
      () => db.projectPrompts.where('projectId').equals(projectId).sortBy('order'),
      [projectId]
    ) ?? [];
  const attachments =
    useLiveQuery(
      () => db.projectAttachments.where('projectId').equals(projectId).sortBy('order'),
      [projectId]
    ) ?? [];

  const [activeFolderFilter, setActiveFolderFilter] = useState<'all' | 'unfiled' | string>('all');
  const [addExistingOpen, setAddExistingOpen] = useState(false);
  const [foldersSheetOpen, setFoldersSheetOpen] = useState(false);
  const [zoomGallery, setZoomGallery] = useState<{urls: string[]; index: number; title: string} | null>(
    null
  );
  const [pendingDeleteAtt, setPendingDeleteAtt] = useState<ProjectAttachmentRecord | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [draggedLinkId, setDraggedLinkId] = useState<string | null>(null);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const coverAttachment = useMemo(
    () =>
      project?.coverAttachmentId
        ? attachments.find((a) => a.id === project.coverAttachmentId)
        : undefined,
    [project?.coverAttachmentId, attachments]
  );
  const coverFullUrl = useBlobUrl(coverAttachment?.fullBlob);

  const refImages = useMemo(
    () => attachments.filter((a) => a.kind === 'image'),
    [attachments]
  );
  const refFiles = useMemo(
    () => attachments.filter((a) => a.kind === 'file'),
    [attachments]
  );

  const promptsMap = useMemo(() => {
    const map = new Map<string, PromptRecord>();
    for (const p of allPrompts) map.set(p.id, p);
    return map;
  }, [allPrompts]);

  const linkedPromptIds = useMemo(
    () => new Set(links.map((l) => l.promptId)),
    [links]
  );

  const folderCounts = useMemo(() => {
    const counts = new Map<string, number>();
    let unfiled = 0;
    for (const l of links) {
      if (!l.folderId) {
        unfiled++;
      } else {
        counts.set(l.folderId, (counts.get(l.folderId) || 0) + 1);
      }
    }
    return {counts, unfiled};
  }, [links]);

  const visibleEntries = useMemo(() => {
    return links
      .filter((lnk) => {
        if (activeFolderFilter === 'all') return true;
        if (activeFolderFilter === 'unfiled') return !lnk.folderId;
        return lnk.folderId === activeFolderFilter;
      })
      .map((lnk) => ({link: lnk, prompt: promptsMap.get(lnk.promptId)}))
      .filter((item): item is {link: ProjectPromptLink; prompt: PromptRecord} =>
        Boolean(item.prompt)
      );
  }, [links, activeFolderFilter, promptsMap]);

  if (!project) {
    return (
      <div className="p-6 text-center space-y-3">
        <p className="text-xs text-[#75624C] dark:text-[#B09A7C]">{t.common.loading}</p>
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 rounded-xl bg-black/5 dark:bg-white/8 text-xs font-bold"
        >
          {t.common.back}
        </button>
      </div>
    );
  }

  const handleReorderLinks = async (sourceLinkId: string, targetLinkId: string) => {
    if (sourceLinkId === targetLinkId) return;
    const ids = links.map((l) => l.id);
    const fromIdx = ids.indexOf(sourceLinkId);
    const toIdx = ids.indexOf(targetLinkId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, moved);
    await reorderProjectPrompts(ids);
  };

  const handleStepPrompt = async (linkId: string, direction: -1 | 1) => {
    const visibleIdx = visibleEntries.findIndex((e) => e.link.id === linkId);
    const targetVisibleIdx = visibleIdx + direction;
    if (visibleIdx === -1 || targetVisibleIdx < 0 || targetVisibleIdx >= visibleEntries.length) {
      return;
    }
    const targetLinkId = visibleEntries[targetVisibleIdx].link.id;
    await handleReorderLinks(linkId, targetLinkId);
  };

  const handleImagesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploadingMedia(true);
    try {
      const processedList = [];
      for (const file of files) {
        const processed = await processImageFile(file);
        processedList.push({processed, name: file.name});
      }
      await addProjectReferenceImages(project.id, processedList);
      onToast(t.projects.attachmentAddedToast);
    } catch (err) {
      onToast(err instanceof Error ? err.message : t.common.processing, 'error');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploadingMedia(true);
    try {
      await addProjectReferenceFiles(project.id, files);
      onToast(t.projects.attachmentAddedToast);
    } catch (err) {
      onToast(err instanceof Error ? err.message : t.common.processing, 'error');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleOpenRefImageZoom = (clickedIndex: number) => {
    const urls = refImages.map((img) => URL.createObjectURL(img.fullBlob));
    setZoomGallery({urls, index: clickedIndex, title: project.name});
  };

  const handleCloseZoom = () => {
    if (zoomGallery) {
      zoomGallery.urls.forEach((u) => {
        if (u.startsWith('blob:')) URL.revokeObjectURL(u);
      });
    }
    setZoomGallery(null);
  };

  const handleMoveAttachment = async (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= refImages.length) return;
    const ids = refImages.map((img) => img.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(targetIdx, 0, moved);
    await reorderProjectAttachments(ids);
  };

  const handleDownloadFile = (att: ProjectAttachmentRecord) => {
    const url = URL.createObjectURL(att.fullBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = att.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const currentFolderTargetForCreate =
    activeFolderFilter === 'all' || activeFolderFilter === 'unfiled'
      ? null
      : activeFolderFilter;

  return (
    <div className="pb-28 lg:pb-10 space-y-4">
      {/* Sub-Header Bar */}
      <div className="sticky top-[calc(52px+env(safe-area-inset-top))] lg:top-[56px] z-20 px-3 lg:px-6 py-2 bg-[#F7F0E1]/95 dark:bg-[#1A1410]/95 backdrop-blur-md border-b border-black/8 dark:border-[#F6ECD6]/8 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[42px] px-2.5 rounded-xl bg-black/5 dark:bg-white/8 text-xs font-bold inline-flex items-center gap-1.5"
        >
          {isRTL ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          <span>{t.common.back}</span>
        </button>

        <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-center">
          <span aria-hidden="true">{project.icon}</span>
          <span className="text-sm font-extrabold truncate">{project.name}</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onEditProject(project)}
            aria-label={t.common.edit}
            className="min-h-[42px] min-w-[42px] rounded-xl bg-black/5 dark:bg-white/8 flex items-center justify-center text-[#B9881E] dark:text-[#D4A73A]"
          >
            <Edit3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenProjectMenu(project)}
            aria-label={t.projects.menuTitle}
            className="min-h-[42px] min-w-[42px] rounded-xl bg-black/5 dark:bg-white/8 flex items-center justify-center"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Project Overview Card */}
      <div className="px-4 lg:px-6">
        <section className="rounded-2xl overflow-hidden bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 shadow-sm">
          {coverFullUrl ? (
            <button
              type="button"
              onClick={() =>
                setZoomGallery({
                  urls: [coverFullUrl],
                  index: 0,
                  title: project.name,
                })
              }
              className="relative w-full aspect-[16/8] block overflow-hidden bg-black/5 dark:bg-[#1A1410]"
            >
              <img
                src={coverFullUrl}
                alt={project.name}
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-2 end-2 px-2 py-1 rounded-lg bg-black/65 text-white text-[10px] font-bold inline-flex items-center gap-1">
                <ZoomIn className="w-3 h-3" />
                <span>{t.detail.zoomHint}</span>
              </span>
            </button>
          ) : (
            <div
              className="h-3 w-full"
              style={{backgroundColor: project.color}}
            />
          )}

          <div className="p-4 space-y-3">
            <div className="flex items-start gap-3">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0"
                style={{backgroundColor: `${project.color}22`}}
              >
                {project.icon}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className="px-2 py-0.5 rounded-lg text-[11px] font-bold"
                    style={{
                      backgroundColor: `${project.color}20`,
                      color: project.color,
                    }}
                  >
                    {getProjectTypeLabel(project.type, lang)}
                  </span>
                  {project.isPinned && (
                    <span className="px-2 py-0.5 rounded-lg bg-[#D4A73A]/20 text-[#9C7016] dark:text-[#D4A73A] text-[10px] font-bold inline-flex items-center gap-1">
                      <Pin className="w-3 h-3 fill-current" />
                      {t.projects.pinnedBadge}
                    </span>
                  )}
                  {project.isArchived && (
                    <span className="px-2 py-0.5 rounded-lg bg-black/8 dark:bg-white/10 text-[10px] font-bold">
                      {t.projects.archivedBadge}
                    </span>
                  )}
                </div>

                <h2 className="text-base font-extrabold leading-snug">{project.name}</h2>
              </div>
            </div>

            {project.description && (
              <p className="text-xs leading-relaxed text-[#75624C] dark:text-[#B09A7C] whitespace-pre-wrap">
                {project.description}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-black/6 dark:border-[#F6ECD6]/6 text-[11px] text-[#75624C] dark:text-[#B09A7C]">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#D4A73A]" />
                <span>
                  {t.projects.detailCreated}: {formatArabicDate(project.createdAt, lang)}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#D4A73A]" />
                <span>
                  {t.projects.detailUpdated}: {formatArabicDate(project.updatedAt, lang)}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Folders / Stages Organizer */}
      <section className="px-4 lg:px-6 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold">{t.projects.foldersTitle}</h3>
          <button
            type="button"
            onClick={() => setFoldersSheetOpen(true)}
            className="min-h-[38px] px-3 rounded-xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/10 text-xs font-bold inline-flex items-center gap-1.5 text-[#B9881E] dark:text-[#D4A73A]"
          >
            <FolderCog className="w-3.5 h-3.5" />
            <span>{t.projects.manageFoldersBtn}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setActiveFolderFilter('all')}
            className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
              activeFolderFilter === 'all'
                ? 'bg-[#D4A73A] text-[#1A1410]'
                : 'bg-[#FFFDF8] dark:bg-[#2A2118] text-[#75624C] dark:text-[#B09A7C] border border-black/8 dark:border-[#F6ECD6]/8'
            }`}
          >
            {t.projects.allPromptsTab} ({links.length})
          </button>

          {folders.map((fld) => {
            const active = activeFolderFilter === fld.id;
            const count = folderCounts.counts.get(fld.id) || 0;
            return (
              <button
                key={fld.id}
                type="button"
                onClick={() => setActiveFolderFilter(fld.id)}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#D4A73A] text-[#1A1410]'
                    : 'bg-[#FFFDF8] dark:bg-[#2A2118] text-[#75624C] dark:text-[#B09A7C] border border-black/8 dark:border-[#F6ECD6]/8'
                }`}
              >
                {fld.name} ({count})
              </button>
            );
          })}

          {folders.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveFolderFilter('unfiled')}
              className={`min-h-[36px] px-3 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                activeFolderFilter === 'unfiled'
                  ? 'bg-[#D4A73A] text-[#1A1410]'
                  : 'bg-[#FFFDF8] dark:bg-[#2A2118] text-[#75624C] dark:text-[#B09A7C] border border-black/8 dark:border-[#F6ECD6]/8'
              }`}
            >
              {t.projects.unfiledTab} ({folderCounts.unfiled})
            </button>
          )}
        </div>
      </section>

      {/* Prompt Actions + Project Prompts List */}
      <section className="px-4 lg:px-6 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setAddExistingOpen(true)}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/10 dark:border-[#F6ECD6]/12 text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Library className="w-4 h-4 text-[#D4A73A]" />
            <span>{t.projects.addExistingPromptBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => onCreatePromptInProject(project.id, currentFolderTargetForCreate)}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-[#D4A73A] text-[#1A1410] text-xs font-extrabold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>{t.projects.createNewPromptBtn}</span>
          </button>
        </div>

        {visibleEntries.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 text-center space-y-2">
            <h4 className="text-sm font-bold">{t.projects.emptyProjectTitle}</h4>
            <p className="text-xs text-[#75624C] dark:text-[#B09A7C] leading-relaxed">
              {activeFolderFilter === 'all'
                ? t.projects.emptyProjectDesc
                : t.projects.emptyFolderDesc}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleEntries.map(({link, prompt}, idx) => {
              const sec = sectionsMap.get(prompt.sectionId);
              const folderObj = link.folderId
                ? folders.find((f) => f.id === link.folderId)
                : undefined;

              return (
                <article
                  key={link.id}
                  draggable
                  onDragStart={() => setDraggedLinkId(link.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={async () => {
                    if (draggedLinkId) {
                      await handleReorderLinks(draggedLinkId, link.id);
                      setDraggedLinkId(null);
                    }
                  }}
                  onDragEnd={() => setDraggedLinkId(null)}
                  className={`rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border p-3 space-y-2 transition-colors ${
                    draggedLinkId === link.id
                      ? 'border-[#D4A73A] opacity-70'
                      : 'border-black/8 dark:border-[#F6ECD6]/8'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <div
                      className="pt-1 text-[#75624C] dark:text-[#B09A7C] cursor-grab shrink-0"
                      aria-hidden="true"
                    >
                      <GripVertical className="w-4 h-4" />
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenPrompt(prompt)}
                      className="flex-1 min-w-0 text-start space-y-1 focus-visible:outline-none"
                    >
                      <h4 className="text-sm font-bold line-clamp-1">{prompt.title}</h4>
                      <p
                        dir="auto"
                        className="text-xs text-[#75624C] dark:text-[#B09A7C] line-clamp-2 font-latin leading-relaxed"
                      >
                        {prompt.text}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => onCopyPrompt(prompt)}
                      aria-label={t.common.copy}
                      className="min-h-[42px] min-w-[42px] rounded-xl bg-[#D4A73A]/15 text-[#9C7016] dark:text-[#D4A73A] flex items-center justify-center shrink-0"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Metadata + Move Folder + Reorder + Unlink */}
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-black/6 dark:border-[#F6ECD6]/6 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-[#75624C] dark:text-[#B09A7C]">
                      <span className="inline-flex items-center gap-1">
                        <PromptTypeIcon type={prompt.type} className="w-3.5 h-3.5 text-[#D4A73A]" />
                        <span>{prompt.model || t.promptTypes[prompt.type].shortLabel}</span>
                      </span>
                      {sec && (
                        <span className="inline-flex items-center gap-1">
                          <span aria-hidden="true">·</span>
                          <SectionIconBadge
                            sectionId={sec.id}
                            emoji={sec.emoji}
                            color={sec.color}
                            size="xs"
                          />
                          <span>{getSectionDisplayName(sec, lang)}</span>
                        </span>
                      )}
                      {folderObj && activeFolderFilter === 'all' && (
                        <span className="px-1.5 py-0.5 rounded-md bg-[#D4A73A]/15 text-[#9C7016] dark:text-[#D4A73A] font-bold text-[10px]">
                          {folderObj.name}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 ms-auto">
                      {folders.length > 0 && (
                        <label className="inline-flex items-center gap-1 bg-black/4 dark:bg-[#1A1410] rounded-lg px-2 py-1 text-[10px] font-semibold">
                          <FolderInput className="w-3 h-3 text-[#D4A73A]" />
                          <select
                            aria-label={t.projects.moveToFolderLabel}
                            value={link.folderId || ''}
                            onChange={async (e) => {
                              await moveProjectPromptToFolder(
                                project.id,
                                link.id,
                                e.target.value || null
                              );
                            }}
                            className="bg-transparent text-[10px] font-bold focus:outline-none max-w-[95px]"
                          >
                            <option value="">{t.projects.unfiledTab}</option>
                            {folders.map((f) => (
                              <option key={f.id} value={f.id}>
                                {f.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}

                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleStepPrompt(link.id, -1)}
                        aria-label={t.sections.moveUp}
                        className="min-h-[34px] min-w-[34px] rounded-lg bg-black/4 dark:bg-white/6 flex items-center justify-center disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === visibleEntries.length - 1}
                        onClick={() => handleStepPrompt(link.id, 1)}
                        aria-label={t.sections.moveDown}
                        className="min-h-[34px] min-w-[34px] rounded-lg bg-black/4 dark:bg-white/6 flex items-center justify-center disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await unlinkPromptFromProject(project.id, link.id);
                          onToast(t.projects.unlinkPromptToast, 'info');
                        }}
                        aria-label={t.projects.unlinkPromptAria}
                        className="min-h-[34px] min-w-[34px] rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Reference Images & Files Section */}
      <section className="px-4 lg:px-6 space-y-3 pt-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold flex items-center gap-1.5">
            <Paperclip className="w-4 h-4 text-[#D4A73A]" />
            <span>{t.projects.attachmentsTitle}</span>
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={uploadingMedia}
            onClick={() => imageInputRef.current?.click()}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/10 dark:border-[#F6ECD6]/12 text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <ImagePlus className="w-4 h-4 text-[#D4A73A]" />
            <span>{uploadingMedia ? t.form.compressing : t.projects.addImageBtn}</span>
          </button>

          <button
            type="button"
            disabled={uploadingMedia}
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/10 dark:border-[#F6ECD6]/12 text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <FileIcon className="w-4 h-4 text-[#D4A73A]" />
            <span>{t.projects.addFileBtn}</span>
          </button>
        </div>

        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleImagesSelected}
        />
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={handleFilesSelected}
        />

        {refImages.length === 0 && refFiles.length === 0 ? (
          <p className="text-xs text-[#75624C] dark:text-[#B09A7C] text-center py-5 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8">
            {t.projects.noAttachments}
          </p>
        ) : (
          <div className="space-y-3">
            {refImages.length > 0 && (
              <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                {refImages.map((img, index) => (
                  <RefImageTile
                    key={img.id}
                    attachment={img}
                    index={index}
                    total={refImages.length}
                    isRTL={isRTL}
                    onZoom={() => handleOpenRefImageZoom(index)}
                    onMovePrev={() => handleMoveAttachment(index, -1)}
                    onMoveNext={() => handleMoveAttachment(index, 1)}
                    onDelete={() => setPendingDeleteAtt(img)}
                  />
                ))}
              </div>
            )}

            {refFiles.length > 0 && (
              <div className="space-y-2">
                {refFiles.map((file) => (
                  <div
                    key={file.id}
                    className="p-3 rounded-2xl bg-[#FFFDF8] dark:bg-[#2A2118] border border-black/8 dark:border-[#F6ECD6]/8 flex items-center gap-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#D4A73A]/15 text-[#9C7016] dark:text-[#D4A73A] flex items-center justify-center shrink-0">
                      <FileIcon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold truncate" dir="auto">
                        {file.name}
                      </p>
                      <p className="text-[11px] text-[#75624C] dark:text-[#B09A7C] tabular-nums">
                        {formatBytes(file.sizeBytes, lang)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownloadFile(file)}
                      aria-label={t.projects.downloadFileAria}
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-black/5 dark:bg-white/8 flex items-center justify-center text-[#B9881E] dark:text-[#D4A73A]"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteAtt(file)}
                      aria-label={t.common.delete}
                      className="min-h-[40px] min-w-[40px] rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Modals & Sheets */}
      <AddExistingPromptsSheet
        open={addExistingOpen}
        projectId={project.id}
        folders={folders}
        defaultFolderId={currentFolderTargetForCreate}
        existingLinkedPromptIds={linkedPromptIds}
        prompts={allPrompts}
        sectionsMap={sectionsMap}
        onClose={() => setAddExistingOpen(false)}
        onAdded={(addedCount) => {
          setAddExistingOpen(false);
          onToast(t.projects.promptAddedToast(addedCount));
        }}
        onNotifyError={(msg) => onToast(msg, 'error')}
      />

      <ProjectFoldersSheet
        open={foldersSheetOpen}
        projectId={project.id}
        folders={folders}
        onClose={() => setFoldersSheetOpen(false)}
        onToast={onToast}
      />

      <ConfirmSheet
        open={Boolean(pendingDeleteAtt)}
        onClose={() => setPendingDeleteAtt(null)}
        onConfirm={async () => {
          if (!pendingDeleteAtt) return;
          await deleteProjectAttachment(pendingDeleteAtt.id);
          setPendingDeleteAtt(null);
          onToast(t.projects.attachmentDeletedToast);
        }}
        title={t.projects.deleteAttachmentTitle}
        description={t.projects.deleteAttachmentDesc}
        confirmLabel={t.common.delete}
        destructive
      />

      {zoomGallery && (
        <ImageZoomModal
          urls={zoomGallery.urls}
          initialIndex={zoomGallery.index}
          title={zoomGallery.title}
          onClose={handleCloseZoom}
        />
      )}
    </div>
  );
};
