import { useEffect, useRef, useState } from 'react';
import { Heart, Send } from 'lucide-react';
import { Sheet, Avatar, Username, Spinner, EmptyState } from '../ui';
import { useApp } from '../../store/app';
import { useT } from '../../lib/i18n';
import { getComments, addComment, toggleCommentLike } from '../../lib/repo';
import type { HydratedComment } from '../../lib/types';
import { compact, timeAgo, cx } from '../../lib/utils';
import { toast } from '../Toast';

export function CommentsSheet({
  reelId,
  open,
  onClose,
  onCountChange,
}: {
  reelId: string;
  open: boolean;
  onClose: () => void;
  onCountChange?: (n: number) => void;
}) {
  const user = useApp((s) => s.user);
  const lang = useApp((s) => s.lang);
  const t = useT();
  const [comments, setComments] = useState<HydratedComment[] | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setComments(null);
    getComments(reelId, user?.id ?? null).then(setComments);
  }, [open, reelId, user?.id]);

  const submit = async () => {
    if (!user || !text.trim() || sending) return;
    setSending(true);
    const created = await addComment(reelId, user.id, text);
    setSending(false);
    if (created) {
      setText('');
      setComments((c) => (c ? [created, ...c] : [created]));
      onCountChange?.((comments?.length ?? 0) + 1);
      toast(lang === 'ar' ? 'تم نشر التعليق' : 'Comment posted', '💬');
    }
  };

  const like = async (c: HydratedComment) => {
    if (!user) return;
    // optimistic
    setComments((list) =>
      list?.map((x) =>
        x.id === c.id
          ? {
              ...x,
              liked: !x.liked,
              likes: x.liked
                ? x.likes.filter((id) => id !== user.id)
                : [...x.likes, user.id],
            }
          : x
      ) ?? null
    );
    await toggleCommentLike(c.id, user.id);
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      height="78vh"
      title={
        <span>
          {comments ? compact(comments.length) : ''} {t('comments')}
        </span>
      }
    >
      <div className="flex flex-col h-full">
        <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-2">
          {comments === null ? (
            <div className="flex justify-center py-10">
              <Spinner />
            </div>
          ) : comments.length === 0 ? (
            <EmptyState title={lang === 'ar' ? 'كن أول من يعلّق' : 'Be the first to comment'} />
          ) : (
            <div className="flex flex-col gap-4 pb-4">
              {comments.map((c) => (
                <div key={c.id} className="flex gap-3">
                  <Avatar src={c.author.avatar} size={36} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-sm">
                      <Username
                        name={
                          lang === 'ar' && c.author.displayNameAr
                            ? c.author.displayNameAr
                            : c.author.username
                        }
                        verified={c.author.verified}
                        className="text-white/90"
                      />
                      <span className="text-white/35 text-xs">{timeAgo(c.createdAt, lang)}</span>
                    </div>
                    <p className="text-[15px] text-white/85 mt-0.5 break-words">{c.text}</p>
                  </div>
                  <button
                    onClick={() => like(c)}
                    className="flex flex-col items-center gap-0.5 pt-1 active:scale-90 transition-transform"
                    aria-label="like comment"
                  >
                    <Heart
                      size={16}
                      className={cx(c.liked ? 'text-signal-like' : 'text-sand-400')}
                      fill={c.liked ? 'currentColor' : 'none'}
                    />
                    {c.likes.length > 0 && (
                      <span className="text-[10px] text-white/40 tabular-nums">
                        {compact(c.likes.length)}
                      </span>
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* composer */}
        <div className="shrink-0 border-t border-white/10 p-3 pb-[max(12px,var(--safe-bottom))] flex items-center gap-2 bg-ink-950/80">
          {user && <Avatar src={user.avatar} size={34} />}
          <input
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            placeholder={t('addComment')}
            className="flex-1 bg-ink-800 border border-[color:var(--hair)] rounded px-4 py-2.5 text-sm outline-none focus:border-brass/50 placeholder:text-sand-400"
          />
          <button
            onClick={submit}
            disabled={!text.trim() || sending}
            className={cx(
              'w-10 h-10 rounded-full grid place-items-center transition',
              text.trim() ? 'bg-brass text-ink-950' : 'bg-ink-800 text-sand-400'
            )}
            aria-label="send comment"
          >
            {sending ? <Spinner size={16} /> : <Send size={18} />}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
