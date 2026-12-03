// Dessin des Gloupis (corps, accessoires, visage), du décor de fond et des étoiles.
// Un seul style de trait pour tout le jeu : contour sombre épais, deux tons, reflet blanc.
import { NIVEAUX } from './config.js';

export const ENCRE = '#0B2A31';
const NOIR = '#1B1B1B';

function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function melange(a, b, t) {
  const A = rgb(a), B = rgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}
export function ombre(hex, t) { return melange(hex, ENCRE, t); }
export function clair(hex, t) { return melange(hex, '#FFFFFF', t); }

export function etoile(g, x, y, r, rot = 0) {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = rot + (i * Math.PI) / 4;
    const rr = i % 2 ? r * 0.38 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
}

function trait(g, w) { g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = ENCRE; }

// Accessoires dessinés DERRIÈRE le corps (la base est cachée par la goutte)
function accessoireArriere(g, niv, r, c) {
  const w = Math.max(2.4, r * 0.07);
  switch (niv) {
    case 0: { // pointe de goutte
      g.beginPath();
      g.moveTo(-r * 0.55, -r * 0.6);
      g.quadraticCurveTo(-r * 0.05, -r * 1.05, 0, -r * 1.5);
      g.quadraticCurveTo(r * 0.05, -r * 1.05, r * 0.55, -r * 0.6);
      g.closePath();
      trait(g, w * 2); g.stroke(); g.fillStyle = c; g.fill();
      break;
    }
    case 6: { // bosses de nuage
      for (const [x, y, rr] of [[-r * 0.45, -r * 0.78, r * 0.32], [r * 0.05, -r * 0.98, r * 0.38], [r * 0.5, -r * 0.74, r * 0.3]]) {
        g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); trait(g, w * 2); g.stroke();
      }
      for (const [x, y, rr] of [[-r * 0.45, -r * 0.78, r * 0.32], [r * 0.05, -r * 0.98, r * 0.38], [r * 0.5, -r * 0.74, r * 0.3]]) {
        g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fillStyle = '#FFFFFF'; g.fill();
      }
      break;
    }
    case 7: { // crête de vague
      g.beginPath();
      g.moveTo(-r * 0.7, -r * 0.55);
      g.quadraticCurveTo(-r * 0.55, -r * 1.25, -r * 0.05, -r * 1.12);
      g.quadraticCurveTo(r * 0.45, -r * 1.0, r * 0.25, -r * 1.3);
      g.quadraticCurveTo(r * 0.85, -r * 1.05, r * 0.7, -r * 0.55);
      g.closePath();
      trait(g, w * 2); g.stroke(); g.fillStyle = clair(c, 0.35); g.fill();
      break;
    }
    default: break;
  }
}

// Accessoires dessinés DEVANT le corps
function accessoireAvant(g, niv, r, c) {
  const w = Math.max(2.4, r * 0.07);
  switch (niv) {
    case 1: { // mèche bouclée
      g.beginPath();
      g.moveTo(0, -r * 0.92);
      g.bezierCurveTo(r * 0.05, -r * 1.35, r * 0.5, -r * 1.35, r * 0.42, -r * 1.12);
      g.bezierCurveTo(r * 0.36, -r * 0.98, r * 0.18, -r * 1.04, r * 0.22, -r * 1.16);
      trait(g, w * 1.3); g.stroke();
      break;
    }
    case 2: { // pousse à deux feuilles
      g.beginPath(); g.moveTo(0, -r * 0.92); g.lineTo(0, -r * 1.3); trait(g, w * 1.2); g.stroke();
      for (const s of [-1, 1]) {
        g.save(); g.translate(s * r * 0.24, -r * 1.36); g.rotate(s * 0.6);
        g.beginPath(); g.ellipse(0, 0, r * 0.26, r * 0.13, 0, 0, Math.PI * 2);
        trait(g, w); g.stroke(); g.fillStyle = '#7BE8B4'; g.fill();
        g.restore();
      }
      break;
    }
    case 3: { // éclaboussures
      for (const [x, y, rr] of [[-r * 0.5, -r * 1.12, r * 0.12], [0, -r * 1.3, r * 0.16], [r * 0.5, -r * 1.12, r * 0.12]]) {
        g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); trait(g, w); g.stroke(); g.fillStyle = clair(c, 0.45); g.fill();
      }
      break;
    }
    case 4: { // étincelles
      for (const [x, y, rr, a] of [[r * 0.62, -r * 0.88, r * 0.3, 0.2], [r * 0.95, -r * 0.45, r * 0.17, 0.5], [-r * 0.78, -r * 0.82, r * 0.14, 0]]) {
        etoile(g, x, y, rr, a); trait(g, w); g.stroke(); g.fillStyle = '#FFD84D'; g.fill();
      }
      break;
    }
    case 5: { // nœud
      g.save(); g.translate(r * 0.5, -r * 0.82); g.rotate(0.35);
      for (const s of [-1, 1]) {
        g.beginPath(); g.moveTo(0, 0);
        g.quadraticCurveTo(s * r * 0.45, -r * 0.35, s * r * 0.42, 0);
        g.quadraticCurveTo(s * r * 0.45, r * 0.35, 0, 0);
        trait(g, w); g.stroke(); g.fillStyle = '#FF6B4A'; g.fill();
      }
      g.beginPath(); g.arc(0, 0, r * 0.1, 0, Math.PI * 2); trait(g, w); g.stroke(); g.fillStyle = '#FF8A70'; g.fill();
      g.restore();
      break;
    }
    case 8: { // queue de cerise + feuille
      g.beginPath(); g.moveTo(0, -r * 0.88); g.quadraticCurveTo(r * 0.1, -r * 1.35, r * 0.45, -r * 1.5);
      trait(g, w * 1.6); g.stroke(); g.strokeStyle = '#6B8E23'; g.lineWidth = w * 0.7; g.stroke();
      g.save(); g.translate(r * 0.62, -r * 1.36); g.rotate(0.5);
      g.beginPath(); g.ellipse(0, 0, r * 0.26, r * 0.12, 0, 0, Math.PI * 2);
      trait(g, w); g.stroke(); g.fillStyle = '#3DDC97'; g.fill();
      g.restore();
      break;
    }
    case 9: { // touffe de mousse + fleur
      g.beginPath();
      g.moveTo(-r * 0.6, -r * 0.72);
      const n = 7;
      for (let i = 0; i <= n; i++) {
        const x = -r * 0.6 + (r * 1.2 * i) / n;
        const y = i % 2 ? -r * 1.12 : -r * 0.86;
        g.lineTo(x, y);
      }
      g.lineTo(r * 0.6, -r * 0.72);
      trait(g, w); g.stroke(); g.fillStyle = '#6FB83A'; g.fill();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.beginPath(); g.arc(r * 0.35 + Math.cos(a) * r * 0.12, -r * 1.12 + Math.sin(a) * r * 0.12, r * 0.09, 0, Math.PI * 2);
        g.fillStyle = '#FFF4E0'; g.fill(); trait(g, w * 0.5); g.stroke();
      }
      g.beginPath(); g.arc(r * 0.35, -r * 1.12, r * 0.08, 0, Math.PI * 2); g.fillStyle = '#FFB627'; g.fill();
      break;
    }
    case 10: { // couronne
      g.save(); g.translate(0, -r * 0.9);
      g.beginPath();
      g.moveTo(-r * 0.36, r * 0.1); g.lineTo(-r * 0.42, -r * 0.24); g.lineTo(-r * 0.18, -r * 0.06); g.lineTo(0, -r * 0.34);
      g.lineTo(r * 0.18, -r * 0.06); g.lineTo(r * 0.42, -r * 0.24); g.lineTo(r * 0.36, r * 0.1); g.closePath();
      trait(g, w * 1.4); g.stroke(); g.fillStyle = '#FF6B4A'; g.fill();
      for (const x of [-r * 0.42, 0, r * 0.42]) {
        g.beginPath(); g.arc(x, x === 0 ? -r * 0.36 : -r * 0.26, r * 0.07, 0, Math.PI * 2); g.fillStyle = '#FFF4E0'; g.fill();
      }
      g.restore();
      break;
    }
    default: break;
  }
}

// Corps : contour deux tons, dégradé radial, lumière de rebond en bas, reflet.
export function corps(g, r, c) {
  const w = Math.max(2.6, r * 0.075);
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = ENCRE; g.fill();
  g.beginPath(); g.arc(0, 0, r - w * 0.55, 0, Math.PI * 2); g.fillStyle = ombre(c, 0.45); g.fill();
  const ri = r - w;
  const gr = g.createRadialGradient(-ri * 0.35, -ri * 0.4, 0, 0, 0, ri);
  gr.addColorStop(0, clair(c, 0.38));
  gr.addColorStop(0.45, c);
  gr.addColorStop(1, ombre(c, 0.22));
  g.beginPath(); g.arc(0, 0, ri, 0, Math.PI * 2); g.fillStyle = gr; g.fill();
  g.save();
  g.beginPath(); g.arc(0, 0, ri, 0, Math.PI * 2); g.clip();
  g.beginPath(); g.arc(0, 0, ri * 0.86, Math.PI * 0.2, Math.PI * 0.8);
  g.strokeStyle = clair(c, 0.45); g.globalAlpha = 0.55; g.lineWidth = ri * 0.1; g.lineCap = 'round'; g.stroke();
  g.globalAlpha = 1;
  g.restore();
  g.save(); g.translate(-ri * 0.42, -ri * 0.48); g.rotate(-0.75);
  g.beginPath(); g.ellipse(0, 0, ri * 0.28, ri * 0.14, 0, 0, Math.PI * 2);
  g.fillStyle = 'rgba(255,255,255,.75)'; g.fill();
  g.restore();
  g.beginPath(); g.arc(-ri * 0.08, -ri * 0.7, ri * 0.065, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill();
}

// Sprite pré-dessiné d'un palier (sans le visage, dessiné à chaque image).
export function construireSprite(niv, k) {
  const N = NIVEAUX[niv];
  const r = N.r;
  const pad = r * 0.62 + 4;
  const tailleMonde = (r + pad) * 2;
  const taille = Math.ceil(tailleMonde * k);
  const c = document.createElement('canvas');
  c.width = c.height = taille;
  const g = c.getContext('2d');
  g.scale(k, k);
  g.translate(r + pad, r + pad);
  accessoireArriere(g, niv, r, N.c);
  corps(g, r, N.c);
  accessoireAvant(g, niv, r, N.c);
  return { c, taille: tailleMonde };
}

// Visage : yeux brillants, joues, bouche selon l'humeur.
export function visage(g, x, y, r, humeur, lx = 0, ly = 0) {
  const ex = r * 0.31, ey = -r * 0.06, er = Math.max(1.9, r * 0.125);
  g.save();
  g.translate(x, y);
  g.lineCap = 'round'; g.lineJoin = 'round';
  if (r > 15) {
    g.fillStyle = 'rgba(255,80,110,.35)';
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * r * 0.55, r * 0.2, r * 0.15, r * 0.085, 0, 0, Math.PI * 2); g.fill(); }
  }
  g.strokeStyle = NOIR; g.fillStyle = NOIR;
  g.lineWidth = Math.max(1.7, er * 0.6);
  if (humeur === 'joie') {
    for (const s of [-1, 1]) { g.beginPath(); g.arc(s * ex, ey + er * 0.45, er, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
    g.beginPath(); g.arc(0, r * 0.13, r * 0.22, 0.05, Math.PI - 0.05); g.closePath(); g.fill();
    g.save(); g.beginPath(); g.arc(0, r * 0.13, r * 0.22, 0.05, Math.PI - 0.05); g.closePath(); g.clip();
    g.beginPath(); g.arc(0, r * 0.38, r * 0.13, 0, Math.PI * 2); g.fillStyle = '#FF7A8A'; g.fill(); g.restore();
  } else if (humeur === 'peur') {
    for (const s of [-1, 1]) {
      g.beginPath(); g.arc(s * ex, ey, er * 1.35, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.stroke();
      g.beginPath(); g.arc(s * ex + lx * 0.4, ey - er * 0.15, er * 0.62, 0, Math.PI * 2); g.fillStyle = NOIR; g.fill();
    }
    g.beginPath(); g.ellipse(0, r * 0.32, r * 0.085, r * 0.12, 0, 0, Math.PI * 2); g.fill();
    if (r > 20) { // goutte de sueur
      g.beginPath(); g.moveTo(r * 0.68, -r * 0.42); g.quadraticCurveTo(r * 0.82, -r * 0.18, r * 0.68, -r * 0.12); g.quadraticCurveTo(r * 0.55, -r * 0.18, r * 0.68, -r * 0.42);
      g.fillStyle = '#BFE8FF'; g.fill(); g.lineWidth = 1.5; g.stroke();
    }
  } else if (humeur === 'cligne') {
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * ex - er, ey); g.lineTo(s * ex + er, ey); g.stroke(); }
    g.beginPath(); g.arc(0, r * 0.12, r * 0.16, 0.25, Math.PI - 0.25); g.stroke();
  } else if (humeur === 'etoile') {
    for (const s of [-1, 1]) { etoile(g, s * ex, ey, er * 1.3, 0); g.fill(); }
    g.beginPath(); g.arc(0, r * 0.14, r * 0.2, 0.05, Math.PI - 0.05); g.closePath(); g.fill();
  } else {
    for (const s of [-1, 1]) {
      g.beginPath(); g.ellipse(s * ex + lx, ey + ly, er, er * 1.12, 0, 0, Math.PI * 2); g.fillStyle = NOIR; g.fill();
      if (er > 2.6) {
        g.beginPath(); g.arc(s * ex + lx - er * 0.32, ey + ly - er * 0.4, er * 0.38, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
        g.beginPath(); g.arc(s * ex + lx + er * 0.35, ey + ly + er * 0.35, er * 0.16, 0, Math.PI * 2); g.fill();
      }
    }
    g.beginPath(); g.arc(0, r * 0.12, r * 0.15, 0.25, Math.PI - 0.25); g.stroke();
  }
  g.restore();
}

// Image d'un Gloupi pour l'interface (menu, échelle, aperçu « suivante »).
export function imageGoutte(niv, px) {
  const r = NIVEAUX[niv].r;
  const pad = r * 0.62 + 4;
  const k = px / ((r + pad) * 2);
  const sp = construireSprite(niv, k);
  const g = sp.c.getContext('2d');
  g.setTransform(k, 0, 0, k, 0, 0);
  visage(g, r + pad, r + pad, r, 'normal');
  return sp.c.toDataURL('image/png');
}

// Fond : ciel qui change avec l'heure, lumière chaude, vignette.
export function ciel(heure = new Date().getHours()) {
  if (heure >= 7 && heure < 17) return { haut: '#1F6170', bas: '#123A44', lumiere: 'rgba(255,214,120,.16)', nuit: false };
  if (heure >= 17 && heure < 21) return { haut: '#3F5A63', bas: '#173D47', lumiere: 'rgba(255,140,90,.22)', nuit: false };
  if (heure >= 5 && heure < 7) return { haut: '#2E5965', bas: '#123A44', lumiere: 'rgba(255,180,150,.18)', nuit: false };
  return { haut: '#0F2F38', bas: '#0A242B', lumiere: 'rgba(160,220,255,.08)', nuit: true };
}

export function fond(w, h, dpr) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(h * dpr));
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  const C = ciel();
  const lin = g.createLinearGradient(0, 0, 0, h);
  lin.addColorStop(0, C.haut); lin.addColorStop(1, C.bas);
  g.fillStyle = lin; g.fillRect(0, 0, w, h);
  // rayons de lumière chaude
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    const x0 = -w * 0.1 + i * w * 0.16;
    g.moveTo(x0, -10); g.lineTo(x0 + w * 0.1, -10); g.lineTo(x0 + w * 0.75, h * 0.9); g.lineTo(x0 + w * 0.5, h * 0.9);
    g.closePath();
    const rg = g.createLinearGradient(0, 0, w * 0.4, h * 0.9);
    rg.addColorStop(0, C.lumiere); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.globalAlpha = 0.5; g.fill();
  }
  g.restore();
  const soleil = g.createRadialGradient(w * 0.15, 0, 0, w * 0.15, 0, h * 0.6);
  soleil.addColorStop(0, C.lumiere); soleil.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = soleil; g.fillRect(0, 0, w, h);
  if (C.nuit) {
    for (let i = 0; i < 40; i++) {
      g.globalAlpha = 0.2 + Math.random() * 0.5;
      g.fillStyle = '#FFF4E0';
      g.beginPath(); g.arc(Math.random() * w, Math.random() * h * 0.5, Math.random() * 1.3 + 0.3, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  }
  // motif récurrent : petites gouttes en filigrane
  g.globalAlpha = 0.05;
  g.fillStyle = '#FFF4E0';
  for (let y = 30; y < h; y += 70) {
    for (let x = ((y / 70) % 2) * 35 + 10; x < w; x += 70) {
      g.beginPath(); g.moveTo(x, y - 9); g.quadraticCurveTo(x + 7, y + 1, x, y + 6); g.quadraticCurveTo(x - 7, y + 1, x, y - 9); g.fill();
    }
  }
  g.globalAlpha = 1;
  const v = g.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.35, w / 2, h * 0.5, Math.max(w, h) * 0.8);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(3,14,18,.55)');
  g.fillStyle = v; g.fillRect(0, 0, w, h);
  return c;
}
