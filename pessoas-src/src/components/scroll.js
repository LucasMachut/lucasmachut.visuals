// Chez Koisei tout est créé dans un seul script, de haut en bas. Ici chaque
// section est un composant qui s'hydrate à son rythme : les épinglages peuvent
// naître dans le désordre et fausser les hauteurs. Chaque section épinglée porte
// data-pin ; sa priorité suit l'ordre de la page, et un seul recalcul groupé
// remet tout d'aplomb après chaque création.
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Téléphone : la barre d'adresse qui apparaît ou disparaît change la hauteur
// de l'écran ; sans ce réglage, ScrollTrigger recalcule tout en plein geste et
// les épinglages arrivent en retard (on voit la section suivante avant le film).
ScrollTrigger.config({ ignoreMobileResize: true });

// Téléphone : la section reste en place par CSS (.pin-wrap--sticky, position: sticky)
// et non par ScrollTrigger. Le doigt fait défiler la page hors du JavaScript :
// un épinglage posé par script arrive une image trop tôt ou trop tard, et la
// section saute au moment où elle se fige. Rend les réglages du ScrollTrigger :
// length est la longueur de défilement sur ordinateur, au téléphone c'est la
// hauteur de l'enveloppe (--pin) qui la donne.
export function holdOptions(sec, length) {
  if (!matchMedia('(max-width: 767px)').matches) {
    return { trigger: sec, start: 'top top', end: length, pin: true, anticipatePin: 1, refreshPriority: pinPriority(sec) };
  }
  const wrap = sec.closest('.pin-wrap');
  return { trigger: wrap, start: 'top top', end: () => `+=${wrap.offsetHeight - sec.offsetHeight}`, refreshPriority: pinPriority(sec) };
}

export function pinPriority(el) {
  const all = [...document.querySelectorAll('[data-pin]')];
  return 100 - all.indexOf(el);
}

let timer = 0;
export function scheduleRefresh() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    dispatchEvent(new Event('lm:layout'));
  }, 60);
}
