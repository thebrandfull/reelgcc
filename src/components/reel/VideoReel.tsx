import { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Play, Volume2, VolumeX, MapPin, Music2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { HydratedReel } from '../../lib/types';
import { useApp } from '../../store/app';
import { useT } from '../../lib/i18n';
import { toggleLike, toggleSave, toggleFollow } from '../../lib/repo';
import { compact, cx } from '../../lib/utils';
import { ReelActionRail } from './ReelActionRail';
import { CommentsSheet } from './CommentsSheet';
import { ShareSheet } from './ShareSheet';
import { toast } from '../Toast';

interface Props {
  reel: HydratedReel;
  active: boolean; // is this the currently visible reel
  muted: boolean;
  onToggleMute: () => void;
}

export function VideoReel({ reel, active, muted, onToggleMute }: Props) {
  const user = useApp((s) => s.user);
  const lang = useApp((s) => s.lang);
  const t = useT();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);

  const [liked, setLiked] = useState(reel.liked);
  const [saved, setSaved] = useState(reel.saved);
  const [following, setFollowing] = useState(reel.following);
  const [likeCount, setLikeCount] = useState(reel.likes.length);
  const [shareCount, setShareCount] = useState(reel.shares);
  const [commentCount, setCommentCount] = useState(reel.commentCount);

  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [showHeart, setShowHeart] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const photoPoster = (reel as HydratedReel & { photoPoster?: string }).photoPoster;

  // Play/pause driven by visibility.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (active && !paused) {
      v.play().catch(() => {
        /* autoplay can be blocked until interaction; poster stays up */
      });
    } else {
      v.pause();
    }
  }, [active, paused, videoReady]);

  // Reset when this reel leaves the viewport.
  useEffect(() => {
    if (!active && videoRef.current) {
      videoRef.current.currentTime = 0;
      setPaused(false);
    }
  }, [active]);

  const onTimeUpdate = useCallback(() => {
    const v = videoRef.current;
    if (v && v.duration) setProgress((v.currentTime / v.duration) * 100);
  }, []);

  const doLike = useCallback(
    async (viaDoubleTap = false) => {
      if (!user) return;
      const next = viaDoubleTap ? true : !liked;
      if (viaDoubleTap && liked) {
        // double-tap when already liked → just show the heart
        setShowHeart(true);
        setTimeout(() => setShowHeart(false), 700);
        return;
      }
      setLiked(next);
      setLikeCount((c) => c + (next ? 1 : -1));
      if (next) {
        setShowHeart(true);
        setTimeout(() => setShowHeart(false), 700);
      }
      await toggleLike(reel.id, user.id);
    },
    [user, liked, reel.id]
  );

  const doSave = async () => {
    if (!user) return;
    const next = !saved;
    setSaved(next);
    await toggleSave(reel.id, user.id);
    toast(next ? (lang === 'ar' ? 'تم الحفظ' : 'Saved') : lang === 'ar' ? 'أُزيل الحفظ' : 'Removed', next ? '🔖' : '');
  };

  const doFollow = async () => {
    if (!user) return;
    const next = !following;
    setFollowing(next);
    await toggleFollow(reel.author.id, user.id);
    toast(
      next
        ? lang === 'ar'
          ? `تتابع ${reel.author.displayName}`
          : `Following ${reel.author.displayName}`
        : lang === 'ar'
        ? 'ألغيت المتابعة'
        : 'Unfollowed',
      next ? '✨' : ''
    );
  };

  const tapTimer = useRef<number | null>(null);
  const handleTap = () => {
    if (tapTimer.current) {
      window.clearTimeout(tapTimer.current);
      tapTimer.current = null;
      doLike(true); // double tap
    } else {
      tapTimer.current = window.setTimeout(() => {
        tapTimer.current = null;
        setPaused((p) => !p); // single tap = play/pause
      }, 230);
    }
  };

  const caption = lang === 'ar' && reel.captionAr ? reel.captionAr : reel.caption;
  const isMe = user?.id === reel.author.id;

  return (
    <div className="relative w-full h-full bg-black overflow-hidden select-none">
      {/* Poster layers: gradient (always) + photo (enhancement) under the video */}
      <div className="absolute inset-0">
        <img src={reel.poster} alt="" className="w-full h-full object-cover" />
        {photoPoster && !videoFailed && (
          <img
            src={photoPoster}
            alt=""
            className={cx(
              'absolute inset-0 w-full h-full object-cover transition-opacity duration-500',
              videoReady ? 'opacity-0' : 'opacity-100'
            )}
          />
        )}
      </div>

      {/* Video */}
      {!videoFailed && (
        <video
          ref={videoRef}
          src={reel.videoUrl}
          poster={photoPoster || reel.poster}
          className={cx(
            'absolute inset-0 w-full h-full object-cover transition-opacity duration-500',
            videoReady ? 'opacity-100' : 'opacity-0'
          )}
          loop
          muted={muted}
          playsInline
          preload={active ? 'auto' : 'metadata'}
          onLoadedData={() => setVideoReady(true)}
          onTimeUpdate={onTimeUpdate}
          onError={() => setVideoFailed(true)}
        />
      )}

      {/* Tap surface */}
      <button
        className="absolute inset-0 z-10"
        onClick={handleTap}
        aria-label="play / pause"
      />

      {/* paused indicator */}
      <AnimatePresence>
        {paused && (
          <motion.div
            className="absolute inset-0 z-10 grid place-items-center pointer-events-none"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
          >
            <Play size={64} className="text-white/80 drop-shadow-lg" fill="currentColor" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* double-tap heart */}
      <AnimatePresence>
        {showHeart && (
          <motion.div
            className="absolute inset-0 z-10 grid place-items-center pointer-events-none"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 1.4, opacity: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Heart size={116} className="text-signal-like drop-shadow-2xl" fill="currentColor" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* top gradient + mute */}
      <div className="absolute top-0 inset-x-0 h-24 bg-gradient-to-b from-black/50 to-transparent z-10 pointer-events-none" />
      <button
        onClick={onToggleMute}
        className="absolute top-[calc(var(--safe-top)+12px)] z-20 ltr:right-3 rtl:left-3 w-9 h-9 rounded-full bg-black/40 border border-white/15 grid place-items-center active:scale-90 transition"
        aria-label="mute"
      >
        {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
      </button>

      {/* bottom gradient */}
      <div className="absolute bottom-0 inset-x-0 h-60 bg-gradient-to-t from-black/85 via-black/30 to-transparent z-10 pointer-events-none" />

      {/* RIGHT action rail */}
      <div className="absolute z-20 bottom-[calc(var(--nav-h)+18px)] ltr:right-2.5 rtl:left-2.5">
        <ReelActionRail
          reel={reel}
          liked={liked}
          saved={saved}
          likeCount={likeCount}
          commentCount={commentCount}
          shareCount={shareCount}
          onLike={() => doLike(false)}
          onComment={() => setCommentsOpen(true)}
          onSave={doSave}
          onShare={() => setShareOpen(true)}
          onAuthor={() => navigate(`/u/${reel.author.username}`)}
          onSound={() => toast(`🎵 ${reel.sound.title} — ${reel.sound.artist}`)}
        />
      </div>

      {/* BOTTOM caption block */}
      <div className="absolute z-20 bottom-[calc(var(--nav-h)+18px)] ltr:left-3 rtl:right-3 ltr:right-20 rtl:left-20 max-w-[78%]">
        <div className="flex items-center gap-2 mb-2">
          <button
            onClick={() => navigate(`/u/${reel.author.username}`)}
            className="font-bold text-[15px] flex items-center gap-1 drop-shadow"
          >
            @{reel.author.username}
            {reel.author.verified && <span className="text-brass">✓</span>}
          </button>
          {!isMe && (
            <button
              onClick={doFollow}
              className={cx(
                'text-xs font-bold px-3 py-1 rounded-full border transition active:scale-95',
                following
                  ? 'border-white/40 text-white/80'
                  : 'border-white bg-white/0 text-white'
              )}
            >
              {following ? t('unfollow') : t('follow')}
            </button>
          )}
        </div>

        <p
          className={cx('text-[14px] leading-snug drop-shadow text-white/95', !expanded && 'line-clamp-2')}
          onClick={() => setExpanded((e) => !e)}
        >
          {caption}
        </p>
        {reel.hashtags.length > 0 && (
          <p className="text-[13px] text-brass-light font-medium mt-1 drop-shadow line-clamp-1">
            {reel.hashtags.map((h) => `#${h}`).join(' ')}
          </p>
        )}

        <div className="flex items-center gap-3 mt-2 text-[12px] text-white/80">
          <span className="flex items-center gap-1 min-w-0">
            <Music2 size={13} className="shrink-0" />
            <span className="truncate max-w-[160px]">
              {reel.sound.title} · {reel.sound.artist}
            </span>
          </span>
          {reel.location && (
            <span className="flex items-center gap-1">
              <MapPin size={13} /> {reel.location}
            </span>
          )}
        </div>

        <p className="text-[11px] text-white/50 mt-1">
          {compact(reel.viewsBase + likeCount)} {t('views')}
        </p>
      </div>

      {/* progress */}
      <div className="absolute bottom-[var(--nav-h)] inset-x-0 z-20 h-[3px] bg-white/15">
        <div
          className="h-full bg-brass transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      <CommentsSheet
        reelId={reel.id}
        open={commentsOpen}
        onClose={() => setCommentsOpen(false)}
        onCountChange={setCommentCount}
      />
      <ShareSheet
        reelId={reel.id}
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        onShared={setShareCount}
      />
    </div>
  );
}
