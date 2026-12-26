// Séries pessoas : un fichier par série dans data/pessoas/series/, l'ordre et
// le choix de ce qui est publié dans data/pessoas/trabalhos.json (clé series).
// Ajouter une série = poser son JSON + ajouter son slug à la liste.
import trabalhos from '../../../data/pessoas/trabalhos.json';
import { openSync, readSync, closeSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inLang } from './i18n.js';

const files = import.meta.glob('../../../data/pessoas/series/*.json', { eager: true, import: 'default' });
const bySlug = Object.fromEntries(Object.values(files).map((s) => [s.slug, s]));

export { trabalhos };

// Une série masquée dans l'admin (trabalhos.hidden) garde son fichier mais
// n'est plus publiée : ni carte, ni page, ni « série suivante ».
// lang : textes de la série dans cette langue (photos et ordre du portugais).
export function publishedSeries(lang = 'pt') {
  const hidden = new Set(trabalhos.hidden || []);
  return trabalhos.series.filter((slug) => !hidden.has(slug)).map((slug) => bySlug[slug]).filter(Boolean)
    .map((s) => inLang(lang, 'series/' + s.slug, s)).map(withSizes);
}

// Largeur et hauteur de chaque photo, lues dans le fichier au build : le HTML
// réserve la place de l'image avant son chargement et la page ne saute plus.
const SITE = fileURLToPath(new URL('../../../', import.meta.url));
function withSizes(s) {
  return { ...s, photos: s.photos.map((p) => ({ ...p, ...jpegSize(p.src), ...(p.src_mobile ? { mobile_size: mobileSize(p.src_mobile) } : {}) })) };
}
// La version téléphone vient souvent de l'admin, donc en WebP
function mobileSize(src) {
  const size = /\.webp$/i.test(src) ? webpSize(src) : jpegSize(src);
  return size.w ? size : null;
}
function webpSize(src) {
  const file = SITE + decodeURIComponent(src).replace(/^\//, '');
  if (!existsSync(file)) return {};
  const fd = openSync(file, 'r');
  try {
    const b = Buffer.alloc(30);
    if (readSync(fd, b, 0, 30, 0) < 30 || b.toString('latin1', 8, 12) !== 'WEBP') return {};
    const type = b.toString('latin1', 12, 16);
    if (type === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3FFF, h: b.readUInt16LE(28) & 0x3FFF };
    if (type === 'VP8X') return { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 };
    if (type === 'VP8L') { const v = b.readUInt32LE(21); return { w: (v & 0x3FFF) + 1, h: ((v >>> 14) & 0x3FFF) + 1 }; }
    return {};
  } finally { closeSync(fd); }
}
function jpegSize(src) {
  const file = SITE + decodeURIComponent(src).replace(/^\//, '');
  if (!/\.jpe?g$/i.test(file) || !existsSync(file)) return {};
  const fd = openSync(file, 'r');
  try {
    const b = Buffer.alloc(256 * 1024);
    const n = readSync(fd, b, 0, b.length, 0);
    for (let i = 2; i + 9 < n; ) {
      if (b[i] !== 0xFF) return {};
      const m = b[i + 1], len = b.readUInt16BE(i + 2);
      if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) {
        return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
      }
      i += 2 + len;
    }
    return {};
  } finally { closeSync(fd); }
}

export { placeDate, metaLine } from './serie-text.js';
