// Réglages de Gloupi.
// Passer LOGO_DISPONIBLE à true une fois les fichiers officiels déposés dans assets/ :
//   super-essence-mot.png et super-essence-point.png
export const LOGO_DISPONIBLE = false;

// Les 11 paliers de Gloupis. Deux gouttes du même palier fusionnent en une du palier suivant.
export const NIVEAUX = [
  { r: 13, c: '#FF6B4A', nom: 'Ploc' },
  { r: 17, c: '#FFB627', nom: 'Gloup' },
  { r: 22, c: '#3DDC97', nom: 'Bulo' },
  { r: 28, c: '#4FB3FF', nom: 'Flaque' },
  { r: 35, c: '#8E6CEF', nom: 'Pétille' },
  { r: 42, c: '#FF8FB1', nom: 'Rosée' },
  { r: 50, c: '#FFF4E0', nom: 'Nuage' },
  { r: 59, c: '#2EC4B6', nom: 'Lagon' },
  { r: 69, c: '#E84855', nom: 'Cerise' },
  { r: 80, c: '#A3D65C', nom: 'Mousse' },
  { r: 92, c: '#FFD84D', nom: 'Grande Bulle' },
];

// Points gagnés quand on CRÉE une goutte de ce palier.
export const POINTS = [0, 3, 6, 10, 16, 25, 40, 64, 100, 160, 260];
export const BONUS_GRANDE_BULLE = 3000;

export const POUVOIRS = [
  { id: 'pop', nom: 'Pop', desc: 'Éclate la goutte de ton choix', prix: 60 },
  { id: 'secousse', nom: 'Secousse', desc: 'Secoue le pot, tout se réorganise', prix: 80 },
  { id: 'aimant', nom: 'Aimant', desc: 'Les gouttes jumelles s’attirent 6 s', prix: 100 },
  { id: 'arc', nom: 'Arc-en-ciel', desc: 'Goutte joker, fusionne avec tout', prix: 120 },
  { id: 'gel', nom: 'Gel', desc: 'Le temps ralentit 8 secondes', prix: 90 },
  { id: 'fievre', nom: 'Fièvre', desc: 'Score x2 pendant 15 secondes', prix: 150 },
];

export const PRIX_SECONDE_CHANCE = 100;

// Défis du jour : un par date, tiré au sort de façon stable.
export const DEFIS = [
  { id: 'etroit', nom: 'Pot étroit', desc: 'Le pot est plus serré que d’habitude.', largeur: 0.82, gravite: 1, objectif: 2500 },
  { id: 'lune', nom: 'Gravité lunaire', desc: 'Les gouttes flottent et rebondissent.', largeur: 1, gravite: 0.55, objectif: 4000 },
  { id: 'lourd', nom: 'Pluie lourde', desc: 'Tout tombe deux fois plus vite.', largeur: 1, gravite: 1.7, objectif: 3500 },
  { id: 'large', nom: 'Grand bocal', desc: 'Un pot plus large, mais un objectif plus haut.', largeur: 1.08, gravite: 1, objectif: 6000 },
  { id: 'chrono', nom: 'Course aux combos', desc: 'Fièvre offerte au départ, vise haut !', largeur: 1, gravite: 1, objectif: 5000, fievreDepart: true },
];

export const LORE = [
  'Une goutte d’Essence est tombée dans un vieux pot de confiture…',
  'Elle s’est divisée en dizaines de Gloupis, petits et inquiets.',
  'Chaque fusion leur rend un morceau de mémoire.',
  'Ensemble, ils se souviennent qu’ils étaient un seul monde.',
  'La Grande Bulle, c’est eux, enfin réunis.',
];
