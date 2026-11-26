import type {LanguageMode, PromptType, Section, SortOption} from '../types/prompt';

export interface Translations {
  appName: string;
  tabs: {
    home: string;
    projects: string;
    sections: string;
    favorites: string;
    settings: string;
  };
  common: {
    close: string;
    cancel: string;
    confirm: string;
    save: string;
    saving: string;
    delete: string;
    edit: string;
    add: string;
    copy: string;
    copied: string;
    duplicate: string;
    share: string;
    back: string;
    all: string;
    other: string;
    processing: string;
    loading: string;
    retry: string;
    understood: string;
    searchClear: string;
    chars: string;
    promptsCount: (n: number) => string;
  };
  theme: {
    toggleLabel: string;
    toLight: string;
    toDark: string;
    sectionTitle: string;
    system: string;
    dark: string;
    light: string;
    updatedToast: string;
  };
  language: {
    toggleLabel: string;
    sectionTitle: string;
    arabic: string;
    english: string;
    updatedToast: string;
  };
  offline: {
    banner: string;
  };
  pwa: {
    installBtn: string;
    installCompact: string;
    installDesktopBtn: string;
    installIOS: string;
    installIOSCompact: string;
    iosGuideTitle: string;
    iosGuideIntro: string;
    iosStep1: string;
    iosStep2: string;
    fallbackHint: string;
    macosHint: string;
    desktopHint: string;
    androidHint: string;
    installedStatus: (osName: string) => string;
    installedToast: string;
    deviceLabel: string;
    shortcutsTitle: string;
    shortcutSearch: string;
    shortcutNew: string;
    shortcutSave: string;
    shortcutTabs: string;
  };
  promptTypes: Record<PromptType, {label: string; shortLabel: string}>;
  sortOptions: Record<SortOption, string>;
  home: {
    searchPlaceholder: string;
    searchAria: string;
    allSections: string;
    sortAria: string;
    sortSheetTitle: string;
    viewListAria: string;
    viewGridAria: string;
    selectedCount: (n: number) => string;
    selectAll: string;
    moveToSection: string;
    addTag: string;
    favorite: string;
    emptyFilteredTitle: string;
    emptyVaultTitle: string;
    emptyFilteredDesc: string;
    emptyVaultDesc: string;
    resetFilters: string;
    addPrompt: string;
    loadingMore: string;
    moveSheetTitle: (n: number) => string;
    mainSection: string;
    subSection: string;
    noSubSection: string;
    moveNow: string;
    tagSheetTitle: (n: number) => string;
    tagInputPlaceholder: string;
    bulkDeleteTitle: string;
    bulkDeleteDesc: (n: number) => string;
    bulkDeleteBtn: string;
    movedToast: (n: number) => string;
    tagAddedToast: string;
    favoritedToast: string;
    deletedCountToast: (n: number) => string;
  };
  favorites: {
    searchPlaceholder: string;
    searchAria: string;
    countLabel: (n: number) => string;
    sortTitle: string;
    emptySearchTitle: string;
    emptyTitle: string;
    emptyDesc: string;
    browsePrompts: string;
    unfavorite: string;
    unfavoritedToast: string;
    bulkDeleteTitle: string;
    bulkDeleteDesc: (n: number) => string;
    selectedCount: (n: number) => string;
  };
  sections: {
    title: string;
    subtitle: string;
    newSection: string;
    subCountLine: (prompts: number, subs: number) => string;
    addSub: string;
    merge: string;
    moveUp: string;
    moveDown: string;
    noSubsYet: string;
    editSubTitle: string;
    editParentTitle: string;
    newSubTitle: string;
    newParentTitle: string;
    sectionName: string;
    sectionNamePlaceholder: string;
    sectionIcon: string;
    sectionColor: string;
    saveChanges: string;
    createSection: string;
    mergeTitle: (name: string) => string;
    mergeSubtitle: string;
    mergeTargetLabel: string;
    mergeNow: string;
    deleteSubTitle: string;
    deleteParentTitle: string;
    deleteSubDesc: (name: string) => string;
    deleteParentDesc: (name: string) => string;
    deleteBtn: string;
    updatedToast: string;
    createdToast: string;
    reorderedToast: string;
    deletedParentToast: string;
    deletedSubToast: string;
    mergedToast: string;
    nameRequiredError: string;
  };
  settings: {
    defaultViewTitle: string;
    listView: string;
    gridView: string;
    viewUpdatedToast: string;
    pwaTitle: string;
    backupTitle: string;
    backupDesc: string;
    exportBtn: string;
    exporting: string;
    importBtn: string;
    importing: string;
    exportedToast: string;
    importedToast: (imported: number, skipped: number) => string;
    storageTitle: string;
    promptLabel: string;
    imageLabel: string;
    mediaSizeLabel: string;
    usedLabel: string;
    quotaLabel: string;
    calculating: string;
    dangerTitle: string;
    dangerDesc: string;
    clearAllBtn: string;
    clearStep1Title: string;
    clearStep1Desc: string;
    clearStep1Btn: string;
    clearStep2Title: string;
    clearStep2Desc: string;
    clearStep2Btn: string;
    clearedToast: string;
    aboutTitle: string;
    aboutDesc: string;
    authorCredit: string;
  };
  detail: {
    addFavAria: string;
    removeFavAria: string;
    copyPromptBtn: string;
    fillAndCopyBtn: string;
    usedTimes: (n: number) => string;
    promptTextLabel: string;
    smartVarsNotice: (count: number, vars: string) => string;
    notesLabel: string;
    tagsLabel: string;
    createdLabel: string;
    updatedLabel: string;
    zoomHint: string;
    deleteTitle: string;
    deleteDesc: (title: string) => string;
    deleteConfirm: string;
  };
  form: {
    editTitle: string;
    newTitle: string;
    autoDraftSubtitle: string;
    saveEdits: string;
    savePrompt: string;
    draftRestored: string;
    discardDraft: string;
    titleRequired: string;
    textRequired: string;
    titleLabel: string;
    titlePlaceholder: string;
    typeLabel: string;
    mainSectionLabel: string;
    newSectionBtn: string;
    newSectionPlaceholder: string;
    subSectionLabel: string;
    newSubBtn: string;
    newSubPlaceholder: string;
    noSubOption: string;
    modelLabel: string;
    modelPlaceholder: string;
    promptTextLabel: string;
    promptTextPlaceholder: string;
    duplicateWarning: (title: string) => string;
    tagsLabel: string;
    tagsPlaceholder: string;
    addTagAria: string;
    notesLabel: string;
    notesPlaceholder: string;
    imagesLabel: (n: number) => string;
    imagesHint: string;
    fromGallery: string;
    chooseFilesDesktop: string;
    dropOrPasteHint: string;
    compressing: string;
    takePhoto: string;
    movePrevAria: string;
    moveNextAria: string;
    deleteImgAria: (idx: number) => string;
  };
  variables: {
    title: string;
    copyFinal: string;
    copyTemplate: string;
    intro: string;
    placeholder: (name: string) => string;
    previewLabel: string;
  };
  zoom: {
    dialogAria: string;
    closeAria: string;
    zoomOutAria: string;
    zoomInAria: string;
    resetAria: string;
    prevAria: string;
    nextAria: string;
  };
  app: {
    initErrorTitle: string;
    loadingVault: string;
    addPromptAria: string;
    mainNavAria: string;
    logoAlt: string;
    savedToast: string;
    copiedToast: string;
    copyErrorToast: string;
    favAddedToast: string;
    favRemovedToast: string;
    duplicatedToast: string;
    sharedCopyToast: string;
    shareErrorToast: string;
    deletedToast: string;
  };
  projects: {
    title: string;
    searchPlaceholder: string;
    searchAria: string;
    activeTab: string;
    archiveTab: string;
    countLabel: (n: number) => string;
    sortSheetTitle: string;
    sortOptions: {
      newest: string;
      oldest: string;
      az: string;
    };
    pinnedBadge: string;
    archivedBadge: string;
    promptsStat: (n: number) => string;
    attachmentsStat: (n: number) => string;
    emptyTitle: string;
    emptyDesc: string;
    emptyArchiveTitle: string;
    emptyArchiveDesc: string;
    emptySearchTitle: string;
    createFirstBtn: string;
    newProjectBtn: string;
    formCreateTitle: string;
    formEditTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    nameRequired: string;
    descLabel: string;
    descPlaceholder: string;
    coverLabel: string;
    chooseCover: string;
    takeCover: string;
    removeCover: string;
    iconLabel: string;
    colorLabel: string;
    typeLabel: string;
    newTypeBtn: string;
    newTypePlaceholder: string;
    saveChanges: string;
    createProject: string;
    createdToast: string;
    updatedToast: string;
    duplicatedToast: string;
    deletedToast: string;
    pinnedToast: string;
    unpinnedToast: string;
    archivedToast: string;
    unarchivedToast: string;
    exportedToast: string;
    sharedToast: string;
    menuTitle: string;
    pinAction: string;
    unpinAction: string;
    archiveAction: string;
    unarchiveAction: string;
    exportJsonAction: string;
    deleteTitle: string;
    deleteDesc: (name: string) => string;
    deleteConfirm: string;
    detailCreated: string;
    detailUpdated: string;
    foldersTitle: string;
    manageFoldersBtn: string;
    allPromptsTab: string;
    unfiledTab: string;
    addExistingPromptBtn: string;
    createNewPromptBtn: string;
    emptyProjectTitle: string;
    emptyProjectDesc: string;
    emptyFolderDesc: string;
    unlinkPromptAria: string;
    unlinkPromptToast: string;
    moveToFolderLabel: string;
    promptAddedToast: (n: number) => string;
    addExistingTitle: string;
    addExistingSearch: string;
    addExistingTargetFolder: string;
    addExistingEmpty: string;
    alreadyLinked: string;
    addSelectedBtn: (n: number) => string;
    foldersSheetTitle: string;
    newFolderPlaceholder: string;
    applyFilmStagesBtn: string;
    renameFolderPlaceholder: string;
    deleteFolderTitle: string;
    deleteFolderDesc: (name: string) => string;
    folderCreatedToast: string;
    folderRenamedToast: string;
    folderDeletedToast: string;
    filmStagesAppliedToast: string;
    attachmentsTitle: string;
    addImageBtn: string;
    addFileBtn: string;
    noAttachments: string;
    downloadFileAria: string;
    deleteAttachmentTitle: string;
    deleteAttachmentDesc: string;
    attachmentAddedToast: string;
    attachmentDeletedToast: string;
  };
  account: {
    sectionTitle: string;
    signInTitle: string;
    signInDesc: string;
    signInGoogleBtn: string;
    signingIn: string;
    signOutBtn: string;
    signedInToast: string;
    signedOutToast: string;
    signInErrorToast: string;
    myVisitsLabel: (n: number) => string;
    ownerBadge: string;
    openAnalyticsBtn: string;
    headerSignInAria: string;
    headerAccountAria: string;
  };
  analytics: {
    sheetTitle: string;
    sheetSubtitle: string;
    ownerOnlyNotice: string;
    loadError: string;
    totalUsers: string;
    activeToday: string;
    active7Days: string;
    totalVisits: string;
    last7DaysTitle: string;
    todaySessions: (n: number) => string;
    languagesTitle: string;
    devicesTitle: string;
    mobileLabel: string;
    desktopLabel: string;
    recentUsersTitle: string;
    noUsersYet: string;
    visitsBadge: (n: number) => string;
    vaultStats: (prompts: number, projects: number) => string;
  };
}

const DEFAULT_SECTION_EN_NAMES: Record<string, {ar: string; en: string}> = {
  'sec-images': {ar: 'صور', en: 'Images'},
  'sec-video': {ar: 'فيديو', en: 'Video'},
  'sec-apps': {ar: 'تطبيقات وأكواد', en: 'Apps & Code'},
  'sec-writing': {ar: 'كتابة ومحتوى', en: 'Writing & Content'},
  'sec-audio': {ar: 'صوت وموسيقى', en: 'Audio & Music'},
  'sec-systems': {ar: 'أنظمة وبرومتات متقدمة', en: 'Advanced Systems'},
  'sec-other': {ar: 'أخرى', en: 'Other'},
  'sub-img-portrait': {ar: 'بورتريه', en: 'Portrait'},
  'sub-img-products': {ar: 'منتجات', en: 'Products'},
  'sub-img-logo': {ar: 'تصميم لوجو', en: 'Logo Design'},
  'sub-img-wallpapers': {ar: 'خلفيات', en: 'Wallpapers'},
  'sub-vid-cinema': {ar: 'سينمائي', en: 'Cinematic'},
  'sub-vid-ads': {ar: 'إعلانات', en: 'Commercials'},
  'sub-vid-edu': {ar: 'تعليمي', en: 'Educational'},
  'sub-vid-social': {ar: 'سوشيال ميديا', en: 'Social Media'},
  'sub-app-ui': {ar: 'واجهات', en: 'UI Design'},
  'sub-app-bots': {ar: 'بوتات', en: 'Bots'},
  'sub-app-scripts': {ar: 'سكربتات', en: 'Scripts'},
};

export function getSectionDisplayName(section: Section | undefined, lang: LanguageMode): string {
  if (!section) return lang === 'en' ? 'Other' : 'أخرى';
  if (lang === 'en') {
    const mapped = DEFAULT_SECTION_EN_NAMES[section.id];
    if (mapped && section.name === mapped.ar) {
      return mapped.en;
    }
  }
  return section.name;
}

export const TRANSLATIONS: Record<LanguageMode, Translations> = {
  ar: {
    appName: 'خزنة البرومتات',
    tabs: {
      home: 'الرئيسية',
      projects: 'المشاريع',
      sections: 'الأقسام',
      favorites: 'المفضلة',
      settings: 'الإعدادات',
    },
    common: {
      close: 'إغلاق',
      cancel: 'إلغاء',
      confirm: 'تأكيد',
      save: 'حفظ',
      saving: 'جارٍ الحفظ...',
      delete: 'حذف',
      edit: 'تعديل',
      add: 'إضافة',
      copy: 'نسخ',
      copied: 'تم النسخ',
      duplicate: 'تكرار',
      share: 'مشاركة',
      back: 'رجوع',
      all: 'الكل',
      other: 'أخرى',
      processing: 'جارٍ التنفيذ...',
      loading: 'جارٍ التحميل...',
      retry: 'إعادة المحاولة',
      understood: 'فهمت',
      searchClear: 'مسح البحث',
      chars: 'حرف',
      promptsCount: (n) => `${n} برومت`,
    },
    theme: {
      toggleLabel: 'تبديل المظهر الفاتح والداكن',
      toLight: 'التبديل إلى الوضع الفاتح',
      toDark: 'التبديل إلى الوضع الداكن',
      sectionTitle: 'المظهر (الثيم)',
      system: 'النظام',
      dark: 'داكن',
      light: 'فاتح',
      updatedToast: 'تم تحديث المظهر',
    },
    language: {
      toggleLabel: 'تبديل اللغة إلى الإنجليزية',
      sectionTitle: 'اللغة',
      arabic: 'العربية',
      english: 'English',
      updatedToast: 'تم تغيير اللغة إلى العربية',
    },
    offline: {
      banner: 'وضع عدم الاتصال — جميع برومتاتك وصورك محفوظة وتعمل محلياً',
    },
    pwa: {
      installBtn: 'تثبيت التطبيق على الجهاز (PWA)',
      installCompact: 'تثبيت',
      installDesktopBtn: 'تثبيت كتطبيق على الكمبيوتر',
      installIOS: 'تثبيت التطبيق على iPhone / iPad',
      installIOSCompact: 'تثبيت iOS',
      iosGuideTitle: 'تثبيت خزنة البرومتات على iPhone / iPad',
      iosGuideIntro: 'اتبع الخطوتين التاليتين في متصفح Safari:',
      iosStep1: 'اضغط على زر المشاركة (Share) في شريط Safari السفلي.',
      iosStep2: 'مرّر للأسفل واختر إضافة إلى الشاشة الرئيسية (Add to Home Screen).',
      fallbackHint:
        'لتثبيت التطبيق على أندرويد أو الكمبيوتر: افتح قائمة المتصفح (⋮) واختر تثبيت التطبيق / Install App ليعمل كتطبيق مستقل بدون إنترنت.',
      macosHint:
        'على macOS: في Safari اختر من القائمة العلوية «ملف ← إضافة إلى Dock»، أو في Chrome اضغط أيقونة التثبيت في شريط العنوان.',
      desktopHint:
        'على الكمبيوتر: اضغط أيقونة التثبيت في شريط العنوان بمتصفح Chrome أو Edge لتشغيل التطبيق في نافذة مستقلة مع اختصارات سطح المكتب.',
      androidHint:
        'على Android: افتح قائمة المتصفح (⋮) واختر «تثبيت التطبيق» أو «الإضافة إلى الشاشة الرئيسية» ليعمل كتطبيق أصلي بدون إنترنت.',
      installedStatus: (osName) => `التطبيق مُثبّت ويعمل كتطبيق مستقل على ${osName}`,
      installedToast: 'تم تثبيت التطبيق على جهازك',
      deviceLabel: 'نظام التشغيل الحالي',
      shortcutsTitle: 'اختصارات لوحة المفاتيح (الكمبيوتر)',
      shortcutSearch: 'بحث سريع',
      shortcutNew: 'إضافة جديد',
      shortcutSave: 'حفظ النموذج',
      shortcutTabs: 'التبديل بين التبويبات',
    },
    promptTypes: {
      image: {label: 'صور', shortLabel: 'صور'},
      video: {label: 'فيديو', shortLabel: 'فيديو'},
      app: {label: 'تطبيقات وأكواد', shortLabel: 'تطبيقات'},
      text: {label: 'كتابة ومحتوى', shortLabel: 'نصوص'},
      audio: {label: 'صوت وموسيقى', shortLabel: 'صوت'},
    },
    sortOptions: {
      newest: 'الأحدث أولاً',
      oldest: 'الأقدم أولاً',
      most_used: 'الأكثر استخداماً',
      az: 'أبجدياً (أ - ي)',
    },
    home: {
      searchPlaceholder: 'ابحث في العناوين، النصوص، الوسوم، النماذج...',
      searchAria: 'البحث في البرومتات',
      allSections: 'كل الأقسام',
      sortAria: 'تغيير ترتيب البرومتات',
      sortSheetTitle: 'ترتيب البرومتات',
      viewListAria: 'عرض كقائمة',
      viewGridAria: 'عرض كشبكة',
      selectedCount: (n) => `تم تحديد ${n} برومت`,
      selectAll: 'تحديد الكل',
      moveToSection: 'نقل لقسم',
      addTag: 'إضافة وسم',
      favorite: 'تفضيل',
      emptyFilteredTitle: 'لا توجد نتائج مطابقة',
      emptyVaultTitle: 'خزنتك فارغة حالياً',
      emptyFilteredDesc: 'جرّب تغيير كلمات البحث أو إزالة الفلتر لعرض باقي البرومتات.',
      emptyVaultDesc: 'ابدأ بإضافة أول برومت للصور أو الفيديو أو التطبيقات ليصبح جاهزاً للنسخ في أي وقت.',
      resetFilters: 'إعادة ضبط الفلاتر',
      addPrompt: 'إضافة برومت',
      loadingMore: 'جارٍ تحميل المزيد...',
      moveSheetTitle: (n) => `نقل ${n} برومت إلى قسم`,
      mainSection: 'القسم الرئيسي',
      subSection: 'القسم الفرعي',
      noSubSection: 'بدون قسم فرعي',
      moveNow: 'نقل الآن',
      tagSheetTitle: (n) => `إضافة وسم إلى ${n} برومت`,
      tagInputPlaceholder: 'اكتب اسم الوسم...',
      bulkDeleteTitle: 'حذف البرومتات المحددة',
      bulkDeleteDesc: (n) => `سيتم حذف ${n} برومت مع صورها المرفقة بشكل نهائي.`,
      bulkDeleteBtn: 'حذف المحدد',
      movedToast: (n) => `تم نقل ${n} برومت`,
      tagAddedToast: 'تمت إضافة الوسم للعناصر المحددة',
      favoritedToast: 'تمت الإضافة إلى المفضلة',
      deletedCountToast: (n) => `تم حذف ${n} برومت`,
    },
    favorites: {
      searchPlaceholder: 'ابحث داخل المفضلة...',
      searchAria: 'البحث في المفضلة',
      countLabel: (n) => `${n} في المفضلة`,
      sortTitle: 'ترتيب المفضلة',
      emptySearchTitle: 'لا توجد نتائج في المفضلة',
      emptyTitle: 'لا توجد برومتات مفضلة بعد',
      emptyDesc: 'اضغط على أيقونة النجمة في أي برومت للوصول إليه بسرعة من هنا.',
      browsePrompts: 'تصفح البرومتات',
      unfavorite: 'إزالة من المفضلة',
      unfavoritedToast: 'تمت الإزالة من المفضلة',
      bulkDeleteTitle: 'حذف من المفضلة',
      bulkDeleteDesc: (n) => `هل تريد حذف ${n} برومت نهائياً من الخزنة؟`,
      selectedCount: (n) => `تم تحديد ${n}`,
    },
    sections: {
      title: 'إدارة الأقسام',
      subtitle: 'اسحب لإعادة الترتيب أو افتح أي قسم لتصفية البرومتات',
      newSection: 'قسم جديد',
      subCountLine: (prompts, subs) => `${prompts} برومت · ${subs} فرعي`,
      addSub: 'قسم فرعي',
      merge: 'دمج',
      moveUp: 'تحريك للأعلى',
      moveDown: 'تحريك للأسفل',
      noSubsYet: 'لا توجد أقسام فرعية بعد.',
      editSubTitle: 'تعديل القسم الفرعي',
      editParentTitle: 'تعديل القسم الرئيسي',
      newSubTitle: 'إضافة قسم فرعي',
      newParentTitle: 'إضافة قسم جديد',
      sectionName: 'اسم القسم',
      sectionNamePlaceholder: 'مثال: تصميم معماري',
      sectionIcon: 'أيقونة القسم',
      sectionColor: 'لون القسم',
      saveChanges: 'حفظ التغييرات',
      createSection: 'إنشاء القسم',
      mergeTitle: (name) => `دمج قسم "${name}"`,
      mergeSubtitle: 'سيتم نقل جميع البرومتات والأقسام الفرعية إلى القسم المختار',
      mergeTargetLabel: 'الدمج داخل القسم:',
      mergeNow: 'دمج القسمين الآن',
      deleteSubTitle: 'حذف القسم الفرعي',
      deleteParentTitle: 'حذف القسم الرئيسي',
      deleteSubDesc: (name) =>
        `سيتم حذف القسم الفرعي "${name}" وستبقى البرومتات داخل القسم الرئيسي.`,
      deleteParentDesc: (name) =>
        `سيتم حذف قسم "${name}" ونقل جميع البرومتات الموجودة بداخله إلى قسم "⭐ أخرى".`,
      deleteBtn: 'حذف القسم',
      updatedToast: 'تم تحديث القسم',
      createdToast: 'تم إضافة القسم',
      reorderedToast: 'تم إعادة ترتيب الأقسام',
      deletedParentToast: 'تم حذف القسم ونقل برومتاته إلى قسم أخرى',
      deletedSubToast: 'تم حذف القسم الفرعي',
      mergedToast: 'تم دمج القسمين بنجاح',
      nameRequiredError: 'يرجى كتابة اسم القسم',
    },
    settings: {
      defaultViewTitle: 'العرض الافتراضي في الرئيسية',
      listView: 'قائمة مدمجة',
      gridView: 'شبكة ثنائية',
      viewUpdatedToast: 'تم تحديث العرض الافتراضي',
      pwaTitle: 'تثبيت التطبيق والعمل بدون إنترنت',
      backupTitle: 'النسخ الاحتياطي والاستعادة (JSON)',
      backupDesc:
        'صدّر نسخة كاملة تشمل الأقسام والبرومتات والصور، أو استورد ملفاً سابقاً مع تخطي البرومتات المطابقة تلقائياً.',
      exportBtn: 'تصدير نسخة',
      exporting: 'جارٍ التصدير...',
      importBtn: 'استيراد نسخة',
      importing: 'جارٍ الاستيراد...',
      exportedToast: 'تم تصدير النسخة الاحتياطية بنجاح',
      importedToast: (imported, skipped) =>
        `تم استيراد ${imported} برومت جديد (تخطي ${skipped} مكرر)`,
      storageTitle: 'استهلاك التخزين المحلي',
      promptLabel: 'برومت',
      imageLabel: 'صورة',
      mediaSizeLabel: 'حجم الصور',
      usedLabel: 'المستخدم',
      quotaLabel: 'المتاح',
      calculating: 'جارٍ حساب المساحة...',
      dangerTitle: 'منطقة الخطر',
      dangerDesc: 'مسح جميع البرومتات والصور والأقسام المخصصة من الجهاز نهائياً.',
      clearAllBtn: 'مسح جميع البيانات',
      clearStep1Title: 'مسح جميع البيانات (خطوة ١ من ٢)',
      clearStep1Desc:
        'سيؤدي هذا إلى حذف كل البرومتات والصور المحفوظة. يُنصح بتصدير نسخة احتياطية أولاً. هل تريد المتابعة؟',
      clearStep1Btn: 'متابعة للمرحلة الأخيرة',
      clearStep2Title: 'تأكيد المسح النهائي (خطوة ٢ من ٢)',
      clearStep2Desc: 'تأكيد أخير: لا يمكن استرجاع البرومتات والصور بعد الحذف. هل أنت متأكد تماماً؟',
      clearStep2Btn: 'تأكيد المسح النهائي',
      clearedToast: 'تم مسح جميع البيانات وإعادة ضبط الخزنة',
      aboutTitle: 'عن التطبيق',
      aboutDesc:
        'خزنة شخصية سريعة لحفظ وتنظيم وإعادة استخدام برومتات الذكاء الاصطناعي على جهازك بالكامل بدون خوادم أو إنترنت.',
      authorCredit: 'م. حسام الشاذلي - عالم الذكاء الاصطناعي',
    },
    detail: {
      addFavAria: 'إضافة إلى المفضلة',
      removeFavAria: 'إزالة من المفضلة',
      copyPromptBtn: 'نسخ البرومت',
      fillAndCopyBtn: 'تعبئة المتغيرات ونسخ البرومت',
      usedTimes: (n) => `استُخدم ${n} مرة`,
      promptTextLabel: 'نص البرومت',
      smartVarsNotice: (count, vars) =>
        `يحتوي على ${count} متغير ذكي (${vars}) — يُطلب ملؤها عند النسخ.`,
      notesLabel: 'ملاحظات الاستخدام',
      tagsLabel: 'الوسوم',
      createdLabel: 'تاريخ الإنشاء',
      updatedLabel: 'آخر تحديث',
      zoomHint: 'تكبير',
      deleteTitle: 'حذف البرومت',
      deleteDesc: (title) =>
        `هل تريد حذف "${title}" نهائياً مع جميع الصور المرفقة؟ لا يمكن التراجع عن هذه الخطوة.`,
      deleteConfirm: 'حذف نهائياً',
    },
    form: {
      editTitle: 'تعديل البرومت',
      newTitle: 'برومت جديد',
      autoDraftSubtitle: 'يُحفظ تلقائياً كمسودة أثناء الكتابة',
      saveEdits: 'حفظ التعديلات',
      savePrompt: 'حفظ البرومت',
      draftRestored: 'تم استعادة المسودة غير المحفوظة تلقائياً',
      discardDraft: 'مسح المسودة',
      titleRequired: 'يرجى إدخال عنوان واضح للبرومت قبل الحفظ.',
      textRequired: 'يرجى كتابة نص البرومت قبل الحفظ.',
      titleLabel: 'عنوان البرومت',
      titlePlaceholder: 'مثال: بورتريه سينمائي بإضاءة دافئة',
      typeLabel: 'نوع البرومت',
      mainSectionLabel: 'القسم الرئيسي',
      newSectionBtn: 'قسم جديد',
      newSectionPlaceholder: 'اسم القسم الجديد...',
      subSectionLabel: 'القسم الفرعي (اختياري)',
      newSubBtn: 'فرعي جديد',
      newSubPlaceholder: 'اسم القسم الفرعي الجديد...',
      noSubOption: 'بدون قسم فرعي',
      modelLabel: 'النموذج / الأداة',
      modelPlaceholder: 'مثال: Midjourney, Veo, Claude...',
      promptTextLabel: 'نص البرومت',
      promptTextPlaceholder:
        'اكتب البرومت هنا بالعربية أو الإنجليزية... يمكنك استخدام {الموضوع} لإنشاء متغيرات ذكية',
      duplicateWarning: (title) => `تنبيه تكرار: يوجد برومت مطابق لهذا النص بعنوان «${title}».`,
      tagsLabel: 'الوسوم (اضغط Enter للإضافة)',
      tagsPlaceholder: 'أضف وسماً واضغط Enter...',
      addTagAria: 'إضافة وسم',
      notesLabel: 'ملاحظات (اختياري)',
      notesPlaceholder: 'نصائح التشغيل أو الإعدادات المقترحة...',
      imagesLabel: (n) => `الصور المرجعية (${n})`,
      imagesHint: 'تُضغط تلقائياً حتى 1200px',
      fromGallery: 'من المعرض',
      chooseFilesDesktop: 'اختيار صور من الجهاز',
      dropOrPasteHint: 'يمكنك أيضاً سحب الصور وإفلاتها هنا أو لصقها مباشرة',
      compressing: 'جارٍ الضغط...',
      takePhoto: 'التقاط بالكاميرا',
      movePrevAria: 'تقديم الصورة',
      moveNextAria: 'تأخير الصورة',
      deleteImgAria: (idx) => `حذف الصورة ${idx}`,
    },
    variables: {
      title: 'تعبئة متغيرات البرومت',
      copyFinal: 'نسخ النص النهائي',
      copyTemplate: 'نسخ القالب كما هو',
      intro: 'أدخل القيم المطلوبة ليتم استبدالها تلقائياً قبل النسخ:',
      placeholder: (name) => `أدخل قيمة ${name}...`,
      previewLabel: 'معاينة النص النهائي:',
    },
    zoom: {
      dialogAria: 'عرض الصورة بالحجم الكامل',
      closeAria: 'إغلاق عرض الصورة',
      zoomOutAria: 'تصغير',
      zoomInAria: 'تكبير',
      resetAria: 'إعادة ضبط التكبير',
      prevAria: 'الصورة السابقة',
      nextAria: 'الصورة التالية',
    },
    app: {
      initErrorTitle: 'تعذّر تشغيل التخزين المحلي',
      loadingVault: 'جارٍ تجهيز خزنة البرومتات...',
      addPromptAria: 'إضافة برومت جديد',
      mainNavAria: 'التنقل الرئيسي',
      logoAlt: 'شعار خزنة البرومتات',
      savedToast: 'تم الحفظ',
      copiedToast: 'تم النسخ',
      copyErrorToast: 'تعذّر النسخ للحافظة. انسخ النص يدوياً من التفاصيل.',
      favAddedToast: 'تمت الإضافة للمفضلة',
      favRemovedToast: 'تمت الإزالة من المفضلة',
      duplicatedToast: 'تم تكرار البرومت',
      sharedCopyToast: 'تم نسخ البرومت للمشاركة',
      shareErrorToast: 'تعذّرت مشاركة البرومت على هذا المتصفح',
      deletedToast: 'تم الحذف',
    },
    projects: {
      title: 'المشاريع',
      searchPlaceholder: 'ابحث في المشاريع بالاسم أو الوصف أو النوع...',
      searchAria: 'البحث في المشاريع',
      activeTab: 'النشطة',
      archiveTab: 'الأرشيف',
      countLabel: (n) => `${n} مشروع`,
      sortSheetTitle: 'ترتيب المشاريع',
      sortOptions: {
        newest: 'الأحدث أولاً',
        oldest: 'الأقدم أولاً',
        az: 'حسب الاسم (أ - ي)',
      },
      pinnedBadge: 'مثبّت',
      archivedBadge: 'مؤرشف',
      promptsStat: (n) => `${n} برومت`,
      attachmentsStat: (n) => `${n} مرفق`,
      emptyTitle: 'ابدأ أول مشروع لك',
      emptyDesc: 'اجمع برومتاتك والصور والملفات المرجعية لكل عمل إبداعي في مشروع واحد منظم.',
      emptyArchiveTitle: 'الأرشيف فارغ',
      emptyArchiveDesc: 'المشاريع التي تنقلها إلى الأرشيف ستظهر هنا لتبقى محفوظة دون ازدحام.',
      emptySearchTitle: 'لا توجد مشاريع مطابقة',
      createFirstBtn: 'إنشاء أول مشروع',
      newProjectBtn: 'مشروع جديد',
      formCreateTitle: 'إنشاء مشروع جديد',
      formEditTitle: 'تعديل بيانات المشروع',
      nameLabel: 'اسم المشروع',
      namePlaceholder: 'مثال: حملة إطلاق العطر الملكي',
      nameRequired: 'يرجى كتابة اسم المشروع قبل الحفظ.',
      descLabel: 'وصف المشروع (اختياري)',
      descPlaceholder: 'اكتب نبذة مختصرة عن فكرة المشروع وأهدافه...',
      coverLabel: 'صورة غلاف اختيارية',
      chooseCover: 'اختيار غلاف',
      takeCover: 'التقاط صورة',
      removeCover: 'إزالة الغلاف',
      iconLabel: 'أيقونة المشروع',
      colorLabel: 'لون المشروع',
      typeLabel: 'نوع المشروع',
      newTypeBtn: 'نوع جديد',
      newTypePlaceholder: 'اكتب اسم النوع الجديد...',
      saveChanges: 'حفظ التعديلات',
      createProject: 'إنشاء المشروع',
      createdToast: 'تم إنشاء المشروع بنجاح',
      updatedToast: 'تم تحديث بيانات المشروع',
      duplicatedToast: 'تم تكرار المشروع',
      deletedToast: 'تم حذف المشروع (بقيت البرومتات في المكتبة)',
      pinnedToast: 'تم تثبيت المشروع في الأعلى',
      unpinnedToast: 'تم إلغاء تثبيت المشروع',
      archivedToast: 'تم نقل المشروع إلى الأرشيف',
      unarchivedToast: 'تمت استعادة المشروع من الأرشيف',
      exportedToast: 'تم تصدير ملف المشروع بنجاح',
      sharedToast: 'تم نسخ ملخص المشروع للمشاركة',
      menuTitle: 'خيارات المشروع',
      pinAction: 'تثبيت في الأعلى',
      unpinAction: 'إلغاء التثبيت',
      archiveAction: 'نقل إلى الأرشيف',
      unarchiveAction: 'استعادة من الأرشيف',
      exportJsonAction: 'تصدير كملف JSON مستقل',
      deleteTitle: 'حذف المشروع',
      deleteDesc: (name) =>
        `سيتم حذف مشروع "${name}" ومجلداته ومرفقاته فقط. لن يتم حذف البرومتات المرتبطة به من مكتبتك الأساسية.`,
      deleteConfirm: 'حذف المشروع',
      detailCreated: 'تاريخ الإنشاء',
      detailUpdated: 'آخر تعديل',
      foldersTitle: 'مراحل ومجلدات المشروع',
      manageFoldersBtn: 'إدارة المجلدات',
      allPromptsTab: 'الكل',
      unfiledTab: 'بدون مجلد',
      addExistingPromptBtn: 'إضافة من المكتبة',
      createNewPromptBtn: 'برومت جديد',
      emptyProjectTitle: 'المشروع فارغ حالياً',
      emptyProjectDesc: 'أضف برومتات موجودة من مكتبتك أو أنشئ برومتاً جديداً داخل هذا المشروع.',
      emptyFolderDesc: 'لا توجد برومتات داخل هذا المجلد بعد.',
      unlinkPromptAria: 'إزالة البرومت من المشروع',
      unlinkPromptToast: 'تمت إزالة البرومت من المشروع (ما زال محفوظاً في المكتبة)',
      moveToFolderLabel: 'نقل إلى مجلد',
      promptAddedToast: (n) => `تم ربط ${n} برومت بالمشروع`,
      addExistingTitle: 'إضافة برومتات من المكتبة',
      addExistingSearch: 'ابحث في برومتات المكتبة...',
      addExistingTargetFolder: 'الإضافة داخل المجلد:',
      addExistingEmpty: 'لا توجد برومتات مطابقة في مكتبتك.',
      alreadyLinked: 'مرتبط',
      addSelectedBtn: (n) => `إضافة المحدد (${n})`,
      foldersSheetTitle: 'تنظيم مجلدات ومراحل المشروع',
      newFolderPlaceholder: 'اسم مجلد أو مرحلة جديدة (مثال: المشاهد)...',
      applyFilmStagesBtn: 'إضافة مراحل إنتاج فيلم جاهزة',
      renameFolderPlaceholder: 'الاسم الجديد...',
      deleteFolderTitle: 'حذف المجلد',
      deleteFolderDesc: (name) =>
        `سيتم حذف مجلد "${name}" فقط، وستبقى البرومتات المرتبطة داخل المشروع بدون مجلد.`,
      folderCreatedToast: 'تم إنشاء المجلد',
      folderRenamedToast: 'تم تعديل اسم المجلد',
      folderDeletedToast: 'تم حذف المجلد',
      filmStagesAppliedToast: 'تمت إضافة مراحل إنتاج الفيلم',
      attachmentsTitle: 'الملفات والصور المرجعية',
      addImageBtn: 'صورة مرجعية',
      addFileBtn: 'إرفاق ملف',
      noAttachments: 'لا توجد صور أو ملفات مرفقة بعد.',
      downloadFileAria: 'تنزيل الملف',
      deleteAttachmentTitle: 'حذف المرفق',
      deleteAttachmentDesc: 'هل تريد حذف هذا المرفق من المشروع نهائياً؟',
      attachmentAddedToast: 'تمت إضافة المرفق للمشروع',
      attachmentDeletedToast: 'تم حذف المرفق',
    },
    account: {
      sectionTitle: 'الحساب وتسجيل الاستخدام',
      signInTitle: 'تسجيل الدخول بحساب Google',
      signInDesc:
        'سجّل دخولك لحسابك لتأكيد استخدامك للتطبيق ومتابعة الإحصائيات، بينما تبقى جميع برومتاتك وصورك محفوظة محلياً على جهازك.',
      signInGoogleBtn: 'تسجيل الدخول عبر Google',
      signingIn: 'جارٍ تسجيل الدخول...',
      signOutBtn: 'تسجيل الخروج',
      signedInToast: 'تم تسجيل الدخول بنجاح',
      signedOutToast: 'تم تسجيل الخروج',
      signInErrorToast: 'تعذّر تسجيل الدخول. تأكد من اتصالك بالإنترنت وحاول مرة أخرى.',
      myVisitsLabel: (n) => `عدد زياراتك المسجلة: ${n}`,
      ownerBadge: 'مالك التطبيق',
      openAnalyticsBtn: 'لوحة إحصائيات المستخدمين',
      headerSignInAria: 'تسجيل الدخول بحساب Google',
      headerAccountAria: 'عرض إحصائيات المستخدمين',
    },
    analytics: {
      sheetTitle: 'إحصائيات مستخدمي التطبيق',
      sheetSubtitle: 'بيانات حية من قاعدة البيانات لعدد المستخدمين والزيارات',
      ownerOnlyNotice: 'هذه اللوحة مخصصة لمالك التطبيق فقط.',
      loadError: 'تعذّر تحميل الإحصائيات حالياً. تحقق من الاتصال بالإنترنت.',
      totalUsers: 'إجمالي المستخدمين',
      activeToday: 'نشط اليوم',
      active7Days: 'نشط آخر 7 أيام',
      totalVisits: 'إجمالي الزيارات',
      last7DaysTitle: 'زيارات آخر 7 أيام',
      todaySessions: (n) => `اليوم: ${n} زيارة`,
      languagesTitle: 'اللغة المفضلة',
      devicesTitle: 'الأجهزة',
      mobileLabel: 'هاتف / تطبيق',
      desktopLabel: 'كمبيوتر',
      recentUsersTitle: 'أحدث المستخدمين',
      noUsersYet: 'لا يوجد مستخدمون مسجلون بعد.',
      visitsBadge: (n) => `${n} زيارة`,
      vaultStats: (prompts, projects) => `${prompts} برومت · ${projects} مشروع`,
    },
  },
  en: {
    appName: 'Prompt Vault',
    tabs: {
      home: 'Home',
      projects: 'Projects',
      sections: 'Sections',
      favorites: 'Favorites',
      settings: 'Settings',
    },
    common: {
      close: 'Close',
      cancel: 'Cancel',
      confirm: 'Confirm',
      save: 'Save',
      saving: 'Saving...',
      delete: 'Delete',
      edit: 'Edit',
      add: 'Add',
      copy: 'Copy',
      copied: 'Copied',
      duplicate: 'Duplicate',
      share: 'Share',
      back: 'Back',
      all: 'All',
      other: 'Other',
      processing: 'Working...',
      loading: 'Loading...',
      retry: 'Try Again',
      understood: 'Got it',
      searchClear: 'Clear search',
      chars: 'chars',
      promptsCount: (n) => `${n} ${n === 1 ? 'prompt' : 'prompts'}`,
    },
    theme: {
      toggleLabel: 'Toggle light and dark theme',
      toLight: 'Switch to light mode',
      toDark: 'Switch to dark mode',
      sectionTitle: 'Appearance (Theme)',
      system: 'System',
      dark: 'Dark',
      light: 'Light',
      updatedToast: 'Theme updated',
    },
    language: {
      toggleLabel: 'Switch language to Arabic',
      sectionTitle: 'Language',
      arabic: 'العربية',
      english: 'English',
      updatedToast: 'Language switched to English',
    },
    offline: {
      banner: 'Offline Mode — All your prompts and images are saved locally',
    },
    pwa: {
      installBtn: 'Install App on Device (PWA)',
      installCompact: 'Install',
      installDesktopBtn: 'Install Desktop App',
      installIOS: 'Install App on iPhone / iPad',
      installIOSCompact: 'iOS App',
      iosGuideTitle: 'Install Prompt Vault on iPhone / iPad',
      iosGuideIntro: 'Follow these two steps in Safari:',
      iosStep1: 'Tap the Share button in the Safari toolbar.',
      iosStep2: 'Scroll down and tap Add to Home Screen.',
      fallbackHint:
        'To install on Android or desktop: open the browser menu (⋮) and choose Install App / Add to Home Screen to run offline.',
      macosHint:
        'On macOS: in Safari open File → Add to Dock, or in Chrome/Edge click the install icon in the address bar.',
      desktopHint:
        'On Desktop: click the install icon in the Chrome or Edge address bar to launch in a standalone window with OS shortcuts.',
      androidHint:
        'On Android: tap the browser menu (⋮) and select Install App or Add to Home Screen for a native offline experience.',
      installedStatus: (osName) => `Installed & running as a standalone app on ${osName}`,
      installedToast: 'App installed on your device',
      deviceLabel: 'Current Operating System',
      shortcutsTitle: 'Desktop Keyboard Shortcuts',
      shortcutSearch: 'Quick Search',
      shortcutNew: 'New Item',
      shortcutSave: 'Save Form',
      shortcutTabs: 'Switch Tabs',
    },
    promptTypes: {
      image: {label: 'Images', shortLabel: 'Images'},
      video: {label: 'Video', shortLabel: 'Video'},
      app: {label: 'Apps & Code', shortLabel: 'Apps'},
      text: {label: 'Writing & Content', shortLabel: 'Writing'},
      audio: {label: 'Audio & Music', shortLabel: 'Audio'},
    },
    sortOptions: {
      newest: 'Newest First',
      oldest: 'Oldest First',
      most_used: 'Most Used',
      az: 'Alphabetical (A-Z)',
    },
    home: {
      searchPlaceholder: 'Search titles, prompts, tags, models...',
      searchAria: 'Search prompts',
      allSections: 'All Sections',
      sortAria: 'Change prompt sorting',
      sortSheetTitle: 'Sort Prompts',
      viewListAria: 'List view',
      viewGridAria: 'Grid view',
      selectedCount: (n) => `${n} selected`,
      selectAll: 'Select All',
      moveToSection: 'Move',
      addTag: 'Add Tag',
      favorite: 'Favorite',
      emptyFilteredTitle: 'No matching prompts',
      emptyVaultTitle: 'Your vault is empty',
      emptyFilteredDesc: 'Try adjusting your search keywords or clearing active filters.',
      emptyVaultDesc:
        'Add your first AI prompt for images, video, or apps so it is always one tap away.',
      resetFilters: 'Reset Filters',
      addPrompt: 'Add Prompt',
      loadingMore: 'Loading more...',
      moveSheetTitle: (n) => `Move ${n} prompt(s) to section`,
      mainSection: 'Main Section',
      subSection: 'Subsection',
      noSubSection: 'No subsection',
      moveNow: 'Move Now',
      tagSheetTitle: (n) => `Add tag to ${n} prompt(s)`,
      tagInputPlaceholder: 'Enter tag name...',
      bulkDeleteTitle: 'Delete Selected Prompts',
      bulkDeleteDesc: (n) =>
        `This will permanently delete ${n} selected prompt(s) and their attached images.`,
      bulkDeleteBtn: 'Delete Selected',
      movedToast: (n) => `Moved ${n} prompt(s)`,
      tagAddedToast: 'Tag added to selected prompts',
      favoritedToast: 'Added to favorites',
      deletedCountToast: (n) => `Deleted ${n} prompt(s)`,
    },
    favorites: {
      searchPlaceholder: 'Search favorites...',
      searchAria: 'Search favorites',
      countLabel: (n) => `${n} favorites`,
      sortTitle: 'Sort Favorites',
      emptySearchTitle: 'No matching favorites',
      emptyTitle: 'No favorite prompts yet',
      emptyDesc: 'Tap the star icon on any prompt to pin it here for instant access.',
      browsePrompts: 'Browse Prompts',
      unfavorite: 'Unfavorite',
      unfavoritedToast: 'Removed from favorites',
      bulkDeleteTitle: 'Delete from Favorites',
      bulkDeleteDesc: (n) => `Permanently delete ${n} prompt(s) from your vault?`,
      selectedCount: (n) => `${n} selected`,
    },
    sections: {
      title: 'Manage Sections',
      subtitle: 'Drag to reorder or tap a section to filter prompts',
      newSection: 'New Section',
      subCountLine: (prompts, subs) => `${prompts} prompts · ${subs} sub`,
      addSub: 'Subsection',
      merge: 'Merge',
      moveUp: 'Move Up',
      moveDown: 'Move Down',
      noSubsYet: 'No subsections yet.',
      editSubTitle: 'Edit Subsection',
      editParentTitle: 'Edit Main Section',
      newSubTitle: 'Add Subsection',
      newParentTitle: 'Add New Section',
      sectionName: 'Section Name',
      sectionNamePlaceholder: 'e.g. Architecture',
      sectionIcon: 'Section Icon',
      sectionColor: 'Section Color',
      saveChanges: 'Save Changes',
      createSection: 'Create Section',
      mergeTitle: (name) => `Merge "${name}"`,
      mergeSubtitle: 'All prompts and subsections will move into the selected section',
      mergeTargetLabel: 'Merge into section:',
      mergeNow: 'Merge Sections',
      deleteSubTitle: 'Delete Subsection',
      deleteParentTitle: 'Delete Section',
      deleteSubDesc: (name) =>
        `Subsection "${name}" will be deleted while keeping its prompts in the parent section.`,
      deleteParentDesc: (name) =>
        `Section "${name}" will be deleted and all prompts inside it will move to "⭐ Other".`,
      deleteBtn: 'Delete Section',
      updatedToast: 'Section updated',
      createdToast: 'Section added',
      reorderedToast: 'Sections reordered',
      deletedParentToast: 'Section deleted; prompts moved to Other',
      deletedSubToast: 'Subsection deleted',
      mergedToast: 'Sections merged successfully',
      nameRequiredError: 'Please enter a section name',
    },
    settings: {
      defaultViewTitle: 'Default Home View',
      listView: 'Compact List',
      gridView: '2-Column Grid',
      viewUpdatedToast: 'Default view updated',
      pwaTitle: 'Install App & Offline Access',
      backupTitle: 'Backup & Restore (JSON)',
      backupDesc:
        'Export a full archive including sections, prompts, and images, or import a backup while automatically skipping duplicates.',
      exportBtn: 'Export Backup',
      exporting: 'Exporting...',
      importBtn: 'Import Backup',
      importing: 'Importing...',
      exportedToast: 'Backup exported successfully',
      importedToast: (imported, skipped) =>
        `Imported ${imported} new prompt(s) (${skipped} duplicate(s) skipped)`,
      storageTitle: 'Local Storage Usage',
      promptLabel: 'Prompts',
      imageLabel: 'Images',
      mediaSizeLabel: 'Media Size',
      usedLabel: 'Used',
      quotaLabel: 'Quota',
      calculating: 'Calculating storage...',
      dangerTitle: 'Danger Zone',
      dangerDesc: 'Permanently erase all saved prompts, images, and custom sections on this device.',
      clearAllBtn: 'Clear All Data',
      clearStep1Title: 'Clear All Data (Step 1 of 2)',
      clearStep1Desc:
        'This will delete all saved prompts and images. Exporting a backup first is recommended. Continue?',
      clearStep1Btn: 'Continue to Final Step',
      clearStep2Title: 'Final Confirmation (Step 2 of 2)',
      clearStep2Desc: 'Final warning: deleted prompts and images cannot be recovered. Are you sure?',
      clearStep2Btn: 'Confirm Permanent Erase',
      clearedToast: 'All data cleared and vault reset',
      aboutTitle: 'About',
      aboutDesc:
        'A fast, local-first personal vault to store, organize, and reuse AI prompts completely offline without servers.',
      authorCredit: 'Eng. Hossam El-Shazly - AI World',
    },
    detail: {
      addFavAria: 'Add to favorites',
      removeFavAria: 'Remove from favorites',
      copyPromptBtn: 'Copy Prompt',
      fillAndCopyBtn: 'Fill Variables & Copy',
      usedTimes: (n) => `Used ${n} ${n === 1 ? 'time' : 'times'}`,
      promptTextLabel: 'Prompt Text',
      smartVarsNotice: (count, vars) =>
        `Contains ${count} smart variable(s) (${vars}) — prompted on copy.`,
      notesLabel: 'Usage Notes',
      tagsLabel: 'Tags',
      createdLabel: 'Created',
      updatedLabel: 'Last Updated',
      zoomHint: 'Zoom',
      deleteTitle: 'Delete Prompt',
      deleteDesc: (title) =>
        `Permanently delete "${title}" and all attached images? This cannot be undone.`,
      deleteConfirm: 'Delete Permanently',
    },
    form: {
      editTitle: 'Edit Prompt',
      newTitle: 'New Prompt',
      autoDraftSubtitle: 'Auto-saved as a draft while typing',
      saveEdits: 'Save Changes',
      savePrompt: 'Save Prompt',
      draftRestored: 'Unsaved draft restored automatically',
      discardDraft: 'Discard Draft',
      titleRequired: 'Please enter a clear prompt title before saving.',
      textRequired: 'Please enter the prompt text before saving.',
      titleLabel: 'Prompt Title',
      titlePlaceholder: 'e.g. Cinematic warm golden portrait',
      typeLabel: 'Prompt Type',
      mainSectionLabel: 'Main Section',
      newSectionBtn: 'New Section',
      newSectionPlaceholder: 'New section name...',
      subSectionLabel: 'Subsection (optional)',
      newSubBtn: 'New Sub',
      newSubPlaceholder: 'New subsection name...',
      noSubOption: 'No subsection',
      modelLabel: 'Model / Tool',
      modelPlaceholder: 'e.g. Midjourney, Veo, Claude...',
      promptTextLabel: 'Prompt Text',
      promptTextPlaceholder:
        'Write your prompt in English or Arabic... Use {subject} to create smart variables',
      duplicateWarning: (title) =>
        `Duplicate notice: an existing prompt matches this text ("${title}").`,
      tagsLabel: 'Tags (press Enter to add)',
      tagsPlaceholder: 'Type a tag and press Enter...',
      addTagAria: 'Add tag',
      notesLabel: 'Notes (optional)',
      notesPlaceholder: 'Tips, aspect ratios, or recommended settings...',
      imagesLabel: (n) => `Reference Images (${n})`,
      imagesHint: 'Auto-resized to max 1200px',
      fromGallery: 'From Gallery',
      chooseFilesDesktop: 'Choose Images from Computer',
      dropOrPasteHint: 'You can also drag & drop images here or paste from clipboard',
      compressing: 'Compressing...',
      takePhoto: 'Take Photo',
      movePrevAria: 'Move image earlier',
      moveNextAria: 'Move image later',
      deleteImgAria: (idx) => `Delete image ${idx}`,
    },
    variables: {
      title: 'Fill Prompt Variables',
      copyFinal: 'Copy Final Prompt',
      copyTemplate: 'Copy Raw Template',
      intro: 'Enter values below to replace placeholders automatically before copying:',
      placeholder: (name) => `Enter ${name}...`,
      previewLabel: 'Final Prompt Preview:',
    },
    zoom: {
      dialogAria: 'Full-screen image viewer',
      closeAria: 'Close image viewer',
      zoomOutAria: 'Zoom out',
      zoomInAria: 'Zoom in',
      resetAria: 'Reset zoom',
      prevAria: 'Previous image',
      nextAria: 'Next image',
    },
    app: {
      initErrorTitle: 'Could not open local storage',
      loadingVault: 'Preparing Prompt Vault...',
      addPromptAria: 'Add new prompt',
      mainNavAria: 'Main navigation',
      logoAlt: 'Prompt Vault logo',
      savedToast: 'Saved',
      copiedToast: 'Copied',
      copyErrorToast: 'Could not copy to clipboard. Copy manually from details.',
      favAddedToast: 'Added to favorites',
      favRemovedToast: 'Removed from favorites',
      duplicatedToast: 'Prompt duplicated',
      sharedCopyToast: 'Copied prompt for sharing',
      shareErrorToast: 'Sharing is not supported on this browser',
      deletedToast: 'Deleted',
    },
    projects: {
      title: 'Projects',
      searchPlaceholder: 'Search projects by name, description, or type...',
      searchAria: 'Search projects',
      activeTab: 'Active',
      archiveTab: 'Archived',
      countLabel: (n) => `${n} ${n === 1 ? 'project' : 'projects'}`,
      sortSheetTitle: 'Sort Projects',
      sortOptions: {
        newest: 'Newest First',
        oldest: 'Oldest First',
        az: 'Name (A - Z)',
      },
      pinnedBadge: 'Pinned',
      archivedBadge: 'Archived',
      promptsStat: (n) => `${n} ${n === 1 ? 'prompt' : 'prompts'}`,
      attachmentsStat: (n) => `${n} ${n === 1 ? 'file' : 'files'}`,
      emptyTitle: 'Start your first project',
      emptyDesc: 'Group related prompts, cover art, and reference files together in one organized workspace.',
      emptyArchiveTitle: 'Archive is empty',
      emptyArchiveDesc: 'Archived projects appear here without cluttering your active workspace.',
      emptySearchTitle: 'No matching projects',
      createFirstBtn: 'Create First Project',
      newProjectBtn: 'New Project',
      formCreateTitle: 'Create New Project',
      formEditTitle: 'Edit Project',
      nameLabel: 'Project Name',
      namePlaceholder: 'e.g. Royal Oud Launch Campaign',
      nameRequired: 'Please enter a project name before saving.',
      descLabel: 'Description (optional)',
      descPlaceholder: 'Short summary of your project goal...',
      coverLabel: 'Optional Cover Image',
      chooseCover: 'Choose Cover',
      takeCover: 'Take Photo',
      removeCover: 'Remove Cover',
      iconLabel: 'Project Icon',
      colorLabel: 'Project Color',
      typeLabel: 'Project Type',
      newTypeBtn: 'New Type',
      newTypePlaceholder: 'Enter custom type name...',
      saveChanges: 'Save Changes',
      createProject: 'Create Project',
      createdToast: 'Project created successfully',
      updatedToast: 'Project updated',
      duplicatedToast: 'Project duplicated',
      deletedToast: 'Project deleted (prompts kept in library)',
      pinnedToast: 'Project pinned to top',
      unpinnedToast: 'Project unpinned',
      archivedToast: 'Project moved to archive',
      unarchivedToast: 'Project restored from archive',
      exportedToast: 'Project JSON exported successfully',
      sharedToast: 'Project summary copied for sharing',
      menuTitle: 'Project Options',
      pinAction: 'Pin to Top',
      unpinAction: 'Unpin',
      archiveAction: 'Move to Archive',
      unarchiveAction: 'Restore from Archive',
      exportJsonAction: 'Export Standalone JSON',
      deleteTitle: 'Delete Project',
      deleteDesc: (name) =>
        `This deletes "${name}", its folders, and attachments only. Prompts linked to it will remain safely in your library.`,
      deleteConfirm: 'Delete Project',
      detailCreated: 'Created',
      detailUpdated: 'Updated',
      foldersTitle: 'Folders & Stages',
      manageFoldersBtn: 'Manage Folders',
      allPromptsTab: 'All',
      unfiledTab: 'Unfiled',
      addExistingPromptBtn: 'Add from Library',
      createNewPromptBtn: 'New Prompt',
      emptyProjectTitle: 'This project has no prompts yet',
      emptyProjectDesc: 'Link existing prompts from your library or create a new prompt inside this project.',
      emptyFolderDesc: 'No prompts in this folder yet.',
      unlinkPromptAria: 'Remove prompt from project',
      unlinkPromptToast: 'Removed from project (kept in main library)',
      moveToFolderLabel: 'Move to folder',
      promptAddedToast: (n) => `Linked ${n} prompt(s) to project`,
      addExistingTitle: 'Add Prompts from Library',
      addExistingSearch: 'Search your prompt library...',
      addExistingTargetFolder: 'Add into folder:',
      addExistingEmpty: 'No matching prompts found in your library.',
      alreadyLinked: 'Linked',
      addSelectedBtn: (n) => `Add Selected (${n})`,
      foldersSheetTitle: 'Manage Project Folders & Stages',
      newFolderPlaceholder: 'New folder or stage (e.g. Scenes)...',
      applyFilmStagesBtn: 'Add Film Production Preset Stages',
      renameFolderPlaceholder: 'New name...',
      deleteFolderTitle: 'Delete Folder',
      deleteFolderDesc: (name) =>
        `Deletes folder "${name}" only. Prompts inside will stay in the project as unfiled.`,
      folderCreatedToast: 'Folder created',
      folderRenamedToast: 'Folder renamed',
      folderDeletedToast: 'Folder deleted',
      filmStagesAppliedToast: 'Film production stages added',
      attachmentsTitle: 'Files & References',
      addImageBtn: 'Reference Image',
      addFileBtn: 'Attach File',
      noAttachments: 'No reference images or files attached yet.',
      downloadFileAria: 'Download file',
      deleteAttachmentTitle: 'Delete Attachment',
      deleteAttachmentDesc: 'Permanently remove this attachment from the project?',
      attachmentAddedToast: 'Attachment added to project',
      attachmentDeletedToast: 'Attachment deleted',
    },
    account: {
      sectionTitle: 'Account & Usage Tracking',
      signInTitle: 'Sign in with Google',
      signInDesc:
        'Sign in to register your app usage while all your prompts and images remain privately stored offline on your device.',
      signInGoogleBtn: 'Continue with Google',
      signingIn: 'Signing in...',
      signOutBtn: 'Sign Out',
      signedInToast: 'Signed in successfully',
      signedOutToast: 'Signed out',
      signInErrorToast: 'Could not sign in. Please check your internet connection and try again.',
      myVisitsLabel: (n) => `Recorded visits: ${n}`,
      ownerBadge: 'App Owner',
      openAnalyticsBtn: 'User Analytics Dashboard',
      headerSignInAria: 'Sign in with Google',
      headerAccountAria: 'Open User Analytics',
    },
    analytics: {
      sheetTitle: 'App Usage Analytics',
      sheetSubtitle: 'Live database metrics for registered users and visits',
      ownerOnlyNotice: 'This analytics dashboard is restricted to the app owner.',
      loadError: 'Could not load analytics right now. Check your internet connection.',
      totalUsers: 'Total Users',
      activeToday: 'Active Today',
      active7Days: 'Active (7 Days)',
      totalVisits: 'Total Visits',
      last7DaysTitle: 'Visits (Last 7 Days)',
      todaySessions: (n) => `Today: ${n}`,
      languagesTitle: 'Languages',
      devicesTitle: 'Devices',
      mobileLabel: 'Mobile / PWA',
      desktopLabel: 'Desktop',
      recentUsersTitle: 'Recent Users',
      noUsersYet: 'No registered users yet.',
      visitsBadge: (n) => `${n} ${n === 1 ? 'visit' : 'visits'}`,
      vaultStats: (prompts, projects) => `${prompts} prompts · ${projects} projects`,
    },
  },
};
