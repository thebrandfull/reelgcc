import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, type ReactNode } from 'react';
import { cx } from '../lib/utils';
import { BadgeCheck } from 'lucide-react';

// ===== Shared UI primitives — Khaleeji-modernist system =====
// Flat surfaces, hairline borders, sharp corners, brass accent. No blur, no glow.

export function Avatar({
  src,
  alt,
  size = 44,
  ring = false,
  className,
}: {
  src: string;
  alt?: string;
  size?: number;
  ring?: boolean;
  className?: string;
}) {
  const img = (
    <img
      src={src}
      alt={alt ?? ''}
      width={size}
      height={size}
      loading="lazy"
      className={cx('rounded-full object-cover bg-ink-800', className)}
      style={{ width: size, height: size }}
      onError={(e) => {
        (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
      }}
    />
  );
  if (!ring) return img;
  // Thin brass ring — replaces the conic rainbow story-ring.
  return (
    <span className="inline-flex p-[1.5px] rounded-full border border-brass/70">{img}</span>
  );
}

export function VerifiedBadge({ size = 14 }: { size?: number }) {
  return <BadgeCheck size={size} className="text-brass inline-block shrink-0" />;
}

export function Username({
  name,
  verified,
  className,
}: {
  name: string;
  verified?: boolean;
  className?: string;
}) {
  return (
    <span className={cx('inline-flex items-center gap-1 font-semibold', className)}>
      {name}
      {verified && <VerifiedBadge />}
    </span>
  );
}

/** Bottom sheet modal (comments, share, sound). Flat ink, hairline top. */
export function Sheet({
  open,
  onClose,
  children,
  height = '70vh',
  title,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  height?: string;
  title?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-black/70"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed inset-x-0 bottom-0 z-50 bg-ink-950 border-t border-x border-[color:var(--hair-strong)] rounded-t-md flex flex-col max-w-lg mx-auto"
            style={{ height }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 340 }}
          >
            <div className="flex items-center justify-center pt-3 pb-1 shrink-0">
              <div className="w-9 h-[3px] rounded-full bg-white/20" />
            </div>
            {title && (
              <div className="px-5 py-3 text-center text-[13px] font-semibold tracking-wide border-b border-[color:var(--hair)] shrink-0">
                {title}
              </div>
            )}
            <div className="flex-1 overflow-y-auto no-scrollbar">{children}</div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/** Center modal dialog. Flat ink, hairline border, sharp. */
export function Modal({
  open,
  onClose,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-black/80"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className={cx(
              'fixed left-1/2 top-1/2 z-50 w-[88%] max-w-sm -translate-x-1/2 -translate-y-1/2 bg-ink-900 border border-[color:var(--hair-strong)] rounded-md p-5',
              className
            )}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ type: 'spring', damping: 28, stiffness: 340 }}
          >
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export function Spinner({ size = 20 }: { size?: number }) {
  return (
    <span
      className="inline-block animate-spin rounded-full border-2 border-white/15 border-t-brass"
      style={{ width: size, height: size }}
    />
  );
}

export function EmptyState({
  icon,
  title,
  hint,
}: {
  icon?: ReactNode;
  title: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-8 gap-2">
      {icon && <div className="text-sand-400 mb-1">{icon}</div>}
      <p className="font-medium text-sand-200">{title}</p>
      {hint && <p className="text-sm text-sand-400">{hint}</p>}
    </div>
  );
}
