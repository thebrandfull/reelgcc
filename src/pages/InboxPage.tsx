import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PenSquare, Search } from 'lucide-react';
import { useApp } from '../store/app';
import { useT, loc } from '../lib/i18n';
import {
  getConversations,
  allUsers,
  getOrCreateConversation,
} from '../lib/repo';
import type { HydratedConversation, User } from '../lib/types';
import { Avatar, Sheet, Spinner, EmptyState, VerifiedBadge } from '../components/ui';
import { timeAgo, cx } from '../lib/utils';

export default function InboxPage() {
  const me = useApp((s) => s.user);
  const lang = useApp((s) => s.lang);
  const t = useT();
  const navigate = useNavigate();

  const [convos, setConvos] = useState<HydratedConversation[] | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [people, setPeople] = useState<User[] | null>(null);
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    if (!me) return;
    const list = await getConversations(me.id);
    setConvos(list);
  }, [me]);

  useEffect(() => {
    load();
  }, [load]);

  // Lazily load people the first time the new-message sheet opens.
  useEffect(() => {
    if (!sheetOpen || people || !me) return;
    allUsers().then((all) => setPeople(all.filter((u) => u.id !== me.id)));
  }, [sheetOpen, people, me]);

  const startChat = async (other: User) => {
    if (!me) return;
    const conv = await getOrCreateConversation(me.id, other.id);
    setSheetOpen(false);
    navigate('/inbox/' + conv.id);
  };

  if (!me) return null;

  const filteredPeople = (people ?? []).filter((u) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      u.username.toLowerCase().includes(q) ||
      u.displayName.toLowerCase().includes(q) ||
      (u.displayNameAr ?? '').includes(query.trim())
    );
  });

  return (
    <div className="min-h-[100dvh] w-full bg-ink-950 pb-24">
      {/* Title bar */}
      <header className="sticky top-0 z-30 bg-ink-950 border-b border-[color:var(--hair)] pt-[calc(var(--safe-top)+12px)] pb-3 px-4 flex items-center justify-between">
        <h1 className="text-xl serif text-sand-50 tracking-tightest">{t('messages')}</h1>
        <button
          onClick={() => setSheetOpen(true)}
          aria-label={t('send')}
          className="w-10 h-10 grid place-items-center text-sand-300 active:opacity-70 transition-opacity"
        >
          <PenSquare size={20} />
        </button>
      </header>

      {/* Conversation list */}
      {convos === null ? (
        <div className="grid place-items-center py-24">
          <Spinner size={28} />
        </div>
      ) : convos.length === 0 ? (
        <EmptyState
          icon={<PenSquare size={40} />}
          title={t('noMessages')}
          hint={lang === 'ar' ? 'ابدأ محادثة جديدة' : 'Start a new conversation'}
        />
      ) : (
        <ul className="px-4">
          {convos.map((c, i) => {
            const other = c.participants.find((p) => p.id !== me.id) ?? c.participants[0];
            if (!other) return null;
            const last = c.lastMessage;
            const preview = last
              ? last.sharedReelId && !last.text
                ? lang === 'ar'
                  ? '📎 شارك ريل'
                  : '📎 Shared a reel'
                : last.text
              : '';
            const unread = c.unread > 0;
            return (
              <motion.li
                key={c.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.03, 0.3) }}
              >
                <button
                  onClick={() => navigate('/inbox/' + c.id)}
                  className="w-full flex items-center gap-3 py-3.5 border-b border-[color:var(--hair)] active:bg-white/5 transition-colors text-start"
                >
                  <Avatar src={other.avatar} size={54} ring={unread} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="font-medium text-sand-50 truncate">
                        {loc(other, 'displayName', 'displayNameAr', lang)}
                      </span>
                      {other.verified && <VerifiedBadge size={14} />}
                    </div>
                    <p
                      className={cx(
                        'text-sm truncate',
                        unread ? 'text-sand-50 font-medium' : 'text-sand-400'
                      )}
                    >
                      {preview}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {last && (
                      <span className="label text-sand-400">
                        {timeAgo(last.createdAt, lang)}
                      </span>
                    )}
                    {unread && (
                      <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-signal-like text-[10px] font-semibold text-white grid place-items-center">
                        {c.unread > 9 ? '9+' : c.unread}
                      </span>
                    )}
                  </div>
                </button>
              </motion.li>
            );
          })}
        </ul>
      )}

      {/* New message sheet */}
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title={t('send')} height="78vh">
        <div className="px-4 pt-3 pb-2 sticky top-0 bg-ink-950 z-10">
          <div className="flex items-center gap-2 bg-ink-800 border border-[color:var(--hair)] rounded px-3 py-2 focus-within:border-brass/50 transition-colors">
            <Search size={18} className="text-sand-400 shrink-0" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="flex-1 bg-transparent outline-none text-sm text-sand-50 placeholder:text-sand-400"
            />
          </div>
        </div>
        {people === null ? (
          <div className="grid place-items-center py-16">
            <Spinner size={24} />
          </div>
        ) : filteredPeople.length === 0 ? (
          <EmptyState title={t('noResults')} />
        ) : (
          <ul className="px-4 pb-4">
            {filteredPeople.map((u) => (
              <li key={u.id}>
                <button
                  onClick={() => startChat(u)}
                  className="w-full flex items-center gap-3 py-3 border-b border-[color:var(--hair)] active:bg-white/5 transition-colors text-start"
                >
                  <Avatar src={u.avatar} size={46} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="font-medium text-sand-50 truncate">
                        {loc(u, 'displayName', 'displayNameAr', lang)}
                      </span>
                      {u.verified && <VerifiedBadge size={14} />}
                    </div>
                    <p className="text-sm text-sand-400 truncate">@{u.username}</p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Sheet>
    </div>
  );
}
