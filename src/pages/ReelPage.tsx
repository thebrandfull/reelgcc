import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useApp } from '../store/app';
import { useT } from '../lib/i18n';
import { getReel, hydrateReel } from '../lib/repo';
import type { HydratedReel } from '../lib/types';
import { VideoReel } from '../components/reel/VideoReel';
import { Spinner } from '../components/ui';

type LoadState = { status: 'loading' } | { status: 'notFound' } | { status: 'ready'; reel: HydratedReel };

export default function ReelPage() {
  const { id } = useParams<{ id: string }>();
  const me = useApp((s) => s.user);
  const lang = useApp((s) => s.lang);
  const t = useT();
  const navigate = useNavigate();

  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    let alive = true;
    setState({ status: 'loading' });
    (async () => {
      if (!id) {
        if (alive) setState({ status: 'notFound' });
        return;
      }
      const reel = await getReel(id);
      if (!reel) {
        if (alive) setState({ status: 'notFound' });
        return;
      }
      const hydrated = await hydrateReel(reel, me?.id ?? null);
      if (alive) setState({ status: 'ready', reel: hydrated });
    })();
    return () => {
      alive = false;
    };
  }, [id, me?.id]);

  return (
    <div className="relative h-[100dvh] w-full bg-ink-950">
      {/* Top bar over the video (safe-area) */}
      <div className="absolute top-0 inset-x-0 z-30 pt-[calc(var(--safe-top)+10px)] pb-3 px-3 flex items-center gap-3 bg-gradient-to-b from-black/55 to-transparent">
        <button
          onClick={() => navigate(-1)}
          className="w-9 h-9 grid place-items-center text-white active:opacity-70 transition-opacity shrink-0"
          aria-label="back"
        >
          <ArrowLeft size={20} className="rtl:-scale-x-100" />
        </button>
        {state.status === 'ready' && (
          <span className="font-medium text-white text-[15px] truncate drop-shadow">
            @{state.reel.author.username}
          </span>
        )}
      </div>

      {state.status === 'loading' ? (
        <div className="h-full grid place-items-center">
          <Spinner size={30} />
        </div>
      ) : state.status === 'notFound' ? (
        <div className="h-full grid place-items-center px-10 text-center">
          <div className="flex flex-col items-center gap-4">
            <p className="text-sand-300 font-medium">
              {lang === 'ar' ? 'لم يتم العثور على الريل' : 'Reel not found'}
            </p>
            <button onClick={() => navigate(-1)} className="btn-brass px-5 py-2 text-sm active:opacity-90">
              {t('cancel')}
            </button>
          </div>
        </div>
      ) : (
        <div className="h-[100dvh] w-full">
          <VideoReel
            reel={state.reel}
            active={true}
            muted={muted}
            onToggleMute={() => setMuted((m) => !m)}
          />
        </div>
      )}
    </div>
  );
}
