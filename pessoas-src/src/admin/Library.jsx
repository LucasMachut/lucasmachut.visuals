// « Choisir dans mes photos » : les photos déjà en ligne, rangées par série, pour
// en reprendre une sans l'avoir sur l'appareil. Rien n'est renvoyé : le site
// pointe vers la photo existante. La liste vient du dépôt, donc une photo
// ajoutée depuis l'admin y est dès sa publication.
import { createContext, useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { albumOf, inLibrary, miniOf } from '../lib/bibliotheque.js';

// { load, titles } : comment lire la liste, et le titre de chaque série
export const LibraryContext = createContext({ load: async () => [], titles: {} });

const NAMES = { accueil: 'Accueil', reserve: 'Réserve', 'reserve/ancien-accueil': 'Réserve : ancien accueil', 'reserve/forro': 'Réserve : forró', 'reserve/hoteis': 'Réserve : hôtels', 'reserve/teresopolis': 'Réserve : Teresópolis' };
const ALL = 'toutes';
const ORDER = ['accueil', 'series', 'reserve'];
let lastAlbum = 'accueil';   // rouvrir là où l'on s'était arrêté

function Thumb({ path, on, used, onClick }) {
  const [full, setFull] = useState(false);   // vignette pas encore fabriquée : la photo entière
  return (
    <button type="button" className={`adm-lib-photo${on ? ' is-on' : ''}`} aria-pressed={on} disabled={used}
      aria-label={path.split('/').pop() + (used ? ', déjà dans la suite' : '')} onClick={onClick}>
      <img src={'/' + (full ? path : miniOf(path))} alt="" loading="lazy" onError={() => setFull(true)} />
      {used && <span>Déjà là</span>}
    </button>
  );
}

function Library({ multiple, taken, onPick, onClose }) {
  const { load, titles } = useContext(LibraryContext);
  const [paths, setPaths] = useState(null);
  const [err, setErr] = useState('');
  const [album, setAlbum] = useState(lastAlbum);
  const [sel, setSel] = useState([]);
  useEffect(() => {
    let on = true;
    load().then((l) => on && setPaths(l.filter(inLibrary)), (e) => on && setErr(e.message));
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', esc);
    return () => { on = false; removeEventListener('keydown', esc); };
  }, []);
  const name = (a) => NAMES[a] || titles[a.split('/')[1]] || a.split('/')[1];
  const albums = [...new Set((paths || []).map(albumOf))]
    .sort((a, b) => ORDER.indexOf(a.split('/')[0]) - ORDER.indexOf(b.split('/')[0]) || name(a).localeCompare(name(b)));
  const current = album === ALL || albums.includes(album) ? album : albums[0];
  // « Toutes » : projet après projet, dans l'ordre de la liste
  const list = (current === ALL ? albums : [current]).flatMap((a) => (paths || []).filter((p) => albumOf(p) === a));
  const pick = (p) => {
    const key = '/' + p;
    if (!multiple) { onPick([key]); onClose(); return; }
    setSel((s) => (s.includes(key) ? s.filter((x) => x !== key) : [...s, key]));
  };
  return createPortal(
    <div className="adm-modal" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="adm-lib" role="dialog" aria-modal="true" aria-label="Mes photos">
        <header className="adm-panel-head">
          <strong>Mes photos</strong>
          <button type="button" className="adm-btn adm-btn--ghost" onClick={onClose}>Fermer</button>
        </header>
        {err && <p className="adm-err adm-lib-note">Impossible de lire tes photos ({err}).</p>}
        {!err && !paths && <p className="adm-help adm-lib-note">Chargement de tes photos…</p>}
        {paths && (
          <>
            <label className="adm-field adm-lib-note">
              <span>Rangées dans</span>
              <select className="adm-input" value={current} onChange={(e) => { lastAlbum = e.target.value; setAlbum(lastAlbum); }}>
                <option value={ALL}>Toutes ({paths.length})</option>
                {albums.map((a) => <option key={a} value={a}>{name(a)} ({paths.filter((p) => albumOf(p) === a).length})</option>)}
              </select>
            </label>
            <div className="adm-lib-grid" key={current}>
              {list.map((p) => <Thumb key={p} path={p} on={sel.includes('/' + p)} used={taken.includes('/' + p)} onClick={() => pick(p)} />)}
            </div>
          </>
        )}
        {multiple && (
          <footer className="adm-lib-foot">
            <button type="button" className="adm-btn" disabled={!sel.length} onClick={() => { onPick(sel); onClose(); }}>
              {sel.length ? `Ajouter ${sel.length} photo${sel.length > 1 ? 's' : ''}` : 'Touche les photos à ajouter'}
            </button>
          </footer>
        )}
      </div>
    </div>, document.body);
}

export function LibraryPick({ multiple = false, taken = [], disabled, onPick }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="adm-btn adm-btn--ghost" disabled={disabled} onClick={() => setOpen(true)}>Choisir dans mes photos</button>
      {open && <Library multiple={multiple} taken={taken} onPick={onPick} onClose={() => setOpen(false)} />}
    </>
  );
}
