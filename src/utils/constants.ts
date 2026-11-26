import type {LanguageMode, ProjectSortOption, PromptType, SortOption} from '../types/prompt';

export const APP_PROFILE_IMAGE =
  '/assets/aistudio/file_0000000052b08210806bfcbd1a0c1338_3d09caba.png';

export const PROMPT_TYPE_META: Record<
  PromptType,
  {label: string; shortLabel: string; iconName: 'Image' | 'Video' | 'Code2' | 'FileText' | 'Music'}
> = {
  image: {label: 'صور', shortLabel: 'صور', iconName: 'Image'},
  video: {label: 'فيديو', shortLabel: 'فيديو', iconName: 'Video'},
  app: {label: 'تطبيقات وأكواد', shortLabel: 'تطبيقات', iconName: 'Code2'},
  text: {label: 'كتابة ومحتوى', shortLabel: 'نصوص', iconName: 'FileText'},
  audio: {label: 'صوت وموسيقى', shortLabel: 'صوت', iconName: 'Music'},
};

export const PROMPT_TYPE_ORDER: PromptType[] = ['image', 'video', 'app', 'text', 'audio'];

export const SECTION_COLOR_PALETTE: {hex: string; name: string}[] = [
  {hex: '#D4A73A', name: 'ذهبي عتيق'},
  {hex: '#C87D32', name: 'كهرماني دافئ'},
  {hex: '#B85D43', name: 'تيراكوتا'},
  {hex: '#6B8E55', name: 'زيتوني'},
  {hex: '#3E847C', name: 'فيروزي داكن'},
  {hex: '#4A78A8', name: 'أزرق ياقوتي'},
  {hex: '#7A63A8', name: 'بنفسجي ملكي'},
  {hex: '#A85C7C', name: 'توتي دافئ'},
  {hex: '#8C6D46', name: 'برونزي'},
  {hex: '#6E757C', name: 'رمادي صخري'},
];

export const SECTION_EMOJI_OPTIONS: string[] = [
  '🖼️',
  '🎬',
  '📱',
  '✍️',
  '🎧',
  '🧠',
  '⭐',
  '🎨',
  '📸',
  '🛍️',
  '🏠',
  '🤖',
  '💡',
  '🚀',
  '📚',
  '🎙️',
  '🎮',
  '✨',
  '🧩',
  '🔍',
];

export const PROJECT_EMOJI_OPTIONS: string[] = [
  '🎬',
  '🎥',
  '📢',
  '🎨',
  '📱',
  '✍️',
  '🚀',
  '🎭',
  '📸',
  '🎧',
  '🧠',
  '💼',
  '📂',
  '🏆',
  '🌟',
  '🧩',
  '📝',
  '🔥',
  '💡',
  '🛠️',
];

export const PROJECT_TYPE_PRESETS: {id: string; ar: string; en: string}[] = [
  {id: 'video_prod', ar: 'إنتاج فيديو', en: 'Video Production'},
  {id: 'ai_film', ar: 'صناعة فيلم بالذكاء الاصطناعي', en: 'AI Film Production'},
  {id: 'ad_campaign', ar: 'حملة إعلانية', en: 'Ad Campaign'},
  {id: 'image_design', ar: 'مشروع صور وتصميمات', en: 'Images & Design'},
  {id: 'app_dev', ar: 'تطوير تطبيق أو موقع', en: 'App / Website Dev'},
  {id: 'content', ar: 'صناعة محتوى', en: 'Content Creation'},
  {id: 'custom', ar: 'مشروع مخصص', en: 'Custom Project'},
];

export function getProjectTypeLabel(typeKey: string, lang: LanguageMode): string {
  const found = PROJECT_TYPE_PRESETS.find((p) => p.id === typeKey);
  if (found) return lang === 'en' ? found.en : found.ar;
  return typeKey;
}

export const FILM_STAGE_TEMPLATES: {ar: string[]; en: string[]} = {
  ar: [
    'الشخصيات',
    'البيئات والخلفيات',
    'المشاهد',
    'تحريك الكاميرا',
    'المؤثرات الصوتية',
    'المونتاج',
  ],
  en: [
    'Characters',
    'Environments & Sets',
    'Scenes',
    'Camera Motion',
    'Sound Effects',
    'Editing',
  ],
};

export const MODEL_SUGGESTIONS: string[] = [
  'Midjourney',
  'Seedance',
  'Omni Flash',
  'Veo',
  'Sora',
  'Kling',
  'Runway',
  'ChatGPT',
  'Gemini',
  'Claude',
  'Flux',
  'Stable Diffusion',
  'Suno',
  'ElevenLabs',
];

export const SORT_OPTIONS: {value: SortOption; label: string}[] = [
  {value: 'newest', label: 'الأحدث أولاً'},
  {value: 'oldest', label: 'الأقدم أولاً'},
  {value: 'most_used', label: 'الأكثر استخداماً'},
  {value: 'az', label: 'أبجدياً (أ - ي)'},
];

export const PROJECT_SORT_OPTIONS: ProjectSortOption[] = ['newest', 'oldest', 'az'];

export const DEFAULT_OTHER_SECTION_ID = 'sec-other';
