import type {PromptRecord, Section} from '../types/prompt';
import {DEFAULT_OTHER_SECTION_ID} from '../utils/constants';
import {normalizePromptText} from '../utils/variables';

export const SAMPLE_IMAGE_URL_OUD = '/src/assets/images/sample_oud_luxury_1795683854344.jpg';
export const SAMPLE_IMAGE_URL_DUNE = '/src/assets/images/sample_cinematic_dune_1795683856594.jpg';

export function buildDefaultSections(now = Date.now()): Section[] {
  return [
    // Parent Sections
    {id: 'sec-images', name: 'صور', emoji: '🖼️', color: '#D4A73A', parentId: null, order: 0, createdAt: now},
    {id: 'sec-video', name: 'فيديو', emoji: '🎬', color: '#C87D32', parentId: null, order: 1, createdAt: now},
    {id: 'sec-apps', name: 'تطبيقات وأكواد', emoji: '📱', color: '#4A78A8', parentId: null, order: 2, createdAt: now},
    {id: 'sec-writing', name: 'كتابة ومحتوى', emoji: '✍️', color: '#6B8E55', parentId: null, order: 3, createdAt: now},
    {id: 'sec-audio', name: 'صوت وموسيقى', emoji: '🎧', color: '#7A63A8', parentId: null, order: 4, createdAt: now},
    {id: 'sec-systems', name: 'أنظمة وبرومتات متقدمة', emoji: '🧠', color: '#3E847C', parentId: null, order: 5, createdAt: now},
    {id: DEFAULT_OTHER_SECTION_ID, name: 'أخرى', emoji: '⭐', color: '#8C6D46', parentId: null, order: 6, createdAt: now},

    // Subsections: صور
    {id: 'sub-img-portrait', name: 'بورتريه', emoji: '🖼️', color: '#D4A73A', parentId: 'sec-images', order: 0, createdAt: now},
    {id: 'sub-img-products', name: 'منتجات', emoji: '🖼️', color: '#D4A73A', parentId: 'sec-images', order: 1, createdAt: now},
    {id: 'sub-img-logo', name: 'تصميم لوجو', emoji: '🖼️', color: '#D4A73A', parentId: 'sec-images', order: 2, createdAt: now},
    {id: 'sub-img-wallpapers', name: 'خلفيات', emoji: '🖼️', color: '#D4A73A', parentId: 'sec-images', order: 3, createdAt: now},

    // Subsections: فيديو
    {id: 'sub-vid-cinema', name: 'سينمائي', emoji: '🎬', color: '#C87D32', parentId: 'sec-video', order: 0, createdAt: now},
    {id: 'sub-vid-ads', name: 'إعلانات', emoji: '🎬', color: '#C87D32', parentId: 'sec-video', order: 1, createdAt: now},
    {id: 'sub-vid-edu', name: 'تعليمي', emoji: '🎬', color: '#C87D32', parentId: 'sec-video', order: 2, createdAt: now},
    {id: 'sub-vid-social', name: 'سوشيال ميديا', emoji: '🎬', color: '#C87D32', parentId: 'sec-video', order: 3, createdAt: now},

    // Subsections: تطبيقات وأكواد
    {id: 'sub-app-ui', name: 'واجهات', emoji: '📱', color: '#4A78A8', parentId: 'sec-apps', order: 0, createdAt: now},
    {id: 'sub-app-bots', name: 'بوتات', emoji: '📱', color: '#4A78A8', parentId: 'sec-apps', order: 1, createdAt: now},
    {id: 'sub-app-scripts', name: 'سكربتات', emoji: '📱', color: '#4A78A8', parentId: 'sec-apps', order: 2, createdAt: now},
  ];
}

export interface SeedPromptSpec {
  prompt: PromptRecord;
  assetUrl?: string;
}

export function buildSeedPrompts(now = Date.now()): SeedPromptSpec[] {
  const imageText =
    'Editorial luxury product photography of {product_name} resting on {surface_material}, soft golden hour rim lighting, delicate wisps of incense smoke, shallow depth of field, warm amber and espresso color grading, 8k commercial shot --ar 4:3 --stylize 250';
  const videoText =
    'Wide-angle anamorphic tracking shot following a lone traveler walking across sculpted desert sand dunes at dusk, {camera_movement}, warm amber twilight, subtle golden dust particles floating in the air, 24fps film grain, atmospheric depth';
  const appText =
    'Act as a senior product engineer. Design and build a mobile-first {app_domain} interface using React, TypeScript, and Tailwind CSS with {primary_color} accent palette, bottom sheet interactions, offline IndexedDB persistence, and accessible 44px touch targets.';

  return [
    {
      assetUrl: SAMPLE_IMAGE_URL_OUD,
      prompt: {
        id: 'seed-prompt-image-1',
        title: 'تصوير إعلاني لعطر عربي فاخر',
        text: imageText,
        normalizedText: normalizePromptText(imageText),
        type: 'image',
        sectionId: 'sec-images',
        subsectionId: 'sub-img-products',
        model: 'Midjourney',
        tags: ['منتجات', 'عطور', 'إعلانات'],
        notes: 'مناسب لإعلانات العطور الفاخرة والمنتجات الشرقية مع إضاءة ذهبية دافئة.',
        isFavorite: true,
        usageCount: 4,
        imageIds: [],
        createdAt: now - 1000 * 60 * 120,
        updatedAt: now - 1000 * 60 * 120,
      },
    },
    {
      assetUrl: SAMPLE_IMAGE_URL_DUNE,
      prompt: {
        id: 'seed-prompt-video-1',
        title: 'لقطة سينمائية في الصحراء عند الغسق',
        text: videoText,
        normalizedText: normalizePromptText(videoText),
        type: 'video',
        sectionId: 'sec-video',
        subsectionId: 'sub-vid-cinema',
        model: 'Veo',
        tags: ['سينمائي', 'صحراء', 'غسق'],
        notes: 'غيّر متغير حركة الكاميرا مثل: slow drone push-in أو low-angle steadicam glide.',
        isFavorite: false,
        usageCount: 2,
        imageIds: [],
        createdAt: now - 1000 * 60 * 60,
        updatedAt: now - 1000 * 60 * 60,
      },
    },
    {
      prompt: {
        id: 'seed-prompt-app-1',
        title: 'بناء واجهة تطبيق ويب متجاوب كالأندرويد',
        text: appText,
        normalizedText: normalizePromptText(appText),
        type: 'app',
        sectionId: 'sec-apps',
        subsectionId: 'sub-app-ui',
        model: 'Claude',
        tags: ['واجهات', 'React', 'موبايل'],
        notes: 'قالب ممتاز لبدء تطبيقات الموبايل التفاعلية مع دعم العمل بدون إنترنت.',
        isFavorite: true,
        usageCount: 5,
        imageIds: [],
        createdAt: now - 1000 * 60 * 15,
        updatedAt: now - 1000 * 60 * 15,
      },
    },
  ];
}
