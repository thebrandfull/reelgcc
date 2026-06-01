import { useEffect, useRef, useState, useCallback } from 'react';
import { useApp } from '../store/app';
import { useT } from '../lib/i18n';
import { getFeed } from '../lib/repo';
import type { HydratedReel } from '../lib/types';
import { VideoReel } from '../components/reel/VideoReel';
import { Spinner } from '../components/ui';
import { cx } from '../lib/utils';

type Tab = 'following' | 'forYou';

export default function FeedPage() {
  const user = useApp((s) => s.user);
  const t = useT();
  const [tab, setTab] = useState<Tab>('forYou');
  const [reels, setReels] = useState<HydratedReel[] | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [muted, setMuted] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const seedShift = useRef(0);

  const load = useCallback(
    async (which: Tab) => {
      if (!user) return;
      setReels(null);
      const feed = await getFeed(user.id, seedShift.current);
      const filtered =
        which === 'following'
          ? feed.filter((r) => user.following.includes(r.authorId))
          : feed;
      setReels(filtered);
      setActiveIdx(0);
      containerRef.current?.scrollTo({ top: 0 });
    },
    [user]
  );

  useEffect(() => {
    load(tab);
  }, [tab, load]);

  // Track which reel is centered using IntersectionObserver.
  useEffect(() => {
    const root = containerRef.current;
    if (!root || !reels) return;
    const cells = Array.from(root.querySelectorAll<HTMLElement>('[data-reel-idx]'));
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting && e.intersectionRatio > 0.6) {
            const idx = Number((e.target as HTMLElement).dataset.reelIdx);
            setActiveIdx(idx);
          }
        });
      },
      { root, threshold: [0.6] }
    );
    cells.forEach((c) => obs.observe(c));
    return () => obs.disconnect();
  }, [reels]);

  return (
    <div className="relative h-[100dvh] w-full bg-black">
      {/* Top tab header */}
      <div className="absolute top-0 inset-x-0 z-30 pt-[calc(var(--safe-top)+10px)] pb-2 flex items-center justify-center gap-5 bg-gradient-to-b from-black/50 to-transparent pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-5">
          <button
            onClick={() => setTab('following')}
            className={cx(
              'text-[16px] font-bold transition relative',
              tab === 'following' ? 'text-white' : 'text-white/55'
            )}
          >
            {t('following')}
            {tab === 'following' && (
              <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-[2px] bg-brass" />
            )}
          </button>
          <span className="text-white/30">|</span>
          <button
            onClick={() => setTab('forYou')}
            className={cx(
              'text-[16px] font-bold transition relative',
              tab === 'forYou' ? 'text-white' : 'text-white/55'
            )}
          >
            {t('forYou')}
            {tab === 'forYou' && (
              <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-[2px] bg-brass" />
            )}
          </button>
        </div>
      </div>

      {/* Feed */}
      {reels === null ? (
        <div className="h-full grid place-items-center">
          <Spinner size={30} />
        </div>
      ) : reels.length === 0 ? (
        <div className="h-full grid place-items-center px-10 text-center">
          <div>
            <p className="text-white/70 font-semibold mb-1">
              {tab === 'following'
                ? useApp.getState().lang === 'ar'
                  ? 'تابع صنّاعاً لرؤية ريلزهم هنا'
                  : 'Follow creators to see their reels here'
                : 'No reels'}
            </p>
            <button onClick={() => setTab('forYou')} className="text-brass text-sm font-semibold">
              {t('forYou')} →
            </button>
          </div>
        </div>
      ) : (
        <div
          ref={containerRef}
          className="h-full overflow-y-scroll snap-y-mandatory no-scrollbar"
          style={{ scrollSnapType: 'y mandatory' }}
        >
          {reels.map((reel, i) => (
            <div
              key={reel.id}
              data-reel-idx={i}
              className="snap-start h-[100dvh] w-full"
              style={{ scrollSnapAlign: 'start', scrollSnapStop: 'always' }}
            >
              {/* Only mount video logic for nearby reels (perf) */}
              {Math.abs(i - activeIdx) <= 1 ? (
                <VideoReel
                  reel={reel}
                  active={i === activeIdx}
                  muted={muted}
                  onToggleMute={() => setMuted((m) => !m)}
                />
              ) : (
                <div className="w-full h-full bg-black">
                  <img src={reel.poster} alt="" className="w-full h-full object-cover opacity-90" />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
