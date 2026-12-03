// Sons 100 % générés (aucun fichier). Le contexte audio est créé au premier toucher.
let ctx = null, maitre = null, busEffets = null, busMusique = null;
let sonActif = true, musiqueActive = true;
let dernierPlop = 0;
let minuteur = null, prochaineNote = 0, pas = 0, fievre = false;

const GAMME = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // pentatonique

export function init() {
  if (ctx) { reprendre(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try { ctx = new AC({ latencyHint: 'playback' }); } catch (e) {
    try { ctx = new AC(); } catch (e2) { ctx = null; return; }
  }
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -8; lim.knee.value = 6; lim.ratio.value = 12;
  lim.attack.value = 0.003; lim.release.value = 0.2;
  lim.connect(ctx.destination);
  maitre = ctx.createGain(); maitre.gain.value = 0.8; maitre.connect(lim);
  busEffets = ctx.createGain(); busEffets.gain.value = sonActif ? 1 : 0; busEffets.connect(maitre);
  busMusique = ctx.createGain(); busMusique.gain.value = musiqueActive ? 0.32 : 0; busMusique.connect(maitre);
  demarrerMusique();
}

export function reglages(son, musique) {
  sonActif = son; musiqueActive = musique;
  if (!ctx) return;
  busEffets.gain.setTargetAtTime(son ? 1 : 0, ctx.currentTime, 0.05);
  busMusique.gain.setTargetAtTime(musique ? 0.32 : 0, ctx.currentTime, 0.1);
}

export function suspendre() { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }
export function reprendre() { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); }
export function modeFievre(v) { fievre = v; }

function freq(demiTons, base = 261.63) { return base * Math.pow(2, demiTons / 12); }

function note(f, t, duree, vol, type = 'sine', bus = busEffets, glisse = 0) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (glisse) o.frequency.exponentialRampToValueAtTime(Math.max(40, f * glisse), t + duree);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g); g.connect(bus);
  o.start(t); o.stop(t + duree + 0.02);
}

function pret() { return ctx && ctx.state === 'running'; }

export function lacher() {
  if (!pret()) return;
  const t = ctx.currentTime;
  note(520, t, 0.12, 0.18, 'sine', busEffets, 0.55);
}

export function fusion(niveau, combo) {
  if (!pret()) return;
  const t = ctx.currentTime;
  if (t - dernierPlop < 0.035) return; // évite d'empiler trop de voix
  dernierPlop = t;
  const n = GAMME[Math.min(GAMME.length - 1, niveau + Math.min(3, combo - 1))];
  const f = freq(n, 330);
  note(f * 0.6, t, 0.09, 0.22, 'sine', busEffets, 1.8);
  note(f, t + 0.03, 0.22, 0.2, 'triangle');
  if (niveau >= 6) note(f * 2, t + 0.07, 0.3, 0.08, 'sine');
}

export function grandeBulle() {
  if (!pret()) return;
  const t = ctx.currentTime;
  [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => note(freq(n, 392), t + i * 0.07, 0.5, 0.16, 'triangle'));
}

export function pouvoir(id) {
  if (!pret()) return;
  const t = ctx.currentTime;
  switch (id) {
    case 'pop': note(900, t, 0.15, 0.25, 'square', busEffets, 0.3); break;
    case 'secousse': for (let i = 0; i < 6; i++) note(90 + i * 12, t + i * 0.05, 0.08, 0.25, 'sawtooth'); break;
    case 'aimant': note(200, t, 0.5, 0.15, 'sine', busEffets, 3); break;
    case 'arc': [0, 4, 7, 11, 14].forEach((n, i) => note(freq(n, 523), t + i * 0.05, 0.25, 0.12, 'sine')); break;
    case 'gel': note(1400, t, 0.6, 0.1, 'sine', busEffets, 0.4); note(1800, t + 0.05, 0.5, 0.06, 'triangle', busEffets, 0.5); break;
    case 'fievre': [0, 7, 12, 19].forEach((n, i) => note(freq(n, 440), t + i * 0.06, 0.3, 0.14, 'square')); break;
    default: note(660, t, 0.1, 0.15);
  }
}

export function gain() {
  if (!pret()) return;
  const t = ctx.currentTime;
  note(880, t, 0.12, 0.14, 'triangle'); note(1320, t + 0.08, 0.2, 0.12, 'triangle');
}

export function clic() {
  if (!pret()) return;
  note(700, ctx.currentTime, 0.06, 0.12, 'triangle', busEffets, 0.8);
}

export function danger() {
  if (!pret()) return;
  note(220, ctx.currentTime, 0.15, 0.12, 'square', busEffets, 0.9);
}

export function perdu() {
  if (!pret()) return;
  const t = ctx.currentTime;
  [12, 7, 4, 0].forEach((n, i) => note(freq(n, 262), t + i * 0.14, 0.3, 0.15, 'triangle'));
}

// Petite musique de boîte à confiture : basse + mélodie pentatonique, planifiée à l'avance.
function demarrerMusique() {
  if (minuteur) return;
  prochaineNote = ctx.currentTime + 0.2;
  const temps = 60 / 100 / 2; // croches à 100 bpm
  const basse = [0, 0, -5, -3];
  const motif = [7, 9, 12, 9, 7, 4, 2, 4, 7, 12, 14, 12, 9, 7, 4, 2];
  minuteur = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    while (prochaineNote < ctx.currentTime + 0.3) {
      const mesure = Math.floor(pas / 8) % 4;
      if (pas % 4 === 0) note(freq(basse[mesure] - 12, 220), prochaineNote, 0.5, 0.22, 'triangle', busMusique);
      if (pas % 2 === 0 || fievre) {
        const n = motif[(pas + mesure * 3) % motif.length];
        if (Math.random() > 0.25) note(freq(n + (fievre ? 12 : 0), 262), prochaineNote, 0.22, 0.09, 'sine', busMusique);
      }
      prochaineNote += temps * (fievre ? 0.8 : 1);
      pas++;
    }
  }, 100);
}
