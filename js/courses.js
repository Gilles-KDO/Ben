// Trous "inspirés de" vrais parcours d'Île-de-France (tracés simplifiés, pas des relevés exacts).
// Vue de côté : x en mètres depuis le départ, h = altitude du terrain (m).
// zones : type de surface (par défaut fairway). water : niveau de l'eau.
// Vue de dessus (green) : ellipse rx/ry (m), trou, pente (m/s²), obstacles.
const COURSES = [
  {
    name: 'Golf de Verrières-le-Buisson',
    tagline: 'Le trou de la maison. Pas d\'excuse, Ben : tu joues à domicile.',
    par: 3, length: 150,
    wind: [0, 3],
    terrain: [[-40, 2], [0, 2], [8, 2], [20, 0.5], [60, 0], [100, 1], [130, 2.5], [140, 3], [170, 3], [185, 1.5], [230, 0]],
    zones: [
      { from: -40, to: -5, type: 'rough' },
      { from: 118, to: 131, type: 'bunker' },
      { from: 136, to: 168, type: 'green' },
      { from: 168, to: 200, type: 'rough' },
    ],
    water: [],
    trees: [{ x: 78, h: 9, r: 6 }, { x: 175, h: 10, r: 7 }, { x: -20, h: 9, r: 6 }],
    flag: 152, ob: 200,
    green: {
      rx: 9, ry: 6, hole: { x: 4, y: -1.5 }, slope: { x: 0, y: 0.18 },
      obstacles: [
        { type: 'circle', x: -1, y: 1.8, r: 0.7, deco: 'sapin' },
      ],
    },
  },
  {
    name: 'Golf National · L\'Albatros',
    tagline: 'Saint-Quentin-en-Yvelines, le parcours de la Ryder Cup 2018. Et son célèbre plan d\'eau devant le green…',
    par: 4, length: 300,
    wind: [2, 6],
    terrain: [[-40, 1], [0, 1], [10, 1], [40, 0], [120, 1.5], [170, 0.5], [205, 0.5], [212, -3], [250, -3], [256, 1.2], [265, 1.5], [300, 1.8], [320, 0.5], [360, 0]],
    zones: [
      { from: -40, to: -5, type: 'rough' },
      { from: 150, to: 166, type: 'bunker' },
      { from: 205, to: 212, type: 'rough' },
      { from: 256, to: 264, type: 'rough' },
      { from: 264, to: 296, type: 'green' },
      { from: 296, to: 330, type: 'rough' },
    ],
    water: [{ from: 208, to: 254, level: -0.6 }],
    trees: [{ x: 95, h: 11, r: 7 }, { x: -18, h: 10, r: 6 }, { x: 310, h: 12, r: 7 }],
    flag: 282, ob: 330,
    green: {
      rx: 10, ry: 6.5, hole: { x: 3, y: 1.5 }, slope: { x: -0.12, y: -0.15 },
      obstacles: [
        { type: 'rect', x: -2.5, y: -0.5, w: 0.6, h: 3.6, deco: 'bois' },
        { type: 'circle', x: 6.5, y: -3, r: 0.6, deco: 'gnome' },
      ],
    },
  },
  {
    name: 'Golf de Saint-Nom-la-Bretèche',
    tagline: 'L\'ancien temple du Trophée Lancôme. Des arbres, un ruisseau… et un par 5 pour finir en beauté.',
    par: 5, length: 400,
    wind: [3, 8],
    terrain: [[-40, 3], [0, 3], [10, 3], [30, 1.5], [100, 0], [160, 2], [230, 2.5], [258, 1], [262, -2], [282, -2], [286, 1], [320, 2], [345, 3], [390, 3.2], [405, 1.5], [460, 0]],
    zones: [
      { from: -40, to: -5, type: 'rough' },
      { from: 190, to: 215, type: 'rough' },
      { from: 330, to: 346, type: 'bunker' },
      { from: 350, to: 392, type: 'green' },
      { from: 392, to: 425, type: 'rough' },
    ],
    water: [{ from: 259, to: 285, level: 0 }],
    trees: [{ x: 70, h: 10, r: 6.5 }, { x: 140, h: 13, r: 8 }, { x: 205, h: 10, r: 6 }, { x: 300, h: 11, r: 6 }, { x: 412, h: 12, r: 7 }, { x: -20, h: 10, r: 6 }],
    flag: 372, ob: 425,
    green: {
      rx: 11, ry: 7, hole: { x: 2, y: -2 }, slope: { x: 0.1, y: 0.2 },
      obstacles: [
        { type: 'circle', x: -3, y: 0.5, r: 0.75, deco: 'sapin' },
        { type: 'circle', x: 5, y: 2.6, r: 0.75, deco: 'sapin' },
        { type: 'rect', x: 0.6, y: -5.4, w: 3, h: 0.5, deco: 'bois' },
      ],
    },
  },
];
