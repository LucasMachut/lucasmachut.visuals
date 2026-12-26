// Vignettes de la bibliothèque de l'admin : 320 px, une par photo, fabriquées à
// chaque construction du site. Les photos elles-mêmes ne sont jamais modifiées.
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { inLibrary, miniOf } from './src/lib/bibliotheque.js';

export function libraryPaths(site) {
  const walk = (d) => readdirSync(d, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
  return walk(join(site, 'photos')).map((f) => relative(site, f).split(sep).join('/')).filter(inLibrary).sort();
}

export async function mini(file) {
  const { default: sharp } = await import('sharp');
  return sharp(file).rotate().resize(320, 320, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 70 }).toBuffer();
}

// Une photo illisible ne bloque pas la publication : l'admin montre alors la photo entière.
export async function writeMinis(site, out, logger) {
  let n = 0;
  for (const p of libraryPaths(site)) {
    try {
      const buf = await mini(join(site, p));
      const to = join(out, miniOf(p));
      mkdirSync(dirname(to), { recursive: true });
      writeFileSync(to, buf);
      n++;
    } catch (e) { logger.warn(`vignette ${p} : ${e.message}`); }
  }
  logger.info(`${n} vignettes pour la bibliothèque de l'admin`);
}
