import { io } from 'socket.io-client';
import { SERVER_URL } from '../config.js';

const SESSION_KEY = 'dice_game_session';

class SocketManager {
  constructor() {
    this.socket = null;
  }

  connect() {
    if (this.socket && this.socket.connected) return;
    this.socket = io(SERVER_URL, {
      transports: ['websocket', 'polling'],
    });
    this.socket.on('connect', () => {
      console.log('Connected to server:', this.socket.id);
    });
    this.socket.on('error', (data) => {
      console.warn('Server error:', data.message);
    });
  }

  emit(event, data) {
    if (this.socket) this.socket.emit(event, data);
  }

  on(event, callback) {
    if (this.socket) this.socket.on(event, callback);
  }

  off(event, callback) {
    if (this.socket) this.socket.off(event, callback);
  }

  get id() {
    return this.socket?.id || null;
  }

  get connected() {
    return this.socket?.connected || false;
  }

  saveSession(token, roomCode) {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ token, roomCode }));
    } catch (e) { /* ignore */ }
  }

  getSession() {
    try {
      const data = sessionStorage.getItem(SESSION_KEY);
      return data ? JSON.parse(data) : null;
    } catch (e) { return null; }
  }

  clearSession() {
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
  }
}

const instance = new SocketManager();
export default instance;
