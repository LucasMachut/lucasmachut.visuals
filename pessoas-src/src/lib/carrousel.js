// Le carrousel de l'accueil (film_noite) : des phrases, chacune avec ses photos.
// Dans le fichier, les photos sont une seule suite (slides) et chaque phrase dit
// combien elle en tient (chapters[].photos). L'admin travaille par phrase.
export function split(film) {
  let at = 0;
  return film.chapters.map((chapter, i) => {
    // la dernière phrase prend tout ce qui reste
    const end = i === film.chapters.length - 1 ? film.slides.length : at + (chapter.photos || 1);
    const slides = film.slides.slice(at, end);
    at = end;
    return { chapter, slides };
  });
}

export function join(film, groups) {
  return {
    ...film,
    chapters: groups.map((g) => ({ ...g.chapter, photos: g.slides.length })),
    slides: groups.flatMap((g) => g.slides),
  };
}

// Où commence chaque phrase dans la suite ; vide si les phrases ne sont pas liées aux photos
export function startsOf(film) {
  if (!film.slides || !film.slides.length || !film.chapters.length || !film.chapters.every((c) => c.photos > 0)) return [];
  let at = 0;
  return film.chapters.map((c) => { const s = at; at += c.photos; return s; });
}
