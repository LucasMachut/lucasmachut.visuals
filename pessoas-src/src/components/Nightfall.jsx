// Tombée de la nuit Koisei (#nightfall) : une fenêtre (inset 11vh 24vw) s'ouvre
// jusqu'au plein écran pendant que le fond passe du lin au brun terre, puis une
// photo de jour se dissout dans une photo de nuit (bruit fbm, WebGL).
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Lines } from './Segments.jsx';
import { holdOptions, scheduleRefresh } from './scroll.js';
import { cropFor } from './HomeStage.jsx';
import Pic, { pick, isTall } from './Pic.jsx';

export default function Nightfall({ data }) {
  const root = useRef(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const sec = root.current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const can = sec.querySelector('.dissolve');
    const kicker = sec.querySelector('.nf-kicker'), title = sec.querySelector('.nf-title');
    let alive = true, renderer = null, tick = null, onResize = null, tl = null;
    const dUni = { uP: { value: reduced ? 1 : 0 } };

    if (reduced) {
      sec.style.background = 'var(--terra)';
      gsap.set([kicker, title], { opacity: 1, color: 'var(--creme)' });
    } else {
      tl = gsap.timeline({ scrollTrigger: { ...holdOptions(sec), scrub: 1 } });
      tl.fromTo(sec.querySelector('.dissolveWrap'), { clipPath: 'inset(11vh 24vw)' }, { clipPath: 'inset(0vh 0vw)', ease: 'none', duration: 40 }, 0)
        .fromTo(kicker, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 8 }, 8)
        .fromTo(title, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 10 }, 10)
        .to(sec, { backgroundColor: '#2E2620', duration: 50, ease: 'none' }, 20)
        .to(dUni.uP, { value: 1, duration: 55, ease: 'none' }, 35)
        .to(kicker, { color: '#EDE9DF', duration: 30 }, 30)
        .to(title, { color: '#EDE9DF', duration: 30 }, 30)
        .to({}, { duration: 5 }, 95);
      scheduleRefresh();
    }

    import('./three-lite.js').then((THREE) => {
      if (!alive) return;
      try { renderer = new THREE.WebGLRenderer({ canvas: can, antialias: false }); }
      catch (e) { sec.classList.add('no-gl'); return; }
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10);
      Object.assign(dUni, {
        uA: { value: null }, uB: { value: null },
        uScaleA: { value: new THREE.Vector2(1, 1) }, uOffA: { value: new THREE.Vector2(0, 0) },
        uScaleB: { value: new THREE.Vector2(1, 1) }, uOffB: { value: new THREE.Vector2(0, 0) },
      });
      const mat = new THREE.ShaderMaterial({ uniforms: dUni,
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position,1.);}',
        fragmentShader: `
          uniform sampler2D uA,uB;uniform float uP;uniform vec2 uScaleA,uOffA,uScaleB,uOffB;varying vec2 vUv;
          float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
          float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
            return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
          float fbm(vec2 p){float v=0.,a=.55;for(int i=0;i<4;i++){v+=a*noise(p);p*=2.1;a*=.5;}return v;}
          void main(){
            float n=fbm(vUv*4.);
            float p=uP*1.3-.15;
            float m=smoothstep(p-.08,p+.08,n);
            vec3 a=texture2D(uA,vUv*uScaleA+uOffA).rgb;
            vec3 b=texture2D(uB,vUv*uScaleB+uOffB).rgb;
            gl_FragColor=vec4(mix(b,a,m),1.);
          }` });
      scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
      let aAsp = 1, bAsp = 1, W = innerWidth, H = innerHeight, ready = 0;
      // cadrage choisi dans l'admin (noite.day_crop, noite.night_crop), comme le hero
      const cover = (asp, scale, off, crop) => { const pa = W / H; const { x, y } = cropFor(crop, pa >= 1);
        if (pa > asp) { const s = asp / pa; scale.set(1, s); off.set(0, (1 - s) * (1 - y)); }
        else { const s = pa / asp; scale.set(s, 1); off.set((1 - s) * x, 0); } };
      const fit = () => {
        // false : la toile garde sa taille CSS (100 % de la section, 100lvh), sinon
        // elle restait figée à la hauteur de l'écran du chargement sur iPhone
        renderer.setSize(W, H, false);
        cover(aAsp, dUni.uScaleA.value, dUni.uOffA.value, data.day_crop);
        cover(bAsp, dUni.uScaleB.value, dUni.uOffB.value, data.night_crop);
      };
      fit();
      // Photos sans colorSpace, comme au hero : pixels rendus tels quels, sans contraste ajouté.
      const loader = new THREE.TextureLoader();
      // Premier rendu dès que les deux photos sont là : préparer l'effet et envoyer les
      // photos à la carte graphique prend du temps, et tombait en plein défilement,
      // juste avant l'arrivée sur la section.
      const loaded = () => { fit(); ready = Math.min(2, ready + 1); if (alive && ready === 2) renderer.render(scene, cam); };
      // version téléphone (day_mobile, night_mobile) sur un écran plus haut que large
      const loadBoth = () => {
        loader.load(pick(data.day, data.day_mobile), (t) => { dUni.uA.value = t; aAsp = t.image.width / t.image.height; loaded(); });
        loader.load(pick(data.night, data.night_mobile), (t) => { dUni.uB.value = t; bAsp = t.image.width / t.image.height; loaded(); });
      };
      let tall = isTall();
      loadBoth();

      let visible = false;
      const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; }, { rootMargin: '20%' });
      io.observe(sec);
      tick = () => { if (visible && ready === 2) renderer.render(scene, cam); };
      gsap.ticker.add(tick);
      onResize = () => {
        W = innerWidth; H = innerHeight; fit();
        if ((data.day_mobile || data.night_mobile) && isTall() !== tall) { tall = isTall(); loadBoth(); }
      };
      addEventListener('resize', onResize);
    });

    return () => {
      alive = false;
      if (tick) gsap.ticker.remove(tick);
      if (onResize) removeEventListener('resize', onResize);
      if (tl) { tl.scrollTrigger && tl.scrollTrigger.kill(); tl.kill(); }
      if (renderer) renderer.dispose();
    };
  }, []);

  return (
    <div className="pin-wrap pin-wrap--sticky" style={{ '--pin': 200, '--pin-tel': 200 }}>
    {/* Enveloppe : l'épinglage glisse la section dans un conteneur ; sans elle, React
        ne la retrouve plus à sa place quand l'admin la remplace, et tout l'écran tombe. */}
      <section id="nightfall" ref={root} className="nightfall" data-pin>
        <div className="dissolveWrap" data-edit="noite.day">
          <canvas className="dissolve" aria-hidden="true" />
          <Pic className="dissolve-fallback" src={data.night} mobile={data.night_mobile} loading="lazy" />
        </div>
        <div className="nf-text">
          <p className="nf-kicker" data-edit="noite.kicker">{data.kicker}</p>
          <h2 className="nf-title t-title"><Lines lines={data.lines} lineClass="nf-line" edit="noite.lines" /></h2>
        </div>
      </section>
    </div>
  );
}
