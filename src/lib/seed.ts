import type {
  User,
  Reel,
  Sound,
  Comment,
  Story,
  AppNotification,
  Conversation,
  Message,
  GccCountry,
} from './types';
import { avatarFor, photoFor, reelPhoto, sampleVideo } from './assets';
import { hashPassword } from './utils';

// Deterministic timestamps relative to a fixed anchor so seeding is stable.
const NOW = 1748784000000; // 2025-06-01 (matches app "today")
const min = 60_000;
const hour = 60 * min;
const day = 24 * hour;

// ===== Creators (GCC personalities across niches) =====
interface SeedUser {
  username: string;
  name: string;
  nameAr: string;
  country: GccCountry;
  bio: string;
  bioAr: string;
  verified?: boolean;
  style?: string;
}

const SEED_USERS: SeedUser[] = [
  {
    username: 'layla.q',
    name: 'Layla AlQahtani',
    nameAr: 'ليلى القحطاني',
    country: 'SA',
    bio: 'Riyadh fashion & abaya styling ✨ Founder @noorabaya',
    bioAr: 'أزياء وعبايات من الرياض ✨',
    verified: true,
    style: 'avataaars',
  },
  {
    username: 'khalid.eats',
    name: 'Khalid Foodie',
    nameAr: 'خالد الذواق',
    country: 'AE',
    bio: 'Dubai hidden food spots 🍽️ I eat so you dont have to guess',
    bioAr: 'أفضل المطاعم المخفية في دبي 🍽️',
    verified: true,
    style: 'avataaars',
  },
  {
    username: 'noura.designs',
    name: 'Noura',
    nameAr: 'نورة',
    country: 'KW',
    bio: 'Interior design • cozy majlis makeovers 🛋️ Kuwait',
    bioAr: 'تصميم داخلي ومجالس مريحة 🛋️',
    style: 'avataaars',
  },
  {
    username: 'mo.drift',
    name: 'Mohammed Drift',
    nameAr: 'محمد الهجولة',
    country: 'SA',
    bio: 'Cars 🏎️ desert drives • dont try this at home',
    bioAr: 'سيارات وتطعيس 🏎️',
    verified: true,
    style: 'avataaars',
  },
  {
    username: 'fatima.glow',
    name: 'Fatima Beauty',
    nameAr: 'فاطمة',
    country: 'QA',
    bio: 'Skincare & oud-infused self care 🌹 Doha',
    bioAr: 'العناية بالبشرة والعطور 🌹',
    verified: true,
    style: 'avataaars',
  },
  {
    username: 'desert.walks',
    name: 'Sultan',
    nameAr: 'سلطان',
    country: 'OM',
    bio: 'Oman landscapes 🏜️ wadis, peaks, the empty quarter',
    bioAr: 'طبيعة عُمان 🏜️',
    style: 'avataaars',
  },
  {
    username: 'huda.fit',
    name: 'Huda',
    nameAr: 'هدى',
    country: 'BH',
    bio: 'Home workouts 💪 no equipment, no excuses • Bahrain',
    bioAr: 'تمارين منزلية 💪',
    style: 'avataaars',
  },
  {
    username: 'yousef.tech',
    name: 'Yousef',
    nameAr: 'يوسف',
    country: 'AE',
    bio: 'Gadgets & AI in Arabic 🤖 honest reviews',
    bioAr: 'تقنية وذكاء اصطناعي بالعربي 🤖',
    verified: true,
    style: 'avataaars',
  },
  {
    username: 'reem.travels',
    name: 'Reem',
    nameAr: 'ريم',
    country: 'SA',
    bio: 'Solo travel from KSA ✈️ 34 countries & counting',
    bioAr: 'سفر حول العالم ✈️',
    style: 'avataaars',
  },
  {
    username: 'baba.cooks',
    name: 'Abu Salem Kitchen',
    nameAr: 'مطبخ أبو سالم',
    country: 'KW',
    bio: 'Traditional Khaleeji recipes 🍲 machboos, harees & more',
    bioAr: 'وصفات خليجية أصيلة 🍲',
    verified: true,
    style: 'avataaars',
  },
  {
    username: 'lina.art',
    name: 'Lina',
    nameAr: 'لينا',
    country: 'QA',
    bio: 'Arabic calligraphy & modern art 🖋️',
    bioAr: 'خط عربي وفن حديث 🖋️',
    style: 'avataaars',
  },
  {
    username: 'aziz.comedy',
    name: 'Aziz',
    nameAr: 'عزيز',
    country: 'SA',
    bio: 'Skits about Gulf family life 😂 new every week',
    bioAr: 'كوميديا عن حياتنا الخليجية 😂',
    verified: true,
    style: 'avataaars',
  },
];

// Reel content templates per niche
interface SeedReel {
  authorIdx: number;
  caption: string;
  captionAr: string;
  hashtags: string[];
  location?: string;
  likes: number;
  views: number;
  shares: number;
  ageHours: number;
}

const SEED_REELS: SeedReel[] = [
  {
    authorIdx: 0,
    caption: 'Styling one abaya 3 ways for Eid 🌙 which is your favorite?',
    captionAr: 'تنسيق العباية بثلاث طرق للعيد 🌙 أي وحدة تفضلون؟',
    hashtags: ['abaya', 'eidstyle', 'riyadhfashion', 'ksa'],
    location: 'Riyadh, SA',
    likes: 48230,
    views: 612000,
    shares: 3120,
    ageHours: 4,
  },
  {
    authorIdx: 1,
    caption: 'This shawarma spot in Deira has NO sign and a 40-min queue 🤯',
    captionAr: 'مطعم شاورما في ديرة بدون لافتة وطابور ٤٠ دقيقة 🤯',
    hashtags: ['dubaifood', 'shawarma', 'hiddengems', 'uae'],
    location: 'Deira, Dubai',
    likes: 91200,
    views: 1240000,
    shares: 8800,
    ageHours: 9,
  },
  {
    authorIdx: 2,
    caption: 'Turned this empty corner into the coziest majlis 🛋️✨ full DIY',
    captionAr: 'حولت هالزاوية الفاضية لأحلى مجلس 🛋️✨',
    hashtags: ['interiordesign', 'majlis', 'diy', 'kuwait'],
    likes: 22100,
    views: 318000,
    shares: 1900,
    ageHours: 21,
  },
  {
    authorIdx: 3,
    caption: 'Sunrise desert run in the new GT 🏎️🔥 sound ON',
    captionAr: 'تطعيس وقت الشروق 🏎️🔥 صوّتوا',
    hashtags: ['cars', 'desert', 'drift', 'saudi'],
    location: 'Empty Quarter',
    likes: 156000,
    views: 2100000,
    shares: 14200,
    ageHours: 13,
  },
  {
    authorIdx: 4,
    caption: 'My 5-step night routine with oud body oil 🌹 save this',
    captionAr: 'روتيني الليلي بخمس خطوات مع زيت العود 🌹',
    hashtags: ['skincare', 'selfcare', 'oud', 'qatar'],
    likes: 67400,
    views: 845000,
    shares: 5600,
    ageHours: 30,
  },
  {
    authorIdx: 5,
    caption: 'Found a hidden wadi in Oman — water this blue isnt real 💧',
    captionAr: 'لقيت وادي مخفي في عُمان — الماء أزرق مو معقول 💧',
    hashtags: ['oman', 'wadi', 'travel', 'nature'],
    location: 'Wadi Shab, OM',
    likes: 203000,
    views: 2800000,
    shares: 22000,
    ageHours: 18,
  },
  {
    authorIdx: 6,
    caption: '10-min full body, zero equipment 💪 do it with me',
    captionAr: 'تمرين كامل ١٠ دقايق بدون أي أدوات 💪',
    hashtags: ['homeworkout', 'fitness', 'noexcuses', 'bahrain'],
    likes: 34800,
    views: 489000,
    shares: 4100,
    ageHours: 27,
  },
  {
    authorIdx: 7,
    caption: 'I tested the new AI glasses for a week — honest verdict 🤖',
    captionAr: 'جربت نظارة الذكاء الاصطناعي لمدة أسبوع — رأيي الصريح 🤖',
    hashtags: ['tech', 'ai', 'gadgets', 'review'],
    likes: 78900,
    views: 1010000,
    shares: 9200,
    ageHours: 7,
  },
  {
    authorIdx: 8,
    caption: 'POV: 12-hour layover turns into the best day ever ✈️',
    captionAr: 'ترانزيت ١٢ ساعة صار أحلى يوم ✈️',
    hashtags: ['travel', 'solotravel', 'layover', 'ksa'],
    location: 'Istanbul, TR',
    likes: 45600,
    views: 567000,
    shares: 3300,
    ageHours: 40,
  },
  {
    authorIdx: 9,
    caption: 'Grandmas machboos recipe — finally measured it 🍲❤️',
    captionAr: 'وصفة مجبوس جدتي — أخيراً عرفت المقادير 🍲❤️',
    hashtags: ['khaleejifood', 'machboos', 'recipe', 'kuwait'],
    likes: 88200,
    views: 1150000,
    shares: 12400,
    ageHours: 15,
  },
  {
    authorIdx: 10,
    caption: 'Writing your name in Arabic calligraphy ✍️ comment yours',
    captionAr: 'أكتب اسمك بالخط العربي ✍️ اكتبوا أسماءكم',
    hashtags: ['calligraphy', 'arabicart', 'khat', 'qatar'],
    likes: 29700,
    views: 402000,
    shares: 2600,
    ageHours: 33,
  },
  {
    authorIdx: 11,
    caption: 'When your mom says "5 more minutes" before guests arrive 😂',
    captionAr: 'لما أمك تقول "خمس دقايق" قبل ما يوصلون الضيوف 😂',
    hashtags: ['comedy', 'gulflife', 'relatable', 'skits'],
    likes: 312000,
    views: 4200000,
    shares: 41000,
    ageHours: 6,
  },
  {
    authorIdx: 0,
    caption: 'Eid GRWM 💄 modest glam in under 10 minutes',
    captionAr: 'تجهزي معي للعيد 💄 في أقل من ١٠ دقايق',
    hashtags: ['grwm', 'eid', 'modestfashion', 'makeup'],
    likes: 52100,
    views: 690000,
    shares: 4400,
    ageHours: 50,
  },
  {
    authorIdx: 3,
    caption: 'Night drive through Riyadh boulevard 🌃 the city is glowing',
    captionAr: 'جولة ليلية في بوليفارد الرياض 🌃',
    hashtags: ['riyadh', 'nightdrive', 'boulevard', 'cars'],
    location: 'Riyadh Blvd',
    likes: 71200,
    views: 920000,
    shares: 6100,
    ageHours: 23,
  },
  {
    authorIdx: 1,
    caption: 'Rating Dubai\'s most viral desserts 🍫 #3 broke me',
    captionAr: 'تقييم أشهر حلويات دبي 🍫 رقم ٣ دمرني',
    hashtags: ['dessert', 'dubai', 'foodie', 'viral'],
    likes: 119000,
    views: 1560000,
    shares: 11200,
    ageHours: 11,
  },
];

// Sounds
const SEED_SOUNDS: { title: string; artist: string; usage: number }[] = [
  { title: 'Khaleeji Vibes', artist: 'DJ Faisal', usage: 412000 },
  { title: 'Oud & Bass', artist: 'Tareq', usage: 280000 },
  { title: 'Eid Mubarak Anthem', artist: 'Gulf Beats', usage: 1200000 },
  { title: 'Desert Wind (Lofi)', artist: 'Mira', usage: 156000 },
  { title: 'Original audio', artist: 'creator', usage: 1 },
  { title: 'Sha3bi Remix', artist: 'AB Productions', usage: 640000 },
  { title: 'Soft Arabic Piano', artist: 'Layan', usage: 92000 },
];

const COMMENT_POOL: string[] = [
  'ما شاء الله 🔥🔥',
  'This is so good!',
  'تنسيق رهيب 😍',
  'Need a part 2 please 🙏',
  'الله يعطيك العافية',
  'saving this immediately',
  'أنتِ ملكة 👑',
  'where is this exactly??',
  'first time im early 😭',
  'حلو والله',
  'the algorithm finally blessed me',
  'تسلم الايادي ❤️',
  'obsessed with this',
  'صار عندي جوع 🤤',
  'sound name? 🎵',
];

export interface SeedBundle {
  users: User[];
  reels: Reel[];
  sounds: Sound[];
  comments: Comment[];
  stories: Story[];
  notifications: AppNotification[];
  conversations: Conversation[];
  messages: Message[];
}

/** Build the full seed graph. Deterministic — same output every run. */
export function buildSeed(): SeedBundle {
  // Users
  const users: User[] = SEED_USERS.map((s, i) => ({
    id: `u_${s.username}`,
    username: s.username,
    displayName: s.name,
    displayNameAr: s.nameAr,
    avatar: avatarFor(s.username),
    bio: s.bio,
    bioAr: s.bioAr,
    country: s.country,
    verified: !!s.verified,
    isCreator: true,
    followers: [],
    following: [],
    createdAt: NOW - (90 + i) * day,
  }));

  // Build a follow graph (everyone follows a few others)
  users.forEach((u, i) => {
    for (let k = 1; k <= 4; k++) {
      const target = users[(i + k * 3 + 1) % users.length];
      if (target.id !== u.id && !u.following.includes(target.id)) {
        u.following.push(target.id);
        target.followers.push(u.id);
      }
    }
  });
  // Give big creators a realistic follower padding count via a synthetic field
  // (stored as repeated marker ids so compact() shows big numbers).
  const padFollowers = (u: User, count: number) => {
    const base = u.followers.length;
    for (let i = base; i < count; i++) u.followers.push(`ghost_${u.id}_${i}`);
  };
  padFollowers(users[11], 1820000); // comedy
  padFollowers(users[5], 940000); // oman
  padFollowers(users[3], 1240000); // cars
  padFollowers(users[1], 760000); // food dubai
  padFollowers(users[9], 540000);
  padFollowers(users[0], 412000);
  padFollowers(users[4], 388000);
  padFollowers(users[7], 295000);
  users.forEach((u, i) => {
    if (u.followers.length < 1000) padFollowers(u, 12000 + i * 7300);
  });

  // Sounds
  const sounds: Sound[] = SEED_SOUNDS.map((s, i) => ({
    id: `s_${i}`,
    title: s.title,
    artist: s.artist,
    cover: photoFor(`sound${i}`, 200, 200),
    usageCount: s.usage,
    original: s.title === 'Original audio',
  }));

  // Reels. `photoPoster` is an extra enhancement-layer field the player reads;
  // it isn't part of the Reel type but rides along on the stored record.
  const reels: (Reel & { photoPoster: string })[] = SEED_REELS.map((r, i) => {
    const author = users[r.authorIdx];
    return {
      id: `r_${i}`,
      authorId: author.id,
      videoUrl: sampleVideo(i),
      poster: reelPhoto(i), // real content-matched photograph
      photoPoster: reelPhoto(i),
      caption: r.caption,
      captionAr: r.captionAr,
      hashtags: r.hashtags,
      soundId: sounds[i % sounds.length].id,
      likes: [],
      saves: [],
      shares: r.shares,
      viewsBase: r.views,
      commentCount: 0,
      createdAt: NOW - r.ageHours * hour,
      aspect: '9:16',
      location: r.location,
    };
  });

  // Likes: distribute deterministically; also pad like arrays to match counts
  reels.forEach((reel, i) => {
    const target = SEED_REELS[i].likes;
    // real likes from seed users (so UI relationships are real)
    users.forEach((u, ui) => {
      if ((ui + i) % 2 === 0) reel.likes.push(u.id);
    });
    for (let k = reel.likes.length; k < target; k++) {
      reel.likes.push(`ghost_like_${i}_${k}`);
    }
  });

  // Comments (a handful per reel, real authors)
  const comments: Comment[] = [];
  reels.forEach((reel, i) => {
    const n = 3 + (i % 4);
    for (let k = 0; k < n; k++) {
      const author = users[(i + k * 2 + 3) % users.length];
      comments.push({
        id: `c_${i}_${k}`,
        reelId: reel.id,
        authorId: author.id,
        text: COMMENT_POOL[(i * 3 + k) % COMMENT_POOL.length],
        likes: users.filter((_, ui) => (ui + k) % 3 === 0).map((u) => u.id),
        createdAt: reel.createdAt + (k + 1) * 7 * min,
      });
    }
    reel.commentCount =
      comments.filter((c) => c.reelId === reel.id).length + (SEED_REELS[i].likes % 50);
  });

  // Stories (recent, from creators)
  const stories: Story[] = users.slice(0, 8).map((u, i) => ({
    id: `st_${i}`,
    authorId: u.id,
    image: photoFor(`story_${u.username}`, 720, 1280),
    createdAt: NOW - (i + 1) * 2 * hour,
    seenBy: [],
  }));

  // Notifications, conversations, messages are seeded per signed-in user later
  return {
    users,
    reels,
    sounds,
    comments,
    stories,
    notifications: [],
    conversations: [],
    messages: [],
  };
}

/** Demo account the user can one-tap login with. */
export function demoAccount(): User {
  return {
    id: 'u_me_demo',
    username: 'you',
    displayName: 'You',
    displayNameAr: 'أنت',
    avatar: avatarFor('you-demo'),
    bio: 'Exploring ReelGCC ✨ this is your demo profile',
    bioAr: 'أستكشف ريل جي سي سي ✨',
    country: 'AE',
    verified: false,
    isCreator: false,
    followers: [],
    following: [],
    createdAt: NOW - 2 * day,
    passwordHash: hashPassword('demo1234'),
  };
}

export const SEED_ANCHOR = NOW;
