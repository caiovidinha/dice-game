const CATEGORIES = [
  'ones', 'twos', 'threes', 'fours', 'fives', 'sixes',
  'threeOfAKind', 'fourOfAKind', 'fullHouse', 'straight', 'fiveOfAKind',
];

const CATEGORY_LABELS = {
  ones: 'Uns',
  twos: 'Dois',
  threes: 'Três',
  fours: 'Quatros',
  fives: 'Cincos',
  sixes: 'Seis',
  threeOfAKind: 'Trinca',
  fourOfAKind: 'Quadra',
  fullHouse: 'Full House',
  straight: 'Sequência',
  fiveOfAKind: 'Cinco Iguais',
};

function countDice(dice) {
  const counts = [0, 0, 0, 0, 0, 0]; // index 0-5 = face 1-6
  for (const d of dice) {
    counts[d - 1]++;
  }
  return counts;
}

function sumAll(dice) {
  return dice.reduce((a, b) => a + b, 0);
}

function calculateScore(dice, category) {
  const counts = countDice(dice);
  const total = sumAll(dice);

  switch (category) {
    case 'ones':   return counts[0] * 1;
    case 'twos':   return counts[1] * 2;
    case 'threes': return counts[2] * 3;
    case 'fours':  return counts[3] * 4;
    case 'fives':  return counts[4] * 5;
    case 'sixes':  return counts[5] * 6;

    case 'threeOfAKind':
      return counts.some(c => c >= 3) ? total : 0;

    case 'fourOfAKind':
      return counts.some(c => c >= 4) ? total : 0;

    case 'fullHouse': {
      const hasThree = counts.some(c => c === 3);
      const hasTwo = counts.some(c => c === 2);
      return (hasThree && hasTwo) ? 25 : 0;
    }

    case 'straight': {
      const sorted = [...new Set(dice)].sort((a, b) => a - b);
      const str = sorted.join(',');
      return (str === '1,2,3,4,5' || str === '2,3,4,5,6') ? 40 : 0;
    }

    case 'fiveOfAKind':
      return counts.some(c => c === 5) ? 50 : 0;

    default:
      return 0;
  }
}

function getPossibleScores(dice, usedCategories) {
  const possible = {};
  for (const cat of CATEGORIES) {
    if (usedCategories.includes(cat)) {
      possible[cat] = null; // already used
    } else {
      possible[cat] = calculateScore(dice, cat);
    }
  }
  return possible;
}

export { CATEGORIES, CATEGORY_LABELS, calculateScore, getPossibleScores };
