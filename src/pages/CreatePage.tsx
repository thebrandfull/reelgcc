import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  UploadCloud,
  RefreshCw,
  Trash2,
  Music2,
  MapPin,
  Hash,
  X,
  Sparkles,
  Check,
} from 'lucide-react';
import { useApp } from '../store/app';
import { useT } from '../lib/i18n';
import { createReel, allSounds } from '../lib/repo';
import type { Sound } from '../lib/types';
import { Sheet, Spinner } from '../components/ui';
import { toast } from '../components/Toast';
import { cx, uid } from '../lib/utils';
import { gradientPoster, sampleVideo, hashString } from '../lib/assets';

// ===== Create / compose a new reel =====
// The hero is the 9:16 media picker. We persist a *real* reel via createReel,
// so it shows on the profile grid and (thanks to recency ranking) the feed.

const INPUT_CLS =
  'bg-ink-800 border border-[color:var(--hair)] rounded px-4 py-3.5 outline-none focus:border-brass/50 placeholder:text-sand-400 w-full transition-colors';

const ease = [0.22, 1, 0.36, 1] as const;

/** Pull #tags out of a free-text blob; returns tags without the leading '#'. */
function parseHashtags(text: string): string[] {
  const out: string[] = [];
  const re = /#([\p{L}\p{N}_]+)/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) out.push(m[1].toLowerCase());
  return out;
}

export default function CreatePage() {
  const me = useApp((s) => s.user);
  const lang = useApp((s) => s.lang);
  const t = useT();
  const navigate = useNavigate();

  // ---- Media ----
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLVideoElement>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [poster, setPoster] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  // Stable per-compose seed so a "post with a cover" still looks unique &
  // complete. Generated once (lazy init) via the project's id helper — no
  // impure Math.random at render time.
  const [seed] = useState(() => uid('create'));

  // ---- Text fields ----
  const [caption, setCaption] = useState('');
  const [tagDraft, setTagDraft] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [location, setLocation] = useState('');

  // ---- Sound ----
  const [sounds, setSounds] = useState<Sound[]>([]);
  const [sound, setSound] = useState<Sound | null>(null);
  const [soundSheet, setSoundSheet] = useState(false);

  // ---- Publish ----
  const [publishing, setPublishing] = useState(false);

  // Load sounds; default to the "Original audio" one, else the first.
  useEffect(() => {
    let alive = true;
    allSounds().then((list) => {
      if (!alive) return;
      setSounds(list);
      const original = list.find((s) => s.original) ?? list[0] ?? null;
      setSound(original);
    });
    return () => {
      alive = false;
    };
  }, []);

  // Revoke any object URL we created when it's replaced or on unmount.
  useEffect(() => {
    return () => {
      if (videoUrl && videoUrl.startsWith('blob:')) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  function openPicker() {
    fileInputRef.current?.click();
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    // Allow re-picking the same file next time.
    e.target.value = '';
    if (!file) return;
    if (videoUrl && videoUrl.startsWith('blob:')) URL.revokeObjectURL(videoUrl);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setFileName(file.name);
    // Seed a guaranteed poster immediately; upgrade to a real frame on load.
    setPoster(gradientPoster(seed));
  }

  /** Draw the current preview frame to a canvas → JPEG data URI for the poster.
   *  Local object URLs are same-origin so the canvas stays untainted. */
  function capturePoster() {
    const video = previewRef.current;
    if (!video) return;
    try {
      const w = video.videoWidth;
      const h = video.videoHeight;
      if (!w || !h) return;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, w, h);
      const data = canvas.toDataURL('image/jpeg', 0.82);
      if (data && data.startsWith('data:image/jpeg')) setPoster(data);
    } catch {
      // Tainted / unsupported — keep the gradient fallback already set.
      setPoster((p) => p ?? gradientPoster(seed));
    }
  }

  function clearMedia() {
    if (videoUrl && videoUrl.startsWith('blob:')) URL.revokeObjectURL(videoUrl);
    setVideoUrl(null);
    setPoster(null);
    setFileName(null);
  }

  function commitTagDraft() {
    const parsed = parseHashtags(tagDraft);
    // Also accept a bare word (no '#') typed before space/enter.
    const bare = tagDraft.trim().replace(/^#/, '').toLowerCase();
    const candidates = parsed.length ? parsed : bare ? [bare.replace(/[^\p{L}\p{N}_]/gu, '')] : [];
    if (!candidates.length) {
      setTagDraft('');
      return;
    }
    setTags((prev) => {
      const next = [...prev];
      for (const c of candidates) if (c && !next.includes(c)) next.push(c);
      return next.slice(0, 30);
    });
    setTagDraft('');
  }

  function onTagKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ' ' || e.key === ',') {
      e.preventDefault();
      commitTagDraft();
    } else if (e.key === 'Backspace' && !tagDraft && tags.length) {
      setTags((prev) => prev.slice(0, -1));
    }
  }

  function removeTag(tag: string) {
    setTags((prev) => prev.filter((x) => x !== tag));
  }

  const canPublish = caption.trim().length > 0 && !publishing;

  async function onPublish() {
    if (!canPublish) return;
    if (!me) {
      toast(t('login'), '⚠️');
      navigate('/auth');
      return;
    }
    // Merge any hashtags still living inside the caption / draft input.
    const merged = Array.from(
      new Set([...tags, ...parseHashtags(caption), ...parseHashtags(tagDraft)])
    ).slice(0, 30);

    // With no upload, fall back to a complete-looking generated cover.
    const finalVideo = videoUrl ?? sampleVideo(hashString(seed));
    const finalPoster = poster ?? gradientPoster(seed);

    setPublishing(true);
    try {
      await createReel({
        authorId: me.id,
        caption: caption.trim(),
        hashtags: merged,
        videoUrl: finalVideo,
        poster: finalPoster,
        soundId: sound?.id,
        location: location.trim() || undefined,
      });
      toast(t('posted'), '🎉');
      navigate('/profile');
    } catch {
      toast(t('noResults'), '⚠️');
      setPublishing(false);
    }
  }

  const Back = lang === 'ar' ? ChevronRight : ChevronLeft;

  return (
    <div className="h-[100dvh] w-full overflow-y-auto no-scrollbar bg-ink-950 text-sand-50">
      {/* ===== Title bar ===== */}
      <div className="sticky top-0 z-30 bg-ink-950 pt-[calc(var(--safe-top)+10px)] px-2 pb-2.5 border-b border-[color:var(--hair)]">
        <div className="flex items-center gap-1">
          <button
            onClick={() => navigate(-1)}
            className="grid place-items-center w-10 h-10 rounded-full text-sand-300 active:bg-white/10 active:scale-95 transition shrink-0"
            aria-label="back"
          >
            <Back size={24} />
          </button>
          <h1 className="serif text-[17px] font-semibold tracking-tightest text-sand-50">{t('newReel')}</h1>
        </div>
      </div>

      <div className="px-4 pb-32 pt-4">
        {/* ===== Media picker (hero) ===== */}
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={onFile}
        />

        <motion.button
          type="button"
          onClick={openPicker}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease }}
          className={cx(
            'group relative block w-full mx-auto overflow-hidden rounded aspect-[9/16] max-h-[58vh] bg-ink-900 active:scale-[0.99] transition',
            videoUrl
              ? 'border border-[color:var(--hair)]'
              : 'border border-dashed border-[color:var(--hair-strong)]'
          )}
          aria-label={t('uploadVideo')}
        >
          {videoUrl ? (
            <>
              <video
                ref={previewRef}
                src={videoUrl}
                muted
                autoPlay
                loop
                playsInline
                onLoadedMetadata={capturePoster}
                onLoadedData={capturePoster}
                className="absolute inset-0 w-full h-full object-cover bg-ink-900"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15 pointer-events-none" />
              {fileName && (
                <span className="absolute bottom-3 inset-x-3 truncate text-[12px] font-medium text-white/85 drop-shadow text-start">
                  {fileName}
                </span>
              )}
            </>
          ) : (
            <span className="absolute inset-0 grid place-items-center px-8">
              <span className="flex flex-col items-center text-center gap-3">
                <span className="grid place-items-center w-16 h-16 rounded-full bg-ink-800 border border-[color:var(--hair)]">
                  <UploadCloud size={28} className="text-sand-300" />
                </span>
                <span className="text-base font-semibold text-sand-50">{t('uploadVideo')}</span>
                <span className="text-[13px] leading-relaxed text-sand-400 max-w-[15rem]">
                  {t('recordOrUpload')}
                </span>
              </span>
            </span>
          )}
        </motion.button>

        {/* Change / remove controls */}
        {videoUrl && (
          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={openPicker}
              className="btn-outline flex-1 rounded-sm flex items-center justify-center gap-2 h-11 text-sm"
            >
              <RefreshCw size={16} className="text-sand-300" />
              {t('uploadVideo')}
            </button>
            <button
              onClick={clearMedia}
              className="btn-outline rounded-sm flex items-center justify-center gap-2 h-11 px-4 text-sm text-signal-like"
              aria-label="remove"
            >
              <Trash2 size={16} />
            </button>
          </div>
        )}

        {/* ===== Caption ===== */}
        <Section delay={0.06} label={t('caption')}>
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder={t('writeCaption')}
            rows={3}
            dir="auto"
            className={cx(INPUT_CLS, 'resize-none leading-relaxed min-h-[88px]')}
          />
        </Section>

        {/* ===== Hashtags ===== */}
        <Section delay={0.1} label={t('addHashtags')}>
          <div className="flex items-center gap-2 rounded bg-ink-800 border border-[color:var(--hair)] px-4 h-12 focus-within:border-brass/50 transition-colors">
            <Hash size={18} className="text-sand-300 shrink-0" />
            <input
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={onTagKeyDown}
              onBlur={commitTagDraft}
              placeholder={t('addHashtags')}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              dir="auto"
              className="flex-1 bg-transparent text-[15px] outline-none placeholder:text-sand-400 min-w-0"
            />
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {tags.map((tag) => (
                <motion.span
                  key={tag}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="inline-flex items-center gap-1.5 rounded bg-brass/10 border border-brass/30 ps-2.5 pe-1.5 py-1 text-[13px] font-medium text-brass"
                >
                  #{tag}
                  <button
                    onClick={() => removeTag(tag)}
                    className="grid place-items-center w-5 h-5 rounded-full bg-white/10 active:scale-90 transition"
                    aria-label="remove tag"
                  >
                    <X size={12} className="text-brass" />
                  </button>
                </motion.span>
              ))}
            </div>
          )}
        </Section>

        {/* ===== Sound picker ===== */}
        <Section delay={0.14} label={t('selectSound')}>
          <button
            onClick={() => setSoundSheet(true)}
            className="w-full flex items-center gap-3 rounded bg-ink-850 border border-[color:var(--hair)] px-3 py-2.5 active:scale-[0.99] transition text-start"
          >
            <span className="relative grid place-items-center w-12 h-12 rounded overflow-hidden bg-ink-800 shrink-0">
              {sound?.cover ? (
                <img
                  src={sound.cover}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : null}
              <Music2 size={18} className="relative text-brass drop-shadow" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-sand-50 truncate">
                {sound ? sound.title : t('originalAudio')}
              </p>
              <p className="text-[12.5px] text-sand-400 truncate">
                {sound?.artist || t('selectSound')}
              </p>
            </div>
            <Back size={20} className="text-sand-400 shrink-0 rotate-180" />
          </button>
        </Section>

        {/* ===== Location (optional) ===== */}
        <Section delay={0.18} label={t('country')}>
          <div className="flex items-center gap-2 rounded bg-ink-800 border border-[color:var(--hair)] px-4 h-12 focus-within:border-brass/50 transition-colors">
            <MapPin size={18} className="text-brass shrink-0" />
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={lang === 'ar' ? 'أضف موقعاً (اختياري)' : 'Add location (optional)'}
              dir="auto"
              className="flex-1 bg-transparent text-[15px] outline-none placeholder:text-sand-400 min-w-0"
            />
          </div>
        </Section>
      </div>

      {/* ===== Sticky publish bar ===== */}
      <div className="fixed inset-x-0 bottom-0 z-30 max-w-lg mx-auto px-4 pb-[calc(env(safe-area-inset-bottom,0px)+16px)] pt-3 bg-ink-950 border-t border-[color:var(--hair)]">
        <button
          onClick={onPublish}
          disabled={!canPublish}
          className={cx(
            'btn-brass w-full rounded-sm py-3.5 flex items-center justify-center gap-2 text-base',
            !canPublish && 'cursor-not-allowed opacity-50'
          )}
        >
          {publishing ? (
            <>
              <Spinner size={20} />
              {t('publishing')}
            </>
          ) : (
            <>
              {videoUrl ? <Check size={19} /> : <Sparkles size={18} />}
              {t('publish')}
            </>
          )}
        </button>
      </div>

      {/* ===== Sound selection sheet ===== */}
      <Sheet open={soundSheet} onClose={() => setSoundSheet(false)} title={t('selectSound')}>
        <div className="px-2 py-2 pb-6">
          {sounds.length === 0 ? (
            <div className="grid place-items-center py-12">
              <Spinner size={26} />
            </div>
          ) : (
            sounds.map((s) => {
              const active = s.id === sound?.id;
              return (
                <button
                  key={s.id}
                  onClick={() => {
                    setSound(s);
                    setSoundSheet(false);
                    toast(`${s.title} — ${s.artist}`, '🎵');
                  }}
                  className={cx(
                    'w-full flex items-center gap-3 rounded px-2 py-2 transition text-start active:scale-[0.99]',
                    active ? 'bg-brass/10' : 'active:bg-white/5'
                  )}
                >
                  <span className="relative grid place-items-center w-12 h-12 rounded overflow-hidden bg-ink-800 shrink-0">
                    {s.cover ? (
                      <img
                        src={s.cover}
                        alt=""
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    ) : null}
                    <Music2 size={18} className="relative text-brass drop-shadow" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sand-50 truncate">{s.title}</p>
                    <p className="text-[12.5px] text-sand-400 truncate">{s.artist}</p>
                  </div>
                  {active ? (
                    <Check size={18} className="text-brass shrink-0" />
                  ) : (
                    <Film size={16} className="text-sand-400 shrink-0" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </Sheet>
    </div>
  );
}

/* ============================================================= */
/* Labelled section wrapper                                       */
/* ============================================================= */

function Section({
  label,
  delay,
  children,
}: {
  label: string;
  delay: number;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease }}
      className="mt-6"
    >
      <p className="label mb-2">{label}</p>
      {children}
    </motion.div>
  );
}
