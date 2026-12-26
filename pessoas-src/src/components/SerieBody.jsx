// Page d'une série : hero, lede, scroll film, filmes YouTube, plaques, plein
// écran, série suivante. Un bloc dont le JSON est vide (lede, videos) n'apparaît
// pas. Rendu par Astro (pages/[serie].astro) et affiché tel quel dans l'admin.
import SerieFilm from './SerieFilm.jsx';
import SerieLightbox from './SerieLightbox.jsx';
import VideoFacade from './VideoFacade.jsx';
import Pic from './Pic.jsx';
import { placeDate } from '../lib/serie-text.js';

// base : préfixe de langue des liens ('' en portugais, '/fr'…) ; ui : textes du plein écran.
const UI_PT = { close: 'Fechar', prev: 'Foto anterior', next: 'Próxima foto', photo: 'foto' };

export default function SerieBody({ s, next, p, base = '', ui = UI_PT }) {
  const meta = [['location', p.meta.location, s.location], ['type', p.meta.type, s.type], ['year', p.meta.year, s.year]]
    .filter(([, , v]) => v);
  // layout « planches » : des montages déjà composés (texte incrusté), empilés
  // et centrés, chacun à 90 % de la hauteur de l'écran. Pas de photo plein écran
  // au milieu dans ce cas : elle recadrerait un montage.
  // Une série peut aussi mêler les deux : une photo marquée « planche » est
  // empilée de la même façon, les autres gardent le rythme des plaques.
  const stacked = s.layout === 'planches';
  const isMontage = (ph) => stacked || Boolean(ph.planche);
  // Rythme des plaques : une grande, puis deux côte à côte, et on recommence
  const groups = [];
  for (let i = 0, beat = 0; i < s.photos.length;) {
    const montage = isMontage(s.photos[i]);
    const pair = !montage && beat % 2 === 1 && s.photos[i + 1] && !isMontage(s.photos[i + 1]);
    const size = pair ? 2 : 1;
    const photos = s.photos.slice(i, i + size).map((ph, k) => ({ ...ph, index: i + k }));
    groups.push({ photos, layout: montage ? 'sp-stack' : pair ? 'sp-two' : `sp-one ${beat % 4 === 2 ? 'sp-one--right' : ''}` });
    if (!montage) beat++;
    i += size;
  }
  // Le cadre prend les proportions de la photo montrée. Avec une version téléphone,
  // il a donc deux tailles, choisies en CSS comme la photo (.sp-mob, règle TALL).
  const frame = (ph) => {
    if (!ph.w) return {};
    if (!ph.src_mobile) return { cls: ' sp-sized', style: { '--ratio': ph.w / ph.h, '--w': `${ph.w}px` } };
    if (!ph.mobile_size) return {};
    const m = ph.mobile_size;
    return { cls: ' sp-sized sp-mob', style: { '--ratio-d': ph.w / ph.h, '--w-d': `${ph.w}px`, '--ratio-m': m.w / m.h, '--w-m': `${m.w}px` } };
  };
  const filmPoster = (s.photos[Math.floor(s.photos.length / 2)] || {}).src || s.hero;

  return (
    <>
      <section className="sh" data-edit="hero">
        <Pic className="sh-img" src={s.hero} mobile={s.hero_mobile} alt={s.title} fetchpriority="high" />
        <div className="sh-content">
          {s.eyebrow && <div className="clip"><p className="heroLine sh-eyebrow">{s.eyebrow}</p></div>}
          <h1 className="sh-title t-title"><span className="clip"><span className="heroLine">{s.title}</span></span></h1>
          <div className="heroFade sh-rule" />
          {s.location && <p className="heroFade sh-sub">{s.location}</p>}
        </div>
        {placeDate(s) && <div className="heroFade sh-vertical">{placeDate(s)}</div>}
      </section>
      <div className="sh-cover" data-covers-hero>
        <section className="sl tb-wrap">
          <div className="clip"><p className="eyebrow"><i />{s.lede ? p.lede_eyebrow : s.title}</p></div>
          <div className="sl-grid">
            <dl className="sl-meta">
              {meta.map(([key, k, v]) => (<div key={key}><dt>{k}</dt><dd data-edit={key}>{v}</dd></div>))}
            </dl>
            {s.lede && <p className="sl-lede" data-edit="lede">{s.lede}</p>}
          </div>
        </section>
        {s.film.video && <SerieFilm film={s.film} poster={filmPoster} eyebrow={p.film_eyebrow} />}
        {s.videos.length > 0 && (
          <section className="sv tb-wrap" aria-label={p.videos_eyebrow} data-edit="videos">
            <p className="eyebrow"><i />{p.videos_eyebrow}</p>
            <div className="sv-row">
              {s.videos.map((v, i) => <VideoFacade key={v.id + i} {...v} />)}
            </div>
          </section>
        )}
        <section className="sp tb-wrap" aria-label={p.photos_eyebrow}>
          <p className="eyebrow"><i />{p.photos_eyebrow} · {s.photos.length}</p>
          {groups.map((g, gi) => (
            <div key={gi} className={g.layout}>
              {g.photos.map((ph) => (
                <button key={ph.index} className={`plate sp-plate${frame(ph).cls || ''}`} data-lb={ph.index} data-edit={`photos.${ph.index}`}
                  style={frame(ph).style}
                  aria-label={`${s.title}, ${ui.photo} ${ph.index + 1}`}>
                  <span className="plate-line" />
                  <span className="plate-clip"><Pic data-drift src={ph.src} mobile={ph.src_mobile} mobileSize={ph.mobile_size} alt={ph.alt} width={ph.w} height={ph.h} loading="lazy" /></span>
                </button>
              ))}
            </div>
          ))}
        </section>
        {next && (
          <section className="sn tb-wrap">
            <a href={`${base}/${next.slug}`} className="sn-next">
              <span className="eyebrow"><i />{p.next}</span>
              <span className="sn-row">
                <span className="sn-title t-title">{next.title} <span aria-hidden="true">→</span></span>
                <span className="plate sn-plate"><span className="plate-clip"><img data-drift src={next.cover} alt="" loading="lazy" /></span></span>
              </span>
            </a>
            <a href={`${base}/portfolio`} className="u-link sn-back">← {p.back}</a>
          </section>
        )}
      </div>
      <SerieLightbox photos={s.photos} labels={{ dialog: s.title, close: ui.close, prev: ui.prev, next: ui.next }} />
    </>
  );
}
