// Intro Super Essence Studio (≈ 2,4 s) avec le logo officiel, jamais redessiné.
// Tant que les fichiers du logo ne sont pas fournis (LOGO_DISPONIBLE = false), l'intro est sautée.
import { LOGO_DISPONIBLE } from './config.js';
import { introDejaVue, marquerIntroVue } from './save.js';

const MOT = 'assets/super-essence-mot.png';
const POINT = 'assets/super-essence-point.png';

const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

async function charger(img, src) {
  img.src = src;
  if (img.decode) await img.decode();
  else await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; });
}

export async function jouerIntro() {
  if (!LOGO_DISPONIBLE) return;
  const el = document.getElementById('intro');
  const mot = document.getElementById('intro-mot');
  const point = document.getElementById('intro-point');
  try {
    await Promise.all([charger(mot, MOT), charger(point, POINT)]);
  } catch (e) {
    return;
  }
  const reflet = document.getElementById('intro-reflet');
  reflet.style.webkitMaskImage = reflet.style.maskImage = `url(${MOT})`;
  const reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const passable = introDejaVue();
  el.classList.remove('cache');
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  el.classList.add(reduit ? 'simple' : 'joue');
  let passe = false;
  const toucher = () => { if (passable) passe = true; };
  el.addEventListener('pointerdown', toucher);
  const fin = performance.now() + 2350;
  while (performance.now() < fin && !passe) await attendre(50);
  el.removeEventListener('pointerdown', toucher);
  el.classList.add('sortie');
  await attendre(350);
  el.classList.add('cache');
  marquerIntroVue();
}
