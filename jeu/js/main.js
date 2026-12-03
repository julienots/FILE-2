// Interface de Gloupi : chargement, menus, boutique, défi du jour, HUD et fin de partie.
import { NIVEAUX, POUVOIRS, DEFIS, LORE, PRIX_SECONDE_CHANCE } from './config.js';
import * as save from './save.js';
import * as son from './audio.js';
import { Jeu } from './game.js';
import { jouerIntro } from './splash.js';

const $ = (id) => document.getElementById(id);
let S = save.charger();
let jeu = null;
let defiEnCours = null;
let ecranActuel = 'chargement';

// ---------- Utilitaires ----------
function jour(decalage = 0) {
  const d = new Date();
  d.setDate(d.getDate() + decalage);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function defiDuJour() {
  const j = jour();
  let h = 0;
  for (const c of j) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return DEFIS[h % DEFIS.length];
}

function fmt(n) { return Math.round(n).toLocaleString('fr-FR').replace(/ | /g, ' '); }

function enregistrer() { save.sauver(S); }

function vibrer(ms) {
  if (!S.vibration) return;
  try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* non pris en charge */ }
}

function toast(txt) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = txt;
  $('toasts').appendChild(t);
  setTimeout(() => t.remove(), 2500);
}

function bandeau(txt) {
  const b = $('bandeau');
  b.classList.add('cache');
  b.textContent = txt;
  void b.offsetWidth;
  b.classList.remove('cache');
  clearTimeout(bandeau.t);
  bandeau.t = setTimeout(() => b.classList.add('cache'), 1650);
}

function bump(el) {
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
}

function afficher(id) {
  for (const e of ['menu', 'boutique', 'defi', 'options', 'aide', 'pause', 'fin']) $(e).classList.toggle('cache', e !== id);
  ecranActuel = id;
  const enJeu = id === 'jeu' || id === 'pause' || id === 'fin';
  for (const e of ['hud', 'pouvoirs', 'effets']) $(e).classList.toggle('cache', !enJeu);
  if (!enJeu) $('combo').classList.add('cache');
}

// Modales ouvertes par-dessus un autre écran (aide depuis les réglages, etc.)
let retourVers = 'menu';
function ouvrirModale(id, depuis) {
  retourVers = depuis || ecranActuel;
  for (const e of ['menu', 'boutique', 'defi', 'options', 'aide']) if (e !== retourVers) $(e).classList.add('cache');
  $(id).classList.remove('cache');
  ecranActuel = id;
}
function fermerModale() {
  if (retourVers === 'options' && ecranActuel === 'aide') { $('aide').classList.add('cache'); ecranActuel = 'options'; retourVers = 'menu'; return; }
  afficher('menu');
  majMenu();
}

function dessinerGoutteMini(canvas, niv) {
  const g = canvas.getContext('2d');
  const w = canvas.width;
  g.clearRect(0, 0, w, w);
  const N = NIVEAUX[niv];
  const r = w * (0.22 + 0.24 * (N.r / NIVEAUX[4].r));
  g.beginPath(); g.arc(w / 2, w / 2, Math.min(r, w * 0.46), 0, Math.PI * 2);
  g.fillStyle = N.c; g.fill();
  g.lineWidth = w * 0.06; g.strokeStyle = 'rgba(0,0,0,.35)'; g.stroke();
  const rr = Math.min(r, w * 0.46);
  g.fillStyle = '#1b1b1b';
  g.beginPath(); g.arc(w / 2 - rr * 0.3, w / 2 - rr * 0.08, rr * 0.12, 0, 7); g.fill();
  g.beginPath(); g.arc(w / 2 + rr * 0.3, w / 2 - rr * 0.08, rr * 0.12, 0, 7); g.fill();
  g.beginPath(); g.arc(w / 2, w / 2 + rr * 0.12, rr * 0.18, 0.3, Math.PI - 0.3); g.lineWidth = rr * 0.09; g.strokeStyle = '#1b1b1b'; g.stroke();
}

function echelle(el, max) {
  el.innerHTML = '';
  NIVEAUX.forEach((N, i) => {
    const d = document.createElement('i');
    const t = Math.round(10 + i * 2);
    d.style.width = d.style.height = t + 'px';
    d.style.background = N.c;
    if (i > max) d.className = 'inconnu';
    d.title = i <= max ? N.nom : '?';
    el.appendChild(d);
  });
}

// ---------- Menu ----------
function majMenu() {
  $('m-perles').textContent = fmt(S.perles);
  const lignes = [`Record : ${fmt(S.record)}`];
  if (S.serie > 1) lignes.push(`Série : ${S.serie} jours`);
  if (S.grandesBulles) lignes.push(`Grandes Bulles : ${S.grandesBulles}`);
  $('m-stats').textContent = lignes.join(' · ');
  $('b-defi').classList.toggle('fait', S.defiFait === jour());
}

function majSerie() {
  const aujourdhui = jour();
  if (S.dernierJour === aujourdhui) return;
  S.serie = S.dernierJour === jour(-1) ? S.serie + 1 : 1;
  S.dernierJour = aujourdhui;
  const cadeau = Math.min(100, 20 * S.serie);
  S.perles += cadeau;
  enregistrer();
  setTimeout(() => toast(`Cadeau du jour : +${cadeau} perles (série de ${S.serie})`), 600);
}

// ---------- Boutique ----------
function majBoutique() {
  $('bt-perles').textContent = fmt(S.perles);
  const l = $('liste-pouvoirs');
  l.innerHTML = '';
  for (const p of POUVOIRS) {
    const a = document.createElement('div');
    a.className = 'article';
    a.innerHTML = `<div class="ic"><svg><use href="#i-${p.id}"/></svg></div>
      <div><div class="nm">${p.nom}</div><small>${p.desc}</small><span class="possede">Tu en as : ${S.inv[p.id] || 0}</span></div>
      <button class="acheter" ${S.perles < p.prix ? 'disabled' : ''}><svg><use href="#i-perle"/></svg>${p.prix}</button>`;
    a.querySelector('.acheter').addEventListener('click', () => {
      if (S.perles < p.prix) return;
      S.perles -= p.prix;
      S.inv[p.id] = Math.min(99, (S.inv[p.id] || 0) + 1);
      enregistrer();
      son.gain();
      vibrer(15);
      majBoutique();
      toast(`${p.nom} +1`);
    });
    l.appendChild(a);
  }
}

// ---------- Pouvoirs en jeu ----------
function majPouvoirs() {
  const zone = $('pouvoirs');
  if (!zone.childElementCount) {
    for (const p of POUVOIRS) {
      const b = document.createElement('button');
      b.className = 'pv';
      b.dataset.id = p.id;
      b.setAttribute('aria-label', p.nom);
      b.innerHTML = `<svg><use href="#i-${p.id}"/></svg><b></b>`;
      b.addEventListener('click', () => {
        son.init();
        if (!jeu || jeu.etat !== 'jeu' || jeu.enPause) return;
        if ((S.inv[p.id] || 0) <= 0) {
          toast(`Plus de ${p.nom} : achète-en avec tes perles !`);
          son.clic();
          return;
        }
        jeu.utiliser(p.id);
        majPouvoirs();
      });
      zone.appendChild(b);
    }
  }
  for (const b of zone.children) {
    const n = S.inv[b.dataset.id] || 0;
    b.querySelector('b').textContent = n;
    b.classList.toggle('vide', n <= 0);
  }
}

// ---------- Partie ----------
function demarrer(defi = null) {
  son.init();
  defiEnCours = defi;
  majSerie();
  afficher('jeu');
  majPouvoirs();
  mesurerZone();
  jeu.nouvellePartie(defi ? { largeur: defi.largeur, gravite: defi.gravite, fievreDepart: !!defi.fievreDepart } : {});
  $('hud-record').textContent = defi ? `Objectif ${fmt(defi.objectif)}` : `Record ${fmt(S.record)}`;
  S.parties++;
  enregistrer();
  if (S.parties <= 1) setTimeout(() => ouvrirAideEnJeu(), 300);
  else if (defi) bandeau(defi.nom);
}

function ouvrirAideEnJeu() {
  jeu.pause(true);
  echelle($('echelle'), S.maxNiveau);
  $('aide').classList.remove('cache');
  ecranActuel = 'aide-jeu';
}

function mesurerZone() {
  const hud = $('hud').getBoundingClientRect();
  const pv = $('pouvoirs').getBoundingClientRect();
  const haut = hud.height ? hud.bottom + 4 : 90;
  const bas = pv.height ? window.innerHeight - pv.top + 6 : 90;
  jeu.setZone(haut, bas);
}

const hooks = {
  etat(e) {
    $('score').textContent = fmt(e.score);
    if (hooks.dernSuivante !== e.suivante) { hooks.dernSuivante = e.suivante; dessinerGoutteMini($('suivante'), e.suivante); }
    document.body.classList.toggle('fievre', e.fievre);
    document.body.classList.toggle('gel', e.effets.gel > 0);
    const ef = [];
    if (e.effets.fievre > 0) ef.push(`<span class="effet" style="color:#FF6B4A">Fièvre ${Math.ceil(e.effets.fievre)}s</span>`);
    if (e.effets.aimant > 0) ef.push(`<span class="effet" style="color:#FF8FB1">Aimant ${Math.ceil(e.effets.aimant)}s</span>`);
    if (e.effets.gel > 0) ef.push(`<span class="effet" style="color:#4FB3FF">Gel ${Math.ceil(e.effets.gel)}s</span>`);
    const html = ef.join('');
    if ($('effets').innerHTML !== html) $('effets').innerHTML = html;
  },
  consommer(id) {
    S.inv[id] = Math.max(0, (S.inv[id] || 0) - 1);
    enregistrer();
    majPouvoirs();
  },
  modePop(actif) {
    const b = $('pouvoirs').querySelector('[data-id="pop"]');
    if (b) b.classList.toggle('actif', actif);
    if (actif) toast('Touche une goutte pour l’éclater');
  },
  combo(n) {
    const c = $('combo');
    c.textContent = n >= 6 ? `COMBO x${n} !!` : `COMBO x${n} !`;
    c.classList.remove('cache', 'anim');
    void c.offsetWidth;
    c.classList.add('anim');
  },
  fievre() { bandeau('FIÈVRE !'); vibrer(60); },
  palier() {
    const p = POUVOIRS[(Math.random() * POUVOIRS.length) | 0];
    S.inv[p.id] = Math.min(99, (S.inv[p.id] || 0) + 1);
    enregistrer();
    majPouvoirs();
    son.gain();
    toast(`Pouvoir gagné : ${p.nom} !`);
    const b = $('pouvoirs').querySelector(`[data-id="${p.id}"]`);
    if (b) bump(b);
  },
  nouveauNiveau(niv) {
    if (niv > S.maxNiveau) {
      S.maxNiveau = niv;
      enregistrer();
      if (niv >= 3) toast(`Nouveau Gloupi découvert : ${NIVEAUX[niv].nom} !`);
    }
    if (niv >= 7) {
      const p = POUVOIRS[(Math.random() * POUVOIRS.length) | 0];
      S.inv[p.id] = Math.min(99, (S.inv[p.id] || 0) + 1);
      enregistrer();
      majPouvoirs();
      toast(`${NIVEAUX[niv].nom} t'offre : ${p.nom}`);
    }
  },
  grandeBulle() { bandeau('GRANDE BULLE !'); S.grandesBulles++; enregistrer(); },
  vibrer,
  fin(st) { finDePartie(st); },
};

let derniereFin = null;
function finDePartie(st) {
  derniereFin = st;
  const nouveauRecord = st.score > S.record;
  if (nouveauRecord) S.record = st.score;
  let perles = Math.floor(st.score / 60) + st.grandesBulles * 50;
  let titre = 'Pot plein !';
  if (defiEnCours) {
    if (st.score >= defiEnCours.objectif && S.defiFait !== jour()) {
      S.defiFait = jour();
      st.defiValide = true;
      perles += 150;
      titre = 'Défi réussi !';
      setTimeout(() => toast('Défi du jour réussi : +150 perles'), 400);
    } else if (st.score < defiEnCours.objectif) {
      titre = 'Défi raté…';
    }
  }
  st.perlesGagnees = perles;
  S.perles += perles;
  enregistrer();
  $('f-titre').textContent = titre;
  $('f-score').textContent = fmt(st.score);
  const rec = $('f-record');
  rec.textContent = nouveauRecord ? 'Nouveau record !' : `Record : ${fmt(S.record)}`;
  rec.classList.toggle('nouveau', nouveauRecord);
  $('f-combo').textContent = 'x' + st.meilleurCombo;
  $('f-fusions').textContent = st.fusions;
  $('f-perles').textContent = '+' + perles;
  $('f-prix').textContent = PRIX_SECONDE_CHANCE;
  echelle($('f-echelle'), Math.max(S.maxNiveau, st.maxNiveau));
  const chance = $('b-chance');
  chance.classList.toggle('cache', !st.secondeChancePossible);
  chance.disabled = S.perles - perles < PRIX_SECONDE_CHANCE;
  afficher('fin');
}

function reglagesAudio() { son.reglages(S.son, S.musique); }
function majOptions() {
  for (const b of document.querySelectorAll('.interrupteur')) b.classList.toggle('on', !!S[b.dataset.opt]);
}

// ---------- Retour système (Android) ----------
window.__retour = () => {
  switch (ecranActuel) {
    case 'jeu':
      if (jeu.etat === 'jeu') { pause(); return true; }
      return true;
    case 'pause': reprendre(); return true;
    case 'aide-jeu': fermerAideJeu(); return true;
    case 'fin': afficher('menu'); majMenu(); jeu.etat = 'idle'; return true;
    case 'boutique': case 'defi': case 'options': case 'aide': fermerModale(); return true;
    case 'chargement': return false;
    default: return false;
  }
};

function pause() {
  if (!jeu || jeu.etat !== 'jeu') return;
  jeu.pause(true);
  afficher('pause');
}
function reprendre() {
  afficher('jeu');
  jeu.pause(false);
}
function fermerAideJeu() {
  $('aide').classList.add('cache');
  ecranActuel = 'jeu';
  jeu.pause(false);
}

// ---------- Branchements ----------
function brancher() {
  const clic = (id, fn) => $(id).addEventListener('click', () => { son.init(); son.clic(); fn(); });
  clic('b-jouer', () => demarrer(null));
  clic('b-defi', () => {
    const d = defiDuJour();
    $('d-nom').textContent = d.nom;
    $('d-desc').textContent = d.desc;
    $('d-obj').textContent = fmt(d.objectif);
    $('d-etat').textContent = S.defiFait === jour() ? 'Déjà réussi aujourd’hui. Rejoue pour le plaisir !' : 'Récompense : 150 perles';
    ouvrirModale('defi', 'menu');
  });
  clic('b-defi-go', () => demarrer(defiDuJour()));
  clic('b-boutique', () => { majBoutique(); afficher('boutique'); });
  clic('b-options', () => { majOptions(); ouvrirModale('options', 'menu'); });
  clic('b-aide', () => { echelle($('echelle'), S.maxNiveau); ouvrirModale('aide', 'options'); });
  for (const b of document.querySelectorAll('.b-retour')) {
    b.addEventListener('click', () => {
      son.clic();
      if (ecranActuel === 'aide-jeu') fermerAideJeu();
      else fermerModale();
    });
  }
  for (const b of document.querySelectorAll('.interrupteur')) {
    b.addEventListener('click', () => {
      son.init();
      S[b.dataset.opt] = !S[b.dataset.opt];
      enregistrer();
      majOptions();
      reglagesAudio();
      son.clic();
      if (b.dataset.opt === 'vibration') vibrer(30);
    });
  }
  clic('b-pause', pause);
  clic('b-reprendre', reprendre);
  clic('b-recommencer', () => demarrer(defiEnCours));
  clic('b-quitter', () => { jeu.etat = 'idle'; jeu.pause(false); afficher('menu'); majMenu(); });
  clic('b-rejouer', () => demarrer(defiEnCours));
  clic('b-menu', () => { jeu.etat = 'idle'; afficher('menu'); majMenu(); });
  clic('b-chance', () => {
    if (!derniereFin || S.perles - derniereFin.perlesGagnees < PRIX_SECONDE_CHANCE) return;
    // annule les perles gagnées pour cette fin (elles seront recomptées à la vraie fin)
    S.perles = Math.max(0, S.perles - PRIX_SECONDE_CHANCE - derniereFin.perlesGagnees);
    if (derniereFin.defiValide) S.defiFait = '';
    derniereFin = null;
    enregistrer();
    afficher('jeu');
    majPouvoirs();
    jeu.reprendreApresFin();
    toast('Seconde chance ! Le haut du pot est nettoyé.');
  });

  window.addEventListener('resize', () => { if (jeu) mesurerZone(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      son.suspendre();
      if (jeu && jeu.etat === 'jeu' && ecranActuel === 'jeu') pause();
    } else {
      son.reprendre();
    }
  });
  document.addEventListener('contextmenu', (e) => e.preventDefault());
}

// ---------- Démarrage ----------
async function demarrage() {
  await jouerIntro();
  const barre = $('barre-remplissage');
  const setProgress = (p) => { barre.style.width = p + '%'; };
  let iLore = 0;
  const lore = $('lore');
  lore.textContent = LORE[0];
  const minuterieLore = setInterval(() => {
    lore.style.opacity = 0;
    setTimeout(() => { iLore = (iLore + 1) % LORE.length; lore.textContent = LORE[iLore]; lore.style.opacity = 0.85; }, 300);
  }, 2200);

  const debut = performance.now();
  setProgress(10);
  try {
    if (document.fonts && document.fonts.load) {
      await Promise.race([
        Promise.all([document.fonts.load("800 30px 'Baloo 2'"), document.fonts.load("700 16px 'Nunito'")]),
        new Promise((r) => setTimeout(r, 2500)),
      ]);
    }
  } catch (e) { /* polices de secours */ }
  setProgress(45);
  jeu = new Jeu($('scene'), hooks);
  brancher();
  setProgress(70);
  reglagesAudio();
  majMenu();
  setProgress(90);
  const reste = 1400 - (performance.now() - debut);
  if (reste > 0) await new Promise((r) => setTimeout(r, reste));
  setProgress(100);
  const go = $('b-toucher');
  go.classList.remove('cache');
  go.addEventListener('click', () => {
    son.init();
    son.clic();
    clearInterval(minuterieLore);
    $('chargement').classList.add('cache');
    afficher('menu');
    majMenu();
  }, { once: true });
}

demarrage();
