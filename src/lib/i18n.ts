import { useApp } from '../store/app';

// ===== Bilingual string table (EN / AR) =====
export const STRINGS = {
  appName: { en: 'ReelGCC', ar: 'ريل' },
  tagline: { en: 'The Gulf, in Reels', ar: 'الخليج بالريلز' },
  // nav
  home: { en: 'Home', ar: 'الرئيسية' },
  explore: { en: 'Explore', ar: 'استكشف' },
  create: { en: 'Create', ar: 'إنشاء' },
  inbox: { en: 'Inbox', ar: 'الرسائل' },
  profile: { en: 'Profile', ar: 'الملف' },
  activity: { en: 'Activity', ar: 'النشاط' },
  // feed
  forYou: { en: 'For You', ar: 'لك' },
  following: { en: 'Following', ar: 'المتابَعون' },
  liked: { en: 'Liked', ar: 'أعجبني' },
  follow: { en: 'Follow', ar: 'متابعة' },
  unfollow: { en: 'Following', ar: 'تتابعه' },
  comments: { en: 'Comments', ar: 'التعليقات' },
  share: { en: 'Share', ar: 'مشاركة' },
  save: { en: 'Save', ar: 'حفظ' },
  saved: { en: 'Saved', ar: 'محفوظ' },
  addComment: { en: 'Add a comment…', ar: 'أضف تعليقاً…' },
  post: { en: 'Post', ar: 'نشر' },
  send: { en: 'Send', ar: 'إرسال' },
  // auth
  login: { en: 'Log in', ar: 'تسجيل الدخول' },
  signup: { en: 'Sign up', ar: 'إنشاء حساب' },
  logout: { en: 'Log out', ar: 'تسجيل الخروج' },
  username: { en: 'Username', ar: 'اسم المستخدم' },
  displayName: { en: 'Display name', ar: 'الاسم' },
  password: { en: 'Password', ar: 'كلمة المرور' },
  country: { en: 'Country', ar: 'الدولة' },
  continueDemo: { en: 'Continue as demo', ar: 'الدخول كزائر' },
  noAccount: { en: "Don't have an account?", ar: 'ليس لديك حساب؟' },
  haveAccount: { en: 'Already have an account?', ar: 'لديك حساب؟' },
  welcomeBack: { en: 'Welcome back', ar: 'مرحباً بعودتك' },
  joinNow: { en: 'Join the Gulf’s app', ar: 'انضم لتطبيق الخليج' },
  // profile
  followers: { en: 'Followers', ar: 'متابِعون' },
  followingCount: { en: 'Following', ar: 'يتابع' },
  reels: { en: 'Reels', ar: 'ريلز' },
  editProfile: { en: 'Edit profile', ar: 'تعديل الملف' },
  shareProfile: { en: 'Share profile', ar: 'مشاركة الملف' },
  message: { en: 'Message', ar: 'مراسلة' },
  save_: { en: 'Save', ar: 'حفظ' },
  cancel: { en: 'Cancel', ar: 'إلغاء' },
  // create
  newReel: { en: 'New Reel', ar: 'ريل جديد' },
  caption: { en: 'Caption', ar: 'الوصف' },
  writeCaption: { en: 'Write a caption…', ar: 'اكتب وصفاً…' },
  addHashtags: { en: 'Add hashtags', ar: 'أضف هاشتاقات' },
  selectSound: { en: 'Select sound', ar: 'اختر صوتاً' },
  uploadVideo: { en: 'Upload video', ar: 'رفع فيديو' },
  recordOrUpload: { en: 'Tap to upload a video, or post with a cover', ar: 'اضغط لرفع فيديو، أو انشر بغلاف' },
  publish: { en: 'Publish', ar: 'نشر' },
  publishing: { en: 'Publishing…', ar: 'جارٍ النشر…' },
  posted: { en: 'Posted! 🎉', ar: 'تم النشر! 🎉' },
  // explore
  trending: { en: 'Trending', ar: 'الرائج' },
  searchPlaceholder: { en: 'Search creators, sounds, #tags', ar: 'ابحث عن صنّاع، أصوات، #هاشتاق' },
  topResults: { en: 'Top', ar: 'الأفضل' },
  accounts: { en: 'Accounts', ar: 'الحسابات' },
  sounds: { en: 'Sounds', ar: 'الأصوات' },
  hashtags: { en: 'Hashtags', ar: 'الهاشتاقات' },
  noResults: { en: 'No results', ar: 'لا توجد نتائج' },
  // inbox
  messages: { en: 'Messages', ar: 'الرسائل' },
  typeMessage: { en: 'Message…', ar: 'رسالة…' },
  noMessages: { en: 'No messages yet', ar: 'لا توجد رسائل بعد' },
  // activity
  notifications: { en: 'Notifications', ar: 'الإشعارات' },
  noActivity: { en: 'No activity yet', ar: 'لا يوجد نشاط بعد' },
  newFollowers: { en: 'New followers', ar: 'متابعون جدد' },
  // misc
  views: { en: 'views', ar: 'مشاهدة' },
  seeAll: { en: 'See all', ar: 'عرض الكل' },
  usedBy: { en: 'reels', ar: 'ريل' },
  originalAudio: { en: 'Original audio', ar: 'صوت أصلي' },
  reset: { en: 'Reset demo data', ar: 'إعادة ضبط البيانات' },
  language: { en: 'العربية', ar: 'English' }, // shows the OTHER language as the toggle label
  settings: { en: 'Settings', ar: 'الإعدادات' },
} as const;

export type StringKey = keyof typeof STRINGS;

export function useT() {
  const lang = useApp((s) => s.lang);
  return (key: StringKey): string => STRINGS[key][lang] ?? STRINGS[key].en;
}

/** Non-hook variant for use outside components. */
export function t(key: StringKey, lang: 'en' | 'ar'): string {
  return STRINGS[key][lang] ?? STRINGS[key].en;
}

/** Pick the language-appropriate field off an object that has `x` and `xAr`.
 *  Intentionally loose on the object type so any domain model (User, Reel, …)
 *  can be passed without fighting the generic constraint. */
export function loc<T extends object>(
  obj: T,
  base: keyof T,
  arKey: keyof T,
  lang: 'en' | 'ar'
): string {
  const ar = (obj as Record<keyof T, unknown>)[arKey];
  if (lang === 'ar' && ar) return String(ar);
  return String((obj as Record<keyof T, unknown>)[base] ?? '');
}
