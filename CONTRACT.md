# ReelGCC — Build Contract (read before writing any screen)

A Reels-first social super-app for the GCC. Instagram × TikTok. Mobile-first,
dark, premium, **Arabic-first with full RTL**. React 19 + Vite + TS + Tailwind 3
+ framer-motion + react-router-dom v7 + lucide-react. Local IndexedDB backend
(already built — DO NOT touch `src/lib/*` except to read).

## Hard rules

1. **Every interactive element must do something real.** No dead buttons. If a
   feature is out of scope, the button still gives feedback (toast) — never a
   no-op. Likes/comments/follows/saves/messages/posts persist via the repo.
2. **Mobile frame.** The whole app renders inside a max-width container
   (`max-w-lg mx-auto`, ~480px) centered on desktop with the app filling the
   viewport height. Assume a phone.
3. **RTL + i18n.** Read `lang` from `useApp()`. When `lang==='ar'` the document
   dir is already `rtl` (set globally). Use logical layout (flex, gap) so it
   mirrors automatically. Use `useT()` for all labels and `loc()` for
   author/caption Arabic variants. Never hardcode English in the UI.
4. **Design tokens** (Tailwind, already configured):
   - bg: `bg-ink-950` / `bg-ink-900` / `bg-ink-850`; surfaces use `.glass` / `.glass-strong`.
   - accent: gold — `.btn-gold`, `.text-gradient-gold`, `text-sand-300`, `bg-gold-gradient`.
   - jewel accents: `text-majlis-teal` / `majlis-rose` / `majlis-violet`.
   - rounded-2xl/3xl, generous spacing, `shadow-glow`, `shadow-card`.
   - Buttons: `.btn-gold` (primary), `.btn-ghost` (secondary). Always `active:scale-95`.
5. **Feedback everywhere:** import `{ toast }` from `src/components/Toast.tsx` and
   call `toast('text', '🔥')` on actions. Use optimistic UI for like/follow.

## Shared primitives (USE THESE, don't reinvent)

From `src/components/ui.tsx`:
- `<Avatar src size ring />`, `<VerifiedBadge/>`, `<Username name verified/>`
- `<Sheet open onClose title height>` — bottom sheet
- `<Modal open onClose>` — center dialog
- `<Spinner/>`, `<EmptyState icon title hint/>`

From `src/components/Toast.tsx`: `toast(text, icon?)`.

## State

`src/store/app.ts` → `useApp()`:
- `user: User | null` (current signed-in user; may be null → redirect to /auth)
- `lang: 'en'|'ar'`, `toggleLang()`, `setLang()`
- `refreshUser()` — re-pull current user after mutations that change it
- `logout()`

## Data API — `src/lib/repo.ts` (all async)

Auth: `signup`, `login`, `getCurrentUser`, `clearSession`.
Feed: `getFeed(meId, seedShift?) → HydratedReel[]`, `getReel`, `getUserReels`,
  `getExploreReels`, `getSavedReels`, `getStories(meId)`.
Reel actions: `toggleLike(reelId, meId)→bool`, `toggleSave`, `registerShare`,
  `createReel({authorId, caption, hashtags, videoUrl?, location?, soundId?})`.
Comments: `getComments(reelId, meId)`, `addComment(reelId, meId, text)`,
  `toggleCommentLike`.
Social: `toggleFollow(targetId, meId)→bool`, `getUser`, `getUserByUsername`,
  `allUsers`, `updateProfile(meId, patch)`.
Notifications: `getNotifications(meId)`, `markNotificationsRead(meId)`,
  `unreadNotificationCount(meId)`.
DMs: `getConversations(meId)`, `getMessages(convId)`,
  `getOrCreateConversation(meId, otherId)`, `sendMessage(convId, senderId, text, sharedReelId?)`,
  `markConversationRead`.
Search/Explore: `search(query)`, `getTrendingHashtags(limit)`, `allSounds`, `getSound`.

## Types — `src/lib/types.ts`

`HydratedReel` = Reel + `{ author: User, sound: Sound, liked, saved, following }`.
`User` has `followers[]`/`following[]` (arrays of ids — use `.length` for counts),
`displayName`/`displayNameAr`, `bio`/`bioAr`, `country`, `verified`, `avatar`.

## Utils — `src/lib/utils.ts`

`compact(n)` → 12.3K/4.5M, `timeAgo(ts, lang)`, `cx(...)`, `COUNTRY_META[code]`
(`.flag/.name/.nameAr`).

## Assets — `src/lib/assets.ts`

`gradientPoster(seed)` (always-works poster), `photoFor(seed,w,h)`, `avatarFor(seed)`,
`sampleVideo(i)`. Reels carry `.poster` (gradient) and may carry `.photoPoster`.

## Routing (already wired in App.tsx — build the page components)

`/` feed · `/explore` · `/create` · `/inbox` · `/inbox/:id` · `/activity` ·
`/profile` (me) · `/u/:username` · `/reel/:id` · `/auth`

Bottom tab bar is global. Pages render inside `<Outlet/>`.
