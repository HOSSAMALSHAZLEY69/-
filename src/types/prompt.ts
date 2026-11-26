export type PromptType = 'image' | 'video' | 'app' | 'text' | 'audio';

export type SortOption = 'newest' | 'oldest' | 'most_used' | 'az';

export type ProjectSortOption = 'newest' | 'oldest' | 'az';

export type ViewMode = 'list' | 'grid';

export type ThemeMode = 'system' | 'dark' | 'light';

export type LanguageMode = 'ar' | 'en';

export type TabId = 'home' | 'projects' | 'sections' | 'favorites' | 'settings';

export interface Section {
  id: string;
  name: string;
  emoji: string;
  color: string;
  parentId: string | null;
  order: number;
  createdAt: number;
}

export interface PromptRecord {
  id: string;
  title: string;
  text: string;
  normalizedText: string;
  type: PromptType;
  sectionId: string;
  subsectionId: string | null;
  model: string;
  tags: string[];
  notes: string;
  isFavorite: boolean;
  usageCount: number;
  imageIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface PromptImageRecord {
  id: string;
  promptId: string;
  order: number;
  thumbnailBlob: Blob;
  fullBlob: Blob;
  width: number;
  height: number;
  sizeBytes: number;
}

export interface DraftImageItem {
  tempId: string;
  existingImageId?: string;
  thumbnailBlob: Blob;
  fullBlob: Blob;
  width: number;
  height: number;
  sizeBytes: number;
}

export interface DraftPrompt {
  id: 'active-prompt-draft';
  editingPromptId: string | null;
  title: string;
  text: string;
  type: PromptType;
  sectionId: string;
  subsectionId: string | null;
  model: string;
  tags: string[];
  notes: string;
  images: DraftImageItem[];
  updatedAt: number;
}

export interface AppSettings {
  id: 'app-settings';
  theme: ThemeMode;
  language: LanguageMode;
  defaultView: ViewMode;
  initialized: boolean;
}

// --- Projects Feature Models ---

export interface ProjectRecord {
  id: string;
  name: string;
  description: string;
  type: string;
  icon: string;
  color: string;
  coverAttachmentId: string | null;
  isPinned: boolean;
  isArchived: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface ProjectFolder {
  id: string;
  projectId: string;
  name: string;
  order: number;
  createdAt: number;
}

export interface ProjectPromptLink {
  id: string;
  projectId: string;
  promptId: string;
  folderId: string | null;
  order: number;
  addedAt: number;
}

export interface ProjectAttachmentRecord {
  id: string;
  projectId: string;
  kind: 'cover' | 'image' | 'file';
  name: string;
  mimeType: string;
  sizeBytes: number;
  thumbnailBlob?: Blob;
  fullBlob: Blob;
  order: number;
  createdAt: number;
}

export interface BackupImageEntry {
  id: string;
  order: number;
  width: number;
  height: number;
  sizeBytes: number;
  thumbnailBase64: string;
  fullBase64: string;
}

export interface BackupPromptEntry extends Omit<PromptRecord, 'normalizedText'> {
  images: BackupImageEntry[];
}

export interface BackupProjectAttachmentEntry {
  id: string;
  projectId: string;
  kind: 'cover' | 'image' | 'file';
  name: string;
  mimeType: string;
  sizeBytes: number;
  thumbnailBase64?: string;
  fullBase64: string;
  order: number;
  createdAt: number;
}

export interface BackupPayload {
  version: number;
  app: 'khaznat-al-prompts';
  exportedAt: number;
  sections: Section[];
  prompts: BackupPromptEntry[];
  projects?: ProjectRecord[];
  projectFolders?: ProjectFolder[];
  projectPrompts?: ProjectPromptLink[];
  projectAttachments?: BackupProjectAttachmentEntry[];
  settings?: Partial<Omit<AppSettings, 'id' | 'initialized'>>;
}

export interface SingleProjectBackupPayload {
  version: 1;
  app: 'khaznat-al-prompts-project';
  exportedAt: number;
  project: ProjectRecord;
  folders: ProjectFolder[];
  links: ProjectPromptLink[];
  attachments: BackupProjectAttachmentEntry[];
  sections: Section[];
  prompts: BackupPromptEntry[];
}
