import sharp from 'sharp';
import { writeFileSync } from 'node:fs';

// Brass monogram on ink. Square logo (full bleed) + maskable (safe-area padded).
const logo = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="#0A0A0B"/>
  <path d="M20 44 L20 20 L24 20 L24 40 L36 40 L36 20 L40 20 L40 44 Z" fill="#B08D57"/>
  <rect x="44" y="20" width="4" height="24" fill="#B08D57"/>
</svg>`;

// Maskable needs the glyph within the inner ~80% safe zone (here scaled to ~60%).
const maskable = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="#0A0A0B"/>
  <g transform="translate(13 13) scale(0.6)">
    <path d="M20 44 L20 20 L24 20 L24 40 L36 40 L36 20 L40 20 L40 44 Z" fill="#B08D57"/>
    <rect x="44" y="20" width="4" height="24" fill="#B08D57"/>
  </g>
</svg>`;

const out = (name, svg, size) =>
  sharp(Buffer.from(svg)).resize(size, size).png().toFile(`public/${name}`).then(() => console.log('✓', name));

await Promise.all([
  out('icon-192.png', logo(192), 192),
  out('icon-512.png', logo(512), 512),
  out('icon-maskable-512.png', maskable(512), 512),
  out('apple-touch-icon.png', logo(180), 180),
]);

// Also drop a 180 named for index.html's apple-touch reference
await out('icon-192.png', logo(192), 192);
console.log('icons generated');
