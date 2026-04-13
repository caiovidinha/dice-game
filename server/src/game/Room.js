import Player from './Player.js';
import GameState, { STATES } from './GameState.js';

const MAX_PLAYERS = 4;

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no ambiguous chars
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

class Room {
  constructor(hostId, hostName) {
    this.code = generateRoomCode();
    this.hostId = hostId;
    this.playerMap = new Map(); // socketId -> Player
    this.gameState = new GameState();

    this.addPlayer(hostId, hostName);
  }

  addPlayer(socketId, name) {
    if (this.playerMap.size >= MAX_PLAYERS) {
      return { error: 'Sala cheia (máximo 4 jogadores)' };
    }
    if (this.gameState.state !== STATES.LOBBY) {
      return { error: 'Jogo já em andamento' };
    }

    const player = new Player(socketId, name);
    this.playerMap.set(socketId, player);
    return { player };
  }

  removePlayer(socketId) {
    const player = this.playerMap.get(socketId);
    if (!player) return null;

    // If game in progress, mark disconnected but keep player slot
    if (this.gameState.state === STATES.PLAYING) {
      player.connected = false;
      return player;
    }

    this.playerMap.delete(socketId);
    this.gameState.removePlayer(socketId);

    // Transfer host if needed
    if (socketId === this.hostId && this.playerMap.size > 0) {
      this.hostId = this.playerMap.keys().next().value;
    }

    return player;
  }

  reconnectPlayer(oldSocketId, newSocketId) {
    const player = this.playerMap.get(oldSocketId);
    if (!player) return null;

    // Update socket id everywhere
    this.playerMap.delete(oldSocketId);
    player.id = newSocketId;
    player.connected = true;
    this.playerMap.set(newSocketId, player);

    if (this.hostId === oldSocketId) this.hostId = newSocketId;

    // Update in GameState
    const gsPlayer = this.gameState.players.find(p => p.id === oldSocketId);
    if (gsPlayer) gsPlayer.id = newSocketId;
    this.gameState.playerOrder = this.gameState.players.map(p => p.id);

    return player;
  }

  findPlayerByToken(token) {
    for (const player of this.playerMap.values()) {
      if (player.token === token) return player;
    }
    return null;
  }

  hasDisconnectedPlayers() {
    for (const player of this.playerMap.values()) {
      if (!player.connected) return true;
    }
    return false;
  }

  isFullyDisconnected() {
    for (const player of this.playerMap.values()) {
      if (player.connected) return false;
    }
    return true;
  }

  startGame() {
    if (this.playerMap.size < 2) {
      return { error: 'Mínimo 2 jogadores para iniciar' };
    }
    const players = Array.from(this.playerMap.values());
    this.gameState.start(players);
    return { gameState: this.gameState.toJSON() };
  }

  getPlayerList() {
    return Array.from(this.playerMap.values()).map(p => ({
      id: p.id,
      name: p.name,
      isHost: p.id === this.hostId,
    }));
  }

  isEmpty() {
    return this.playerMap.size === 0;
  }

  toJSON() {
    return {
      code: this.code,
      hostId: this.hostId,
      players: this.getPlayerList(),
      gameState: this.gameState.toJSON(),
    };
  }
}

export default Room;
