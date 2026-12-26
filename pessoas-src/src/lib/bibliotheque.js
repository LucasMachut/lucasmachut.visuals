// La bibliothèque de l'admin : quelles photos du dépôt elle propose, comment
// elles sont rangées, et où se trouve la vignette de chacune.
// Laissés de côté : les hôtels (site lugares), les logos, et les versions
// téléphone de l'ancien accueil (des recadrages de photos déjà proposées).
export function inLibrary(path) {
  return /^photos\/(accueil|series|reserve)\/.+\.(jpe?g|png|webp)$/i.test(path)
    && !path.startsWith('photos/reserve/ancien-accueil/mobile/');
}

// photos/series/tango/x.jpg → series/tango ; photos/reserve/forro/x.jpg → reserve/forro
export function albumOf(path) {
  const p = path.split('/');
  return p[1] === 'accueil' || p.length < 4 ? p[1] : `${p[1]}/${p[2]}`;
}

export const miniOf = (path) => `_astro/mini/${path.replace(/^photos\//, '')}.webp`;
