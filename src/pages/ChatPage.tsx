import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Send } from 'lucide-react';
import { useApp } from '../store/app';
import { useT, loc } from '../lib/i18n';
import {
  getMessages,
  getConversations,
  markConversationRead,
  sendMessage,
  getReel,
} from '../lib/repo';
import type { Message, Reel, User } from '../lib/types';
import { Avatar, Spinner, VerifiedBadge } from '../components/ui';
import { timeAgo, cx } from '../lib/utils';

const CANNED_REPLIES = ['🔥🔥', 'هههه', 'for sure!', 'نعم! 🙏', 'love it'];

export default function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const me = useApp((s) => s.user);
  const lang = useApp((s) => s.lang);
  const t = useT();
  const navigate = useNavigate();

  const [messages, setMessages] = useState<Message[] | null>(null);
  const [other, setOther] = useState<User | null>(null);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const replyIdx = useRef(0);
  const replyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (el) el.scrollTo({ top: el.scrollHeight, behavior });
    });
  }, []);

  // Load thread + resolve the other participant, then mark read.
  useEffect(() => {
    if (!me || !id) return;
    let active = true;
    (async () => {
      const [msgs, convos] = await Promise.all([
        getMessages(id),
        getConversations(me.id),
      ]);
      if (!active) return;
      const conv = convos.find((c) => c.id === id);
      const otherUser = conv?.participants.find((p) => p.id !== me.id) ?? null;
      setOther(otherUser);
      setMessages(msgs);
      await markConversationRead(id, me.id);
    })();
    return () => {
      active = false;
    };
  }, [me, id]);

  // Auto-scroll on initial load.
  useEffect(() => {
    if (messages) scrollToBottom('auto');
  }, [messages, scrollToBottom]);

  // Clear any pending auto-reply timer on unmount.
  useEffect(() => {
    return () => {
      if (replyTimer.current) clearTimeout(replyTimer.current);
    };
  }, []);

  const handleSend = async () => {
    if (!me || !id) return;
    const body = text.trim();
    if (!body) return;
    const sent = await sendMessage(id, me.id, body);
    if (!sent) return;
    setText('');
    setMessages((prev) => [...(prev ?? []), sent]);
    scrollToBottom('smooth');

    // Simulate the other person replying to make the DM feel alive.
    if (other) {
      setTyping(true);
      scrollToBottom('smooth');
      replyTimer.current = setTimeout(async () => {
        const reply = CANNED_REPLIES[replyIdx.current % CANNED_REPLIES.length];
        replyIdx.current += 1;
        const msg = await sendMessage(id, other.id, reply);
        setTyping(false);
        if (msg) {
          setMessages((prev) => [...(prev ?? []), msg]);
          scrollToBottom('smooth');
        }
      }, 1200);
    }
  };

  if (!me) return null;

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-ink-950">
      {/* Header */}
      <header className="shrink-0 z-30 bg-ink-950 border-b border-[color:var(--hair)] pt-[calc(var(--safe-top)+8px)] pb-2.5 px-2 flex items-center gap-2">
        <button
          onClick={() => navigate('/inbox')}
          aria-label="back"
          className="w-9 h-9 grid place-items-center text-sand-300 active:opacity-70 transition-opacity shrink-0 rtl:rotate-180"
        >
          <ArrowLeft size={22} />
        </button>
        {other ? (
          <button
            onClick={() => navigate('/u/' + other.username)}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-start active:opacity-70 transition-opacity"
          >
            <Avatar src={other.avatar} size={38} />
            <span className="flex items-center gap-1 min-w-0">
              <span className="font-medium text-sand-50 truncate">
                {loc(other, 'displayName', 'displayNameAr', lang)}
              </span>
              {other.verified && <VerifiedBadge size={15} />}
            </span>
          </button>
        ) : (
          <div className="flex-1" />
        )}
      </header>

      {/* Messages */}
      {messages === null ? (
        <div className="flex-1 grid place-items-center">
          <Spinner size={28} />
        </div>
      ) : (
        <div ref={scrollRef} className="flex-1 overflow-y-auto no-scrollbar px-3 py-4">
          <div className="flex flex-col gap-1.5">
            <AnimatePresence initial={false}>
              {messages.map((m, i) => {
                const mine = m.senderId === me.id;
                const prev = messages[i - 1];
                // Show a timestamp under the last message of a same-sender group.
                const next = messages[i + 1];
                const endOfGroup = !next || next.senderId !== m.senderId;
                const newGroup = !prev || prev.senderId !== m.senderId;
                return (
                  <motion.div
                    key={m.id}
                    layout
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: 'spring', damping: 24, stiffness: 320 }}
                    className={cx(
                      'flex flex-col max-w-[75%]',
                      mine ? 'self-end items-end' : 'self-start items-start',
                      newGroup ? 'mt-2' : 'mt-0'
                    )}
                  >
                    {m.sharedReelId ? (
                      <SharedReelCard
                        reelId={m.sharedReelId}
                        mine={mine}
                        caption={m.text}
                        onOpen={() => navigate('/reel/' + m.sharedReelId)}
                        lang={lang}
                      />
                    ) : (
                      <div
                        className={cx(
                          'px-3.5 py-2 rounded-md text-[15px] leading-snug break-words whitespace-pre-wrap',
                          mine
                            ? 'bg-brass text-ink-950 font-medium'
                            : 'bg-ink-800 border border-[color:var(--hair)] text-sand-50'
                        )}
                      >
                        {m.text}
                      </div>
                    )}
                    {endOfGroup && (
                      <span className="label text-sand-400 px-1 mt-0.5">
                        {timeAgo(m.createdAt, lang)}
                      </span>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {/* Typing indicator */}
            <AnimatePresence>
              {typing && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="self-start bg-ink-800 border border-[color:var(--hair)] rounded-md px-4 py-3 mt-2 flex items-center gap-1.5"
                >
                  {[0, 1, 2].map((d) => (
                    <motion.span
                      key={d}
                      className="w-1.5 h-1.5 rounded-full bg-sand-400"
                      animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
                      transition={{ duration: 1, repeat: Infinity, delay: d * 0.18 }}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* Composer */}
      <div className="shrink-0 bg-ink-950 border-t border-[color:var(--hair)] px-3 pt-2.5 pb-[calc(var(--safe-bottom)+10px)] flex items-center gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder={t('typeMessage')}
          className="flex-1 bg-ink-800 border border-[color:var(--hair)] rounded px-4 py-2.5 text-[15px] text-sand-50 outline-none placeholder:text-sand-400 focus:border-brass/50 transition-colors"
        />
        <button
          onClick={handleSend}
          disabled={!text.trim()}
          aria-label={t('send')}
          className="w-11 h-11 grid place-items-center rounded-full bg-brass text-ink-950 active:opacity-90 transition-opacity disabled:opacity-40 shrink-0"
        >
          <Send size={20} className="rtl:-scale-x-100" />
        </button>
      </div>
    </div>
  );
}

/** Lazily resolves a shared reel and renders a tappable mini card. */
function SharedReelCard({
  reelId,
  mine,
  caption,
  onOpen,
  lang,
}: {
  reelId: string;
  mine: boolean;
  caption?: string;
  onOpen: () => void;
  lang: 'en' | 'ar';
}) {
  const [reel, setReel] = useState<Reel | null>(null);

  useEffect(() => {
    let active = true;
    getReel(reelId).then((r) => {
      if (active) setReel(r ?? null);
    });
    return () => {
      active = false;
    };
  }, [reelId]);

  const snippet = reel ? loc(reel, 'caption', 'captionAr', lang) : '';

  return (
    <button
      onClick={onOpen}
      className={cx(
        'w-48 rounded overflow-hidden text-start active:opacity-90 transition-opacity border border-[color:var(--hair)]',
        mine ? 'bg-ink-900' : 'bg-ink-800'
      )}
    >
      <div className="aspect-[9/16] max-h-44 w-full bg-ink-900 overflow-hidden relative">
        {reel ? (
          <img
            src={(reel as Reel & { photoPoster?: string }).photoPoster ?? reel.poster}
            alt=""
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full grid place-items-center">
            <Spinner size={18} />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
      </div>
      <div className="px-2.5 py-2">
        <p className="label text-sand-400 mb-1">
          {lang === 'ar' ? '📎 شارك ريل' : '📎 Shared a reel'}
        </p>
        {(caption || snippet) && (
          <p className="text-xs line-clamp-2 text-sand-300">
            {caption || snippet}
          </p>
        )}
      </div>
    </button>
  );
}
