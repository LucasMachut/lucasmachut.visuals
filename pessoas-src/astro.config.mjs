// Site pessoas. Les pages sortent en HTML pré-rendu ; ce qui bouge est en React.
// Photos et vidéos restent à la racine du dépôt (/photos, /videos) : en local,
// le serveur de dev les sert depuis là, en ligne elles y sont déjà.
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { existsSync, statSync, renameSync } from 'node:fs';
import { sendFile } from './send-file.mjs';
import { libraryPaths, mini, writeMinis } from './vignettes.mjs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.mp4': 'video/mp4', '.json': 'application/json' };

const siteMedia = {
  name: 'site-media',
  configureServer(server) { server.middlewares.use(serveLibrary); server.middlewares.use(serveMedia); },
};

// En local : la liste et les vignettes de la bibliothèque de l'admin, à la demande
async function serveLibrary(req, res, next) {
  const url = decodeURIComponent((req.url || '').split('?')[0]);
  if (url === '/_astro/mini.json') {
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify(libraryPaths(SITE)));
  }
  const m = url.match(/^\/_astro\/mini\/(.+)\.webp$/);
  if (!m || !libraryPaths(SITE).includes('photos/' + m[1])) return next();
  try {
    const buf = await mini(join(SITE, 'photos', m[1]));
    res.setHeader('Content-Type', 'image/webp');
    res.end(buf);
  } catch (e) { next(); }
}

function serveMedia(req, res, next) {
  const url = decodeURIComponent((req.url || '').split('?')[0]);
  if (!/^\/(photos|videos|Projets-web|data)\//.test(url)) return next();
  const file = normalize(join(SITE, url));
  if (!file.startsWith(normalize(SITE)) || !existsSync(file) || !statSync(file).isFile()) return next();
  sendFile(req, res, file, TYPES[extname(file).toLowerCase()] || 'application/octet-stream');
}

// format 'file' sort l'accueil traduit en fr.html et en.html ; en ligne il doit
// être fr/index.html et en/index.html (lucasmachut.com/fr/, et les pages lugares
// pointent déjà vers /fr/index.html).
const langIndex = {
  name: 'lang-index',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const out = fileURLToPath(dir);
      for (const l of ['fr', 'en']) {
        const from = join(out, l + '.html');
        if (existsSync(from)) renameSync(from, join(out, l, 'index.html'));
      }
    },
  },
};

const vignettes = {
  name: 'vignettes',
  hooks: { 'astro:build:done': ({ dir, logger }) => writeMinis(SITE, fileURLToPath(dir), logger) },
};

export default defineConfig({
  integrations: [react(), langIndex, vignettes],
  build: { format: 'file' },
  vite: { plugins: [siteMedia] },
});
