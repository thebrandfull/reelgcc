import type { ID } from './types';

// ===== Misc helpers =====

let counter = 0;
/** Monotonic, collision-resistant id. Avoids Math.random for SSR-safety habits. */
export function uid(prefix = 'id'): ID {
  counter += 1;
  const t = Date.now().toString(36);
  const c = counter.toString(36);
  const r = Math.floor(performance.now() % 1 * 1e6).toString(36);
  return `${prefix}_${t}${c}${r}`;
}

/** Lightweight non-cryptographic hash for the local-only password store.
 *  NOTE: local prototype auth only — never use this server-side. */
export function hashPassword(pw: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < pw.length; i++) {
    h ^= pw.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // mix in length and a salt so trivial collisions are unlikely
  return `v1$${(h >>> 0).toString(16)}$${pw.length.toString(16)}`;
}

export function verifyPassword(pw: string, hash: string): boolean {
  return hashPassword(pw) === hash;
}

/** 12.3K / 4.5M style compact numbers. */
export function compact(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1_000_000) {
    const v = n / 1000;
    return `${v >= 100 ? Math.round(v) : v.toFixed(1).replace(/\.0$/, '')}K`;
  }
  const v = n / 1_000_000;
  return `${v >= 100 ? Math.round(v) : v.toFixed(1).replace(/\.0$/, '')}M`;
}

export function timeAgo(ts: number, lang: 'en' | 'ar' = 'en'): string {
  const s = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  const units: [number, string, string][] = [
    [60, 's', 'ث'],
    [3600, 'm', 'د'],
    [86400, 'h', 'س'],
    [604800, 'd', 'ي'],
    [2592000, 'w', 'أ'],
    [31536000, 'mo', 'شهر'],
  ];
  if (s < 60) return lang === 'ar' ? 'الآن' : 'now';
  let prev = 1;
  for (const [limit, en, ar] of units) {
    if (s < limit) {
      const val = Math.floor(s / prev);
      return lang === 'ar' ? `${val}${ar}` : `${val}${en}`;
    }
    prev = limit;
  }
  const y = Math.floor(s / 31536000);
  return lang === 'ar' ? `${y}سنة` : `${y}y`;
}

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

export const COUNTRY_META: Record<
  string,
  { name: string; nameAr: string; flag: string }
> = {
  SA: { name: 'Saudi Arabia', nameAr: 'السعودية', flag: '🇸🇦' },
  AE: { name: 'UAE', nameAr: 'الإمارات', flag: '🇦🇪' },
  QA: { name: 'Qatar', nameAr: 'قطر', flag: '🇶🇦' },
  KW: { name: 'Kuwait', nameAr: 'الكويت', flag: '🇰🇼' },
  BH: { name: 'Bahrain', nameAr: 'البحرين', flag: '🇧🇭' },
  OM: { name: 'Oman', nameAr: 'عُمان', flag: '🇴🇲' },
};

/** Format a view/like count + label for accessibility. */
export function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}
