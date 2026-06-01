import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, MessageCircle, UserPlus, Sparkles, type LucideIcon } from 'lucide-react';
import { useApp } from '../store/app';
import { useT, loc } from '../lib/i18n';
import {
  getNotifications,
  markNotificationsRead,
  getReel,
  toggleFollow,
} from '../lib/repo';
import type { AppNotification, NotificationType, User } from '../lib/types';
import { Avatar, Spinner, EmptyState } from '../components/ui';
import { toast } from '../components/Toast';
import { timeAgo, cx } from '../lib/utils';

type Notif = AppNotification & { actor?: User };

const ICONS: Record<NotificationType, { Icon: LucideIcon; color: string }> = {
  like: { Icon: Heart, color: 'text-signal-like' },
  comment: { Icon: MessageCircle, color: 'text-sand-300' },
  follow: { Icon: UserPlus, color: 'text-brass' },
  mention: { Icon: MessageCircle, color: 'text-sand-300' },
  system: { Icon: Sparkles, color: 'text-brass' },
};

export default function ActivityPage() {
  const me = useApp((s) => s.user);
  const lang = useApp((s) => s.lang);
  const t = useT();
  const navigate = useNavigate();

  const [notifs, setNotifs] = useState<Notif[] | null>(null);
  // reelId -> poster url (for like/comment thumbnails)
  const [posters, setPosters] = useState<Record<string, string>>({});
  // actorId -> currently following (for follow-back optimistic toggle)
  const [followState, setFollowState] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!me) return;
    let alive = true;
    (async () => {
      const list = await getNotifications(me.id);
      if (!alive) return;
      setNotifs(list);
      // seed follow state from my own following list
      const fs: Record<string, boolean> = {};
      list.forEach((n) => {
        if (n.type === 'follow' && n.actor) fs[n.actor.id] = me.following.includes(n.actor.id);
      });
      setFollowState(fs);
      // clear the unread badge (rows keep their load-time read style via local list)
      await markNotificationsRead(me.id);
      // load posters for like/comment reels
      const reelIds = Array.from(
        new Set(
          list
            .filter((n) => (n.type === 'like' || n.type === 'comment') && n.reelId)
            .map((n) => n.reelId as string)
        )
      );
      const entries = await Promise.all(
        reelIds.map(async (id) => {
          const reel = await getReel(id);
          return [id, reel?.poster] as const;
        })
      );
      if (!alive) return;
      setPosters(Object.fromEntries(entries.filter(([, p]) => !!p) as [string, string][]));
    })();
    return () => {
      alive = false;
    };
  }, [me]);

  const onFollowBack = async (actor: User) => {
    if (!me) return;
    const next = !followState[actor.id];
    setFollowState((s) => ({ ...s, [actor.id]: next })); // optimistic
    try {
      const result = await toggleFollow(actor.id, me.id);
      setFollowState((s) => ({ ...s, [actor.id]: result }));
      toast(
        result
          ? lang === 'ar'
            ? `تتابع ${loc(actor, 'displayName', 'displayNameAr', lang)}`
            : `Following ${loc(actor, 'displayName', 'displayNameAr', lang)}`
          : lang === 'ar'
          ? 'ألغيت المتابعة'
          : 'Unfollowed',
        result ? '✨' : ''
      );
    } catch {
      setFollowState((s) => ({ ...s, [actor.id]: !next })); // revert
    }
  };

  return (
    <div className="min-h-[100dvh] bg-ink-950 pb-24">
      {/* Header (safe-area top) */}
      <header className="sticky top-0 z-20 bg-ink-950 border-b border-[color:var(--hair)] px-4 pt-[calc(var(--safe-top)+12px)] pb-3">
        <h1 className="text-xl serif text-sand-50 tracking-tightest">{t('notifications')}</h1>
      </header>

      {notifs === null ? (
        <div className="grid place-items-center py-24">
          <Spinner size={28} />
        </div>
      ) : notifs.length === 0 ? (
        <EmptyState icon={<Sparkles size={40} />} title={t('noActivity')} />
      ) : (
        <ul className="px-4">
          {notifs.map((n, i) => (
            <NotifRow
              key={n.id}
              n={n}
              index={i}
              lang={lang}
              poster={n.reelId ? posters[n.reelId] : undefined}
              following={n.actor ? followState[n.actor.id] : undefined}
              onOpenReel={() => n.reelId && navigate(`/reel/${n.reelId}`)}
              onOpenActor={() => n.actor && navigate(`/u/${n.actor.username}`)}
              onFollowBack={() => n.actor && onFollowBack(n.actor)}
              followLabel={t('follow')}
              followingLabel={t('unfollow')}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function NotifRow({
  n,
  index,
  lang,
  poster,
  following,
  onOpenReel,
  onOpenActor,
  onFollowBack,
  followLabel,
  followingLabel,
}: {
  n: Notif;
  index: number;
  lang: 'en' | 'ar';
  poster?: string;
  following?: boolean;
  onOpenReel: () => void;
  onOpenActor: () => void;
  onFollowBack: () => void;
  followLabel: string;
  followingLabel: string;
}) {
  const { Icon, color } = ICONS[n.type] ?? ICONS.system;
  const actorName = useMemo(
    () => (n.actor ? loc(n.actor, 'displayName', 'displayNameAr', lang) : ''),
    [n.actor, lang]
  );
  const showThumb = (n.type === 'like' || n.type === 'comment') && !!poster;
  const isFollow = n.type === 'follow' && !!n.actor;

  return (
    <motion.li
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.035, 0.5), type: 'spring', damping: 22, stiffness: 260 }}
      className={cx(
        'flex items-center gap-3 px-1 py-3 border-b border-[color:var(--hair)]',
        !n.read && 'bg-brass/5'
      )}
    >
      {/* Avatar (actor or system badge) */}
      <button
        onClick={n.actor ? onOpenActor : undefined}
        disabled={!n.actor}
        className="relative shrink-0 active:scale-95 transition disabled:active:scale-100"
        aria-label={n.actor ? n.actor.username : 'system'}
      >
        {n.actor ? (
          <Avatar src={n.actor.avatar} size={46} />
        ) : (
          <span className="grid place-items-center rounded-full bg-brass" style={{ width: 46, height: 46 }}>
            <Sparkles size={22} className="text-ink-950" />
          </span>
        )}
        {/* type badge */}
        <span className="absolute -bottom-0.5 ltr:-right-0.5 rtl:-left-0.5 w-5 h-5 rounded-full bg-ink-900 border border-[color:var(--hair-strong)] grid place-items-center">
          <Icon size={12} className={color} fill={n.type === 'like' ? 'currentColor' : 'none'} />
        </span>
      </button>

      {/* Text */}
      <button
        onClick={n.actor ? onOpenActor : undefined}
        disabled={!n.actor}
        className="flex-1 min-w-0 text-start disabled:cursor-default"
      >
        <p className="text-[14px] leading-snug text-sand-300">
          {actorName && <span className="font-medium text-sand-50">{actorName} </span>}
          <span className="text-sand-300">{n.text}</span>
        </p>
        <p className="label text-sand-400 mt-1">{timeAgo(n.createdAt, lang)}</p>
      </button>

      {/* Trailing: reel thumbnail OR follow-back button */}
      {showThumb && (
        <button
          onClick={onOpenReel}
          className="shrink-0 w-11 h-14 rounded overflow-hidden bg-ink-900 border border-[color:var(--hair)] active:opacity-90 transition-opacity"
          aria-label="open reel"
        >
          <img src={poster} alt="" loading="lazy" className="w-full h-full object-cover" />
        </button>
      )}
      {isFollow && (
        <button
          onClick={onFollowBack}
          className={cx(
            'shrink-0 text-xs px-3.5 py-1.5 rounded-sm transition-opacity active:opacity-90',
            following ? 'btn-outline' : 'btn-brass'
          )}
        >
          {following ? followingLabel : followLabel}
        </button>
      )}
    </motion.li>
  );
}
