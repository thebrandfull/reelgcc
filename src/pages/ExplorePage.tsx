import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  X,
  TrendingUp,
  Flame,
  Play,
  Heart,
  Hash,
  Music2,
} from 'lucide-react';
import { useApp } from '../store/app';
import { useT } from '../lib/i18n';
import {
  search,
  getExploreReels,
  getTrendingHashtags,
  allSounds,
  toggleFollow,
} from '../lib/repo';
import type { User, Reel, Sound } from '../lib/types';
import { Avatar, Spinner, EmptyState, VerifiedBadge } from '../components/ui';
import { toast } from '../components/Toast';
import { compact, cx } from '../lib/utils';

type ResultTab = 'top' | 'accounts' | 'sounds' | 'hashtags';
type SearchResults = {
  users: User[];
  reels: Reel[];
  hashtags: { tag: string; count: number }[];
};

/** Language-appropriate display name for a user (RTL-aware). */
function dispName(u: User, lang: 'en' | 'ar'): string {
  return lang === 'ar' && u.displayNameAr ? u.displayNameAr : u.displayName;
}

const fade = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.2 },
};

export default function ExplorePage() {
  const me = useApp((s) => s.user);
  const lang = useApp((s) => s.lang);
  const t = useT();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const debounced = useDebounced(query, 250);

  // ---- Discovery data (empty-query state) ----
  const [trending, setTrending] = useState<
    { tag: string; count: number; views: number }[] | null
  >(null);
  const [explore, setExplore] = useState<Reel[] | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([getTrendingHashtags(8), getExploreReels()]).then(
      ([tags, reels]) => {
        if (!alive) return;
        setTrending(tags);
        setExplore(reels);
      }
    );
    return () => {
      alive = false;
    };
  }, []);

  // ---- Sounds (loaded once, filtered client-side) ----
  const [sounds, setSounds] = useState<Sound[]>([]);
  useEffect(() => {
    let alive = true;
    allSounds().then((s) => alive && setSounds(s));
    return () => {
      alive = false;
    };
  }, []);

  // ---- Search results state ----
  const [results, setResults] = useState<SearchResults | null>(null);
  const [searching, setSearching] = useState(false);
  const [tab, setTab] = useState<ResultTab>('top');

  // Single entry point for query changes — also resets the result tab so a
  // brand-new search always opens on "Top".
  const onQueryChange = (next: string) => {
    setQuery(next);
    setTab('top');
  };

  useEffect(() => {
    const q = debounced.trim();
    if (!q) {
      setResults(null);
      setSearching(false);
      return;
    }
    let alive = true;
    setSearching(true);
    search(q).then((r) => {
      if (!alive) return;
      setResults(r);
      setSearching(false);
    });
    return () => {
      alive = false;
    };
  }, [debounced]);

  const matchedSounds = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    if (!q) return [];
    return sounds.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.artist.toLowerCase().includes(q)
    );
  }, [sounds, debounced]);

  const showingResults = query.trim().length > 0;

  return (
    <div className="h-[100dvh] w-full overflow-y-auto no-scrollbar bg-ink-950">
      {/* ===== Sticky search bar ===== */}
      <div className="sticky top-0 z-30 bg-ink-950 pt-[calc(var(--safe-top)+12px)] px-4 pb-3 border-b border-[color:var(--hair)]">
        <div className="flex items-center gap-2 rounded bg-ink-850 border border-[color:var(--hair)] px-4 h-11">
          <Search size={18} className="text-sand-400 shrink-0" />
          <input
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="flex-1 bg-transparent text-[15px] text-sand-50 placeholder:text-sand-400 outline-none min-w-0"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
          <AnimatePresence>
            {query && (
              <motion.button
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                onClick={() => onQueryChange('')}
                className="shrink-0 grid place-items-center w-6 h-6 rounded-full bg-white/10 active:scale-90 transition"
                aria-label="clear"
              >
                <X size={14} className="text-sand-300" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Result tabs */}
        <AnimatePresence>
          {showingResults && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="flex items-center gap-1.5 pt-3 no-scrollbar overflow-x-auto">
                {(
                  [
                    ['top', t('topResults')],
                    ['accounts', t('accounts')],
                    ['sounds', t('sounds')],
                    ['hashtags', t('hashtags')],
                  ] as [ResultTab, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setTab(key)}
                    className={cx(
                      'relative px-3.5 py-1.5 rounded text-[13px] font-semibold whitespace-nowrap transition-colors',
                      tab === key
                        ? 'text-sand-50 bg-ink-800 border border-[color:var(--hair)]'
                        : 'text-sand-400 active:scale-95'
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ===== Body ===== */}
      <div className="px-4 pb-24 pt-3">
        <AnimatePresence mode="wait">
          {!showingResults ? (
            <motion.div key="discover" {...fade}>
              <Discovery
                trending={trending}
                explore={explore}
                onTag={(tag) => setQuery(tag)}
                onReel={(id) => navigate(`/reel/${id}`)}
              />
            </motion.div>
          ) : searching && !results ? (
            <motion.div
              key="loading"
              {...fade}
              className="grid place-items-center py-20"
            >
              <Spinner size={28} />
            </motion.div>
          ) : (
            <motion.div key={`results-${tab}`} {...fade}>
              <Results
                tab={tab}
                results={results}
                sounds={matchedSounds}
                me={me}
                lang={lang}
                t={t}
                onUser={(u) => navigate(`/u/${u}`)}
                onReel={(id) => navigate(`/reel/${id}`)}
                onTag={(tag) => setQuery(tag)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ============================================================= */
/* Discovery (empty query)                                        */
/* ============================================================= */

function Discovery({
  trending,
  explore,
  onTag,
  onReel,
}: {
  trending: { tag: string; count: number; views: number }[] | null;
  explore: Reel[] | null;
  onTag: (tag: string) => void;
  onReel: (id: string) => void;
}) {
  const t = useT();

  return (
    <div className="space-y-5">
      {/* Trending header */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Flame size={14} className="text-brass shrink-0" />
          <h2 className="label-brass">{t('trending')}</h2>
          <TrendingUp size={15} className="text-sand-400" />
        </div>

        {trending === null ? (
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-9 w-28 rounded bg-white/5 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {trending.map((h, i) => (
              <motion.button
                key={h.tag}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.03 }}
                onClick={() => onTag(`#${h.tag}`)}
                className="group flex items-center gap-2 rounded bg-ink-850 border border-[color:var(--hair)] px-3.5 py-2 active:scale-95 transition-colors hover:bg-ink-800"
              >
                <Hash size={14} className="text-brass shrink-0" />
                <span className="text-[13.5px] font-semibold text-sand-200">
                  {h.tag}
                </span>
                <span className="text-[11px] font-semibold text-sand-400 tabular-nums">
                  {compact(h.views)}
                </span>
              </motion.button>
            ))}
          </div>
        )}
      </div>

      {/* Explore masonry grid */}
      {explore === null ? (
        <div className="grid place-items-center py-16">
          <Spinner size={26} />
        </div>
      ) : explore.length === 0 ? (
        <EmptyState icon={<Search size={30} />} title={t('noResults')} />
      ) : (
        <div className="columns-2 gap-px [&>*]:mb-px">
          {explore.map((reel, i) => (
            <ExploreCell key={reel.id} reel={reel} index={i} onReel={onReel} />
          ))}
        </div>
      )}
    </div>
  );
}

function ExploreCell({
  reel,
  index,
  onReel,
}: {
  reel: Reel;
  index: number;
  onReel: (id: string) => void;
}) {
  // Alternate aspect ratios for a real masonry rhythm.
  const tall = index % 3 === 0;
  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: Math.min(index * 0.02, 0.4) }}
      onClick={() => onReel(reel.id)}
      className={cx(
        'group relative block w-full break-inside-avoid overflow-hidden rounded bg-ink-900 active:scale-[0.98] transition',
        tall ? 'aspect-[9/16]' : 'aspect-[3/4]'
      )}
    >
      <img
        src={reel.poster}
        alt=""
        loading="lazy"
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent" />
      <span className="absolute top-2 right-2 grid place-items-center w-7 h-7 rounded-full bg-black/40">
        <Play size={13} className="text-white fill-white ms-[1px]" />
      </span>
      <div className="absolute bottom-2 inset-x-2 flex items-center gap-1 text-white">
        <Heart size={13} className="fill-white shrink-0" />
        <span className="text-[12px] font-semibold tabular-nums">
          {compact(reel.likes.length)}
        </span>
      </div>
    </motion.button>
  );
}

/* ============================================================= */
/* Results (active query)                                         */
/* ============================================================= */

function Results({
  tab,
  results,
  sounds,
  me,
  lang,
  t,
  onUser,
  onReel,
  onTag,
}: {
  tab: ResultTab;
  results: SearchResults | null;
  sounds: Sound[];
  me: User | null;
  lang: 'en' | 'ar';
  t: ReturnType<typeof useT>;
  onUser: (username: string) => void;
  onReel: (id: string) => void;
  onTag: (tag: string) => void;
}) {
  const users = results?.users ?? [];
  const reels = results?.reels ?? [];
  const hashtags = results?.hashtags ?? [];

  const empty =
    tab === 'accounts'
      ? users.length === 0
      : tab === 'sounds'
      ? sounds.length === 0
      : tab === 'hashtags'
      ? hashtags.length === 0
      : users.length === 0 && reels.length === 0;

  if (empty) return <EmptyState icon={<Search size={30} />} title={t('noResults')} />;

  if (tab === 'accounts') {
    return (
      <div className="space-y-1">
        {users.map((u) => (
          <AccountRow key={u.id} user={u} me={me} lang={lang} t={t} onUser={onUser} />
        ))}
      </div>
    );
  }

  if (tab === 'sounds') {
    return (
      <div className="space-y-1">
        {sounds.map((s) => (
          <SoundRow key={s.id} sound={s} t={t} />
        ))}
      </div>
    );
  }

  if (tab === 'hashtags') {
    return (
      <div className="space-y-1.5">
        {hashtags.map((h) => (
          <button
            key={h.tag}
            onClick={() => onTag(`#${h.tag}`)}
            className="w-full flex items-center gap-3 rounded bg-ink-850 border border-[color:var(--hair)] px-3 py-3 active:scale-[0.99] transition-colors text-start"
          >
            <span className="grid place-items-center w-11 h-11 rounded-full bg-ink-800 text-brass shrink-0">
              <Hash size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-sand-50 truncate">#{h.tag}</p>
              <p className="text-[12px] text-sand-400 tabular-nums">
                {compact(h.count)} {t('reels')}
              </p>
            </div>
          </button>
        ))}
      </div>
    );
  }

  // ---- Top: blended view ----
  return (
    <div className="space-y-5">
      {users.length > 0 && (
        <div className="space-y-1">
          {users.slice(0, 3).map((u) => (
            <AccountRow key={u.id} user={u} me={me} lang={lang} t={t} onUser={onUser} />
          ))}
        </div>
      )}
      {reels.length > 0 && (
        <div className="columns-2 gap-px [&>*]:mb-px">
          {reels.map((reel, i) => (
            <ExploreCell key={reel.id} reel={reel} index={i} onReel={onReel} />
          ))}
        </div>
      )}
    </div>
  );
}

function AccountRow({
  user,
  me,
  lang,
  t,
  onUser,
}: {
  user: User;
  me: User | null;
  lang: 'en' | 'ar';
  t: ReturnType<typeof useT>;
  onUser: (username: string) => void;
}) {
  const isSelf = me?.id === user.id;
  const [following, setFollowing] = useState(
    !!me && user.followers.includes(me.id)
  );
  const [count, setCount] = useState(user.followers.length);
  const [busy, setBusy] = useState(false);

  const onFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!me || isSelf || busy) return;
    // Optimistic toggle.
    const next = !following;
    setFollowing(next);
    setCount((c) => c + (next ? 1 : -1));
    setBusy(true);
    try {
      const real = await toggleFollow(user.id, me.id);
      setFollowing(real);
      toast(
        real
          ? `${t('follow')} · ${dispName(user, lang)}`
          : t('unfollow'),
        real ? '✨' : '👋'
      );
    } catch {
      // Roll back on failure.
      setFollowing(!next);
      setCount((c) => c + (next ? -1 : 1));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      onClick={() => onUser(user.username)}
      className="w-full flex items-center gap-3 rounded px-2 py-2 active:bg-white/5 transition-colors text-start"
    >
      <Avatar src={user.avatar} size={48} />
      <div className="min-w-0 flex-1">
        <span className="flex items-center gap-1 font-semibold text-sand-50 truncate">
          <span className="truncate">
            {dispName(user, lang)}
          </span>
          {user.verified && <VerifiedBadge />}
        </span>
        <p className="text-[12.5px] text-sand-400 truncate">
          @{user.username} · {compact(count)} {t('followers')}
        </p>
      </div>
      {!isSelf && (
        <span
          onClick={onFollow}
          className={cx(
            'shrink-0 px-4 py-1.5 rounded-sm text-[13px] transition active:scale-95',
            following ? 'btn-outline' : 'btn-brass'
          )}
        >
          {following ? t('unfollow') : t('follow')}
        </span>
      )}
    </button>
  );
}

function SoundRow({ sound, t }: { sound: Sound; t: ReturnType<typeof useT> }) {
  return (
    <button
      onClick={() => toast(`${sound.title} — ${sound.artist}`, '🎵')}
      className="w-full flex items-center gap-3 rounded px-2 py-2 active:bg-white/5 transition-colors text-start"
    >
      <span className="relative grid place-items-center w-12 h-12 rounded overflow-hidden bg-ink-900 border border-[color:var(--hair)] shrink-0">
        {sound.cover ? (
          <img
            src={sound.cover}
            alt=""
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : null}
        <Music2 size={18} className="relative text-white drop-shadow" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-sand-50 truncate">{sound.title}</p>
        <p className="text-[12.5px] text-sand-400 truncate">{sound.artist}</p>
      </div>
      <span className="shrink-0 text-[12px] font-semibold text-sand-400 tabular-nums">
        {compact(sound.usageCount)} {t('usedBy')}
      </span>
    </button>
  );
}

/* ============================================================= */
/* Hooks                                                          */
/* ============================================================= */

function useDebounced<T>(value: T, delay: number): T {
  const [v, setV] = useState(value);
  const ref = useRef(value);
  ref.current = value;
  useEffect(() => {
    const id = setTimeout(() => setV(ref.current), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return v;
}
