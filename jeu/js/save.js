// Sauvegarde versionnée avec copie de secours. Toute lecture/écriture est protégée :
// stockage bloqué ou plein = le jeu marche, simplement sans mémoire.
const CLE = 'gloupi.sauvegarde';
const CLE_SECOURS = 'gloupi.sauvegarde.prev';
const CLE_INTRO = 'superessence.intro.vue';
export const VERSION = 1;

function lire(cle) {
  try {
    const t = localStorage.getItem(cle);
    return t ? JSON.parse(t) : null;
  } catch (e) {
    return null;
  }
}

function ecrire(cle, v) {
  try {
    localStorage.setItem(cle, JSON.stringify(v));
    return true;
  } catch (e) {
    return false;
  }
}

export function vide() {
  return {
    v: VERSION,
    record: 0,
    perles: 0,
    inv: { pop: 1, secousse: 1, aimant: 0, arc: 1, gel: 0, fievre: 0 },
    serie: 0,
    dernierJour: '',
    defiFait: '',
    maxNiveau: 0,
    parties: 0,
    grandesBulles: 0,
    son: true,
    musique: true,
    vibration: true,
  };
}

function valide(s) {
  return s && typeof s === 'object' && typeof s.v === 'number' && typeof s.record === 'number' && s.inv && typeof s.inv === 'object';
}

function migrer(s) {
  const base = vide();
  const out = Object.assign(base, s);
  out.inv = Object.assign(vide().inv, s.inv || {});
  for (const k of Object.keys(out.inv)) {
    const n = Number(out.inv[k]);
    out.inv[k] = Number.isFinite(n) ? Math.max(0, Math.min(99, Math.floor(n))) : 0;
  }
  out.perles = Math.max(0, Math.floor(Number(out.perles) || 0));
  out.record = Math.max(0, Math.floor(Number(out.record) || 0));
  out.v = VERSION;
  return out;
}

export function charger() {
  const s = lire(CLE);
  if (valide(s)) return migrer(s);
  const b = lire(CLE_SECOURS);
  if (valide(b)) return migrer(b);
  return vide();
}

export function sauver(s) {
  const prec = lire(CLE);
  if (valide(prec)) ecrire(CLE_SECOURS, prec);
  ecrire(CLE, s);
}

export function introDejaVue() {
  try { return localStorage.getItem(CLE_INTRO) === '1'; } catch (e) { return false; }
}

export function marquerIntroVue() {
  try { localStorage.setItem(CLE_INTRO, '1'); } catch (e) { /* stockage indisponible */ }
}
