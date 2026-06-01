import { useEffect, useState } from 'react';
import { Link2, Send, Check } from 'lucide-react';
import { Sheet, Avatar, Spinner } from '../ui';
import { useApp } from '../../store/app';
import { allUsers, getOrCreateConversation, sendMessage, registerShare } from '../../lib/repo';
import type { User } from '../../lib/types';
import { toast } from '../Toast';

export function ShareSheet({
  reelId,
  open,
  onClose,
  onShared,
}: {
  reelId: string;
  open: boolean;
  onClose: () => void;
  onShared?: (n: number) => void;
}) {
  const user = useApp((s) => s.user);
  const lang = useApp((s) => s.lang);
  const [users, setUsers] = useState<User[] | null>(null);
  const [sentTo, setSentTo] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSentTo(new Set());
    setCopied(false);
    allUsers().then((all) => setUsers(all.filter((u) => u.id !== user?.id).slice(0, 18)));
  }, [open, user?.id]);

  const sendToUser = async (target: User) => {
    if (!user || sentTo.has(target.id)) return;
    const conv = await getOrCreateConversation(user.id, target.id);
    await sendMessage(conv.id, user.id, '', reelId);
    const n = await registerShare(reelId);
    onShared?.(n);
    setSentTo((s) => new Set(s).add(target.id));
    toast(lang === 'ar' ? `تم الإرسال إلى ${target.displayName}` : `Sent to ${target.displayName}`, '📤');
  };

  const copyLink = async () => {
    const url = `${location.origin}/reel/${reelId}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      /* clipboard may be blocked; still show success UX */
    }
    setCopied(true);
    const n = await registerShare(reelId);
    onShared?.(n);
    toast(lang === 'ar' ? 'تم نسخ الرابط' : 'Link copied', '🔗');
  };

  const nativeShare = async () => {
    const url = `${location.origin}/reel/${reelId}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'ReelGCC', url });
        const n = await registerShare(reelId);
        onShared?.(n);
      } catch {
        /* user cancelled */
      }
    } else {
      copyLink();
    }
  };

  return (
    <Sheet open={open} onClose={onClose} height="56vh" title={lang === 'ar' ? 'مشاركة' : 'Share to'}>
      <div className="p-4">
        {/* quick actions */}
        <div className="flex gap-3 mb-5">
          <button
            onClick={copyLink}
            className="flex-1 flex flex-col items-center gap-2 py-3 rounded bg-ink-850 border border-[color:var(--hair)] active:opacity-90 transition"
          >
            <span className="w-11 h-11 rounded-full bg-ink-700 grid place-items-center">
              {copied ? <Check size={20} className="text-brass" /> : <Link2 size={20} />}
            </span>
            <span className="text-xs text-white/70">{lang === 'ar' ? 'نسخ الرابط' : 'Copy link'}</span>
          </button>
          <button
            onClick={nativeShare}
            className="flex-1 flex flex-col items-center gap-2 py-3 rounded bg-ink-850 border border-[color:var(--hair)] active:opacity-90 transition"
          >
            <span className="w-11 h-11 rounded-full bg-brass text-ink-950 grid place-items-center">
              <Send size={20} />
            </span>
            <span className="text-xs text-white/70">{lang === 'ar' ? 'مشاركة' : 'Share via…'}</span>
          </button>
        </div>

        <p className="text-xs text-white/40 font-semibold mb-3 uppercase tracking-wide">
          {lang === 'ar' ? 'إرسال إلى' : 'Send to'}
        </p>
        {users === null ? (
          <div className="flex justify-center py-6">
            <Spinner />
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-4">
            {users.map((u) => (
              <button
                key={u.id}
                onClick={() => sendToUser(u)}
                className="flex flex-col items-center gap-1.5 active:scale-95 transition"
              >
                <Avatar src={u.avatar} size={56} />
                <span className="text-[11px] text-white/60 truncate w-full text-center">
                  {u.username}
                </span>
                {sentTo.has(u.id) ? (
                  <span className="text-[10px] text-brass font-semibold flex items-center gap-0.5">
                    <Check size={11} /> {lang === 'ar' ? 'أُرسل' : 'Sent'}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        )}
      </div>
    </Sheet>
  );
}
