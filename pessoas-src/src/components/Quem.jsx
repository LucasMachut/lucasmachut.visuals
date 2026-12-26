// Quem fotografa (#quem) : Lucas en grand ; une petite photo sous le texte est possible (mirror).
// Les photos sont montrées entières, jamais recadrées. Même montée des lignes
// que le manifeste.
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Lines } from './Segments.jsx';
import { scheduleRefresh } from './scroll.js';

export default function Quem({ data }) {
  const root = useRef(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const title = root.current.querySelector('.quem-title');
    const tweens = [...title.querySelectorAll('.mLine > span')].map((line, i) => gsap.fromTo(line, { yPercent: 110, rotate: 1.5 }, {
      yPercent: 0, rotate: 0, duration: 1.1, ease: 'power4.out', delay: i * .09,
      scrollTrigger: { trigger: title, start: 'top 80%', toggleActions: 'play none none reverse' },
    }));
    return () => tweens.forEach((t) => { t.scrollTrigger && t.scrollTrigger.kill(); t.kill(); });
  }, []);

  // Les photos entières donnent leur hauteur à la section : chargées dès l'arrivée sur
  // la page (pas à l'approche), puis recalcul, sinon tout ce qui suit descend d'un
  // coup et les sections figées démarrent au mauvais endroit.
  useEffect(() => {
    const imgs = [...root.current.querySelectorAll('img')];
    imgs.forEach((im) => { if (im.complete) scheduleRefresh(); else im.addEventListener('load', scheduleRefresh); });
    return () => imgs.forEach((im) => im.removeEventListener('load', scheduleRefresh));
  }, []);

  // Arrivée par le menu depuis une autre page (/#quem) : le film épinglé plus haut
  // allonge la page après coup, on se recale jusqu'au premier geste.
  useEffect(() => {
    if (location.hash !== '#quem') return undefined;
    const go = () => { const s = document.getElementById('quem'); if (s) s.scrollIntoView({ behavior: 'instant' }); };
    const gestures = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
    const stop = () => { removeEventListener('lm:layout', go); gestures.forEach((g) => removeEventListener(g, stop)); };
    addEventListener('lm:layout', go);
    gestures.forEach((g) => addEventListener(g, stop, { passive: true }));
    go();
    return stop;
  }, []);

  const { mirror } = data;
  return (
    <div ref={root} className="quem-inner">
      <figure className="quem-photo">
        <img src={data.photo} alt={data.alt} fetchPriority="low" decoding="async" data-edit="quem.photo" />
        {data.caption && <figcaption data-edit="quem.caption">{data.caption}</figcaption>}
      </figure>
      <div className="quem-head">
        <p className="eyebrow" data-edit="quem.eyebrow"><i />{data.eyebrow}</p>
        <h2 className="quem-title t-title"><Lines lines={data.lines} edit="quem.lines" /></h2>
      </div>
      <div className="quem-text">
        {data.paragraphs.map((p, i) => p && <p key={i} data-edit={`quem.paragraphs.${i}`}>{p}</p>)}
        {mirror && mirror.photo && (
          <figure className="quem-mirror">
            <img src={mirror.photo} alt={mirror.alt} fetchPriority="low" decoding="async" data-edit="quem.mirror.photo" />
            {mirror.caption && <figcaption data-edit="quem.mirror.caption">{mirror.caption}</figcaption>}
          </figure>
        )}
      </div>
    </div>
  );
}
