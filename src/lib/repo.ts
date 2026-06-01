import {
  getAll,
  get,
  put,
  bulkPut,
  getAllByIndex,
  isSeeded,
  setMeta,
  getDB,
} from './db';
import type {
  User,
  Reel,
  Sound,
  Comment,
  Story,
  AppNotification,
  Conversation,
  Message,
  HydratedReel,
  HydratedComment,
  HydratedConversation,
  ID,
} from './types';
import { buildSeed, demoAccount } from './seed';
import { uid, hashPassword, verifyPassword } from './utils';
import { avatarFor, gradientPoster, sampleVideo } from './assets';

// ===== Repository =====
// The ONLY module the UI talks to for data. Swap the bodies here for a Supabase
// client and nothing upstream changes. All methods are async.

let memo: {
  users?: Map<ID, User>;
} = {};

// Bump when seed content/identity changes so existing browsers reseed automatically.
const SEED_VERSION = 2; // v2 = real-photography premium redirect

export async function ensureSeeded(): Promise<void> {
  const { getMeta } = await import('./db');
  const storedVersion = (await getMeta<number>('seedVersion')) ?? 0;
  if ((await isSeeded()) && storedVersion >= SEED_VERSION) return;

  // Stale (or unseeded): clear content stores and reseed with current assets.
  // User-created content lives in the same stores; on a design-version bump we
  // rebuild the demo world so the new look applies everywhere.
  if (storedVersion < SEED_VERSION && (await isSeeded())) {
    const db = await getDB();
    for (const store of ['users', 'reels', 'sounds', 'comments', 'stories', 'notifications', 'conversations', 'messages'] as const) {
      await db.clear(store);
    }
    invalidateUsers();
  }

  const seed = buildSeed();
  await bulkPut('users', seed.users);
  await bulkPut('reels', seed.reels as Reel[]);
  await bulkPut('sounds', seed.sounds);
  await bulkPut('comments', seed.comments);
  await bulkPut('stories', seed.stories);
  await put('users', demoAccount());
  await seedNotificationsAndDMs(demoAccount().id, seed.users, seed.reels);
  await setMeta('seeded', true);
  await setMeta('seedVersion', SEED_VERSION);
}

async function seedNotificationsAndDMs(meId: ID, users: User[], reels: Reel[]) {
  const notifs: AppNotification[] = [];
  const now = Date.now();
  const sampleActors = users.slice(0, 6);
  sampleActors.forEach((a, i) => {
    notifs.push({
      id: uid('n'),
      userId: meId,
      actorId: a.id,
      type: i % 3 === 0 ? 'follow' : i % 3 === 1 ? 'like' : 'comment',
      reelId: i % 3 !== 0 ? reels[i % reels.length].id : undefined,
      text:
        i % 3 === 0
          ? 'started following you'
          : i % 3 === 1
          ? 'liked your reel'
          : 'commented: fire 🔥',
      read: false,
      createdAt: now - (i + 1) * 3600_000,
    });
  });
  notifs.push({
    id: uid('n'),
    userId: meId,
    type: 'system',
    text: 'Welcome to ReelGCC 🎉 your feed is ready',
    read: false,
    createdAt: now - 30_000,
  });
  await bulkPut('notifications', notifs);

  // Seed two conversations
  const convos: Conversation[] = [];
  const msgs: Message[] = [];
  [users[1], users[0]].forEach((other, ci) => {
    const cid = `conv_seed_${ci}`;
    convos.push({ id: cid, participantIds: [meId, other.id], updatedAt: now - ci * 600_000 });
    const lines =
      ci === 0
        ? ['Hey! loved your last reel 🔥', 'thank you!! 🙏', 'whats the song you used?']
        : ['salam, collab soon? 🤝', 'yes lets do it', '🔥🔥'];
    lines.forEach((t, li) => {
      msgs.push({
        id: uid('m'),
        conversationId: cid,
        senderId: li % 2 === 0 ? other.id : meId,
        text: t,
        createdAt: now - (lines.length - li) * 120_000 - ci * 600_000,
        read: ci !== 0,
      });
    });
  });
  await bulkPut('conversations', convos);
  await bulkPut('messages', msgs);
}

// ---- Users ----
async function usersMap(): Promise<Map<ID, User>> {
  if (!memo.users) {
    const all = await getAll('users');
    memo.users = new Map(all.map((u) => [u.id, u]));
  }
  return memo.users;
}
function invalidateUsers() {
  memo.users = undefined;
}

export async function getUser(id: ID): Promise<User | undefined> {
  return (await usersMap()).get(id);
}
export async function getUserByUsername(username: string): Promise<User | undefined> {
  const all = await getAll('users');
  return all.find((u) => u.username.toLowerCase() === username.toLowerCase());
}
export async function allUsers(): Promise<User[]> {
  return getAll('users');
}
export async function saveUser(u: User): Promise<void> {
  await put('users', u);
  invalidateUsers();
}

// ---- Auth ----
const SESSION_KEY = 'reelgcc.session';

export async function signup(input: {
  username: string;
  displayName: string;
  password: string;
  country: User['country'];
}): Promise<{ ok: boolean; error?: string; user?: User }> {
  const existing = await getUserByUsername(input.username);
  if (existing) return { ok: false, error: 'Username already taken' };
  if (input.username.length < 3) return { ok: false, error: 'Username too short' };
  if (input.password.length < 4) return { ok: false, error: 'Password too short' };
  const user: User = {
    id: uid('u'),
    username: input.username.toLowerCase().replace(/[^a-z0-9._]/g, ''),
    displayName: input.displayName || input.username,
    avatar: avatarFor(input.username),
    bio: '',
    country: input.country,
    verified: false,
    isCreator: false,
    followers: [],
    following: [],
    createdAt: Date.now(),
    passwordHash: hashPassword(input.password),
  };
  await saveUser(user);
  setSession(user.id);
  return { ok: true, user };
}

export async function login(
  username: string,
  password: string
): Promise<{ ok: boolean; error?: string; user?: User }> {
  const user = await getUserByUsername(username);
  if (!user || !user.passwordHash) return { ok: false, error: 'Account not found' };
  if (!verifyPassword(password, user.passwordHash))
    return { ok: false, error: 'Wrong password' };
  setSession(user.id);
  return { ok: true, user };
}

export function setSession(userId: ID): void {
  localStorage.setItem(SESSION_KEY, userId);
}
export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}
export function getSessionId(): ID | null {
  return localStorage.getItem(SESSION_KEY);
}
export async function getCurrentUser(): Promise<User | null> {
  const id = getSessionId();
  if (!id) return null;
  return (await getUser(id)) ?? null;
}

// ---- Reels ----
export async function getSound(id: ID): Promise<Sound | undefined> {
  return get('sounds', id);
}
export async function allSounds(): Promise<Sound[]> {
  return getAll('sounds');
}

export async function hydrateReel(reel: Reel, meId: ID | null): Promise<HydratedReel> {
  const [author, sound] = await Promise.all([
    getUser(reel.authorId),
    getSound(reel.soundId),
  ]);
  const me = meId ? await getUser(meId) : null;
  return {
    ...reel,
    author: author as User,
    sound: (sound as Sound) ?? {
      id: 'unknown',
      title: 'Original audio',
      artist: author?.displayName ?? '',
      cover: '',
      usageCount: 1,
    },
    liked: meId ? reel.likes.includes(meId) : false,
    saved: meId ? reel.saves.includes(meId) : false,
    following: me && author ? me.following.includes(author.id) : false,
  };
}

/** The For You feed — ranked. A lightweight engagement-based ranking that
 *  mixes recency, like velocity, and a per-session shuffle so it feels alive.
 *  (This is the honest stand-in for a recommendation algorithm.) */
export async function getFeed(meId: ID | null, seedShift = 0): Promise<HydratedReel[]> {
  const reels = await getAll('reels');
  const me = meId ? await getUser(meId) : null;
  const followingSet = new Set(me?.following ?? []);
  const scored = reels.map((r) => {
    const ageH = Math.max(1, (Date.now() - r.createdAt) / 3_600_000);
    const engagement = r.likes.length + r.shares * 3 + r.commentCount * 2;
    const velocity = engagement / Math.pow(ageH + 2, 0.8);
    const affinity = followingSet.has(r.authorId) ? 1.6 : 1;
    const jitter = ((hashNum(r.id + seedShift) % 100) / 100) * 0.5 + 0.75;
    return { r, score: velocity * affinity * jitter };
  });
  scored.sort((a, b) => b.score - a.score);
  return Promise.all(scored.map((s) => hydrateReel(s.r, meId)));
}

export async function getReel(id: ID): Promise<Reel | undefined> {
  return get('reels', id);
}

export async function getUserReels(userId: ID): Promise<Reel[]> {
  const reels = await getAllByIndex('reels', 'byAuthor', userId);
  return reels.sort((a, b) => b.createdAt - a.createdAt);
}

export async function toggleLike(reelId: ID, meId: ID): Promise<boolean> {
  const reel = await getReel(reelId);
  if (!reel) return false;
  const idx = reel.likes.indexOf(meId);
  let liked: boolean;
  if (idx >= 0) {
    reel.likes.splice(idx, 1);
    liked = false;
  } else {
    reel.likes.push(meId);
    liked = true;
    if (reel.authorId !== meId) await pushNotification(reel.authorId, meId, 'like', reelId, 'liked your reel');
  }
  await put('reels', reel);
  return liked;
}

export async function toggleSave(reelId: ID, meId: ID): Promise<boolean> {
  const reel = await getReel(reelId);
  if (!reel) return false;
  const idx = reel.saves.indexOf(meId);
  let saved: boolean;
  if (idx >= 0) {
    reel.saves.splice(idx, 1);
    saved = false;
  } else {
    reel.saves.push(meId);
    saved = true;
  }
  await put('reels', reel);
  return saved;
}

export async function registerShare(reelId: ID): Promise<number> {
  const reel = await getReel(reelId);
  if (!reel) return 0;
  reel.shares += 1;
  await put('reels', reel);
  return reel.shares;
}

export async function getSavedReels(meId: ID): Promise<Reel[]> {
  const reels = await getAll('reels');
  return reels.filter((r) => r.saves.includes(meId)).sort((a, b) => b.createdAt - a.createdAt);
}

// ---- Comments ----
export async function getComments(reelId: ID, meId: ID | null): Promise<HydratedComment[]> {
  const comments = await getAllByIndex('comments', 'byReel', reelId);
  comments.sort((a, b) => b.createdAt - a.createdAt);
  const out: HydratedComment[] = [];
  for (const c of comments) {
    const author = await getUser(c.authorId);
    if (!author) continue;
    out.push({ ...c, author, liked: meId ? c.likes.includes(meId) : false });
  }
  return out;
}

export async function addComment(
  reelId: ID,
  meId: ID,
  text: string
): Promise<HydratedComment | null> {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const comment: Comment = {
    id: uid('c'),
    reelId,
    authorId: meId,
    text: trimmed,
    likes: [],
    createdAt: Date.now(),
  };
  await put('comments', comment);
  const reel = await getReel(reelId);
  if (reel) {
    reel.commentCount += 1;
    await put('reels', reel);
    if (reel.authorId !== meId)
      await pushNotification(reel.authorId, meId, 'comment', reelId, `commented: ${trimmed.slice(0, 30)}`);
  }
  const author = await getUser(meId);
  return { ...comment, author: author as User, liked: false };
}

export async function toggleCommentLike(commentId: ID, meId: ID): Promise<boolean> {
  const c = await get('comments', commentId);
  if (!c) return false;
  const idx = c.likes.indexOf(meId);
  const liked = idx < 0;
  if (liked) c.likes.push(meId);
  else c.likes.splice(idx, 1);
  await put('comments', c);
  return liked;
}

// ---- Follow ----
export async function toggleFollow(targetId: ID, meId: ID): Promise<boolean> {
  if (targetId === meId) return false;
  const me = await getUser(meId);
  const target = await getUser(targetId);
  if (!me || !target) return false;
  const idx = me.following.indexOf(targetId);
  let following: boolean;
  if (idx >= 0) {
    me.following.splice(idx, 1);
    const ti = target.followers.indexOf(meId);
    if (ti >= 0) target.followers.splice(ti, 1);
    following = false;
  } else {
    me.following.push(targetId);
    target.followers.push(meId);
    following = true;
    await pushNotification(targetId, meId, 'follow', undefined, 'started following you');
  }
  await put('users', me);
  await put('users', target);
  invalidateUsers();
  return following;
}

// ---- Create / upload ----
export async function createReel(input: {
  authorId: ID;
  caption: string;
  hashtags: string[];
  videoUrl?: string;
  poster?: string;
  soundId?: ID;
  location?: string;
}): Promise<Reel> {
  const id = uid('r');
  const reel: Reel = {
    id,
    authorId: input.authorId,
    videoUrl: input.videoUrl || sampleVideo(hashNum(id)),
    poster: input.poster || gradientPoster(id),
    caption: input.caption,
    hashtags: input.hashtags,
    soundId: input.soundId || 's_4',
    likes: [],
    saves: [],
    shares: 0,
    viewsBase: 0,
    commentCount: 0,
    createdAt: Date.now(),
    aspect: '9:16',
    location: input.location,
  };
  await put('reels', reel);
  return reel;
}

export async function updateProfile(
  meId: ID,
  patch: Partial<Pick<User, 'displayName' | 'bio' | 'avatar' | 'country'>>
): Promise<User | null> {
  const me = await getUser(meId);
  if (!me) return null;
  Object.assign(me, patch);
  await put('users', me);
  invalidateUsers();
  return me;
}

// ---- Notifications ----
export async function pushNotification(
  userId: ID,
  actorId: ID | undefined,
  type: AppNotification['type'],
  reelId: ID | undefined,
  text: string
): Promise<void> {
  const n: AppNotification = {
    id: uid('n'),
    userId,
    actorId,
    type,
    reelId,
    text,
    read: false,
    createdAt: Date.now(),
  };
  await put('notifications', n);
}

export async function getNotifications(meId: ID): Promise<
  (AppNotification & { actor?: User })[]
> {
  const ns = await getAllByIndex('notifications', 'byUser', meId);
  ns.sort((a, b) => b.createdAt - a.createdAt);
  const out: (AppNotification & { actor?: User })[] = [];
  for (const n of ns) {
    out.push({ ...n, actor: n.actorId ? await getUser(n.actorId) : undefined });
  }
  return out;
}

export async function markNotificationsRead(meId: ID): Promise<void> {
  const ns = await getAllByIndex('notifications', 'byUser', meId);
  for (const n of ns) {
    if (!n.read) {
      n.read = true;
      await put('notifications', n);
    }
  }
}

export async function unreadNotificationCount(meId: ID): Promise<number> {
  const ns = await getAllByIndex('notifications', 'byUser', meId);
  return ns.filter((n) => !n.read).length;
}

// ---- DMs ----
export async function getConversations(meId: ID): Promise<HydratedConversation[]> {
  const all = await getAll('conversations');
  const mine = all.filter((c) => c.participantIds.includes(meId));
  const out: HydratedConversation[] = [];
  for (const c of mine) {
    const participants = (
      await Promise.all(c.participantIds.map((id) => getUser(id)))
    ).filter(Boolean) as User[];
    const msgs = await getAllByIndex('messages', 'byConversation', c.id);
    msgs.sort((a, b) => a.createdAt - b.createdAt);
    const last = msgs[msgs.length - 1];
    const unread = msgs.filter((m) => !m.read && m.senderId !== meId).length;
    out.push({ ...c, participants, lastMessage: last, unread });
  }
  out.sort((a, b) => (b.lastMessage?.createdAt ?? b.updatedAt) - (a.lastMessage?.createdAt ?? a.updatedAt));
  return out;
}

export async function getMessages(conversationId: ID): Promise<Message[]> {
  const msgs = await getAllByIndex('messages', 'byConversation', conversationId);
  return msgs.sort((a, b) => a.createdAt - b.createdAt);
}

export async function getOrCreateConversation(meId: ID, otherId: ID): Promise<Conversation> {
  const all = await getAll('conversations');
  const found = all.find(
    (c) =>
      c.participantIds.length === 2 &&
      c.participantIds.includes(meId) &&
      c.participantIds.includes(otherId)
  );
  if (found) return found;
  const conv: Conversation = {
    id: uid('conv'),
    participantIds: [meId, otherId],
    updatedAt: Date.now(),
  };
  await put('conversations', conv);
  return conv;
}

export async function sendMessage(
  conversationId: ID,
  senderId: ID,
  text: string,
  sharedReelId?: ID
): Promise<Message | null> {
  const trimmed = text.trim();
  if (!trimmed && !sharedReelId) return null;
  const msg: Message = {
    id: uid('m'),
    conversationId,
    senderId,
    text: trimmed,
    createdAt: Date.now(),
    read: false,
    sharedReelId,
  };
  await put('messages', msg);
  const conv = await get('conversations', conversationId);
  if (conv) {
    conv.updatedAt = Date.now();
    await put('conversations', conv);
  }
  return msg;
}

export async function markConversationRead(conversationId: ID, meId: ID): Promise<void> {
  const msgs = await getAllByIndex('messages', 'byConversation', conversationId);
  for (const m of msgs) {
    if (!m.read && m.senderId !== meId) {
      m.read = true;
      await put('messages', m);
    }
  }
}

// ---- Search / Explore ----
export async function search(query: string): Promise<{
  users: User[];
  reels: Reel[];
  hashtags: { tag: string; count: number }[];
}> {
  const q = query.trim().toLowerCase();
  const [users, reels] = await Promise.all([getAll('users'), getAll('reels')]);
  if (!q) return { users: [], reels: [], hashtags: [] };
  const matchedUsers = users.filter(
    (u) =>
      u.username.toLowerCase().includes(q) ||
      u.displayName.toLowerCase().includes(q) ||
      (u.displayNameAr ?? '').includes(query.trim())
  );
  const matchedReels = reels.filter(
    (r) =>
      r.caption.toLowerCase().includes(q) ||
      (r.captionAr ?? '').includes(query.trim()) ||
      r.hashtags.some((h) => h.toLowerCase().includes(q))
  );
  const tagCounts = new Map<string, number>();
  reels.forEach((r) =>
    r.hashtags.forEach((h) => {
      if (h.toLowerCase().includes(q)) tagCounts.set(h, (tagCounts.get(h) ?? 0) + 1);
    })
  );
  const hashtags = [...tagCounts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count);
  return { users: matchedUsers, reels: matchedReels, hashtags };
}

export async function getExploreReels(): Promise<Reel[]> {
  const reels = await getAll('reels');
  // Sort by engagement for a "popular" grid, with light shuffle
  return reels
    .map((r) => ({ r, score: r.likes.length + r.shares * 2 + (hashNum(r.id) % 5000) }))
    .sort((a, b) => b.score - a.score)
    .map((s) => s.r);
}

export async function getTrendingHashtags(limit = 8): Promise<{ tag: string; count: number; views: number }[]> {
  const reels = await getAll('reels');
  const map = new Map<string, { count: number; views: number }>();
  reels.forEach((r) =>
    r.hashtags.forEach((h) => {
      const cur = map.get(h) ?? { count: 0, views: 0 };
      cur.count += 1;
      cur.views += r.viewsBase + r.likes.length;
      map.set(h, cur);
    })
  );
  return [...map.entries()]
    .map(([tag, v]) => ({ tag, ...v }))
    .sort((a, b) => b.views - a.views)
    .slice(0, limit);
}

export async function getStories(meId: ID): Promise<(Story & { author: User })[]> {
  const stories = await getAll('stories');
  const out: (Story & { author: User })[] = [];
  for (const s of stories) {
    const author = await getUser(s.authorId);
    if (author) out.push({ ...s, author });
  }
  void meId;
  return out.sort((a, b) => b.createdAt - a.createdAt);
}

// ---- helpers ----
function hashNum(s: string | number): number {
  const str = String(s);
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Hard reset — wipes everything and reseeds. Useful for the dev/debug button. */
export async function resetAll(): Promise<void> {
  const db = await getDB();
  for (const store of [
    'users',
    'reels',
    'sounds',
    'comments',
    'conversations',
    'messages',
    'notifications',
    'stories',
    'meta',
  ] as const) {
    await db.clear(store);
  }
  invalidateUsers();
  await ensureSeeded();
}
