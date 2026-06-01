import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, Languages, Sparkles } from 'lucide-react';
import { useApp } from '../store/app';
import { useT } from '../lib/i18n';
import { login, signup } from '../lib/repo';
import { Spinner } from '../components/ui';
import { toast } from '../components/Toast';
import { appLogoSvg } from '../lib/assets';
import { COUNTRY_META, cx } from '../lib/utils';
import type { GccCountry, User } from '../lib/types';

type Mode = 'login' | 'signup';

const COUNTRY_CODES: GccCountry[] = ['SA', 'AE', 'QA', 'KW', 'BH', 'OM'];

const INPUT_CLS =
  'bg-ink-800 border border-[color:var(--hair)] rounded px-4 py-3.5 outline-none focus:border-brass/50 placeholder:text-sand-400 w-full transition-colors';

export default function AuthPage() {
  const navigate = useNavigate();
  const t = useT();
  const lang = useApp((s) => s.lang);
  const toggleLang = useApp((s) => s.toggleLang);

  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [country, setCountry] = useState<GccCountry>('AE');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'form' | 'demo' | null>(null);

  // Drive the result of any auth call: set user + go home, or surface the error.
  function handleResult(result: { ok: boolean; error?: string; user?: User }) {
    if (result.ok && result.user) {
      useApp.getState().setUser(result.user);
      navigate('/');
      return true;
    }
    const msg = result.error ?? 'Something went wrong';
    setError(msg);
    toast(msg, '⚠️');
    return false;
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setPassword('');
  }

  const trimmedUser = username.trim();
  const formValid =
    mode === 'login'
      ? trimmedUser.length > 0 && password.length > 0
      : trimmedUser.length > 0 && displayName.trim().length > 0 && password.length > 0;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!formValid || busy) return;
    setError(null);
    setBusy('form');
    try {
      const result =
        mode === 'login'
          ? await login(trimmedUser, password)
          : await signup({
              username: trimmedUser,
              displayName: displayName.trim(),
              password,
              country,
            });
      handleResult(result);
    } finally {
      setBusy(null);
    }
  }

  async function onDemo() {
    if (busy) return;
    setError(null);
    setBusy('demo');
    try {
      const result = await login('you', 'demo1234');
      handleResult(result);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-ink-950 text-sand-50">
      {/* Language toggle, top corner — mirrors automatically (logical end). */}
      <div className="absolute top-4 z-20 ltr:right-4 rtl:left-4">
        <button
          type="button"
          onClick={toggleLang}
          className="label inline-flex items-center gap-1.5 px-2 py-1.5 text-sand-300 hover:text-sand-50 transition-colors active:scale-95"
        >
          <Languages size={14} />
          {t('language')}
        </button>
      </div>

      <div className="relative z-10 mx-auto flex min-h-[100dvh] max-w-lg flex-col items-center justify-center px-6 py-12">
        {/* Logo + wordmark + tagline */}
        <motion.div
          className="flex flex-col items-center text-center"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.img
            src={appLogoSvg(72)}
            alt={t('appName')}
            width={72}
            height={72}
            className="rounded-md border border-[color:var(--hair)]"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', damping: 16, stiffness: 220, delay: 0.05 }}
          />
          <h1 className="serif mt-5 text-5xl font-medium tracking-tightest text-sand-50">
            Reel<span className="text-brass">GCC</span>
          </h1>
          <p className="label mt-3">{t('tagline')}</p>
        </motion.div>

        {/* Form card */}
        <motion.div
          className="mt-10 w-full rounded-md border border-[color:var(--hair)] bg-ink-900 p-6"
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
            >
              <h2 className="serif text-2xl font-medium tracking-tightest text-sand-50">
                {mode === 'login' ? t('welcomeBack') : t('joinNow')}
              </h2>

              <form onSubmit={onSubmit} className="mt-5 flex flex-col gap-4">
                {mode === 'signup' && (
                  <label className="flex flex-col gap-2">
                    <span className="label">{t('displayName')}</span>
                    <input
                      className={INPUT_CLS}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={t('displayName')}
                      autoComplete="name"
                      dir="auto"
                    />
                  </label>
                )}

                <label className="flex flex-col gap-2">
                  <span className="label">{t('username')}</span>
                  <input
                    className={INPUT_CLS}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={t('username')}
                    autoCapitalize="none"
                    autoCorrect="off"
                    autoComplete="username"
                    dir="ltr"
                  />
                </label>

                <label className="flex flex-col gap-2">
                  <span className="label">{t('password')}</span>
                  <div className="relative">
                    <input
                      className={cx(INPUT_CLS, 'ltr:pr-12 rtl:pl-12')}
                      type={showPw ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t('password')}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      dir="ltr"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      className="absolute inset-y-0 flex items-center text-sand-400 hover:text-sand-200 ltr:right-3 rtl:left-3"
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                    >
                      {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </label>

                {mode === 'signup' && (
                  <div className="flex flex-col gap-2">
                    <span className="label">{t('country')}</span>
                    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar">
                      {COUNTRY_CODES.map((code) => {
                        const meta = COUNTRY_META[code];
                        const active = country === code;
                        return (
                          <button
                            key={code}
                            type="button"
                            onClick={() => setCountry(code)}
                            className={cx(
                              'flex shrink-0 items-center gap-1.5 rounded border px-3 py-2 text-sm font-medium transition-colors active:scale-95',
                              active
                                ? 'border-brass bg-brass/5 text-brass'
                                : 'border-[color:var(--hair)] text-sand-300 hover:bg-white/5'
                            )}
                            aria-pressed={active}
                          >
                            <span className="text-base leading-none">{meta.flag}</span>
                            {lang === 'ar' ? meta.nameAr : meta.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {error && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-sm font-medium text-signal-like"
                  >
                    {error}
                  </motion.p>
                )}

                <button
                  type="submit"
                  disabled={!formValid || busy !== null}
                  className={cx(
                    'btn-brass mt-1 flex w-full items-center justify-center gap-2 rounded-sm py-3.5 text-base',
                    (!formValid || busy !== null) && 'cursor-not-allowed opacity-50'
                  )}
                >
                  {busy === 'form' ? (
                    <Spinner size={20} />
                  ) : (
                    mode === 'login' ? t('login') : t('signup')
                  )}
                </button>
              </form>

              {/* Mode switch */}
              <div className="mt-5 flex items-center justify-center gap-1.5 text-sm">
                <span className="text-sand-400">
                  {mode === 'login' ? t('noAccount') : t('haveAccount')}
                </span>
                <button
                  type="button"
                  onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
                  className="font-semibold text-brass active:scale-95"
                >
                  {mode === 'login' ? t('signup') : t('login')}
                </button>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Divider + demo */}
          <div className="my-5 flex items-center gap-3 text-xs text-sand-400">
            <span className="h-px flex-1 bg-[color:var(--hair)]" />
            <span className="uppercase tracking-wider">·</span>
            <span className="h-px flex-1 bg-[color:var(--hair)]" />
          </div>

          <button
            type="button"
            onClick={onDemo}
            disabled={busy !== null}
            className={cx(
              'btn-outline flex w-full items-center justify-center gap-2 rounded-sm py-3.5 text-base',
              busy !== null && 'cursor-not-allowed opacity-50'
            )}
          >
            {busy === 'demo' ? (
              <Spinner size={20} />
            ) : (
              <>
                <Sparkles size={18} className="text-brass" />
                {t('continueDemo')}
              </>
            )}
          </button>
        </motion.div>

        <motion.p
          className="label mt-8 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          Made for the Gulf
        </motion.p>
      </div>
    </div>
  );
}
