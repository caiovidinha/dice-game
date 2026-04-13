import { calculateScore, getPossibleScores, CATEGORIES } from './Scoring.js';

const STATES = { LOBBY: 'LOBBY', PLAYING: 'PLAYING', FINISHED: 'FINISHED' };
const MAX_ROLLS = 3;
const NUM_DICE = 5;

class GameState {
  constructor() {
    this.state = STATES.LOBBY;
    this.players = [];          // Player instances (ordered)
    this.playerOrder = [];      // player IDs in turn order
    this.currentPlayerIndex = 0;
    this.round = 1;
    this.totalRounds = CATEGORIES.length; // 11
    this.dice = [1, 1, 1, 1, 1];
    this.locked = [false, false, false, false, false];
    this.rollsLeft = MAX_ROLLS;
    this.hasRolled = false;     // has the current player rolled at least once?
  }

  get currentPlayerId() {
    if (this.players.length === 0) return null;
    const idx = this.currentPlayerIndex % this.players.length;
    return this.players[idx]?.id || null;
  }

  start(players) {
    this.players = players;
    this.playerOrder = players.map(p => p.id);
    this.state = STATES.PLAYING;
    this.currentPlayerIndex = 0;
    this.round = 1;
    this.resetTurn();
  }

  resetTurn() {
    this.dice = [0, 0, 0, 0, 0];
    this.locked = [false, false, false, false, false];
    this.rollsLeft = MAX_ROLLS;
    this.hasRolled = false;
  }

  rollDice(playerId) {
    if (this.state !== STATES.PLAYING) return { error: 'Jogo não está em andamento' };
    if (playerId !== this.currentPlayerId) return { error: 'Não é seu turno' };
    if (this.rollsLeft <= 0) return { error: 'Sem rolagens restantes' };

    for (let i = 0; i < NUM_DICE; i++) {
      if (!this.locked[i]) {
        this.dice[i] = Math.floor(Math.random() * 6) + 1;
      }
    }
    this.rollsLeft--;
    this.hasRolled = true;

    return { dice: [...this.dice], rollsLeft: this.rollsLeft };
  }

  toggleLock(playerId, index) {
    if (this.state !== STATES.PLAYING) return { error: 'Jogo não está em andamento' };
    if (playerId !== this.currentPlayerId) return { error: 'Não é seu turno' };
    if (!this.hasRolled) return { error: 'Role os dados primeiro' };
    if (index < 0 || index >= NUM_DICE) return { error: 'Índice inválido' };
    if (this.rollsLeft <= 0) return { error: 'Sem rolagens restantes, escolha uma categoria' };

    this.locked[index] = !this.locked[index];
    return { index, locked: this.locked[index] };
  }

  chooseScore(playerId, category) {
    if (this.state !== STATES.PLAYING) return { error: 'Jogo não está em andamento' };
    if (playerId !== this.currentPlayerId) return { error: 'Não é seu turno' };
    if (!this.hasRolled) return { error: 'Role os dados primeiro' };
    if (!CATEGORIES.includes(category)) return { error: 'Categoria inválida' };

    const player = this.players.find(p => p.id === playerId);
    if (!player) return { error: 'Jogador não encontrado' };
    if (player.hasUsedCategory(category)) return { error: 'Categoria já usada' };

    const score = calculateScore(this.dice, category);
    player.setScore(category, score);

    // Advance turn
    const result = {
      playerId,
      category,
      score,
      totalScore: player.totalScore,
    };

    this.advanceTurn();

    return {
      ...result,
      gameOver: this.state === STATES.FINISHED,
      nextPlayerId: this.currentPlayerId,
      round: this.round,
    };
  }

  advanceTurn() {
    if (this.players.length === 0) {
      this.state = STATES.FINISHED;
      return;
    }

    this.currentPlayerIndex++;

    if (this.currentPlayerIndex >= this.players.length) {
      // All players played this round
      this.currentPlayerIndex = 0;
      this.round++;

      if (this.round > this.totalRounds) {
        this.state = STATES.FINISHED;
        return;
      }
    }

    // Update playerOrder to match current players
    this.playerOrder = this.players.map(p => p.id);

    this.resetTurn();
  }

  getPossibleScoresFor(playerId) {
    const player = this.players.find(p => p.id === playerId);
    if (!player) return {};
    return getPossibleScores(this.dice, player.getUsedCategories());
  }

  getRankings() {
    return [...this.players]
      .sort((a, b) => b.totalScore - a.totalScore)
      .map((p, i) => ({
        rank: i + 1,
        id: p.id,
        name: p.name,
        totalScore: p.totalScore,
        scores: p.scores,
      }));
  }

  removePlayer(playerId) {
    const wasCurrentTurn = this.currentPlayerId === playerId;
    const idx = this.players.findIndex(p => p.id === playerId);
    if (idx === -1) return;

    this.players.splice(idx, 1);
    this.playerOrder = this.players.map(p => p.id);

    if (this.players.length === 0) {
      this.state = STATES.FINISHED;
      return;
    }

    if (this.state === STATES.PLAYING) {
      // Adjust index after removal
      if (idx < this.currentPlayerIndex) {
        this.currentPlayerIndex--;
      }
      if (this.currentPlayerIndex >= this.players.length) {
        this.currentPlayerIndex = 0;
      }

      if (wasCurrentTurn) {
        this.resetTurn();
      }
    }
  }

  toJSON() {
    return {
      state: this.state,
      players: this.players.map(p => p.toJSON()),
      currentPlayerId: this.currentPlayerId,
      round: this.round,
      totalRounds: this.totalRounds,
      dice: [...this.dice],
      locked: [...this.locked],
      rollsLeft: this.rollsLeft,
      hasRolled: this.hasRolled,
    };
  }
}

export default GameState;
export { STATES };
