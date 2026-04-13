import Phaser from 'phaser';
import socket from '../network/SocketManager.js';
import { COLORS } from '../config.js';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  getLayout() {
    const w = this.scale.width;
    const h = this.scale.height;
    const mobile = w < 500;
    return {
      cx: w / 2,
      w, h, mobile,
      titleSize: mobile ? '18px' : '28px',
      subtitleSize: mobile ? '8px' : '12px',
      labelSize: mobile ? '9px' : '12px',
      btnLabelSize: mobile ? '9px' : '11px',
      errorSize: mobile ? '8px' : '10px',
      inputW: mobile ? Math.min(w - 60, 180) : 200,
      inputH: mobile ? 30 : 36,
      inputFont: mobile ? '11px' : '14px',
      titleY: mobile ? h * 0.07 : 60,
      subY: mobile ? h * 0.13 : 100,
      nameLblY: mobile ? h * 0.22 : 170,
      nameY: mobile ? h * 0.28 : 200,
      createY: mobile ? h * 0.38 : 280,
      codeLblY: mobile ? h * 0.50 : 350,
      codeY: mobile ? h * 0.56 : 380,
      joinY: mobile ? h * 0.66 : 440,
      errorY: mobile ? h * 0.78 : 500,
    };
  }

  create() {
    socket.connect();
    this.uiObjects = [];
    this._attemptingRejoin = false;

    // Try to rejoin existing session
    const session = socket.getSession();
    if (session && session.token) {
      this._attemptingRejoin = true;
      this.buildRejoiningUI();
      this.setupRejoin(session);
    } else {
      this.buildUI();
    }

    // Socket listeners
    socket.on('room-created', (data) => {
      socket.saveSession(data.token, data.roomCode);
      this.scene.start('LobbyScene', { roomCode: data.roomCode, isHost: true });
    });
    socket.on('room-joined', (data) => {
      socket.saveSession(data.token, data.roomCode);
      this.scene.start('LobbyScene', { roomCode: data.roomCode, isHost: false });
    });
    socket.on('error', (data) => {
      if (this.errorText) this.errorText.setText(data.message);
    });

    this.scale.on('resize', this.onResize, this);
  }

  setupRejoin(session) {
    socket.on('rejoin-success', (data) => {
      socket.off('rejoin-success');
      socket.off('rejoin-failed');
      if (data.isPlaying) {
        this.scene.start('GameScene', { gameState: data.gameState, roomCode: data.roomCode });
      } else {
        this.scene.start('LobbyScene', { roomCode: data.roomCode, isHost: data.isHost });
      }
    });
    socket.on('rejoin-failed', () => {
      socket.off('rejoin-success');
      socket.off('rejoin-failed');
      socket.clearSession();
      this._attemptingRejoin = false;
      this.destroyUI();
      this.buildUI();
    });

    // Wait for socket connect then send rejoin
    if (socket.connected) {
      socket.emit('rejoin', { token: session.token });
    } else {
      socket.on('connect', () => {
        socket.emit('rejoin', { token: session.token });
      });
    }
  }

  buildRejoiningUI() {
    const L = this.getLayout();
    this.uiObjects.push(this.add.text(L.cx, L.h / 2, 'Reconectando...', {
      fontFamily: '"Press Start 2P", monospace', fontSize: L.labelSize, color: '#f9c80e',
    }).setOrigin(0.5));
  }

  buildUI() {
    const L = this.getLayout();

    this.uiObjects.push(this.add.text(L.cx, L.titleY, 'JOGO DE DADOS', {
      fontFamily: '"Press Start 2P", monospace', fontSize: L.titleSize, color: '#e94560',
    }).setOrigin(0.5));

    this.uiObjects.push(this.add.text(L.cx, L.subY, 'Multiplayer Online', {
      fontFamily: '"Press Start 2P", monospace', fontSize: L.subtitleSize, color: '#aaaaaa',
    }).setOrigin(0.5));

    this.uiObjects.push(this.add.text(L.cx, L.nameLblY, 'Seu nome:', {
      fontFamily: '"Press Start 2P", monospace', fontSize: L.labelSize, color: '#ffffff',
    }).setOrigin(0.5));

    this.nameInput = this.createTextInput(L.cx, L.nameY, L.inputW, L.inputH, L.inputFont, 20);

    const createBtn = this.createButton(L.cx, L.createY, 'CRIAR SALA', L.btnLabelSize, () => this.onCreateRoom());
    this.uiObjects.push(createBtn.btn, createBtn.txt);

    this.uiObjects.push(this.add.text(L.cx, L.codeLblY, 'Codigo da sala:', {
      fontFamily: '"Press Start 2P", monospace', fontSize: L.labelSize, color: '#ffffff',
    }).setOrigin(0.5));

    this.codeInput = this.createTextInput(L.cx, L.codeY, L.inputW * 0.7, L.inputH, L.inputFont, 4);

    const joinBtn = this.createButton(L.cx, L.joinY, 'ENTRAR NA SALA', L.btnLabelSize, () => this.onJoinRoom());
    this.uiObjects.push(joinBtn.btn, joinBtn.txt);

    this.errorText = this.add.text(L.cx, L.errorY, '', {
      fontFamily: '"Press Start 2P", monospace', fontSize: L.errorSize, color: '#ff6b6b',
    }).setOrigin(0.5);
    this.uiObjects.push(this.errorText);
  }

  destroyUI() {
    this.uiObjects.forEach(o => o.destroy());
    this.uiObjects = [];
    // DOM inputs are tracked separately
    if (this._nameDom) { this._nameDom.destroy(); this._nameDom = null; }
    if (this._codeDom) { this._codeDom.destroy(); this._codeDom = null; }
    this.nameInput = null;
    this.codeInput = null;
    this.errorText = null;
  }

  onResize() {
    // Skip rebuild if an input is focused (mobile keyboard open/close triggers resize)
    const active = document.activeElement;
    if (active && (active === this.nameInput || active === this.codeInput)) return;
    // Skip if currently showing rejoin screen
    if (this._attemptingRejoin) return;

    const nameVal = this.nameInput ? this.nameInput.value : '';
    const codeVal = this.codeInput ? this.codeInput.value : '';
    this.destroyUI();
    this.buildUI();
    if (this.nameInput) this.nameInput.value = nameVal;
    if (this.codeInput) this.codeInput.value = codeVal;
  }

  createTextInput(x, y, w, h, fontSize, maxLen) {
    const element = document.createElement('input');
    element.type = 'text';
    element.maxLength = maxLen || 20;
    element.style.cssText = `
      font-family: 'Press Start 2P', monospace;
      font-size: 16px;
      width: ${w}px;
      height: ${h}px;
      text-align: center;
      background: #16213e;
      color: #ffffff;
      border: 2px solid #0f3460;
      outline: none;
      image-rendering: pixelated;
    `;

    // Prevent Phaser from stealing focus on mobile
    element.addEventListener('touchstart', (e) => e.stopPropagation());
    element.addEventListener('mousedown', (e) => e.stopPropagation());

    const dom = this.add.dom(x, y, element).setOrigin(0.5);
    // track DOM objects for cleanup
    if (maxLen <= 4) { this._codeDom = dom; } else { this._nameDom = dom; }
    return element;
  }

  createButton(x, y, label, fontSize, callback) {
    const btn = this.add.image(x, y, 'btn_normal').setInteractive({ useHandCursor: true });
    const txt = this.add.text(x, y, label, {
      fontFamily: '"Press Start 2P", monospace', fontSize, color: '#ffffff',
    }).setOrigin(0.5);

    btn.on('pointerover', () => btn.setTexture('btn_hover'));
    btn.on('pointerout', () => btn.setTexture('btn_normal'));
    btn.on('pointerdown', callback);

    return { btn, txt };
  }

  onCreateRoom() {
    const name = this.nameInput.value.trim();
    if (!name) { this.errorText.setText('Digite seu nome!'); return; }
    this.errorText.setText('');
    socket.emit('create-room', { playerName: name });
  }

  onJoinRoom() {
    const name = this.nameInput.value.trim();
    const code = this.codeInput.value.trim().toUpperCase();
    if (!name) { this.errorText.setText('Digite seu nome!'); return; }
    if (!code || code.length !== 4) { this.errorText.setText('Codigo deve ter 4 caracteres!'); return; }
    this.errorText.setText('');
    socket.emit('join-room', { roomCode: code, playerName: name });
  }

  shutdown() {
    socket.off('room-created');
    socket.off('room-joined');
    socket.off('rejoin-success');
    socket.off('rejoin-failed');
    socket.off('error');
    this.scale.off('resize', this.onResize, this);
  }
}
