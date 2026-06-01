import { create } from 'zustand';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';

interface ToastItem {
  id: number;
  text: string;
  icon?: string;
}

interface ToastState {
  items: ToastItem[];
  show: (text: string, icon?: string) => void;
  remove: (id: number) => void;
}

let nextId = 1;

export const useToast = create<ToastState>((set) => ({
  items: [],
  show: (text, icon) => {
    const id = nextId++;
    set((s) => ({ items: [...s.items, { id, text, icon }] }));
    setTimeout(() => set((s) => ({ items: s.items.filter((i) => i.id !== id) })), 2200);
  },
  remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
}));

/** Imperative helper so non-component code can toast. */
export const toast = (text: string, icon?: string) => useToast.getState().show(text, icon);

export function ToastHost() {
  const items = useToast((s) => s.items);
  return (
    <div className="fixed left-0 right-0 bottom-24 z-[60] flex flex-col items-center gap-2 pointer-events-none px-4">
      <AnimatePresence>
        {items.map((it) => (
          <motion.div
            key={it.id}
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="bg-ink-900 border border-[color:var(--hair-strong)] rounded px-4 py-2.5 text-[13px] font-medium text-sand-50 flex items-center gap-2 max-w-[90%]"
          >
            {it.icon && <span>{it.icon}</span>}
            <span>{it.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Hook to dismiss after navigation if needed. */
export function useClearToastsOnUnmount() {
  const remove = useToast((s) => s.remove);
  useEffect(() => () => useToast.getState().items.forEach((i) => remove(i.id)), [remove]);
}
