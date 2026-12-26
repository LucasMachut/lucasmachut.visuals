// Le carrousel de l'accueil, phrase par phrase : le texte et ses photos au même
// endroit. Chaque photo se change sur place, sans décaler les autres.
// onGroups(fn) : fn reçoit les phrases avec leurs photos et renvoie la nouvelle liste.
// onOrder(fn, order) : pareil quand l'ordre ou le nombre des phrases change ;
// order dit d'où vient chaque phrase, pour que les traductions suivent.
import { useRef, useState } from 'react';
import { CropFrame, MobilePick, SegmentsEditor } from './Editor.jsx';
import { itemText } from './fields.js';
import { LibraryPick } from './Library.jsx';
import Sortable from './Sortable.jsx';
import { split } from '../lib/carrousel.js';

const moved = (list, from, to) => {
  const next = list.slice();
  const [it] = next.splice(from, 1);
  next.splice(to, 0, it);
  return next;
};

function PhotoCard({ slide, n, src, open, onOpen, onChange, onRemove, onFiles }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState(false);
  // nouvelle photo : cadrages remis au centre, photo téléphone de l'ancienne oubliée
  const take = (key) => onChange(() => ({ src: key }));
  const takeMobile = (key) => onChange((x) => ({ ...x, src_mobile: key, crop: x.crop ? { ...x.crop, mobile: undefined } : undefined }));
  const file = async (f, then) => {
    setBusy(true);
    try { const [key] = await onFiles([f]); if (key) then(key); } finally { setBusy(false); }
  };
  return (
    <div className="adm-car-photo">
      <img src={src(slide.src)} alt={`Photo ${n}`} />
      <input ref={input} type="file" accept="image/*" hidden
        onChange={(e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) file(f, take); }} />
      <div className="adm-row">
        <button type="button" className="adm-btn" disabled={busy} onClick={() => input.current.click()}>{busy ? 'Préparation…' : 'Changer la photo'}</button>
        <LibraryPick disabled={busy} onPick={([key]) => take(key)} />
        <button type="button" className="adm-btn adm-btn--ghost" aria-expanded={open} onClick={onOpen}>{open ? 'Fermer le cadrage' : 'Recadrer'}</button>
        {onRemove && (ask
          ? <span className="adm-ask">Retirer cette photo ? <button type="button" onClick={onRemove}>Oui</button><button type="button" onClick={() => setAsk(false)}>Non</button></span>
          : <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setAsk(true)}>Retirer</button>)}
      </div>
      {open && (
        <>
          <p className="adm-help">Glisse la photo dans chaque cadre : ce qui est dedans est ce que le site montre.</p>
          <div className="adm-crops">
            {[['desktop', 'Ordinateur', 16 / 9], ['mobile', 'Téléphone', 375 / 812]].map(([key, name, ratio]) => {
              const s = key === 'mobile' && slide.src_mobile ? slide.src_mobile : slide.src;
              return (
                <CropFrame key={key + s} src={src(s)} ratio={ratio} label={name} wide={ratio > 1}
                  value={slide.crop && slide.crop[key]}
                  onChange={(c) => onChange((x) => ({ ...x, crop: { ...(x.crop || {}), [key]: c } }))} />
              );
            })}
          </div>
          <MobilePick value={slide.src_mobile} src={src} busy={busy} onFile={(f) => file(f, takeMobile)} onKey={takeMobile}
            onClear={() => onChange((x) => ({ ...x, src_mobile: undefined }))} />
        </>
      )}
    </div>
  );
}

export default function CarouselPanel({ film, index, src, shared, onText, onGroups, onOrder, onFiles, onIndex, onClose }) {
  const input = useRef(null);
  const [busy, setBusy] = useState('');
  const [crop, setCrop] = useState(null);
  const [asking, setAsking] = useState(null);
  const groups = split(film);
  const i = Math.min(index, groups.length - 1);
  const cur = groups[i];
  const go = (k) => { setCrop(null); setAsking(null); onIndex(k); };
  // ne changer que les photos de la phrase ouverte
  const slides = (fn) => onGroups((gs) => gs.map((g, k) => (k === i ? { ...g, slides: fn(g.slides) } : g)));
  const add = (keys) => slides((l) => [...l, ...keys.map((k) => ({ src: k }))]);
  const all = groups.map((_, k) => k);
  return (
    <aside className="adm-panel" role="dialog" aria-label="Carrousel">
      <header className="adm-panel-head">
        <strong>Carrousel, phrase {i + 1} sur {groups.length}</strong>
        <button type="button" className="adm-btn adm-btn--ghost" onClick={onClose}>Fermer</button>
      </header>
      <div className="adm-panel-body" key={i}>
        <SegmentsEditor value={cur.chapter.title} lines onChange={(v) => onText(i, v)} />
        {shared || (
          <div className="adm-group">
            <p className="adm-group-title">{cur.slides.length > 1 ? `Ses ${cur.slides.length} photos` : 'Sa photo'}</p>
            {cur.slides.map((s, k) => (
              <PhotoCard key={k + s.src} slide={s} n={k + 1} src={src} open={crop === k} onOpen={() => setCrop(crop === k ? null : k)}
                onFiles={onFiles} onChange={(fn) => slides((l) => l.map((x, j) => (j === k ? fn(x) : x)))}
                onRemove={cur.slides.length > 1 ? () => { setCrop(null); slides((l) => l.filter((_, j) => j !== k)); } : null} />
            ))}
            {cur.slides.length > 1 && (
              <>
                <p className="adm-help">Ordre des photos de cette phrase : tiens la poignée ⠿ et glisse.</p>
                <Sortable items={cur.slides} onMove={(from, to) => { setCrop(null); slides((l) => moved(l, from, to)); }}
                  render={(s, k) => <span className="adm-sort-text adm-thumb"><img src={src(s.src)} alt="" /> Photo {k + 1}</span>} />
              </>
            )}
            <p className="adm-help">Une photo de plus avec cette phrase :</p>
            <input ref={input} type="file" accept="image/*" multiple hidden onChange={async (e) => {
              const files = [...(e.target.files || [])];
              e.target.value = '';
              if (!files.length) return;
              try { add(await onFiles(files, (a, n) => setBusy(`Préparation ${a}/${n}…`))); } finally { setBusy(''); }
            }} />
            <div className="adm-row">
              <button type="button" className="adm-btn adm-btn--ghost" disabled={!!busy} onClick={() => input.current.click()}>{busy || '+ Ajouter une photo'}</button>
              <LibraryPick multiple disabled={!!busy} taken={film.slides.map((x) => x.src)} onPick={add} />
            </div>
          </div>
        )}
        <div className="adm-group">
          <p className="adm-group-title">Toutes les phrases</p>
          {shared ? groups.map((g, k) => (
            <button key={k} type="button" className={`adm-sort-text${k === i ? ' is-current' : ''}`} onClick={() => go(k)}>{k + 1}. {itemText(g.chapter)}</button>
          )) : (
            <>
              <Sortable items={groups} onMove={(from, to) => { onOrder((gs) => moved(gs, from, to), moved(all, from, to)); go(moved(all, from, to).indexOf(i)); }}
                render={(g, k) => (
                  <>
                    <button type="button" className={`adm-sort-text adm-thumb${k === i ? ' is-current' : ''}`} onClick={() => go(k)}>
                      {g.slides[0] && <img src={src(g.slides[0].src)} alt="" />} {k + 1}. {itemText(g.chapter) || '(vide)'}
                    </button>
                    {asking === k ? (
                      <span className="adm-ask">Retirer cette phrase et {g.slides.length > 1 ? `ses ${g.slides.length} photos` : 'sa photo'} ?
                        <button type="button" onClick={() => {
                          onOrder((gs) => gs.filter((_, j) => j !== k), all.filter((j) => j !== k));
                          go(Math.max(0, k <= i ? i - 1 : i));
                        }}>Oui</button>
                        <button type="button" onClick={() => setAsking(null)}>Non</button></span>
                    ) : <button type="button" className="adm-x" aria-label={`Retirer la phrase ${k + 1}`} disabled={groups.length <= 1} onClick={() => setAsking(k)}>×</button>}
                  </>
                )} />
              <button type="button" className="adm-btn adm-btn--ghost" onClick={() => {
                onOrder((gs) => [...gs, { chapter: { kicker: '', title: [{ t: 'Nova frase' }] }, slides: gs[gs.length - 1].slides.slice(-1) }], [...all, null]);
                go(groups.length);
              }}>+ Ajouter une phrase</button>
              <p className="adm-help">Elle arrive à la fin, avec la même photo que la précédente : change son texte et sa photo ici même.</p>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
