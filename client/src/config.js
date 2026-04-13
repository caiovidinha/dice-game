export const SERVER_URL = import.meta.env.VITE_SERVER_URL || `http://${window.location.hostname}:3000`;

export const COLORS = {
  bg: 0x1a1a2e,
  panel: 0x16213e,
  accent: 0x0f3460,
  highlight: 0xe94560,
  text: 0xffffff,
  textDark: 0xaaaaaa,
  locked: 0xffdd57,
  players: [0xe94560, 0x53a8e2, 0x4ecca3, 0xf9c80e],
  playerHex: ['#e94560', '#53a8e2', '#4ecca3', '#f9c80e'],
};

export const CATEGORIES = [
  'ones', 'twos', 'threes', 'fours', 'fives', 'sixes',
  'threeOfAKind', 'fourOfAKind', 'fullHouse', 'straight', 'fiveOfAKind',
];

export const CATEGORY_LABELS = {
  ones: 'Uns',
  twos: 'Dois',
  threes: 'Tres',
  fours: 'Quatros',
  fives: 'Cincos',
  sixes: 'Seis',
  threeOfAKind: 'Trinca',
  fourOfAKind: 'Quadra',
  fullHouse: 'Full House',
  straight: 'Sequencia',
  fiveOfAKind: '5 Iguais',
};

export const CATEGORY_ICONS = {
  ones: 'dice_1',
  twos: 'dice_2',
  threes: 'dice_3',
  fours: 'dice_4',
  fives: 'dice_5',
  sixes: 'dice_6',
  threeOfAKind: 'sym_diamond',
  fourOfAKind: 'sym_square',
  fullHouse: 'sym_circle',
  straight: 'sym_triangle',
  fiveOfAKind: 'sym_star',
};
