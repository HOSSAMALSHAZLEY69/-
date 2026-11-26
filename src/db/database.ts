import Dexie, {type Table} from 'dexie';
import type {
  AppSettings,
  BackupImageEntry,
  BackupPayload,
  BackupProjectAttachmentEntry,
  BackupPromptEntry,
  DraftImageItem,
  DraftPrompt,
  ProjectAttachmentRecord,
  ProjectFolder,
  ProjectPromptLink,
  ProjectRecord,
  PromptImageRecord,
  PromptRecord,
  PromptType,
  Section,
  SingleProjectBackupPayload,
} from '../types/prompt';
import {DEFAULT_OTHER_SECTION_ID} from '../utils/constants';
import {generateId} from '../utils/clipboard';
import {
  base64ToBlob,
  blobToBase64,
  type ProcessedImageResult,
  urlToCompressedBlobs,
} from '../utils/imageProcessor';
import {normalizePromptText} from '../utils/variables';
import {buildDefaultSections, buildSeedPrompts} from './seedData';

export class PromptVaultDB extends Dexie {
  sections!: Table<Section, string>;
  prompts!: Table<PromptRecord, string>;
  promptImages!: Table<PromptImageRecord, string>;
  drafts!: Table<DraftPrompt, string>;
  settings!: Table<AppSettings, string>;
  projects!: Table<ProjectRecord, string>;
  projectFolders!: Table<ProjectFolder, string>;
  projectPrompts!: Table<ProjectPromptLink, string>;
  projectAttachments!: Table<ProjectAttachmentRecord, string>;

  constructor() {
    super('khaznat_al_prompts_db');
    this.version(1).stores({
      sections: 'id, parentId, order, name',
      prompts:
        'id, type, sectionId, subsectionId, isFavorite, usageCount, createdAt, updatedAt, title, normalizedText, *tags',
      promptImages: 'id, promptId, order',
      drafts: 'id',
      settings: 'id',
    });
    this.version(2).stores({
      sections: 'id, parentId, order, name',
      prompts:
        'id, type, sectionId, subsectionId, isFavorite, usageCount, createdAt, updatedAt, title, normalizedText, *tags',
      promptImages: 'id, promptId, order',
      drafts: 'id',
      settings: 'id',
      projects: 'id, type, isPinned, isArchived, createdAt, updatedAt, name',
      projectFolders: 'id, projectId, order',
      projectPrompts: 'id, projectId, promptId, folderId, order, [projectId+promptId]',
      projectAttachments: 'id, projectId, kind, order',
    });
  }
}

export const db = new PromptVaultDB();

export function toFriendlyDbError(err: unknown, fallbackMessage: string): string {
  if (err instanceof Error) {
    if (err.name === 'QuotaExceededError') {
      return 'مساحة التخزين على الجهاز ممتلئة. احذف بعض الصور غير المستخدمة أو صدّر نسخة احتياطية ثم نظّف الخزنة.';
    }
    if (err.message) return err.message;
  }
  return fallbackMessage;
}

let initPromise: Promise<void> | null = null;

export async function ensureDatabaseInitialized(): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const existingSettings = await db.settings.get('app-settings');
      if (existingSettings?.initialized) {
        const otherSection = await db.sections.get(DEFAULT_OTHER_SECTION_ID);
        if (!otherSection) {
          const allParents = await db.sections.filter((s) => s.parentId === null).toArray();
          await db.sections.put({
            id: DEFAULT_OTHER_SECTION_ID,
            name: 'أخرى',
            emoji: '⭐',
            color: '#8C6D46',
            parentId: null,
            order: allParents.length,
            createdAt: Date.now(),
          });
        }
        return;
      }

      const now = Date.now();
      const defaultSections = buildDefaultSections(now);
      const seedSpecs = buildSeedPrompts(now);

      // Prepare sample images outside transaction (network fetch + canvas)
      const preparedAssets = await Promise.all(
        seedSpecs.map(async (spec) => {
          if (!spec.assetUrl) return null;
          return urlToCompressedBlobs(spec.assetUrl);
        })
      );

      await db.transaction('rw', db.sections, db.prompts, db.promptImages, db.settings, async () => {
        const recheck = await db.settings.get('app-settings');
        if (recheck?.initialized) return;

        const sectionCount = await db.sections.count();
        if (sectionCount === 0) {
          await db.sections.bulkPut(defaultSections);
        }

        const promptCount = await db.prompts.count();
        if (promptCount === 0) {
          const promptsToInsert: PromptRecord[] = [];
          const imagesToInsert: PromptImageRecord[] = [];

          seedSpecs.forEach((spec, idx) => {
            const asset = preparedAssets[idx];
            const imageIds: string[] = [];
            if (asset) {
              const imgId = generateId('img');
              imageIds.push(imgId);
              imagesToInsert.push({
                id: imgId,
                promptId: spec.prompt.id,
                order: 0,
                thumbnailBlob: asset.thumbnailBlob,
                fullBlob: asset.fullBlob,
                width: asset.width,
                height: asset.height,
                sizeBytes: asset.sizeBytes,
              });
            }
            promptsToInsert.push({
              ...spec.prompt,
              imageIds,
            });
          });

          await db.prompts.bulkPut(promptsToInsert);
          if (imagesToInsert.length > 0) {
            await db.promptImages.bulkPut(imagesToInsert);
          }
        }

        await db.settings.put({
          id: 'app-settings',
          theme: 'system',
          language: 'ar',
          defaultView: 'list',
          initialized: true,
        });
      });
    } catch (err) {
      initPromise = null;
      throw new Error(
        toFriendlyDbError(err, 'تعذّر تهيئة قاعدة البيانات المحلية. تأكد من تفعيل التخزين في المتصفح.')
      );
    }
  })();

  return initPromise;
}

export interface SavePromptInput {
  title: string;
  text: string;
  type: PromptType;
  sectionId: string;
  subsectionId: string | null;
  model: string;
  tags: string[];
  notes: string;
  isFavorite?: boolean;
}

export async function savePromptWithImages(
  input: SavePromptInput,
  images: DraftImageItem[],
  editingPromptId: string | null
): Promise<PromptRecord> {
  const now = Date.now();
  const promptId = editingPromptId || generateId('prm');
  const cleanTags = Array.from(new Set(input.tags.map((t) => t.trim()).filter(Boolean)));
  const normalized = normalizePromptText(input.text);

  try {
    return await db.transaction('rw', db.prompts, db.promptImages, db.drafts, async () => {
      const existing = editingPromptId ? await db.prompts.get(editingPromptId) : undefined;
      if (editingPromptId) {
        await db.promptImages.where('promptId').equals(editingPromptId).delete();
      }

      const imageIds: string[] = [];
      const newImageRecords: PromptImageRecord[] = images.map((item, order) => {
        const imgId = item.existingImageId || generateId('img');
        imageIds.push(imgId);
        return {
          id: imgId,
          promptId,
          order,
          thumbnailBlob: item.thumbnailBlob,
          fullBlob: item.fullBlob,
          width: item.width,
          height: item.height,
          sizeBytes: item.sizeBytes,
        };
      });

      if (newImageRecords.length > 0) {
        await db.promptImages.bulkPut(newImageRecords);
      }

      const record: PromptRecord = {
        id: promptId,
        title: input.title.trim(),
        text: input.text.trim(),
        normalizedText: normalized,
        type: input.type,
        sectionId: input.sectionId || DEFAULT_OTHER_SECTION_ID,
        subsectionId: input.subsectionId || null,
        model: input.model.trim(),
        tags: cleanTags,
        notes: input.notes.trim(),
        isFavorite: existing ? existing.isFavorite : Boolean(input.isFavorite),
        usageCount: existing ? existing.usageCount : 0,
        imageIds,
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };

      await db.prompts.put(record);
      await db.drafts.delete('active-prompt-draft');
      return record;
    });
  } catch (err) {
    throw new Error(toFriendlyDbError(err, 'تعذّر حفظ البرومت في قاعدة البيانات. حاول مرة أخرى.'));
  }
}

export async function duplicatePrompt(promptId: string): Promise<PromptRecord> {
  try {
    return await db.transaction('rw', db.prompts, db.promptImages, async () => {
      const source = await db.prompts.get(promptId);
      if (!source) throw new Error('البرومت المطلوب نسخه غير موجود.');

      const now = Date.now();
      const newPromptId = generateId('prm');
      const sourceImages = await db.promptImages.where('promptId').equals(promptId).sortBy('order');

      const newImageIds: string[] = [];
      const clonedImages: PromptImageRecord[] = sourceImages.map((img, idx) => {
        const newImgId = generateId('img');
        newImageIds.push(newImgId);
        return {
          ...img,
          id: newImgId,
          promptId: newPromptId,
          order: idx,
        };
      });

      if (clonedImages.length > 0) {
        await db.promptImages.bulkPut(clonedImages);
      }

      const clonedPrompt: PromptRecord = {
        ...source,
        id: newPromptId,
        title: `${source.title} (نسخة)`,
        usageCount: 0,
        imageIds: newImageIds,
        createdAt: now,
        updatedAt: now,
      };

      await db.prompts.put(clonedPrompt);
      return clonedPrompt;
    });
  } catch (err) {
    throw new Error(toFriendlyDbError(err, 'تعذّر تكرار البرومت.'));
  }
}

export async function deletePromptsByIds(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  try {
    await db.transaction('rw', db.prompts, db.promptImages, db.projectPrompts, async () => {
      await db.prompts.bulkDelete(ids);
      for (const pid of ids) {
        await db.promptImages.where('promptId').equals(pid).delete();
        await db.projectPrompts.where('promptId').equals(pid).delete();
      }
    });
  } catch (err) {
    throw new Error(toFriendlyDbError(err, 'تعذّر حذف العناصر المحددة.'));
  }
}

export async function togglePromptFavorite(promptId: string): Promise<boolean> {
  const item = await db.prompts.get(promptId);
  if (!item) return false;
  const next = !item.isFavorite;
  await db.prompts.update(promptId, {isFavorite: next});
  return next;
}

export async function incrementPromptUsage(promptId: string): Promise<void> {
  await db.transaction('rw', db.prompts, async () => {
    const item = await db.prompts.get(promptId);
    if (!item) return;
    await db.prompts.update(promptId, {
      usageCount: (item.usageCount || 0) + 1,
    });
  });
}

export async function bulkMovePromptsToSection(
  ids: string[],
  sectionId: string,
  subsectionId: string | null
): Promise<void> {
  const now = Date.now();
  await db.transaction('rw', db.prompts, async () => {
    for (const id of ids) {
      await db.prompts.update(id, {sectionId, subsectionId, updatedAt: now});
    }
  });
}

export async function bulkAddTagToPrompts(ids: string[], tag: string): Promise<void> {
  const clean = tag.trim();
  if (!clean) return;
  const now = Date.now();
  await db.transaction('rw', db.prompts, async () => {
    for (const id of ids) {
      const p = await db.prompts.get(id);
      if (!p) continue;
      if (!p.tags.includes(clean)) {
        await db.prompts.update(id, {tags: [...p.tags, clean], updatedAt: now});
      }
    }
  });
}

export async function bulkFavoritePrompts(ids: string[], isFavorite: boolean): Promise<void> {
  await db.transaction('rw', db.prompts, async () => {
    for (const id of ids) {
      await db.prompts.update(id, {isFavorite});
    }
  });
}

export async function createSectionRecord(params: {
  name: string;
  emoji: string;
  color: string;
  parentId: string | null;
}): Promise<Section> {
  const cleanName = params.name.trim();
  if (!cleanName) {
    throw new Error('يرجى كتابة اسم القسم قبل الحفظ.');
  }

  let effectiveColor = params.color;
  if (params.parentId) {
    const parent = await db.sections.get(params.parentId);
    if (parent) effectiveColor = parent.color;
  }

  const siblings = await db.sections.filter((s) => s.parentId === params.parentId).toArray();
  const maxOrder = siblings.reduce((acc, s) => Math.max(acc, s.order), -1);

  const section: Section = {
    id: generateId(params.parentId ? 'sub' : 'sec'),
    name: cleanName,
    emoji: params.emoji || '📁',
    color: effectiveColor,
    parentId: params.parentId,
    order: maxOrder + 1,
    createdAt: Date.now(),
  };

  await db.sections.put(section);
  return section;
}

export async function updateSectionRecord(
  id: string,
  updates: {name?: string; emoji?: string; color?: string}
): Promise<void> {
  await db.transaction('rw', db.sections, async () => {
    const current = await db.sections.get(id);
    if (!current) throw new Error('القسم المطلوب تعديله غير موجود.');

    const nextName = updates.name !== undefined ? updates.name.trim() : current.name;
    if (!nextName) throw new Error('اسم القسم لا يمكن أن يكون فارغاً.');

    const nextColor = updates.color ?? current.color;
    const nextEmoji = updates.emoji ?? current.emoji;

    await db.sections.update(id, {
      name: nextName,
      emoji: nextEmoji,
      color: nextColor,
    });

    // Subsections inherit parent color
    if (current.parentId === null && updates.color && updates.color !== current.color) {
      const children = await db.sections.where('parentId').equals(id).toArray();
      for (const child of children) {
        await db.sections.update(child.id, {color: updates.color});
      }
    }
  });
}

export async function reorderParentSections(orderedIds: string[]): Promise<void> {
  await db.transaction('rw', db.sections, async () => {
    for (let i = 0; i < orderedIds.length; i++) {
      await db.sections.update(orderedIds[i], {order: i});
    }
  });
}

export async function deleteSectionAndMovePrompts(sectionId: string): Promise<void> {
  if (sectionId === DEFAULT_OTHER_SECTION_ID) {
    throw new Error('لا يمكن حذف قسم "أخرى" لأنه القسم الافتراضي لحفظ العناصر المنقولة.');
  }

  await db.transaction('rw', db.sections, db.prompts, async () => {
    const target = await db.sections.get(sectionId);
    if (!target) return;

    if (target.parentId === null) {
      const otherExists = await db.sections.get(DEFAULT_OTHER_SECTION_ID);
      if (!otherExists) {
        await db.sections.put({
          id: DEFAULT_OTHER_SECTION_ID,
          name: 'أخرى',
          emoji: '⭐',
          color: '#8C6D46',
          parentId: null,
          order: 99,
          createdAt: Date.now(),
        });
      }

      const affected = await db.prompts.where('sectionId').equals(sectionId).toArray();
      for (const p of affected) {
        await db.prompts.update(p.id, {
          sectionId: DEFAULT_OTHER_SECTION_ID,
          subsectionId: null,
          updatedAt: Date.now(),
        });
      }

      await db.sections.where('parentId').equals(sectionId).delete();
      await db.sections.delete(sectionId);
    } else {
      const affected = await db.prompts.where('subsectionId').equals(sectionId).toArray();
      for (const p of affected) {
        await db.prompts.update(p.id, {subsectionId: null, updatedAt: Date.now()});
      }
      await db.sections.delete(sectionId);
    }
  });
}

export async function mergeSections(sourceId: string, destinationId: string): Promise<void> {
  if (sourceId === destinationId) {
    throw new Error('اختر قسماً مختلفاً للدمج إليه.');
  }

  await db.transaction('rw', db.sections, db.prompts, async () => {
    const source = await db.sections.get(sourceId);
    const dest = await db.sections.get(destinationId);
    if (!source || !dest) throw new Error('تعذّر العثور على أحد القسمين المحددين.');
    if (source.parentId !== null || dest.parentId !== null) {
      throw new Error('يمكن دمج الأقسام الرئيسية فقط.');
    }

    const sourceSubs = await db.sections.where('parentId').equals(sourceId).toArray();
    const destSubs = await db.sections.where('parentId').equals(destinationId).toArray();
    let nextSubOrder = destSubs.reduce((acc, s) => Math.max(acc, s.order), -1) + 1;

    for (const sub of sourceSubs) {
      const matchingDestSub = destSubs.find(
        (d) => d.name.trim().toLowerCase() === sub.name.trim().toLowerCase()
      );
      if (matchingDestSub) {
        const subPrompts = await db.prompts.where('subsectionId').equals(sub.id).toArray();
        for (const p of subPrompts) {
          await db.prompts.update(p.id, {
            sectionId: destinationId,
            subsectionId: matchingDestSub.id,
          });
        }
        await db.sections.delete(sub.id);
      } else {
        await db.sections.update(sub.id, {
          parentId: destinationId,
          color: dest.color,
          emoji: dest.emoji,
          order: nextSubOrder++,
        });
      }
    }

    const promptsInSource = await db.prompts.where('sectionId').equals(sourceId).toArray();
    for (const p of promptsInSource) {
      await db.prompts.update(p.id, {
        sectionId: destinationId,
      });
    }

    await db.sections.delete(sourceId);
  });
}

export async function saveDraftPrompt(draft: DraftPrompt): Promise<void> {
  await db.drafts.put(draft);
}

export async function clearDraftPrompt(): Promise<void> {
  await db.drafts.delete('active-prompt-draft');
}

export async function updateAppSettings(patch: Partial<Omit<AppSettings, 'id'>>): Promise<void> {
  const current = (await db.settings.get('app-settings')) || {
    id: 'app-settings' as const,
    theme: 'system' as const,
    language: 'ar' as const,
    defaultView: 'list' as const,
    initialized: true,
  };
  await db.settings.put({...current, ...patch, id: 'app-settings'});
}

// ==========================================
// Projects CRUD & Relationships
// ==========================================

export type ProjectCoverAction =
  | {mode: 'keep'}
  | {mode: 'clear'}
  | {mode: 'set'; processed: ProcessedImageResult; name?: string};

export interface SaveProjectInput {
  name: string;
  description: string;
  type: string;
  icon: string;
  color: string;
}

export async function saveProject(
  input: SaveProjectInput,
  coverAction: ProjectCoverAction,
  editingProjectId: string | null
): Promise<ProjectRecord> {
  const cleanName = input.name.trim();
  if (!cleanName) {
    throw new Error('يرجى كتابة اسم المشروع قبل الحفظ.');
  }
  const now = Date.now();
  const projectId = editingProjectId || generateId('prj');

  try {
    return await db.transaction('rw', db.projects, db.projectAttachments, async () => {
      const existing = editingProjectId ? await db.projects.get(editingProjectId) : undefined;
      let coverAttachmentId: string | null = existing ? existing.coverAttachmentId : null;

      if (coverAction.mode === 'clear' || coverAction.mode === 'set') {
        const oldCovers = await db.projectAttachments
          .where('projectId')
          .equals(projectId)
          .filter((a) => a.kind === 'cover')
          .toArray();
        for (const c of oldCovers) {
          await db.projectAttachments.delete(c.id);
        }
        coverAttachmentId = null;
      }

      if (coverAction.mode === 'set') {
        const coverId = generateId('pat');
        await db.projectAttachments.put({
          id: coverId,
          projectId,
          kind: 'cover',
          name: coverAction.name || 'cover.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: coverAction.processed.sizeBytes,
          thumbnailBlob: coverAction.processed.thumbnailBlob,
          fullBlob: coverAction.processed.fullBlob,
          order: -1,
          createdAt: now,
        });
        coverAttachmentId = coverId;
      }

      const record: ProjectRecord = {
        id: projectId,
        name: cleanName,
        description: input.description.trim(),
        type: input.type.trim() || 'custom',
        icon: input.icon || '🎬',
        color: input.color || '#D4A73A',
        coverAttachmentId,
        isPinned: existing ? existing.isPinned : false,
        isArchived: existing ? existing.isArchived : false,
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };

      await db.projects.put(record);
      return record;
    });
  } catch (err) {
    throw new Error(toFriendlyDbError(err, 'تعذّر حفظ بيانات المشروع. حاول مرة أخرى.'));
  }
}

export async function toggleProjectPinned(projectId: string): Promise<boolean> {
  const item = await db.projects.get(projectId);
  if (!item) return false;
  const next = !item.isPinned;
  await db.projects.update(projectId, {isPinned: next, updatedAt: Date.now()});
  return next;
}

export async function toggleProjectArchived(projectId: string): Promise<boolean> {
  const item = await db.projects.get(projectId);
  if (!item) return false;
  const next = !item.isArchived;
  await db.projects.update(projectId, {isArchived: next, updatedAt: Date.now()});
  return next;
}

export async function duplicateProject(
  projectId: string,
  copySuffix = '(نسخة)'
): Promise<ProjectRecord> {
  try {
    return await db.transaction(
      'rw',
      db.projects,
      db.projectFolders,
      db.projectPrompts,
      db.projectAttachments,
      async () => {
        const source = await db.projects.get(projectId);
        if (!source) throw new Error('المشروع المطلوب غير موجود.');

        const now = Date.now();
        const newProjectId = generateId('prj');

        const sourceFolders = await db.projectFolders
          .where('projectId')
          .equals(projectId)
          .sortBy('order');
        const folderRemap = new Map<string, string>();
        const newFolders: ProjectFolder[] = sourceFolders.map((f, idx) => {
          const nfId = generateId('pfl');
          folderRemap.set(f.id, nfId);
          return {
            id: nfId,
            projectId: newProjectId,
            name: f.name,
            order: idx,
            createdAt: now,
          };
        });
        if (newFolders.length > 0) {
          await db.projectFolders.bulkPut(newFolders);
        }

        const sourceLinks = await db.projectPrompts
          .where('projectId')
          .equals(projectId)
          .sortBy('order');
        const newLinks: ProjectPromptLink[] = sourceLinks.map((lnk, idx) => ({
          id: generateId('ppl'),
          projectId: newProjectId,
          promptId: lnk.promptId,
          folderId: lnk.folderId ? folderRemap.get(lnk.folderId) || null : null,
          order: idx,
          addedAt: now,
        }));
        if (newLinks.length > 0) {
          await db.projectPrompts.bulkPut(newLinks);
        }

        const sourceAttachments = await db.projectAttachments
          .where('projectId')
          .equals(projectId)
          .sortBy('order');
        let newCoverAttachmentId: string | null = null;
        const newAttachments: ProjectAttachmentRecord[] = sourceAttachments.map((att) => {
          const naId = generateId('pat');
          if (att.id === source.coverAttachmentId) {
            newCoverAttachmentId = naId;
          }
          return {
            ...att,
            id: naId,
            projectId: newProjectId,
            createdAt: now,
          };
        });
        if (newAttachments.length > 0) {
          await db.projectAttachments.bulkPut(newAttachments);
        }

        const cloned: ProjectRecord = {
          ...source,
          id: newProjectId,
          name: `${source.name} ${copySuffix}`,
          coverAttachmentId: newCoverAttachmentId,
          isPinned: false,
          createdAt: now,
          updatedAt: now,
        };
        await db.projects.put(cloned);
        return cloned;
      }
    );
  } catch (err) {
    throw new Error(toFriendlyDbError(err, 'تعذّر تكرار المشروع.'));
  }
}

export async function deleteProject(projectId: string): Promise<void> {
  try {
    await db.transaction(
      'rw',
      db.projects,
      db.projectFolders,
      db.projectPrompts,
      db.projectAttachments,
      async () => {
        await db.projectPrompts.where('projectId').equals(projectId).delete();
        await db.projectFolders.where('projectId').equals(projectId).delete();
        await db.projectAttachments.where('projectId').equals(projectId).delete();
        await db.projects.delete(projectId);
      }
    );
  } catch (err) {
    throw new Error(toFriendlyDbError(err, 'تعذّر حذف المشروع.'));
  }
}

export async function linkPromptsToProject(
  projectId: string,
  promptIds: string[],
  folderId: string | null = null
): Promise<number> {
  if (promptIds.length === 0) return 0;
  const now = Date.now();
  return await db.transaction('rw', db.projectPrompts, db.projects, async () => {
    const existing = await db.projectPrompts.where('projectId').equals(projectId).toArray();
    const existingPromptSet = new Set(existing.map((l) => l.promptId));
    let nextOrder = existing.reduce((acc, l) => Math.max(acc, l.order), -1) + 1;

    const toInsert: ProjectPromptLink[] = [];
    for (const pid of promptIds) {
      if (existingPromptSet.has(pid)) continue;
      existingPromptSet.add(pid);
      toInsert.push({
        id: generateId('ppl'),
        projectId,
        promptId: pid,
        folderId,
        order: nextOrder++,
        addedAt: now,
      });
    }

    if (toInsert.length > 0) {
      await db.projectPrompts.bulkPut(toInsert);
      await db.projects.update(projectId, {updatedAt: now});
    }
    return toInsert.length;
  });
}

export async function unlinkPromptFromProject(projectId: string, linkId: string): Promise<void> {
  await db.transaction('rw', db.projectPrompts, db.projects, async () => {
    await db.projectPrompts.delete(linkId);
    await db.projects.update(projectId, {updatedAt: Date.now()});
  });
}

export async function moveProjectPromptToFolder(
  projectId: string,
  linkId: string,
  folderId: string | null
): Promise<void> {
  await db.transaction('rw', db.projectPrompts, db.projects, async () => {
    await db.projectPrompts.update(linkId, {folderId});
    await db.projects.update(projectId, {updatedAt: Date.now()});
  });
}

export async function reorderProjectPrompts(orderedLinkIds: string[]): Promise<void> {
  await db.transaction('rw', db.projectPrompts, async () => {
    for (let i = 0; i < orderedLinkIds.length; i++) {
      await db.projectPrompts.update(orderedLinkIds[i], {order: i});
    }
  });
}

export async function createProjectFolder(projectId: string, name: string): Promise<ProjectFolder> {
  const clean = name.trim();
  if (!clean) throw new Error('يرجى كتابة اسم المجلد.');
  const now = Date.now();
  return await db.transaction('rw', db.projectFolders, db.projects, async () => {
    const existing = await db.projectFolders.where('projectId').equals(projectId).toArray();
    const maxOrder = existing.reduce((acc, f) => Math.max(acc, f.order), -1);
    const folder: ProjectFolder = {
      id: generateId('pfl'),
      projectId,
      name: clean,
      order: maxOrder + 1,
      createdAt: now,
    };
    await db.projectFolders.put(folder);
    await db.projects.update(projectId, {updatedAt: now});
    return folder;
  });
}

export async function renameProjectFolder(
  projectId: string,
  folderId: string,
  name: string
): Promise<void> {
  const clean = name.trim();
  if (!clean) throw new Error('يرجى كتابة اسم المجلد.');
  await db.transaction('rw', db.projectFolders, db.projects, async () => {
    await db.projectFolders.update(folderId, {name: clean});
    await db.projects.update(projectId, {updatedAt: Date.now()});
  });
}

export async function reorderProjectFolders(orderedFolderIds: string[]): Promise<void> {
  await db.transaction('rw', db.projectFolders, async () => {
    for (let i = 0; i < orderedFolderIds.length; i++) {
      await db.projectFolders.update(orderedFolderIds[i], {order: i});
    }
  });
}

export async function deleteProjectFolder(projectId: string, folderId: string): Promise<void> {
  await db.transaction('rw', db.projectFolders, db.projectPrompts, db.projects, async () => {
    const affected = await db.projectPrompts.where('folderId').equals(folderId).toArray();
    for (const link of affected) {
      await db.projectPrompts.update(link.id, {folderId: null});
    }
    await db.projectFolders.delete(folderId);
    await db.projects.update(projectId, {updatedAt: Date.now()});
  });
}

export async function applyFilmStagesToProject(
  projectId: string,
  stageNames: string[]
): Promise<number> {
  const now = Date.now();
  return await db.transaction('rw', db.projectFolders, db.projects, async () => {
    const existing = await db.projectFolders.where('projectId').equals(projectId).toArray();
    const existingNames = new Set(existing.map((f) => f.name.trim().toLowerCase()));
    let nextOrder = existing.reduce((acc, f) => Math.max(acc, f.order), -1) + 1;

    const toAdd: ProjectFolder[] = [];
    for (const stage of stageNames) {
      const clean = stage.trim();
      if (!clean || existingNames.has(clean.toLowerCase())) continue;
      existingNames.add(clean.toLowerCase());
      toAdd.push({
        id: generateId('pfl'),
        projectId,
        name: clean,
        order: nextOrder++,
        createdAt: now,
      });
    }
    if (toAdd.length > 0) {
      await db.projectFolders.bulkPut(toAdd);
      await db.projects.update(projectId, {updatedAt: now});
    }
    return toAdd.length;
  });
}

export async function addProjectReferenceImages(
  projectId: string,
  items: {processed: ProcessedImageResult; name: string}[]
): Promise<void> {
  if (items.length === 0) return;
  const now = Date.now();
  try {
    await db.transaction('rw', db.projectAttachments, db.projects, async () => {
      const existing = await db.projectAttachments
        .where('projectId')
        .equals(projectId)
        .filter((a) => a.kind !== 'cover')
        .toArray();
      let nextOrder = existing.reduce((acc, a) => Math.max(acc, a.order), -1) + 1;
      const records: ProjectAttachmentRecord[] = items.map((item) => ({
        id: generateId('pat'),
        projectId,
        kind: 'image',
        name: item.name || 'image.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: item.processed.sizeBytes,
        thumbnailBlob: item.processed.thumbnailBlob,
        fullBlob: item.processed.fullBlob,
        order: nextOrder++,
        createdAt: now,
      }));
      await db.projectAttachments.bulkPut(records);
      await db.projects.update(projectId, {updatedAt: now});
    });
  } catch (err) {
    throw new Error(toFriendlyDbError(err, 'تعذّر حفظ الصور المرفقة للمشروع.'));
  }
}

const MAX_PROJECT_FILE_BYTES = 25 * 1024 * 1024;

export async function addProjectReferenceFiles(
  projectId: string,
  files: File[]
): Promise<void> {
  if (files.length === 0) return;
  const prepared: {name: string; mimeType: string; sizeBytes: number; blob: Blob}[] = [];
  for (const file of files) {
    if (file.size > MAX_PROJECT_FILE_BYTES) {
      throw new Error(`الملف "${file.name}" يتجاوز الحد الأقصى المسموح (25 ميجابايت).`);
    }
    const buf = await file.arrayBuffer();
    const mimeType = file.type || 'application/octet-stream';
    const blob = new Blob([buf], {type: mimeType});
    prepared.push({
      name: file.name,
      mimeType,
      sizeBytes: blob.size,
      blob,
    });
  }

  const now = Date.now();
  try {
    await db.transaction('rw', db.projectAttachments, db.projects, async () => {
      const existing = await db.projectAttachments
        .where('projectId')
        .equals(projectId)
        .filter((a) => a.kind !== 'cover')
        .toArray();
      let nextOrder = existing.reduce((acc, a) => Math.max(acc, a.order), -1) + 1;
      const records: ProjectAttachmentRecord[] = prepared.map((p) => ({
        id: generateId('pat'),
        projectId,
        kind: 'file',
        name: p.name,
        mimeType: p.mimeType,
        sizeBytes: p.sizeBytes,
        fullBlob: p.blob,
        order: nextOrder++,
        createdAt: now,
      }));
      await db.projectAttachments.bulkPut(records);
      await db.projects.update(projectId, {updatedAt: now});
    });
  } catch (err) {
    throw new Error(toFriendlyDbError(err, 'تعذّر حفظ الملفات المرفقة للمشروع.'));
  }
}

export async function reorderProjectAttachments(orderedIds: string[]): Promise<void> {
  await db.transaction('rw', db.projectAttachments, async () => {
    for (let i = 0; i < orderedIds.length; i++) {
      await db.projectAttachments.update(orderedIds[i], {order: i});
    }
  });
}

export async function deleteProjectAttachment(attachmentId: string): Promise<void> {
  await db.transaction('rw', db.projectAttachments, db.projects, async () => {
    const att = await db.projectAttachments.get(attachmentId);
    if (!att) return;
    await db.projectAttachments.delete(attachmentId);
    const prj = await db.projects.get(att.projectId);
    if (prj) {
      await db.projects.update(prj.id, {
        coverAttachmentId: prj.coverAttachmentId === attachmentId ? null : prj.coverAttachmentId,
        updatedAt: Date.now(),
      });
    }
  });
}

// ==========================================
// Backup & Restore (Full Vault + Single Project)
// ==========================================

async function encodePromptsForBackup(
  prompts: PromptRecord[],
  imagesByPrompt: Map<string, PromptImageRecord[]>
): Promise<BackupPromptEntry[]> {
  const backupPrompts: BackupPromptEntry[] = [];
  for (const p of prompts) {
    const pImages = (imagesByPrompt.get(p.id) || []).sort((a, b) => a.order - b.order);
    const encodedImages: BackupImageEntry[] = [];
    for (const img of pImages) {
      const [thumbnailBase64, fullBase64] = await Promise.all([
        blobToBase64(img.thumbnailBlob),
        blobToBase64(img.fullBlob),
      ]);
      encodedImages.push({
        id: img.id,
        order: img.order,
        width: img.width,
        height: img.height,
        sizeBytes: img.sizeBytes,
        thumbnailBase64,
        fullBase64,
      });
    }
    const {normalizedText: _omit, ...rest} = p;
    backupPrompts.push({
      ...rest,
      images: encodedImages,
    });
  }
  return backupPrompts;
}

async function encodeProjectAttachmentsForBackup(
  attachments: ProjectAttachmentRecord[]
): Promise<BackupProjectAttachmentEntry[]> {
  const encoded: BackupProjectAttachmentEntry[] = [];
  for (const att of attachments) {
    const fullBase64 = await blobToBase64(att.fullBlob);
    const thumbnailBase64 = att.thumbnailBlob ? await blobToBase64(att.thumbnailBlob) : undefined;
    encoded.push({
      id: att.id,
      projectId: att.projectId,
      kind: att.kind,
      name: att.name,
      mimeType: att.mimeType,
      sizeBytes: att.sizeBytes,
      thumbnailBase64,
      fullBase64,
      order: att.order,
      createdAt: att.createdAt,
    });
  }
  return encoded;
}

export async function exportSingleProjectJson(projectId: string): Promise<string> {
  const project = await db.projects.get(projectId);
  if (!project) throw new Error('المشروع المطلوب تصديره غير موجود.');

  const [folders, links, attachments, allSections] = await Promise.all([
    db.projectFolders.where('projectId').equals(projectId).sortBy('order'),
    db.projectPrompts.where('projectId').equals(projectId).sortBy('order'),
    db.projectAttachments.where('projectId').equals(projectId).sortBy('order'),
    db.sections.toArray(),
  ]);

  const linkedPromptIds = Array.from(new Set(links.map((l) => l.promptId)));
  const linkedPromptsRaw = await db.prompts.bulkGet(linkedPromptIds);
  const linkedPrompts = linkedPromptsRaw.filter((p): p is PromptRecord => Boolean(p));

  const imagesByPrompt = new Map<string, PromptImageRecord[]>();
  for (const p of linkedPrompts) {
    const imgs = await db.promptImages.where('promptId').equals(p.id).toArray();
    imagesByPrompt.set(p.id, imgs);
  }

  const usedSectionIds = new Set<string>();
  for (const p of linkedPrompts) {
    usedSectionIds.add(p.sectionId);
    if (p.subsectionId) usedSectionIds.add(p.subsectionId);
  }
  const relevantSections = allSections.filter((s) => usedSectionIds.has(s.id));

  const [encodedPrompts, encodedAttachments] = await Promise.all([
    encodePromptsForBackup(linkedPrompts, imagesByPrompt),
    encodeProjectAttachmentsForBackup(attachments),
  ]);

  const payload: SingleProjectBackupPayload = {
    version: 1,
    app: 'khaznat-al-prompts-project',
    exportedAt: Date.now(),
    project,
    folders,
    links,
    attachments: encodedAttachments,
    sections: relevantSections,
    prompts: encodedPrompts,
  };

  return JSON.stringify(payload, null, 2);
}

export async function exportBackupJson(): Promise<string> {
  const [
    sections,
    prompts,
    allImages,
    projects,
    projectFolders,
    projectPrompts,
    projectAttachments,
    settings,
  ] = await Promise.all([
    db.sections.toArray(),
    db.prompts.toArray(),
    db.promptImages.toArray(),
    db.projects.toArray(),
    db.projectFolders.toArray(),
    db.projectPrompts.toArray(),
    db.projectAttachments.toArray(),
    db.settings.get('app-settings'),
  ]);

  const imagesByPrompt = new Map<string, PromptImageRecord[]>();
  for (const img of allImages) {
    const list = imagesByPrompt.get(img.promptId) || [];
    list.push(img);
    imagesByPrompt.set(img.promptId, list);
  }

  const [backupPrompts, backupAttachments] = await Promise.all([
    encodePromptsForBackup(prompts, imagesByPrompt),
    encodeProjectAttachmentsForBackup(projectAttachments),
  ]);

  const payload: BackupPayload = {
    version: 2,
    app: 'khaznat-al-prompts',
    exportedAt: Date.now(),
    sections,
    prompts: backupPrompts,
    projects,
    projectFolders,
    projectPrompts,
    projectAttachments: backupAttachments,
    settings: settings
      ? {
          theme: settings.theme,
          language: settings.language,
          defaultView: settings.defaultView,
        }
      : undefined,
  };

  return JSON.stringify(payload, null, 2);
}

export interface ImportResultSummary {
  importedPrompts: number;
  skippedDuplicates: number;
  importedSections: number;
  importedProjects: number;
}

function decodePromptImagesMap(prompts: BackupPromptEntry[]): Map<string, PromptImageRecord[]> {
  const decodedImagesMap = new Map<string, PromptImageRecord[]>();
  for (const entry of prompts) {
    if (!entry || typeof entry.text !== 'string') continue;
    const list: PromptImageRecord[] = [];
    if (Array.isArray(entry.images)) {
      for (let i = 0; i < entry.images.length; i++) {
        const img = entry.images[i];
        try {
          if (img?.fullBase64 && img?.thumbnailBase64) {
            const fullBlob = base64ToBlob(img.fullBase64);
            const thumbnailBlob = base64ToBlob(img.thumbnailBase64);
            list.push({
              id: generateId('img'),
              promptId: '',
              order: i,
              fullBlob,
              thumbnailBlob,
              width: img.width || 800,
              height: img.height || 600,
              sizeBytes: fullBlob.size + thumbnailBlob.size,
            });
          }
        } catch {
          // Skip malformed image entry without failing whole import
        }
      }
    }
    decodedImagesMap.set(entry.id || entry.text, list);
  }
  return decodedImagesMap;
}

function decodeProjectAttachmentsList(
  entries: BackupProjectAttachmentEntry[]
): Map<string, ProjectAttachmentRecord> {
  const map = new Map<string, ProjectAttachmentRecord>();
  for (const att of entries) {
    if (!att || !att.fullBase64) continue;
    try {
      const fullBlob = base64ToBlob(att.fullBase64);
      const thumbnailBlob = att.thumbnailBase64 ? base64ToBlob(att.thumbnailBase64) : undefined;
      map.set(att.id, {
        id: att.id,
        projectId: att.projectId,
        kind: att.kind || 'file',
        name: att.name || 'attachment',
        mimeType: att.mimeType || fullBlob.type || 'application/octet-stream',
        sizeBytes: att.sizeBytes || fullBlob.size + (thumbnailBlob?.size || 0),
        thumbnailBlob,
        fullBlob,
        order: att.order ?? 0,
        createdAt: att.createdAt || Date.now(),
      });
    } catch {
      // Skip malformed attachment
    }
  }
  return map;
}

export async function importBackupJson(rawJson: string): Promise<ImportResultSummary> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('ملف النسخة الاحتياطية تالف أو ليس بصيغة JSON صالحة.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('هذا الملف لا يخص تطبيق خزنة البرومتات أو بنيته غير مدعومة.');
  }

  const rawObj = parsed as {app?: string};

  let normalizedPayload: BackupPayload;
  let isSingleProjectImport = false;

  if (rawObj.app === 'khaznat-al-prompts-project') {
    const single = parsed as SingleProjectBackupPayload;
    if (!single.project || !Array.isArray(single.prompts)) {
      throw new Error('ملف المشروع المستقل غير مكتمل أو تالف.');
    }
    isSingleProjectImport = true;
    normalizedPayload = {
      version: 2,
      app: 'khaznat-al-prompts',
      exportedAt: single.exportedAt || Date.now(),
      sections: Array.isArray(single.sections) ? single.sections : [],
      prompts: single.prompts,
      projects: [single.project],
      projectFolders: Array.isArray(single.folders) ? single.folders : [],
      projectPrompts: Array.isArray(single.links) ? single.links : [],
      projectAttachments: Array.isArray(single.attachments) ? single.attachments : [],
    };
  } else if (rawObj.app === 'khaznat-al-prompts') {
    const full = parsed as BackupPayload;
    if (!Array.isArray(full.prompts) || !Array.isArray(full.sections)) {
      throw new Error('هذا الملف لا يخص تطبيق خزنة البرومتات أو بنيته غير مدعومة.');
    }
    normalizedPayload = full;
  } else {
    throw new Error('هذا الملف لا يخص تطبيق خزنة البرومتات أو بنيته غير مدعومة.');
  }

  const decodedImagesMap = decodePromptImagesMap(normalizedPayload.prompts);
  const decodedProjectAttachments = decodeProjectAttachmentsList(
    Array.isArray(normalizedPayload.projectAttachments)
      ? normalizedPayload.projectAttachments
      : []
  );

  return await db.transaction(
    'rw',
    [
      db.sections,
      db.prompts,
      db.promptImages,
      db.projects,
      db.projectFolders,
      db.projectPrompts,
      db.projectAttachments,
    ],
    async () => {
      const existingSections = await db.sections.toArray();
      const existingSectionIds = new Set(existingSections.map((s) => s.id));

      // Merge sections (parents first, then children)
      const sectionIdRemap = new Map<string, string>();
      let importedSections = 0;

      const incomingParents = normalizedPayload.sections.filter((s) => s.parentId === null);
      for (const s of incomingParents) {
        if (existingSectionIds.has(s.id)) {
          sectionIdRemap.set(s.id, s.id);
        } else {
          const byName = existingSections.find(
            (ex) =>
              ex.parentId === null && ex.name.trim().toLowerCase() === s.name.trim().toLowerCase()
          );
          if (byName) {
            sectionIdRemap.set(s.id, byName.id);
          } else {
            await db.sections.put(s);
            existingSections.push(s);
            existingSectionIds.add(s.id);
            sectionIdRemap.set(s.id, s.id);
            importedSections++;
          }
        }
      }

      const incomingSubs = normalizedPayload.sections.filter((s) => s.parentId !== null);
      for (const sub of incomingSubs) {
        const mappedParentId = sub.parentId
          ? sectionIdRemap.get(sub.parentId) || DEFAULT_OTHER_SECTION_ID
          : null;
        if (existingSectionIds.has(sub.id)) {
          sectionIdRemap.set(sub.id, sub.id);
        } else {
          const byName = existingSections.find(
            (ex) =>
              ex.parentId === mappedParentId &&
              ex.name.trim().toLowerCase() === sub.name.trim().toLowerCase()
          );
          if (byName) {
            sectionIdRemap.set(sub.id, byName.id);
          } else {
            const newSub: Section = {...sub, parentId: mappedParentId};
            await db.sections.put(newSub);
            existingSections.push(newSub);
            existingSectionIds.add(newSub.id);
            sectionIdRemap.set(sub.id, newSub.id);
            importedSections++;
          }
        }
      }

      // Deduplicate prompts strictly by normalized prompt text while tracking ID mapping for project links
      const existingPrompts = await db.prompts.toArray();
      const normToExistingId = new Map<string, string>();
      for (const p of existingPrompts) {
        normToExistingId.set(p.normalizedText, p.id);
      }

      const promptIdRemap = new Map<string, string>();
      let importedPrompts = 0;
      let skippedDuplicates = 0;

      for (const entry of normalizedPayload.prompts) {
        if (!entry || typeof entry.text !== 'string' || !entry.text.trim()) continue;
        const norm = normalizePromptText(entry.text);
        const existingMatchId = normToExistingId.get(norm);
        if (existingMatchId) {
          skippedDuplicates++;
          if (entry.id) promptIdRemap.set(entry.id, existingMatchId);
          continue;
        }

        const newPromptId = generateId('prm');
        if (entry.id) promptIdRemap.set(entry.id, newPromptId);

        const rawImages = decodedImagesMap.get(entry.id || entry.text) || [];
        const newImageIds: string[] = [];
        const imageRecords: PromptImageRecord[] = rawImages.map((img) => {
          newImageIds.push(img.id);
          return {...img, promptId: newPromptId};
        });

        if (imageRecords.length > 0) {
          await db.promptImages.bulkPut(imageRecords);
        }

        const mappedSectionId = sectionIdRemap.get(entry.sectionId) || DEFAULT_OTHER_SECTION_ID;
        const mappedSubId = entry.subsectionId ? sectionIdRemap.get(entry.subsectionId) || null : null;

        await db.prompts.put({
          id: newPromptId,
          title: (entry.title || 'برومت مستورد').trim(),
          text: entry.text.trim(),
          normalizedText: norm,
          type: entry.type || 'text',
          sectionId: mappedSectionId,
          subsectionId: mappedSubId,
          model: entry.model || '',
          tags: Array.isArray(entry.tags) ? entry.tags : [],
          notes: entry.notes || '',
          isFavorite: Boolean(entry.isFavorite),
          usageCount: Number(entry.usageCount) || 0,
          imageIds: newImageIds,
          createdAt: entry.createdAt || Date.now(),
          updatedAt: entry.updatedAt || Date.now(),
        });

        normToExistingId.set(norm, newPromptId);
        importedPrompts++;
      }

      // Import projects, folders, attachments, and prompt links
      let importedProjects = 0;
      const incomingProjects = Array.isArray(normalizedPayload.projects)
        ? normalizedPayload.projects
        : [];
      const existingProjects = await db.projects.toArray();
      const existingProjectIds = new Set(existingProjects.map((p) => p.id));
      const projectIdRemap = new Map<string, string>();

      for (const prj of incomingProjects) {
        if (!prj || typeof prj.name !== 'string') continue;
        if (!isSingleProjectImport && existingProjectIds.has(prj.id)) {
          continue;
        }
        const newProjectId = existingProjectIds.has(prj.id) ? generateId('prj') : prj.id;
        projectIdRemap.set(prj.id, newProjectId);
        existingProjectIds.add(newProjectId);

        await db.projects.put({
          ...prj,
          id: newProjectId,
          coverAttachmentId: null, // Updated below after importing attachments
        });
        importedProjects++;
      }

      // Attachments for imported projects
      const attachmentRemap = new Map<string, string>();
      for (const att of decodedProjectAttachments.values()) {
        const targetProjectId = projectIdRemap.get(att.projectId);
        if (!targetProjectId) continue;
        const newAttId = generateId('pat');
        attachmentRemap.set(att.id, newAttId);
        await db.projectAttachments.put({
          ...att,
          id: newAttId,
          projectId: targetProjectId,
        });
      }

      for (const prj of incomingProjects) {
        const targetProjectId = projectIdRemap.get(prj.id);
        if (!targetProjectId || !prj.coverAttachmentId) continue;
        const mappedCoverId = attachmentRemap.get(prj.coverAttachmentId) || null;
        if (mappedCoverId) {
          await db.projects.update(targetProjectId, {coverAttachmentId: mappedCoverId});
        }
      }

      // Folders for imported projects
      const folderIdRemap = new Map<string, string>();
      const incomingFolders = Array.isArray(normalizedPayload.projectFolders)
        ? normalizedPayload.projectFolders
        : [];
      for (const fld of incomingFolders) {
        const targetProjectId = projectIdRemap.get(fld.projectId);
        if (!targetProjectId) continue;
        const newFolderId = generateId('pfl');
        folderIdRemap.set(fld.id, newFolderId);
        await db.projectFolders.put({
          ...fld,
          id: newFolderId,
          projectId: targetProjectId,
        });
      }

      // Prompt links for imported projects
      const incomingLinks = Array.isArray(normalizedPayload.projectPrompts)
        ? normalizedPayload.projectPrompts
        : [];
      for (const lnk of incomingLinks) {
        const targetProjectId = projectIdRemap.get(lnk.projectId);
        const targetPromptId = promptIdRemap.get(lnk.promptId);
        if (!targetProjectId || !targetPromptId) continue;
        const targetFolderId = lnk.folderId ? folderIdRemap.get(lnk.folderId) || null : null;
        await db.projectPrompts.put({
          id: generateId('ppl'),
          projectId: targetProjectId,
          promptId: targetPromptId,
          folderId: targetFolderId,
          order: lnk.order ?? 0,
          addedAt: lnk.addedAt || Date.now(),
        });
      }

      return {importedPrompts, skippedDuplicates, importedSections, importedProjects};
    }
  );
}

export async function clearAllVaultData(): Promise<void> {
  const now = Date.now();
  await db.transaction(
    'rw',
    [
      db.prompts,
      db.promptImages,
      db.sections,
      db.drafts,
      db.settings,
      db.projects,
      db.projectFolders,
      db.projectPrompts,
      db.projectAttachments,
    ],
    async () => {
      await db.prompts.clear();
      await db.promptImages.clear();
      await db.drafts.clear();
      await db.sections.clear();
      await db.projects.clear();
      await db.projectFolders.clear();
      await db.projectPrompts.clear();
      await db.projectAttachments.clear();
      await db.sections.bulkPut(buildDefaultSections(now));
      const currentSettings = await db.settings.get('app-settings');
      await db.settings.put({
        id: 'app-settings',
        theme: currentSettings?.theme || 'system',
        language: currentSettings?.language || 'ar',
        defaultView: currentSettings?.defaultView || 'list',
        initialized: true,
      });
    }
  );
}

export async function getStorageStats(): Promise<{
  promptCount: number;
  projectCount: number;
  imageCount: number;
  sectionCount: number;
  mediaBytes: number;
  quotaBytes: number | null;
  usedBytes: number | null;
}> {
  const [promptCount, projectCount, sectionCount, images, projectAttachments] = await Promise.all([
    db.prompts.count(),
    db.projects.count(),
    db.sections.filter((s) => s.parentId === null).count(),
    db.promptImages.toArray(),
    db.projectAttachments.toArray(),
  ]);

  const promptMediaBytes = images.reduce((sum, img) => sum + (img.sizeBytes || 0), 0);
  const projectMediaBytes = projectAttachments.reduce((sum, att) => sum + (att.sizeBytes || 0), 0);
  const projectImageCount = projectAttachments.filter(
    (a) => a.kind === 'image' || a.kind === 'cover'
  ).length;

  let quotaBytes: number | null = null;
  let usedBytes: number | null = null;
  if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
    try {
      const est = await navigator.storage.estimate();
      quotaBytes = est.quota ?? null;
      usedBytes = est.usage ?? null;
    } catch {
      // Ignore unsupported storage estimate
    }
  }

  return {
    promptCount,
    projectCount,
    imageCount: images.length + projectImageCount,
    sectionCount,
    mediaBytes: promptMediaBytes + projectMediaBytes,
    quotaBytes,
    usedBytes,
  };
}
