// ===== Media assets — REAL photography (curated, GCC-toned, verified live) =====
// Premium redirect: gradient posters and cartoon avatars are gone. Every reel and
// every avatar is backed by a real, content-matched photograph from the Unsplash
// images CDN (direct image/jpeg, CORS-clean, byte-range, fast). All IDs verified.

const UNSPLASH = 'https://images.unsplash.com';

function u(id: string, w: number, h: number, q = 80): string {
  return `${UNSPLASH}/${id}?w=${w}&h=${h}&fit=crop&crop=entropy&q=${q}&auto=format`;
}

// Content-matched stills, ORDERED to align with the 15 seed reels (see seed.ts).
export const REEL_PHOTOS: string[] = [
  'photo-1596783074918-c84cb06531ca', // 0 abaya / fashion editorial
  'photo-1561651823-34feb02250e4', // 1 middle-eastern food spread
  'photo-1616486338812-3dadae4b4ace', // 2 luxury interior / majlis
  'photo-1492144534655-ae79c964c9d7', // 3 desert dunes / car
  'photo-1620916566398-39f1143ab7be', // 4 skincare / beauty
  'photo-1559827260-dc66d52bef19', // 5 wadi / blue water nature
  'photo-1571019613454-1cb2f99b2d8b', // 6 gym / fitness
  'photo-1518770660439-4636190af475', // 7 tech / gadgets
  'photo-1488646953014-85cb44e25828', // 8 travel / airport
  'photo-1547573854-74d2a71d0826', // 9 khaleeji rice dish
  'photo-1606166325683-e6deb697d301', // 10 arabic calligraphy art
  'photo-1543007630-9710e4a00a20', // 11 people laughing / comedy
  'photo-1487412720507-e7ab37603c6f', // 12 grwm / makeup
  'photo-1449824913935-59a10b8d2000', // 13 city night drive
  'photo-1551024601-bec78aea704b', // 14 dessert / sweets
];

// Real face portraits for avatars (no cartoons).
const FACE_PHOTOS: string[] = [
  'photo-1534528741775-53994a69daeb',
  'photo-1507003211169-0a1dd7228f2d',
  'photo-1494790108377-be9c29b29330',
  'photo-1500648767791-00dcc994a43e',
  'photo-1438761681033-6461ffad8d80',
  'photo-1502823403499-6ccfcf4fb453',
  'photo-1517841905240-472988babdf9',
  'photo-1463453091185-61582044d556',
  'photo-1524504388940-b1c1722653e1',
  'photo-1506794778202-cad84cf45f1d',
  'photo-1544005313-94ddf0286df2',
  'photo-1502685104226-ee32379fefbe',
  'photo-1546961329-78bef0414d7c',
];

export function hashString(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (h * 33) ^ s.charCodeAt(i);
  return Math.abs(h);
}

/** Real face avatar, deterministic by seed. */
export function avatarFor(seed: string): string {
  const id = FACE_PHOTOS[hashString(seed) % FACE_PHOTOS.length];
  return u(id, 200, 200, 80);
}

/** Content photo for a reel by index (aligns to REEL_PHOTOS order). */
export function reelPhoto(i: number, w = 720, h = 1280): string {
  return u(REEL_PHOTOS[i % REEL_PHOTOS.length], w, h);
}

/** Deterministic photo by seed string (for user posts / stories / explore). */
export function photoFor(seed: string, w = 720, h = 1280): string {
  const id = REEL_PHOTOS[hashString(seed) % REEL_PHOTOS.length];
  return u(id, w, h);
}

export function squarePhoto(seed: string, size = 600): string {
  const id = REEL_PHOTOS[hashString(seed) % REEL_PHOTOS.length];
  return u(id, size, size);
}

// Confirmed-working sample videos (jsDelivr GitHub CDN). Video plays OVER the
// real photo poster, so the feed looks like real content instantly.
export const SAMPLE_VIDEOS = [
  'https://cdn.jsdelivr.net/gh/intel-iot-devkit/sample-videos@master/head-pose-face-detection-female.mp4',
  'https://cdn.jsdelivr.net/gh/intel-iot-devkit/sample-videos@master/face-demographics-walking.mp4',
  'https://cdn.jsdelivr.net/gh/intel-iot-devkit/sample-videos@master/people-detection.mp4',
  'https://cdn.jsdelivr.net/gh/intel-iot-devkit/sample-videos@master/store-aisle-detection.mp4',
  'https://cdn.jsdelivr.net/gh/intel-iot-devkit/sample-videos@master/worker-zone-detection.mp4',
  'https://cdn.jsdelivr.net/gh/intel-iot-devkit/sample-videos@master/person-bicycle-car-detection.mp4',
  'https://cdn.jsdelivr.net/gh/intel-iot-devkit/sample-videos@master/face-demographics-walking-and-pause.mp4',
  'https://cdn.jsdelivr.net/gh/intel-iot-devkit/sample-videos@master/bolt-detection.mp4',
];

export function sampleVideo(i: number): string {
  return SAMPLE_VIDEOS[i % SAMPLE_VIDEOS.length];
}

/** Flat near-black poster fallback (NOT a gradient). Used only if a photo is
 *  unavailable, so a cell is never a bright rainbow. Returns a tiny dark SVG. */
export function gradientPoster(seed: string): string {
  // kept name for back-compat; now returns a flat ink poster with a faint vignette
  void seed;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='720' height='1280'>
    <rect width='720' height='1280' fill='#0E0E10'/>
    <rect width='720' height='1280' fill='url(#v)'/>
    <defs><radialGradient id='v' cx='50%' cy='42%' r='75%'>
      <stop offset='0%' stop-color='#1A1A1D'/>
      <stop offset='100%' stop-color='#0A0A0B'/>
    </radialGradient></defs>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Branded mark — a sharp brass monogram on ink, no gradient.
export function appLogoSvg(size = 64): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 64 64'>
      <rect width='64' height='64' fill='#0A0A0B'/>
      <rect x='0.5' y='0.5' width='63' height='63' fill='none' stroke='#B08D57' stroke-width='1'/>
      <path d='M20 44 L20 20 L24 20 L24 40 L36 40 L36 20 L40 20 L40 44 Z' fill='#B08D57'/>
      <rect x='44' y='20' width='4' height='24' fill='#B08D57'/>
    </svg>`
  )}`;
}
