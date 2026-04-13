import { randomUUID } from 'crypto';
import { CATEGORIES } from './Scoring.js';

class Player {
  constructor(id, name) {
    this.id = id;
    this.name = name;
    this.token = randomUUID();
    this.scores = {};       // { category: score }
    this.totalScore = 0;
    this.connected = true;
  }

  hasUsedCategory(category) {
    return category in this.scores;
  }

  setScore(category, score) {
    this.scores[category] = score;
    this.totalScore = Object.values(this.scores).reduce((a, b) => a + b, 0);
  }

  hasFilledAll() {
    return CATEGORIES.every(cat => cat in this.scores);
  }

  getUsedCategories() {
    return Object.keys(this.scores);
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      scores: this.scores,
      totalScore: this.totalScore,
    };
  }
}

export default Player;
