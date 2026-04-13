import Phaser from 'phaser';
import socket from '../network/SocketManager.js';
import { COLORS } from '../config.js';

export default class LobbyScene extends Phaser.Scene {
  constructor() {
    super('LobbyScene');
  }

  init(data) {
    this.roomCode = data.roomCode;
    this.isHost = data.isHost;
    this.players = [];
  }

  getLayout() {
    const w = this.scale.width;
    const h = this.scale.height;
    const mobile = w < 500;
    return {
      cx: w / 2, w, h, mobile,
      titleSize: mobile ? '14px' : '20px',
      codeLblSize: mobile ? '9px' : '12px',
      codeSize: mobile ? '22px' : '32px',
      shareSize: mobile ? '7px' : '8px',
      playerLblSize: mobile ? '9px' : '12px',
      playerSize: mobile ? '10px' : '12px',
      btnLblSize: mobile ? '9px' : '11px',
      statusSize: mobile ? '8px' : '9px',
      waitSize: mobile ? '8px' : '10px',
      titleY: mobile ? h * 0.05 : 40,
      codeLblY: mobile ? h * 0.12 : 85,
      codeY: mobile ? h * 0.18 : 115,
      shareY: mobile ? h * 0.23 : 150,
      playerLblY: mobile ? h * 0.30 : 190,
      playerStartY: mobile ? h * 0.36 : 220,
      playerGap: mobile ? 24 : 30,
      btnY: mobile ? h * 0.70 : 380,
      statusY: mobile ? h * 0.80 : 430,
    };
  }

  create() {
    this.uiObjects = [];
    this.buildUI();

    socket.on('room-updated', (data) => {
      this.players = data.players;
      this.updatePlayerList();
    });
    socket.on('game-started', (data) => {
      this.scene.start('GameScene', { gameState: data.gameState, roomCode: this.roomCode });
    });
    socket.on('error', (data) => {
      if (this.statusText) this.statusText.setText(data.message);
    });

    this.scale.on('resize', this.onResize, this);
  }

  buildUI() {
    const L = this.getLayout();

    this.uiObjects.push(this.add.text(L.cx, L.titleY, 'SALA DE ESPERA', {
      fontFamily: '"Press Start 2P", monospace', fontSize: L.titleSize, color: '#e94560',
    }).setOrigin(0.5));

    this.uiObjects.push(this.add.text(L.cx, L.codeLblY, 'Codigo:', {
      fontFamily: '"Press Start 2P", monospace', fontSize: L.codeLblSize, color: '#aaaaaa',
    }).setOrigin(0.5));

    const codeText = this.add.text(L.cx, L.codeY, this.roomCode, {
      fontFamily: '"Press Start 2P", monospace', fontSize: L.codeSize, color: '#f9c80e',
      stroke: '#5c4033', strokeThickness: 2,
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    this.uiObjects.push(codeText);

    const copyHint = this.add.text(L.cx, L.shareY, 'Toque no codigo para copiar!', {
      fontFamily: '"Press Start 2P", monospace', fontSize: L.shareSize, color: '#aaaaaa',
    }).setOrigin(0.5);
    this.uiObjects.push(copyHint);

    codeText.on('pointerdown', () => {
      navigator.clipboard.writeText(this.roomCode).then(() => {
        copyHint.setText('Copiado!').setColor('#4ecca3');
        this.time.delayedCall(1500, () => {
          copyHint.setText('Toque no codigo para copiar!').setColor('#aaaaaa');
        });
      }).catch(() => {
        copyHint.setText('Erro ao copiar').setColor('#ff6b6b');
        this.time.delayedCall(1500, () => {
          copyHint.setText('Toque no codigo para copiar!').setColor('#aaaaaa');
        });
      });
    });

    this.uiObjects.push(this.add.text(L.cx, L.playerLblY, 'Jogadores:', {
      fontFamily: '"Press Start 2P", monospace', fontSize: L.playerLblSize, color: '#ffffff',
    }).setOrigin(0.5));

    this.playerTexts = [];
    for (let i = 0; i < 4; i++) {
      const txt = this.add.text(L.cx, L.playerStartY + i * L.playerGap, '', {
        fontFamily: '"Press Start 2P", monospace', fontSize: L.playerSize, color: COLORS.playerHex[i],
      }).setOrigin(0.5);
      this.playerTexts.push(txt);
      this.uiObjects.push(txt);
    }

    this.startBtnGroup = this.createButton(L.cx, L.btnY, 'INICIAR JOGO', L.btnLblSize, () => {
      socket.emit('start-game');
    });
    this.startBtnGroup.btn.setVisible(this.isHost);
    this.startBtnGroup.txt.setVisible(this.isHost);
    this.uiObjects.push(this.startBtnGroup.btn, this.startBtnGroup.txt);

    this.waitText = this.add.text(L.cx, L.btnY, 'Aguardando o host iniciar...', {
      fontFamily: '"Press Start 2P", monospace', fontSize: L.waitSize, color: '#aaaaaa',
    }).setOrigin(0.5).setVisible(!this.isHost);
    this.uiObjects.push(this.waitText);

    this.statusText = this.add.text(L.cx, L.statusY, '', {
      fontFamily: '"Press Start 2P", monospace', fontSize: L.statusSize, color: '#aaaaaa',
    }).setOrigin(0.5);
    this.uiObjects.push(this.statusText);

    // Re-apply player data if we already have it
    if (this.players.length > 0) this.updatePlayerList();
  }

  destroyUI() {
    this.uiObjects.forEach(o => o.destroy());
    this.uiObjects = [];
    this.playerTexts = [];
    this.statusText = null;
    this.waitText = null;
    this.startBtnGroup = null;
  }

  onResize() {
    this.destroyUI();
    this.buildUI();
  }

  updatePlayerList() {
    for (let i = 0; i < 4; i++) {
      if (i < this.players.length) {
        const p = this.players[i];
        const hostTag = p.isHost ? ' [HOST]' : '';
        this.playerTexts[i].setText(`${p.name}${hostTag}`);
        this.playerTexts[i].setColor(COLORS.playerHex[i]);
      } else {
        this.playerTexts[i].setText('- vazio -').setColor('#555555');
      }
    }

    const count = this.players.length;
    if (this.statusText) this.statusText.setText(`${count}/4 jogadores`);

    if (this.isHost && this.startBtnGroup) {
      const canStart = count >= 2;
      this.startBtnGroup.btn.setTexture(canStart ? 'btn_normal' : 'btn_disabled');
      this.startBtnGroup.btn.setInteractive(canStart ? { useHandCursor: true } : false);
    }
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

  shutdown() {
    socket.off('room-updated');
    socket.off('game-started');
    socket.off('error');
    this.scale.off('resize', this.onResize, this);
  }
}
