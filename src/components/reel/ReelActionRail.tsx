import { Heart, MessageCircle, Bookmark, Share2, Music2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { Avatar } from '../ui';
import { compact, cx } from '../../lib/utils';
import type { HydratedReel } from '../../lib/types';

interface Props {
  reel: HydratedReel;
  liked: boolean;
  saved: boolean;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  onLike: () => void;
  onComment: () => void;
  onSave: () => void;
  onShare: () => void;
  onAuthor: () => void;
  onSound: () => void;
}

function RailButton({
  icon,
  count,
  active,
  activeColor = 'text-signal-like',
  onClick,
  label,
}: {
  icon: React.ReactNode;
  count?: number;
  active?: boolean;
  activeColor?: string;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="flex flex-col items-center gap-1 active:scale-90 transition-transform"
    >
      <span className={cx('drop-shadow-lg', active ? activeColor : 'text-white')}>{icon}</span>
      {count !== undefined && (
        <span className="text-xs font-semibold text-white drop-shadow tabular-nums">
          {compact(count)}
        </span>
      )}
    </button>
  );
}

export function ReelActionRail(p: Props) {
  return (
    <div className="flex flex-col items-center gap-5">
      {/* author avatar w/ follow chip handled in caption; here just a tappable avatar */}
      <button onClick={p.onAuthor} className="relative active:scale-90 transition-transform mb-1">
        <Avatar src={p.reel.author.avatar} size={44} className="ring-1 ring-white/90" />
      </button>

      <RailButton
        label="like"
        onClick={p.onLike}
        active={p.liked}
        count={p.likeCount}
        icon={
          <motion.span
            key={p.liked ? 'on' : 'off'}
            initial={{ scale: 0.6 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', damping: 12, stiffness: 400 }}
          >
            <Heart size={32} fill={p.liked ? 'currentColor' : 'none'} strokeWidth={2} />
          </motion.span>
        }
      />
      <RailButton
        label="comment"
        onClick={p.onComment}
        count={p.commentCount}
        icon={<MessageCircle size={31} strokeWidth={2} />}
      />
      <RailButton
        label="save"
        onClick={p.onSave}
        active={p.saved}
        activeColor="text-brass"
        count={p.reel.saves.length}
        icon={<Bookmark size={29} fill={p.saved ? 'currentColor' : 'none'} strokeWidth={2} />}
      />
      <RailButton
        label="share"
        onClick={p.onShare}
        count={p.shareCount}
        icon={<Share2 size={30} strokeWidth={2} />}
      />

      {/* spinning sound disc */}
      <button onClick={p.onSound} aria-label="sound" className="mt-1 active:scale-90 transition-transform">
        <span className="block w-10 h-10 rounded-full bg-ink-800 border border-white/80 grid place-items-center overflow-hidden animate-spin" style={{ animationDuration: '5s' }}>
          {p.reel.sound.cover ? (
            <img src={p.reel.sound.cover} alt="" className="w-full h-full object-cover" />
          ) : (
            <Music2 size={18} className="text-white" />
          )}
        </span>
      </button>
    </div>
  );
}
