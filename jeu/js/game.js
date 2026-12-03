// Cœur du jeu : physique maison (Verlet), fusions, combos, pouvoirs et rendu canvas.
import { NIVEAUX, POINTS, BONUS_GRANDE_BULLE } from './config.js';
import * as son from './audio.js';
import { construireSprite, visage, fond, etoile, ENCRE } from './rendu.js';

const LW = 360;          // largeur logique du monde
const DT = 1 / 60;
const SOUS = 6;          // sous-pas physiques par image
const MAX_GOUTTES = 90;
const TENUE_Y = 34;      // hauteur de la goutte tenue
const LIGNE_Y = 78;      // ligne de défaite
const TROP_LONG = 2.6;   // secondes au-dessus de la ligne avant défaite

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const ARC = ['#FF6B4A', '#FFB627', '#FFD84D', '#3DDC97', '#4FB3FF', '#8E6CEF', '#FF8FB1'];

export class Jeu {
  constructor(canvas, hooks) {
    this.cv = canvas;
    this.g = canvas.getContext('2d');
    this.h = hooks;
    this.etat = 'idle';
    this.drops = [];
    this.parts = [];
    this.textes = [];
    this.ondes = [];
    this.bulles = [];
    this.sprites = [];
    this.zone = { haut: 0, bas: 0 };
    this.temps = 0;
    this.secousseEcran = 0;
    this.mode = null;
    this.reglages = { largeur: 1, gravite: 1 };
    this.dernier = performance.now();
    this.acc = 0;
    this.enPause = false;
    this.idSuivant = 1;
    this.redimensionner();
    this.brancherEntrees();
    this.boucle = this.boucle.bind(this);
    requestAnimationFrame(this.boucle);
  }

  // ---------- Mise en page ----------
  setZone(haut, bas) {
    this.zone = { haut, bas };
    this.redimensionner();
  }

  redimensionner() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth, h = window.innerHeight;
    this.cv.width = Math.round(w * dpr);
    this.cv.height = Math.round(h * dpr);
    this.cv.style.width = w + 'px';
    this.cv.style.height = h + 'px';
    this.dpr = dpr;
    const jeuH = Math.max(200, h - this.zone.haut - this.zone.bas);
    let s = w / LW;
    if (jeuH / s < 440) s = jeuH / 440;
    this.s = s;
    this.ox = (w - LW * s) / 2;
    this.oy = this.zone.haut;
    this.mondeH = jeuH / s;
    this.calculerPot();
    this.construireSprites();
  }

  calculerPot() {
    const demi = 170 * this.reglages.largeur;
    this.potG = LW / 2 - Math.min(demi, 176);
    this.potD = LW / 2 + Math.min(demi, 176);
    this.potHaut = 56;
    this.sol = this.mondeH - 20;
  }

  construireSprites() {
    const k = this.s * this.dpr;
    this.sprites = NIVEAUX.map((N, i) => construireSprite(i, k));
    this.fondC = fond(window.innerWidth, window.innerHeight, this.dpr);
    const w = window.innerWidth, h = window.innerHeight;
    this.bulles = Array.from({ length: 16 }, (_, i) => ({
      x: Math.random() * w, y: Math.random() * h, r: rnd(4, 18), v: rnd(10, 28), a: rnd(0.05, 0.12),
      f: rnd(0.5, 1.4), p: rnd(0, 6), i, c: ['#FFF4E0', '#3DDC97', '#FFB627'][i % 3],
    }));
  }

  versMonde(e) {
    return { x: (e.clientX - this.ox) / this.s, y: (e.clientY - this.oy) / this.s };
  }

  // ---------- Entrées ----------
  brancherEntrees() {
    const cv = this.cv;
    cv.addEventListener('pointerdown', (e) => {
      if (this.etat !== 'jeu' || this.enPause) return;
      son.init();
      const p = this.versMonde(e);
      if (this.mode === 'pop') {
        const d = this.toucheGoutte(p);
        if (d) {
          this.eclater(d, true);
          this.mode = null;
          this.h.consommer('pop');
          this.h.modePop(false);
        }
        return;
      }
      this.vise = true;
      this.aimX = p.x;
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* rien */ }
    });
    cv.addEventListener('pointermove', (e) => {
      if (!this.vise) return;
      this.aimX = this.versMonde(e).x;
    });
    const fin = () => {
      if (!this.vise) return;
      this.vise = false;
      this.lacher();
    };
    cv.addEventListener('pointerup', fin);
    cv.addEventListener('pointercancel', () => { this.vise = false; });
  }

  toucheGoutte(p) {
    let best = null, bd = 1e9;
    for (const d of this.drops) {
      const dist = Math.hypot(d.x - p.x, d.y - p.y);
      if (dist < d.r + 10 && dist < bd) { best = d; bd = dist; }
    }
    return best;
  }

  // ---------- Partie ----------
  nouvellePartie(reglages = {}) {
    this.reglages = Object.assign({ largeur: 1, gravite: 1, fievreDepart: false }, reglages);
    this.calculerPot();
    this.drops = []; this.parts = []; this.textes = []; this.ondes = [];
    this.score = 0;
    this.combo = 0; this.meilleurCombo = 0;
    this.derniereFusion = -10;
    this.fusions = 0;
    this.maxNiveau = 0;
    this.grandesBulles = 0;
    this.temps = 0;
    this.dangerT = 0;
    this.attente = 0;
    this.fievreT = this.reglages.fievreDepart ? 12 : 0;
    this.fievrePouvoirT = 0;
    this.aimantT = 0;
    this.gelT = 0;
    this.mode = null;
    this.vise = false;
    this.aimX = LW / 2;
    this.prochainPalier = 800;
    this.secondeChanceUtilisee = false;
    this.courant = { niv: 0, joker: false };
    this.suivante = this.tirer();
    this.etat = 'jeu';
    this.enPause = false;
    this.notifier();
  }

  tirer() {
    const plafond = clamp(this.maxNiveau - 1, 2, 4);
    const poids = [30, 27, 21, 14, 8].slice(0, plafond + 1);
    let t = Math.random() * poids.reduce((a, b) => a + b, 0);
    for (let i = 0; i < poids.length; i++) { t -= poids[i]; if (t <= 0) return i; }
    return 0;
  }

  notifier() {
    this.h.etat({
      score: this.score,
      suivante: this.suivante,
      fievre: this.fievreT > 0 || this.fievrePouvoirT > 0,
      effets: { aimant: this.aimantT, gel: this.gelT, fievre: Math.max(this.fievreT, this.fievrePouvoirT) },
    });
  }

  lacher() {
    if (this.etat !== 'jeu' || this.attente > 0 || this.drops.length >= MAX_GOUTTES) return;
    const c = this.courant;
    const r = c.joker ? 20 : NIVEAUX[c.niv].r;
    const x = clamp(this.aimX, this.potG + r + 2, this.potD - r - 2);
    this.ajouter(x + rnd(-0.8, 0.8), TENUE_Y, c.niv, c.joker, 0, 3); // petit décalage : évite les piles parfaitement verticales
    this.courant = { niv: this.suivante, joker: false };
    this.suivante = this.tirer();
    this.attente = 0.42;
    son.lacher();
    this.notifier();
  }

  ajouter(x, y, niv, joker = false, vx = 0, vy = 0) {
    const r = joker ? 20 : NIVEAUX[niv].r;
    const d = {
      id: this.idSuivant++, x, y, px: x - vx * DT / SOUS, py: y - vy * DT / SOUS,
      niv, joker, r, rCible: r, grandit: 1, ne: this.temps, mort: false,
      joie: 0, cligne: rnd(1, 4), peur: false, ecA: 0, ecT: 0, vyp: 0,
    };
    this.drops.push(d);
    return d;
  }

  // ---------- Pouvoirs ----------
  utiliser(id) {
    if (this.etat !== 'jeu' || this.enPause) return false;
    switch (id) {
      case 'pop':
        if (!this.drops.length) return false;
        this.mode = this.mode === 'pop' ? null : 'pop';
        this.h.modePop(this.mode === 'pop');
        return false; // consommé seulement à l'éclatement
      case 'secousse':
        for (const d of this.drops) {
          d.px = d.x + rnd(-5, 5);
          d.py = d.y + rnd(3, 8) * (d.r < 40 ? 1 : 0.6);
        }
        this.secousseEcran = 0.45;
        break;
      case 'aimant': this.aimantT = 6; break;
      case 'arc':
        if (this.courant.joker) return false;
        this.suivante = this.courant.niv;
        this.courant = { niv: 0, joker: true };
        break;
      case 'gel': this.gelT = 8; break;
      case 'fievre': this.fievrePouvoirT = 15; son.modeFievre(true); break;
      default: return false;
    }
    son.pouvoir(id);
    this.h.vibrer(30);
    this.h.consommer(id);
    this.notifier();
    return true;
  }

  annulerPop() {
    if (this.mode === 'pop') { this.mode = null; this.h.modePop(false); }
  }

  eclater(d, parPouvoir) {
    d.mort = true;
    const col = d.joker ? ARC[(Math.random() * ARC.length) | 0] : NIVEAUX[d.niv].c;
    this.eclabousser(d.x, d.y, col, 14 + d.r / 3, d.r);
    if (parPouvoir) {
      son.pouvoir('pop');
      const pts = Math.round((d.joker ? 10 : POINTS[d.niv] / 2) * this.multiplicateur());
      this.ajouterScore(pts, d.x, d.y);
    }
  }

  secondeChance() {
    this.secondeChanceUtilisee = true;
    const zone = LIGNE_Y + 110;
    for (const d of this.drops) if (d.y - d.r < zone) this.eclater(d, false);
    this.drops = this.drops.filter((d) => !d.mort);
    this.dangerT = 0;
    this.etat = 'jeu';
    this.gelT = Math.max(this.gelT, 3);
    son.pouvoir('arc');
    this.notifier();
  }

  multiplicateur() {
    let m = 1 + 0.25 * Math.min(8, Math.max(0, this.combo - 1)); // plafond x3
    if (this.fievreT > 0) m *= 2;
    if (this.fievrePouvoirT > 0) m *= 2;
    return m;
  }

  ajouterScore(pts, x, y, col = '#FFF4E0') {
    this.score += pts;
    if (x !== undefined) this.textes.push({ x, y, txt: '+' + pts, vie: 1, col, taille: 16 + Math.min(14, pts / 40) });
    while (this.score >= this.prochainPalier) {
      this.h.palier();
      this.prochainPalier += 900 + Math.round(this.prochainPalier * 0.35);
    }
  }

  // ---------- Physique ----------
  pas(dtJeu) {
    const h = dtJeu / SOUS;
    const g = 1500 * this.reglages.gravite;
    const n = this.drops.length;
    const fusions = [];
    for (let s = 0; s < SOUS; s++) {
      for (let i = 0; i < n; i++) {
        const d = this.drops[i];
        if (d.mort) continue;
        let vx = (d.x - d.px) * 0.996, vy = (d.y - d.py) * 0.996;
        const lim = 14;
        vx = clamp(vx, -lim, lim); vy = clamp(vy, -lim, lim);
        d.px = d.x; d.py = d.y;
        d.x += vx; d.y += vy + g * h * h;
        if (d.grandit < 1) d.r = d.rCible * (0.7 + 0.3 * d.grandit);
      }
      if (this.aimantT > 0) {
        for (let i = 0; i < n; i++) {
          const a = this.drops[i];
          if (a.mort || a.joker) continue;
          for (let j = i + 1; j < n; j++) {
            const b = this.drops[j];
            if (b.mort || b.joker || b.niv !== a.niv) continue;
            const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 1;
            if (dist > 220) continue;
            const f = 2600 * h * h / dist;
            a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f;
          }
        }
      }
      for (let it = 0; it < 2; it++) {
        for (let i = 0; i < n; i++) {
          const a = this.drops[i];
          if (a.mort) continue;
          for (let j = i + 1; j < n; j++) {
            const b = this.drops[j];
            if (b.mort) continue;
            const dx = b.x - a.x, dy = b.y - a.y;
            const min = a.r + b.r;
            const d2 = dx * dx + dy * dy;
            if (d2 >= min * min) continue;
            const dist = Math.sqrt(d2) || 0.01;
            if (a.joker || b.joker) {
              if (a.joker && b.joker) { /* deux jokers : simple collision */ }
              else { fusions.push([a, b]); a.mort = b.mort = true; continue; }
            } else if (a.niv === b.niv) {
              fusions.push([a, b]); a.mort = b.mort = true; continue;
            }
            const recouv = (min - dist) / dist;
            const ma = a.r * a.r, mb = b.r * b.r, t = ma + mb;
            const ka = recouv * (mb / t), kb = recouv * (ma / t);
            a.x -= dx * ka; a.y -= dy * ka;
            b.x += dx * kb; b.y += dy * kb;
          }
        }
        for (let i = 0; i < n; i++) {
          const d = this.drops[i];
          if (d.mort) continue;
          if (d.x - d.r < this.potG) { const vx = d.x - d.px; d.x = this.potG + d.r; d.px = d.x + vx * 0.3; }
          if (d.x + d.r > this.potD) { const vx = d.x - d.px; d.x = this.potD - d.r; d.px = d.x + vx * 0.3; }
          if (d.y + d.r > this.sol) {
            const vy = d.y - d.py, vx = d.x - d.px;
            d.y = this.sol - d.r;
            d.py = d.y + vy * 0.2;
            d.px = d.x - vx * 0.94;
          }
        }
      }
    }
    for (const [a, b] of fusions) this.fusionner(a, b);
    if (fusions.length || this.drops.some((d) => d.mort)) this.drops = this.drops.filter((d) => !d.mort);
  }

  fusionner(a, b) {
    const vx = ((a.x - a.px) + (b.x - b.px)) / 2 * SOUS / DT;
    const vy = ((a.y - a.py) + (b.y - b.py)) / 2 * SOUS / DT;
    let cible, niv;
    if (a.joker || b.joker) {
      cible = a.joker ? b : a;
      niv = Math.min(cible.niv + 1, NIVEAUX.length - 1);
      if (cible.niv === NIVEAUX.length - 1) { this.grandeBulle(cible.x, cible.y); this.apresFusion(cible.niv); return; }
    } else {
      niv = a.niv + 1;
      if (a.niv === NIVEAUX.length - 1) {
        this.grandeBulle((a.x + b.x) / 2, (a.y + b.y) / 2);
        this.apresFusion(a.niv);
        return;
      }
    }
    const ma = a.r * a.r, mb = b.r * b.r;
    const x = cible ? cible.x : (a.x * ma + b.x * mb) / (ma + mb);
    const y = cible ? cible.y : (a.y * ma + b.y * mb) / (ma + mb);
    const nd = this.ajouter(clamp(x, this.potG + 4, this.potD - 4), y, niv, false, vx * 0.5, Math.min(vy, 0) * 0.5 - 40);
    nd.grandit = 0; nd.r = nd.rCible * 0.7; nd.joie = 0.9; nd.ecA = 0.22;
    this.onde(x, y, NIVEAUX[niv].c, nd.rCible);
    this.eclabousser(x, y, NIVEAUX[niv].c, 8 + niv * 2, nd.rCible);
    this.apresFusion(niv);
    const pts = Math.round(POINTS[niv] * this.multiplicateur());
    this.ajouterScore(pts, x, y - nd.rCible * 0.4, this.combo > 1 ? '#FFB627' : '#FFF4E0');
    if (niv > this.maxNiveau) {
      this.maxNiveau = niv;
      this.h.nouveauNiveau(niv);
    }
    for (const d of this.drops) {
      if (!d.mort && Math.hypot(d.x - x, d.y - y) < nd.rCible * 2.2) d.joie = Math.max(d.joie, 0.5);
    }
  }

  apresFusion(niv) {
    this.fusions++;
    if (this.temps - this.derniereFusion < 1.05) this.combo++;
    else this.combo = 1;
    this.derniereFusion = this.temps;
    this.meilleurCombo = Math.max(this.meilleurCombo, this.combo);
    if (this.combo >= 8 && this.fievreT <= 0) {
      this.fievreT = 8;
      son.modeFievre(true);
      this.h.fievre();
    }
    if (this.combo >= 2) this.h.combo(this.combo);
    son.fusion(niv, this.combo);
    this.h.vibrer(niv >= 6 ? 35 : 12);
    if (niv >= 7) this.secousseEcran = Math.max(this.secousseEcran, 0.2 + (niv - 7) * 0.08);
  }

  grandeBulle(x, y) {
    this.grandesBulles++;
    this.secousseEcran = 0.8;
    this.onde(x, y, '#FFD84D', 110);
    for (let i = 0; i < 6; i++) this.eclabousser(x + rnd(-60, 60), y + rnd(-60, 60), ARC[i % ARC.length], 18, 60);
    this.ajouterScore(Math.round(BONUS_GRANDE_BULLE * this.multiplicateur()), x, y, '#FFD84D');
    son.grandeBulle();
    this.h.vibrer(120);
    this.h.grandeBulle();
  }

  eclabousser(x, y, col, nb, r) {
    if (this.parts.length > 260) return;
    for (let i = 0; i < nb; i++) {
      const a = Math.random() * Math.PI * 2, v = rnd(60, 220) * (0.6 + r / 90);
      const et = i % 4 === 0;
      this.parts.push({ x: x + Math.cos(a) * r * 0.6, y: y + Math.sin(a) * r * 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, vie: rnd(0.45, 0.9), r: et ? rnd(2.5, 4.5) : rnd(2, 5), col: et ? '#FFD84D' : col, etoile: et, rot: rnd(0, 3) });
    }
  }

  onde(x, y, col, r) {
    if (this.ondes.length > 20) this.ondes.shift();
    this.ondes.push({ x, y, col, r, vie: 0.45, duree: 0.45 });
    this.ondes.push({ x, y, col, r: r * 0.9, vie: 0.18, duree: 0.18, flash: true });
  }

  // ---------- Boucle ----------
  pause(v) {
    this.enPause = v;
    this.vise = false;
    if (v) this.annulerPop();
  }

  boucle(maintenant) {
    requestAnimationFrame(this.boucle);
    let dt = (maintenant - this.dernier) / 1000;
    this.dernier = maintenant;
    if (dt > 0.1) dt = 0.1;
    if (!this.enPause && document.visibilityState !== 'hidden') {
      this.acc += dt;
      let n = 0;
      while (this.acc >= DT && n < 4) {
        this.miseAJour(DT);
        this.acc -= DT;
        n++;
      }
      if (n === 4) this.acc = 0;
    }
    this.dessiner();
  }

  miseAJour(dt) {
    const lent = this.gelT > 0 ? 0.45 : 1;
    const dtJeu = dt * lent;
    this.temps += dt;
    if (this.secousseEcran > 0) this.secousseEcran -= dt;
    for (const p of this.parts) { p.vie -= dt; p.vx *= 0.97; p.vy += 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.parts = this.parts.filter((p) => p.vie > 0);
    for (const o of this.ondes) o.vie -= dt;
    this.ondes = this.ondes.filter((o) => o.vie > 0);
    const H = window.innerHeight;
    for (const b of this.bulles) { b.y -= b.v * dt * (this.fievreT > 0 || this.fievrePouvoirT > 0 ? 3 : 1); if (b.y < -20) { b.y = H + 20; b.x = Math.random() * window.innerWidth; } }
    for (const t of this.textes) { t.vie -= dt * 0.9; t.y -= 40 * dt; }
    this.textes = this.textes.filter((t) => t.vie > 0);
    if (this.etat === 'fin') {
      this.finT -= dt;
      this.popFinT -= dt;
      if (this.popFinT <= 0 && this.drops.length) {
        this.drops.sort((a, b) => a.y - b.y);
        this.eclater(this.drops.shift(), false);
        son.clic();
        this.popFinT = 0.05;
      }
      if (this.finT <= 0 && !this.finAnnoncee) {
        this.finAnnoncee = true;
        this.h.fin(this.stats());
      }
      return;
    }
    if (this.etat !== 'jeu') return;
    this.pas(dtJeu);
    if (this.attente > 0) this.attente -= dtJeu;
    const avant = [this.aimantT > 0, this.gelT > 0, this.fievreT > 0 || this.fievrePouvoirT > 0];
    this.aimantT = Math.max(0, this.aimantT - dt);
    this.gelT = Math.max(0, this.gelT - dt);
    this.fievreT = Math.max(0, this.fievreT - dt);
    this.fievrePouvoirT = Math.max(0, this.fievrePouvoirT - dt);
    const fievre = this.fievreT > 0 || this.fievrePouvoirT > 0;
    if (avant[2] && !fievre) son.modeFievre(false);
    if (avant[0] !== (this.aimantT > 0) || avant[1] !== (this.gelT > 0) || avant[2] !== fievre || ((this.temps * 4) | 0) !== (((this.temps - dt) * 4) | 0)) this.notifier();
    if (fievre && Math.random() < 0.3) this.parts.push({ x: rnd(this.potG, this.potD), y: this.sol, vx: rnd(-20, 20), vy: rnd(-260, -120), vie: 0.8, r: rnd(1.5, 3), col: ARC[(Math.random() * ARC.length) | 0] });
    if (this.temps - this.derniereFusion > 1.05 && this.combo > 0) this.combo = 0;

    // Danger : une goutte posée dépasse la ligne
    let enDanger = false;
    for (const d of this.drops) {
      d.cligne -= dt;
      if (d.cligne < -0.12) d.cligne = rnd(2, 5);
      if (d.joie > 0) d.joie -= dt;
      if (d.grandit < 1) d.grandit = Math.min(1, d.grandit + dt * 6);
      const vy = d.y - d.py;
      if (d.vyp - vy > 0.9 && d.vyp > 1) { d.ecA = Math.min(0.2, (d.vyp - vy) * 0.045); d.ecT = 0; }
      d.vyp = vy;
      if (d.ecA) { d.ecT += dt; if (d.ecT > 0.7) d.ecA = 0; }
      d.peur = d.y - d.r < LIGNE_Y + 45;
      const age = this.temps - d.ne;
      const vit = Math.abs(d.y - d.py) * SOUS / DT;
      if (age > 1.2 && d.y - d.r < LIGNE_Y && vit < 120) enDanger = true;
    }
    if (enDanger) {
      const avantT = this.dangerT;
      this.dangerT += dtJeu;
      if (Math.floor(avantT * 2) !== Math.floor(this.dangerT * 2)) son.danger();
      if (this.dangerT > TROP_LONG) this.perdre();
    } else {
      this.dangerT = Math.max(0, this.dangerT - dt * 2);
    }
  }

  perdre() {
    this.etat = 'fin';
    this.finT = 1.3;
    this.popFinT = 0.4;
    this.finAnnoncee = false;
    this.vise = false;
    this.annulerPop();
    this.secousseEcran = 0.35;
    son.perdu();
    son.modeFievre(false);
    this.h.vibrer(200);
    this.sauvegardeFin = this.drops.map((d) => ({ ...d }));
  }

  // Reprise après seconde chance : on remet les gouttes telles qu'elles étaient.
  reprendreApresFin() {
    this.drops = this.sauvegardeFin || [];
    this.sauvegardeFin = null;
    this.secondeChance();
  }

  stats() {
    return {
      score: this.score, maxNiveau: this.maxNiveau, fusions: this.fusions,
      meilleurCombo: this.meilleurCombo, grandesBulles: this.grandesBulles,
      duree: Math.round(this.temps), secondeChancePossible: !this.secondeChanceUtilisee,
    };
  }

  // ---------- Rendu ----------
  dessinerFond() {
    const g = this.g, dpr = this.dpr;
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (this.fondC) g.drawImage(this.fondC, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const fievre = this.fievreT > 0 || this.fievrePouvoirT > 0;
    for (const b of this.bulles) {
      g.globalAlpha = b.a * (fievre ? 1.8 : 1);
      g.beginPath(); g.arc(b.x + Math.sin(this.temps * b.f + b.p) * 8, b.y, b.r, 0, Math.PI * 2);
      g.fillStyle = fievre ? ARC[b.i % ARC.length] : b.c; g.fill();
      g.globalAlpha *= 0.9;
      g.lineWidth = 1.5; g.strokeStyle = '#FFF4E0'; g.stroke();
    }
    g.globalAlpha = 1;
  }

  dessiner() {
    const g = this.g, dpr = this.dpr, s = this.s;
    g.setTransform(1, 0, 0, 1, 0, 0);
    this.dessinerFond();
    if (this.etat === 'idle') return;
    let sx = 0, sy = 0;
    if (this.secousseEcran > 0) { const a = this.secousseEcran * 9; sx = rnd(-a, a); sy = rnd(-a, a); }
    g.setTransform(dpr * s, 0, 0, dpr * s, dpr * (this.ox + sx), dpr * (this.oy + sy));

    const fievre = this.fievreT > 0 || this.fievrePouvoirT > 0;
    const L = this.potG - 4, R = this.potD + 4, T = this.potHaut, B = this.sol + 4, rad = 34;

    // Étagère en bois
    const eg = L - 26, ed = R + 26, ey = B + 2;
    g.fillStyle = 'rgba(0,0,0,.28)';
    g.beginPath(); g.ellipse((L + R) / 2, ey + 2, (R - L) / 2 + 6, 7, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#9A6234'; g.strokeStyle = ENCRE; g.lineWidth = 3;
    g.beginPath(); g.roundRect ? g.roundRect(eg, ey, ed - eg, 12, 4) : g.rect(eg, ey, ed - eg, 12); g.fill(); g.stroke();
    g.fillStyle = '#C98B4F'; g.fillRect(eg + 2, ey + 1.5, ed - eg - 4, 3.5);

    // Verre du bocal
    const chemin = () => {
      g.beginPath();
      g.moveTo(L, T); g.lineTo(L, B - rad); g.quadraticCurveTo(L, B, L + rad, B);
      g.lineTo(R - rad, B); g.quadraticCurveTo(R, B, R, B - rad); g.lineTo(R, T);
    };
    chemin();
    const verre = g.createLinearGradient(0, T, 0, B);
    if (this.gelT > 0) { verre.addColorStop(0, 'rgba(190,235,255,.10)'); verre.addColorStop(1, 'rgba(190,235,255,.30)'); }
    else { verre.addColorStop(0, 'rgba(255,244,224,.03)'); verre.addColorStop(1, 'rgba(61,220,151,.14)'); }
    g.fillStyle = verre; g.fill();
    // graduations
    g.strokeStyle = 'rgba(255,244,224,.22)'; g.lineWidth = 2; g.lineCap = 'round';
    for (let y = B - 40, i = 0; y > LIGNE_Y + 30; y -= 34, i++) {
      g.beginPath(); g.moveTo(R - 4, y); g.lineTo(R - (i % 2 ? 11 : 18), y); g.stroke();
    }
    // contour deux tons
    g.lineJoin = 'round';
    chemin(); g.lineWidth = 11; g.strokeStyle = ENCRE; g.stroke();
    chemin();
    g.lineWidth = 5.5;
    if (fievre) {
      const c = ARC[((this.temps * 10) | 0) % ARC.length];
      g.strokeStyle = c; g.shadowColor = c; g.shadowBlur = 18 * s * dpr;
    } else g.strokeStyle = this.gelT > 0 ? '#BFE8FF' : '#FFF4E0';
    g.stroke();
    g.shadowBlur = 0;
    // lèvres du bocal
    for (const x of [L, R]) {
      g.beginPath(); g.arc(x, T, 7, 0, Math.PI * 2); g.fillStyle = ENCRE; g.fill();
      g.beginPath(); g.arc(x, T, 4, 0, Math.PI * 2); g.fillStyle = '#FFF4E0'; g.fill();
    }

    // Ligne de défaite
    const danger = this.dangerT > 0;
    g.save();
    g.setLineDash([10, 9]); g.lineDashOffset = -this.temps * 22;
    g.beginPath(); g.moveTo(this.potG + 6, LIGNE_Y); g.lineTo(this.potD - 6, LIGNE_Y);
    g.lineCap = 'round';
    g.lineWidth = danger ? 4.5 : 3;
    g.strokeStyle = danger ? (((this.temps * 6) | 0) % 2 ? '#FF6B4A' : '#FFF4E0') : 'rgba(255,107,74,.75)';
    g.stroke();
    g.restore();
    if (danger) {
      const k = Math.min(1, this.dangerT / TROP_LONG);
      const dg = g.createLinearGradient(0, T, 0, LIGNE_Y + 60);
      dg.addColorStop(0, `rgba(255,107,74,${0.15 + 0.3 * k})`); dg.addColorStop(1, 'rgba(255,107,74,0)');
      g.fillStyle = dg; g.fillRect(this.potG, T, this.potD - this.potG, LIGNE_Y - T + 60);
    }

    // Visée : pointillés + point d'impact
    if (this.etat === 'jeu') {
      const c = this.courant;
      const r = c.joker ? 20 : NIVEAUX[c.niv].r;
      const x = clamp(this.aimX, this.potG + r + 2, this.potD - r - 2);
      let yb = this.sol;
      for (const d of this.drops) if (Math.abs(d.x - x) < d.r + r * 0.6) yb = Math.min(yb, d.y - d.r);
      const alpha = this.vise ? 0.75 : 0.3;
      g.fillStyle = `rgba(255,244,224,${alpha})`;
      for (let y = TENUE_Y + r + 8; y < yb - 4; y += 11) { g.beginPath(); g.arc(x, y, 1.8, 0, Math.PI * 2); g.fill(); }
      g.beginPath(); g.ellipse(x, yb - 1, r * 0.75, 3.5, 0, 0, Math.PI * 2);
      g.fillStyle = `rgba(255,244,224,${alpha * 0.45})`; g.fill();
      const rebond = this.attente > 0 ? 0 : Math.sin(this.temps * 5) * 1.5;
      g.globalAlpha = this.attente > 0 ? 0.35 : 1;
      this.dessinerGoutte({ x, y: TENUE_Y + rebond, r, niv: c.niv, joker: c.joker, joie: 0, cligne: 1, peur: false, tenue: true });
      g.globalAlpha = 1;
    }

    // Halos sous les gros Gloupis
    for (const d of this.drops) {
      if (d.niv >= 9 && !d.joker) {
        const h = g.createRadialGradient(d.x, d.y, d.r * 0.8, d.x, d.y, d.r * 1.5);
        h.addColorStop(0, 'rgba(255,216,77,.35)'); h.addColorStop(1, 'rgba(255,216,77,0)');
        g.fillStyle = h; g.beginPath(); g.arc(d.x, d.y, d.r * 1.5, 0, Math.PI * 2); g.fill();
      }
    }
    for (const d of this.drops) this.dessinerGoutte(d);

    if (this.mode === 'pop') {
      g.save();
      g.strokeStyle = '#FF6B4A'; g.lineWidth = 2.5; g.setLineDash([5, 5]); g.lineDashOffset = this.temps * 30;
      for (const d of this.drops) { g.beginPath(); g.arc(d.x, d.y, d.r + 4, 0, Math.PI * 2); g.stroke(); }
      g.restore();
    }

    // Reflets du verre, par-dessus les gouttes
    g.save();
    g.globalAlpha = 0.13; g.fillStyle = '#FFFFFF';
    g.beginPath(); g.roundRect ? g.roundRect(L + 9, T + 26, 9, Math.max(10, (B - T) * 0.55), 5) : g.rect(L + 9, T + 26, 9, (B - T) * 0.55); g.fill();
    g.globalAlpha = 0.08;
    g.beginPath(); g.roundRect ? g.roundRect(L + 23, T + 40, 4, Math.max(10, (B - T) * 0.3), 2) : g.rect(L + 23, T + 40, 4, (B - T) * 0.3); g.fill();
    g.beginPath(); g.arc((L + R) / 2, B - 60, (R - L) / 2 - 16, Math.PI * 0.62, Math.PI * 0.88);
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 4; g.globalAlpha = 0.12; g.stroke();
    g.restore();

    // Ondes de choc
    for (const o of this.ondes) {
      const t = 1 - o.vie / o.duree;
      g.globalAlpha = Math.max(0, 1 - t);
      if (o.flash) {
        g.beginPath(); g.arc(o.x, o.y, o.r * (0.6 + t * 0.6), 0, Math.PI * 2); g.fillStyle = '#FFFFFF'; g.fill();
      } else {
        g.beginPath(); g.arc(o.x, o.y, o.r * (0.5 + t * 1.3), 0, Math.PI * 2);
        g.lineWidth = 6 * (1 - t) + 1; g.strokeStyle = o.col; g.stroke();
      }
    }
    g.globalAlpha = 1;

    // Particules
    for (const p of this.parts) {
      g.globalAlpha = Math.min(1, p.vie * 2);
      g.fillStyle = p.col;
      if (p.etoile) {
        etoile(g, p.x, p.y, p.r * 2, p.rot + this.temps * 4); g.fill();
        g.lineWidth = 1.2; g.strokeStyle = ENCRE; g.stroke();
      } else {
        g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
      }
    }
    g.globalAlpha = 1;

    // Textes de score
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const t of this.textes) {
      const age = 1 - t.vie;
      const sc = age < 0.12 ? 0.5 + age * 6 : age < 0.2 ? 1.22 - (age - 0.12) * 2.7 : 1;
      g.save();
      g.translate(t.x, t.y); g.scale(sc, sc);
      g.globalAlpha = Math.min(1, t.vie * 2.5);
      g.font = `800 ${t.taille | 0}px 'Baloo 2', sans-serif`;
      g.lineWidth = 5; g.strokeStyle = ENCRE; g.strokeText(t.txt, 0, 0);
      g.fillStyle = t.col; g.fillText(t.txt, 0, 0);
      g.restore();
    }
    g.globalAlpha = 1;

    // Vignette de danger, plein écran
    if (danger) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = this.cv.width / dpr, h = this.cv.height / dpr;
      const k = Math.min(1, this.dangerT / TROP_LONG) * (0.6 + 0.4 * Math.sin(this.temps * 12));
      const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
      v.addColorStop(0, 'rgba(255,60,40,0)'); v.addColorStop(1, `rgba(255,60,40,${0.45 * k})`);
      g.fillStyle = v; g.fillRect(0, 0, w, h);
    }
  }

  dessinerGoutte(d) {
    const g = this.g;
    const r = d.r;
    let f = 0;
    if (!d.tenue && d.ecA) f = d.ecA * Math.exp(-d.ecT * 7) * Math.cos(d.ecT * 26);
    const sx = 1 + f, sy = 1 - f;
    if (d.joker) {
      g.save();
      g.translate(d.x, d.y); g.scale(sx, sy);
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = ENCRE; g.fill();
      g.rotate(this.temps * 2);
      for (let i = 0; i < ARC.length; i++) {
        g.beginPath(); g.moveTo(0, 0);
        g.arc(0, 0, r - 2.8, (i / ARC.length) * Math.PI * 2, ((i + 1) / ARC.length) * Math.PI * 2);
        g.fillStyle = ARC[i]; g.fill();
      }
      g.rotate(-this.temps * 2);
      const gl = g.createRadialGradient(-r * 0.3, -r * 0.35, 0, 0, 0, r);
      gl.addColorStop(0, 'rgba(255,255,255,.55)'); gl.addColorStop(0.6, 'rgba(255,255,255,0)');
      g.beginPath(); g.arc(0, 0, r - 2.8, 0, Math.PI * 2); g.fillStyle = gl; g.fill();
      g.restore();
      for (let i = 0; i < 3; i++) {
        const a = this.temps * 3 + (i * Math.PI * 2) / 3;
        etoile(g, d.x + Math.cos(a) * (r + 7), d.y + Math.sin(a) * (r + 7), 4, a);
        g.fillStyle = '#FFD84D'; g.fill();
      }
      visage(g, d.x, d.y, r, 'etoile');
      return;
    }
    const sp = this.sprites[d.niv];
    if (!sp) return;
    const k = r / NIVEAUX[d.niv].r;
    const t = sp.taille * k;
    // la déformation garde le bas de la goutte posé
    const dy = r * (1 - sy);
    g.drawImage(sp.c, d.x - (t * sx) / 2, d.y + dy - (t * sy) / 2, t * sx, t * sy);
    let humeur = 'normal';
    if (d.joie > 0) humeur = 'joie';
    else if (d.peur && this.etat === 'jeu' && !d.tenue) humeur = 'peur';
    else if (d.cligne < 0) humeur = 'cligne';
    let lx = 0, ly = 0;
    const er = r * 0.125;
    if (d.tenue) ly = er * 0.35;
    else { lx = clamp((d.x - d.px) * 3, -1, 1) * er * 0.4; ly = clamp((d.y - d.py) * 3, -1, 1) * er * 0.4; }
    visage(g, d.x, d.y + dy, r, humeur, lx, ly);
  }
}
