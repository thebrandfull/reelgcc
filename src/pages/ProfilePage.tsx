import { useEffect, useMemo, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Settings,
  Grid3x3,
  Bookmark,
  Play,
  Share2,
  Pencil,
  Globe,
  LogOut,
  RotateCcw,
  Film,
} from 'lucide-react';
import { useApp } from '../store/app';
import { useT, loc } from '../lib/i18n';
import {
  getUserByUsername,
  getUserReels,
  getSavedReels,
  toggleFollow,
  updateProfile,
  getOrCreateConversation,
  resetAll,
} from '../lib/repo';
import type { User, Reel, GccCountry } from '../lib/types';
import { Avatar, VerifiedBadge, Sheet, Modal, Spinner, EmptyState } from '../components/ui';
import { toast } from '../components/Toast';
import { compact, cx, COUNTRY_META } from '../lib/utils';

type ProfileTab = 'reels' | 'saved';
const COUNTRIES: GccCountry[] = ['SA', 'AE', 'QA', 'KW', 'BH', 'OM'];

export default function ProfilePage() {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const t = useT();
  const lang = useApp((s) => s.lang);
  const me = useApp((s) => s.user);

  // Resolution state
  const [profile, setProfile] = useState<User | null>(null);
  const [resolving, setResolving] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Content
  const [reels, setReels] = useState<Reel[] | null>(null);
  const [saved, setSaved] = useState<Reel[] | null>(null);
  const [tab, setTab] = useState<ProfileTab>('reels');

  // Other-user follow state (optimistic)
  const [following, setFollowing] = useState(false);

  // Sheets / modals
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  // Determine if we're viewing "me": no param, or param equals my username.
  const isMe = useMemo(() => {
    if (!me) return false;
    if (!username) return true;
    return username.toLowerCase() === me.username.toLowerCase();
  }, [username, me]);

  const viewedViaUsername = Boolean(username);

  // Resolve the profile user.
  useEffect(() => {
    let alive = true;
    setResolving(true);
    setNotFound(false);
    setReels(null);
    setSaved(null);
    setTab('reels');

    (async () => {
      let resolved: User | null = null;
      if (!username) {
        resolved = me ?? null;
      } else if (me && username.toLowerCase() === me.username.toLowerCase()) {
        resolved = me;
      } else {
        resolved = (await getUserByUsername(username)) ?? null;
      }
      if (!alive) return;
      if (!resolved) {
        setNotFound(true);
        setProfile(null);
        setResolving(false);
        return;
      }
      setProfile(resolved);
      setFollowing(me ? me.following.includes(resolved.id) : false);
      setResolving(false);
    })();

    return () => {
      alive = false;
    };
  }, [username, me]);

  // Load reels (and saved when me) once resolved.
  useEffect(() => {
    if (!profile) return;
    let alive = true;
    getUserReels(profile.id).then((rs) => alive && setReels(rs));
    if (isMe && me) {
      getSavedReels(me.id).then((rs) => alive && setSaved(rs));
    }
    return () => {
      alive = false;
    };
  }, [profile, isMe, me]);

  const onFollow = useCallback(async () => {
    if (!profile || !me) return;
    const next = !following;
    setFollowing(next); // optimistic
    toast(
      next ? t('follow') + ' ✓' : t('followingCount'),
      next ? '✨' : '👋'
    );
    const real = await toggleFollow(profile.id, me.id);
    setFollowing(real);
    await useApp.getState().refreshUser();
  }, [profile, me, following, t]);

  const onMessage = useCallback(async () => {
    if (!profile || !me) return;
    const conv = await getOrCreateConversation(me.id, profile.id);
    navigate('/inbox/' + conv.id);
  }, [profile, me, navigate]);

  const onShareProfile = useCallback(() => {
    if (!profile) return;
    const url = location.origin + '/u/' + profile.username;
    try {
      navigator.clipboard?.writeText(url);
    } catch {
      /* clipboard may be unavailable; still confirm */
    }
    toast(lang === 'ar' ? 'تم نسخ الرابط' : 'Link copied', '🔗');
  }, [profile, lang]);

  const onResetDemo = useCallback(async () => {
    await resetAll();
    toast(lang === 'ar' ? 'تمت إعادة الضبط' : 'Demo data reset', '✅');
    setMenuOpen(false);
    location.reload();
  }, [lang]);

  // ---- Loading / not-found ----
  if (resolving) {
    return (
      <div className="h-[100dvh] grid place-items-center bg-ink-950">
        <Spinner size={30} />
      </div>
    );
  }

  if (notFound || !profile) {
    return (
      <div className="h-[100dvh] flex flex-col bg-ink-950">
        <ProfileHeader
          title=""
          showBack={viewedViaUsername}
          onBack={() => navigate(-1)}
          showMenu={false}
          onMenu={() => {}}
        />
        <div className="flex-1 grid place-items-center">
          <EmptyState
            icon={<Film size={48} strokeWidth={1.5} />}
            title={lang === 'ar' ? 'الحساب غير موجود' : 'User not found'}
            hint={lang === 'ar' ? 'تحقق من اسم المستخدم' : 'Check the username and try again'}
          />
        </div>
      </div>
    );
  }

  const displayName = loc(profile, 'displayName', 'displayNameAr', lang);
  const bio = loc(profile, 'bio', 'bioAr', lang);
  const cMeta = COUNTRY_META[profile.country];
  const reelCount = reels?.length ?? 0;

  return (
    <div className="h-[100dvh] overflow-y-auto no-scrollbar bg-ink-950">
      <ProfileHeader
        title={'@' + profile.username}
        showBack={viewedViaUsername && !isMe}
        onBack={() => navigate(-1)}
        showMenu={isMe}
        onMenu={() => setMenuOpen(true)}
      />

      <div className="pb-24">
        {/* ---- Profile info ---- */}
        <div className="px-5 pt-4 flex flex-col items-center text-center">
          <Avatar src={profile.avatar} size={88} ring />
          <div className="mt-3.5 flex items-center gap-1.5">
            <h1 className="serif text-2xl font-semibold tracking-tightest leading-tight text-sand-50">
              {displayName}
            </h1>
            {profile.verified && <VerifiedBadge size={18} />}
          </div>
          <p className="text-sand-400 text-sm mt-1">@{profile.username}</p>
          {cMeta && (
            <p className="text-sand-300 text-sm font-medium mt-2 flex items-center gap-1.5">
              <span className="text-base leading-none">{cMeta.flag}</span>
              {lang === 'ar' ? cMeta.nameAr : cMeta.name}
            </p>
          )}
          {bio && (
            <p className="text-sand-200 text-[13.5px] leading-relaxed mt-2.5 max-w-[34ch] whitespace-pre-line">
              {bio}
            </p>
          )}
        </div>

        {/* ---- Stats row ---- */}
        <div className="mt-6 mx-5 surface rounded-md py-4 grid grid-cols-3 divide-x divide-[color:var(--hair)] rtl:divide-x-reverse">
          <Stat label={t('reels')} value={compact(reelCount)} />
          <Stat
            label={t('followers')}
            value={compact(profile.followers.length)}
            onClick={() =>
              toast(
                lang === 'ar' ? 'قائمة المتابِعين قريباً' : 'Followers list coming soon',
                '👥'
              )
            }
          />
          <Stat
            label={t('followingCount')}
            value={compact(profile.following.length)}
            onClick={() =>
              toast(
                lang === 'ar' ? 'قائمة المتابَعين قريباً' : 'Following list coming soon',
                '👤'
              )
            }
          />
        </div>

        {/* ---- Action buttons ---- */}
        <div className="mt-4 mx-5 flex items-center gap-2.5">
          {isMe ? (
            <>
              <button
                onClick={() => setEditOpen(true)}
                className="btn-outline flex-1 h-11 rounded-sm flex items-center justify-center gap-2 text-sm"
              >
                <Pencil size={16} />
                {t('editProfile')}
              </button>
              <button
                onClick={onShareProfile}
                className="btn-outline flex-1 h-11 rounded-sm flex items-center justify-center gap-2 text-sm"
              >
                <Share2 size={16} />
                {t('shareProfile')}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={onFollow}
                className={cx(
                  'flex-1 h-11 rounded-sm flex items-center justify-center gap-2 text-sm',
                  following ? 'btn-outline' : 'btn-brass'
                )}
              >
                {following ? t('unfollow') : t('follow')}
              </button>
              <button
                onClick={onMessage}
                className="btn-outline flex-1 h-11 rounded-sm flex items-center justify-center gap-2 text-sm"
              >
                {t('message')}
              </button>
            </>
          )}
        </div>

        {/* ---- Tabs ---- */}
        <div className="mt-6 flex items-center border-b border-[color:var(--hair)]">
          <TabButton
            active={tab === 'reels'}
            onClick={() => setTab('reels')}
            label={t('reels')}
            icon={<Grid3x3 size={18} />}
          />
          {isMe && (
            <TabButton
              active={tab === 'saved'}
              onClick={() => setTab('saved')}
              label={t('saved')}
              icon={<Bookmark size={18} />}
            />
          )}
        </div>

        {/* ---- Tab content ---- */}
        <div className="mt-3">
          <AnimatePresence mode="wait">
            {tab === 'reels' ? (
              <motion.div
                key="reels"
                initial={{ opacity: 0, x: lang === 'ar' ? -12 : 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: lang === 'ar' ? 12 : -12 }}
                transition={{ duration: 0.2 }}
              >
                <ReelGrid
                  reels={reels}
                  onTap={(id) => navigate('/reel/' + id)}
                  empty={
                    <EmptyState
                      icon={<Film size={48} strokeWidth={1.5} />}
                      title={
                        isMe
                          ? lang === 'ar'
                            ? 'لا ريلز بعد'
                            : 'No reels yet'
                          : lang === 'ar'
                          ? 'لم ينشر ريلز بعد'
                          : 'No reels yet'
                      }
                      hint={
                        isMe
                          ? lang === 'ar'
                            ? 'أنشئ أول ريل لك'
                            : 'Create your first reel'
                          : undefined
                      }
                    />
                  }
                />
              </motion.div>
            ) : (
              <motion.div
                key="saved"
                initial={{ opacity: 0, x: lang === 'ar' ? -12 : 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: lang === 'ar' ? 12 : -12 }}
                transition={{ duration: 0.2 }}
              >
                <ReelGrid
                  reels={saved}
                  onTap={(id) => navigate('/reel/' + id)}
                  empty={
                    <EmptyState
                      icon={<Bookmark size={48} strokeWidth={1.5} />}
                      title={lang === 'ar' ? 'لا محفوظات' : 'Nothing saved'}
                      hint={
                        lang === 'ar'
                          ? 'احفظ الريلز لتجدها هنا'
                          : 'Saved reels will appear here'
                      }
                    />
                  }
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ---- Settings sheet (me only) ---- */}
      {isMe && (
        <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} height="auto" title={t('settings')}>
          <div className="p-3 flex flex-col gap-1.5 pb-[calc(var(--safe-bottom)+12px)]">
            <SheetRow
              icon={<Globe size={20} />}
              label={lang === 'ar' ? 'اللغة' : 'Language'}
              value={lang === 'ar' ? 'العربية' : 'English'}
              onClick={() => useApp.getState().toggleLang()}
            />
            <SheetRow
              icon={<RotateCcw size={20} />}
              label={t('reset')}
              onClick={onResetDemo}
            />
            <SheetRow
              icon={<LogOut size={20} />}
              label={t('logout')}
              danger
              onClick={() => {
                useApp.getState().logout();
                navigate('/auth');
              }}
            />
          </div>
        </Sheet>
      )}

      {/* ---- Edit profile modal (me only) ---- */}
      {isMe && me && (
        <EditProfileModal
          open={editOpen}
          onClose={() => setEditOpen(false)}
          me={me}
          lang={lang}
          t={t}
          onSaved={(updated) => setProfile(updated)}
        />
      )}
    </div>
  );
}

// ===== Sub-components =====

function ProfileHeader({
  title,
  showBack,
  onBack,
  showMenu,
  onMenu,
}: {
  title: string;
  showBack: boolean;
  onBack: () => void;
  showMenu: boolean;
  onMenu: () => void;
}) {
  return (
    <div className="sticky top-0 z-30 bg-ink-950 border-b border-[color:var(--hair)] pt-[var(--safe-top)]">
      <div className="h-12 px-3 flex items-center justify-between">
        <div className="w-10 flex items-center">
          {showBack && (
            <button
              onClick={onBack}
              aria-label="back"
              className="w-9 h-9 -ml-1 rounded-full grid place-items-center text-sand-300 active:scale-90 transition-transform rtl:rotate-180"
            >
              <ArrowLeft size={22} />
            </button>
          )}
        </div>
        <h2 className="font-semibold text-[15px] tracking-tight text-sand-50 truncate">{title}</h2>
        <div className="w-10 flex items-center justify-end">
          {showMenu && (
            <button
              onClick={onMenu}
              aria-label="settings"
              className="w-9 h-9 -mr-1 rounded-full grid place-items-center text-sand-300 active:scale-90 transition-transform"
            >
              <Settings size={21} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  onClick,
}: {
  label: string;
  value: string;
  onClick?: () => void;
}) {
  const inner = (
    <>
      <span className="text-lg font-semibold tabular-nums leading-none text-sand-50">{value}</span>
      <span className="label mt-1.5">{label}</span>
    </>
  );
  if (onClick) {
    return (
      <button
        onClick={onClick}
        className="flex flex-col items-center justify-center active:scale-95 transition-transform"
      >
        {inner}
      </button>
    );
  }
  return <div className="flex flex-col items-center justify-center">{inner}</div>;
}

function TabButton({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'relative flex-1 h-11 flex items-center justify-center gap-2 text-sm font-semibold transition-colors',
        active ? 'text-sand-50' : 'text-sand-400'
      )}
    >
      {icon}
      <span>{label}</span>
      {active && <span className="absolute bottom-0 inset-x-0 h-[2px] bg-brass" />}
    </button>
  );
}

function ReelGrid({
  reels,
  onTap,
  empty,
}: {
  reels: Reel[] | null;
  onTap: (id: string) => void;
  empty: React.ReactNode;
}) {
  if (reels === null) {
    return (
      <div className="grid grid-cols-3 gap-px bg-ink-950 px-0.5">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="aspect-[9/16] skeleton rounded" />
        ))}
      </div>
    );
  }
  if (reels.length === 0) return <>{empty}</>;
  return (
    <div className="grid grid-cols-3 gap-px bg-ink-950 px-0.5">
      {reels.map((r) => (
        <button
          key={r.id}
          onClick={() => onTap(r.id)}
          className="relative aspect-[9/16] overflow-hidden bg-ink-900 active:opacity-80 transition-opacity"
        >
          <img
            src={r.poster}
            alt=""
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/55 to-transparent pointer-events-none" />
          <span className="absolute top-1.5 left-1.5 rtl:left-auto rtl:right-1.5">
            <Play size={15} className="text-white drop-shadow fill-white/90" />
          </span>
          <span className="absolute bottom-1.5 left-1.5 rtl:left-auto rtl:right-1.5 text-[11px] font-semibold text-white tabular-nums flex items-center gap-1">
            <Play size={10} className="fill-white" />
            {compact(r.viewsBase + r.likes.length)}
          </span>
        </button>
      ))}
    </div>
  );
}

function SheetRow({
  icon,
  label,
  value,
  onClick,
  danger,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'w-full h-12 px-3 rounded flex items-center gap-3 text-[15px] font-medium hover:bg-white/5 active:scale-[0.98] transition',
        danger ? 'text-signal-like' : 'text-sand-50'
      )}
    >
      <span className={cx(danger ? 'text-signal-like' : 'text-sand-300')}>{icon}</span>
      <span className="flex-1 text-start">{label}</span>
      {value && <span className="text-sand-400 text-sm">{value}</span>}
    </button>
  );
}

function EditProfileModal({
  open,
  onClose,
  me,
  lang,
  t,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  me: User;
  lang: 'en' | 'ar';
  t: (k: 'displayName' | 'caption' | 'country' | 'save_' | 'cancel' | 'editProfile') => string;
  onSaved: (u: User) => void;
}) {
  const [displayName, setDisplayName] = useState(me.displayName);
  const [bio, setBio] = useState(me.bio);
  const [country, setCountry] = useState<GccCountry>(me.country);
  const [saving, setSaving] = useState(false);

  // Re-sync fields whenever the modal opens or the user changes.
  useEffect(() => {
    if (open) {
      setDisplayName(me.displayName);
      setBio(me.bio);
      setCountry(me.country);
    }
  }, [open, me]);

  const onSave = async () => {
    if (saving) return;
    setSaving(true);
    const updated = await updateProfile(me.id, {
      displayName: displayName.trim() || me.displayName,
      bio: bio.trim(),
      country,
    });
    await useApp.getState().refreshUser();
    setSaving(false);
    if (updated) onSaved(updated);
    toast(lang === 'ar' ? 'تم حفظ الملف' : 'Profile saved', '✅');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose}>
      <h3 className="text-center serif font-semibold text-lg tracking-tightest text-sand-50 mb-4">
        {t('editProfile')}
      </h3>
      <div className="flex flex-col gap-3.5">
        <label className="flex flex-col gap-1.5">
          <span className="label px-1">{t('displayName')}</span>
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="bg-ink-800 border border-[color:var(--hair)] rounded h-11 px-3.5 text-sm text-sand-50 outline-none focus:border-brass/50 transition-colors"
            placeholder={t('displayName')}
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="label px-1">{t('caption')}</span>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            className="bg-ink-800 border border-[color:var(--hair)] rounded px-3.5 py-2.5 text-sm text-sand-50 outline-none resize-none focus:border-brass/50 transition-colors"
            placeholder={lang === 'ar' ? 'نبذة عنك…' : 'Write a short bio…'}
          />
        </label>

        <div className="flex flex-col gap-1.5">
          <span className="label px-1">{t('country')}</span>
          <div className="flex flex-wrap gap-2">
            {COUNTRIES.map((c) => {
              const m = COUNTRY_META[c];
              const sel = c === country;
              return (
                <button
                  key={c}
                  onClick={() => setCountry(c)}
                  className={cx(
                    'h-9 px-3 rounded-full text-xs font-medium flex items-center gap-1.5 transition active:scale-95 border',
                    sel
                      ? 'bg-brass text-ink-950 border-transparent'
                      : 'bg-ink-800 text-sand-200 border-[color:var(--hair)]'
                  )}
                >
                  <span className="text-sm leading-none">{m.flag}</span>
                  {lang === 'ar' ? m.nameAr : m.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2.5 mt-1.5">
          <button
            onClick={onClose}
            disabled={saving}
            className="btn-outline flex-1 h-11 rounded-sm text-sm disabled:opacity-60"
          >
            {t('cancel')}
          </button>
          <button
            onClick={onSave}
            disabled={saving}
            className="btn-brass flex-1 h-11 rounded-sm text-sm flex items-center justify-center disabled:opacity-70"
          >
            {saving ? <Spinner size={18} /> : t('save_')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
