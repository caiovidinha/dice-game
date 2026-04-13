import Phaser from 'phaser';
import socket from '../network/SocketManager.js';
import { COLORS, CATEGORIES, CATEGORY_LABELS, CATEGORY_ICONS } from '../config.js';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  init(data) {
    this.gameState = data.gameState;
    this.roomCode = data.roomCode;
    this.diceSprites = [];
    this.lockIcons = [];
    this.scoreRows = {};
    this.possibleScores = {};
    this.totalTexts = [];
    this.tableBottom = 0;
    this.tooltip = null;
  }

  get myId() { return socket.id; }
  get isMyTurn() { return this.gameState && this.gameState.currentPlayerId === this.myId; }

  create() {
    this.cameras.main.setBackgroundColor(COLORS.bg);
    this.buildUI();
    this.syncState(this.gameState);
    this.registerSocketEvents();
    this.scale.on('resize', this.onResize, this);
  }

  /* ═══════════════ LAYOUT ═══════════════ */

  getLayout() {
    const w = this.scale.width;
    const h = this.scale.height;
    const mobile = w < 600;
    const numPlayers = this.gameState.players.length;

    const iconSize = mobile ? 22 : 28;
    const diceSize = mobile ? 60 : 86;
    const diceGap = mobile ? 10 : 14;
    const fontSize = mobile ? '12px' : '14px';
    const fontSizeSm = mobile ? '10px' : '12px';
    const fontSizeLg = mobile ? '14px' : '18px';
    const headerFont = mobile ? '7px' : '9px';
    const iconColW = mobile ? 40 : 52;
    const playerColW = mobile
      ? Math.max(50, Math.floor((w - iconColW - 20) / numPlayers))
      : Math.min(130, Math.floor((w - iconColW - 40) / numPlayers));
    const tableW = iconColW + playerColW * numPlayers;
    const tableX = Math.floor((w - tableW) / 2);
    const rowH = mobile ? 30 : 36;
    const tableY = mobile ? 32 : 40;

    return {
      w, h, mobile, numPlayers, iconSize, diceSize, diceGap,
      fontSize, fontSizeSm, fontSizeLg, headerFont,
      iconColW, playerColW, tableW, tableX, tableY, rowH,
    };
  }

  /* ═══════════════ BUILD UI ═══════════════ */

  buildUI() {
    const L = this.getLayout();

    this.roundText = this.txt(8, 6, '', L.fontSizeSm, '#aaaaaa');
    this.roomCodeText = this.txt(L.w - 8, 6, `SALA: ${this.roomCode}`, L.mobile ? '7px' : '9px', '#444444').setOrigin(1, 0);
    this.turnText = this.txt(L.w / 2, 6, '', L.fontSizeLg, '#ffffff').setOrigin(0.5, 0);

    this.buildScoreTable(L);
    this.buildDiceArea(L);

    // Tooltip for category names on hover
    this.tooltip = this.txt(0, 0, '', L.mobile ? '8px' : '10px', '#f9c80e')
      .setBackgroundColor('#0d1b2a').setPadding(5, 3, 5, 3)
      .setVisible(false).setDepth(200);
  }

  buildScoreTable(L) {
    const {
      tableX, tableY, tableW, iconColW, playerColW, rowH,
      fontSize, headerFont, numPlayers, iconSize, mobile, w,
    } = L;
    const players = this.gameState.players;

    // BG panel
    const totalH = (CATEGORIES.length + 2) * rowH + 14;
    this.add.rectangle(tableX - 5, tableY - 7, tableW + 10, totalH + 10, 0x0d1b2a, 0.85)
      .setOrigin(0, 0).setStrokeStyle(2, 0x1b3a5c, 0.6);

    // Header row – player names
    const hdrY = tableY;
    for (let i = 0; i < numPlayers; i++) {
      const px = tableX + iconColW + playerColW * i + playerColW / 2;
      this.txt(px, hdrY + 2, players[i].name.slice(0, 7).toUpperCase(), headerFont, COLORS.playerHex[i]).setOrigin(0.5, 0);
    }

    const lineY = hdrY + Math.floor(rowH * 0.65);
    this.add.rectangle(tableX, lineY, tableW, 1, 0x1b3a5c, 0.5).setOrigin(0, 0);

    // Category rows
    CATEGORIES.forEach((cat, ri) => {
      const ry = lineY + 4 + ri * rowH;

      // Zebra striping
      if (ri % 2 === 0) {
        this.add.rectangle(tableX, ry - 2, tableW, rowH, 0x112240, 0.3).setOrigin(0, 0);
      }

      // Section divider before special categories
      if (cat === 'threeOfAKind') {
        this.add.rectangle(tableX + 4, ry - 3, tableW - 8, 2, 0x1b3a5c, 0.8).setOrigin(0, 0);
      }

      // Interactive row
      const rowBg = this.add.rectangle(tableX, ry - 2, tableW, rowH, 0x000000, 0)
        .setOrigin(0, 0).setInteractive({ useHandCursor: true });

      // Category icon
      const iconX = tableX + iconColW / 2;
      const iconY = ry + Math.floor(rowH / 2) - 1;
      const icon = this.add.image(iconX, iconY, CATEGORY_ICONS[cat]).setDisplaySize(iconSize, iconSize);

      // Player score cells
      const cells = [];
      for (let i = 0; i < numPlayers; i++) {
        const cx = tableX + iconColW + playerColW * i + playerColW / 2;
        const cy = ry + Math.floor(rowH / 2) - 2;
        cells.push(this.txt(cx, cy, '-', fontSize, '#333333').setOrigin(0.5, 0));
      }

      // Hover – highlight clickable rows + show tooltip
      rowBg.on('pointerover', () => {
        if (this.isMyTurn && this.gameState.hasRolled && this.canChooseCategory(cat)) {
          rowBg.setFillStyle(COLORS.highlight, 0.15);
        }
        this.tooltip.setText(CATEGORY_LABELS[cat]).setVisible(true)
          .setPosition(iconX + iconSize, iconY).setOrigin(0, 0.5).setDepth(200);
        if (this.tooltip.x + this.tooltip.width > w - 8) {
          this.tooltip.setX(w - this.tooltip.width - 8);
        }
      });
      rowBg.on('pointerout', () => {
        rowBg.setFillStyle(0x000000, 0);
        this.tooltip.setVisible(false);
      });
      rowBg.on('pointerdown', () => this.onCategoryClick(cat));

      this.scoreRows[cat] = { rowBg, cells, icon };
    });

    // Total row
    const totalY = lineY + 4 + CATEGORIES.length * rowH + 6;
    this.add.rectangle(tableX, totalY - 3, tableW, 2, COLORS.highlight, 0.4).setOrigin(0, 0);
    this.txt(tableX + 6, totalY + 4, 'TOTAL', mobile ? '9px' : '11px', '#ffffff');

    this.totalTexts = [];
    for (let i = 0; i < numPlayers; i++) {
      const cx = tableX + iconColW + playerColW * i + playerColW / 2;
      this.totalTexts.push(this.txt(cx, totalY + 4, '0', fontSize, COLORS.playerHex[i]).setOrigin(0.5, 0));
    }

    this.tableBottom = totalY + rowH + 8;
  }

  buildDiceArea(L) {
    const { w, h, diceSize, diceGap, mobile } = L;
    const diceAreaY = Math.max(this.tableBottom + (mobile ? 12 : 22), h - (mobile ? 120 : 160));

    const totalDiceW = diceSize * 5 + diceGap * 4;
    const startX = (w - totalDiceW) / 2 + diceSize / 2;

    for (let i = 0; i < 5; i++) {
      const dx = startX + i * (diceSize + diceGap);
      const dy = diceAreaY;

      const die = this.add.image(dx, dy, 'dice_1')
        .setDisplaySize(diceSize, diceSize)
        .setInteractive({ useHandCursor: true });
      die.on('pointerdown', () => this.onDiceClick(i));

      const ls = mobile ? 18 : 24;
      const lock = this.add.image(dx + diceSize / 2 - ls / 2, dy - diceSize / 2, 'lock_icon')
        .setDisplaySize(ls, ls).setVisible(false);

      this.diceSprites.push(die);
      this.lockIcons.push(lock);
    }

    const btnY = diceAreaY + diceSize / 2 + (mobile ? 22 : 34);
    this.rollBtn = this.add.image(w / 2, btnY, 'btn_normal')
      .setDisplaySize(mobile ? 180 : 220, mobile ? 42 : 52)
      .setInteractive({ useHandCursor: true });

    this.rollBtn.on('pointerdown', () => this.onRollClick());
    this.rollBtn.on('pointerover', () => {
      if (this.isMyTurn && this.gameState.rollsLeft > 0) this.rollBtn.setTexture('btn_hover');
    });
    this.rollBtn.on('pointerout', () => this.updateRollButton());

    this.rollBtnText = this.txt(w / 2, btnY, 'ROLAR (3)', mobile ? '11px' : '13px', '#ffffff').setOrigin(0.5);
  }

  txt(x, y, str, size, color) {
    return this.add.text(x, y, str, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: size,
      color,
    });
  }

  /* ═══════════════ STATE SYNC ═══════════════ */

  syncState(gs) {
    this.gameState = gs;

    this.roundText.setText(`Rodada ${gs.round}/${gs.totalRounds}`);

    const currentPlayer = gs.players.find(p => p.id === gs.currentPlayerId);
    if (this.isMyTurn) {
      this.turnText.setText('>>> SUA VEZ! <<<').setColor('#e94560');
    } else if (currentPlayer) {
      this.turnText.setText(`Vez de ${currentPlayer.name}`).setColor('#aaaaaa');
    }

    // Dice
    for (let i = 0; i < 5; i++) {
      const val = gs.dice[i];
      this.diceSprites[i].setTexture(val >= 1 && val <= 6 ? `dice_${val}` : 'dice_rolling');
      this.lockIcons[i].setVisible(gs.locked[i]);
      gs.locked[i] ? this.diceSprites[i].setTint(COLORS.locked) : this.diceSprites[i].clearTint();
    }

    this.syncScoreTable();

    for (let i = 0; i < gs.players.length; i++) {
      if (this.totalTexts[i]) this.totalTexts[i].setText(String(gs.players[i].totalScore));
    }

    this.updateRollButton();
    this.updateCategoryHighlights();
  }

  /** Update score cells – shows possible scores inline in gold when it's my turn */
  syncScoreTable() {
    const gs = this.gameState;
    const players = gs.players;
    const myIdx = players.findIndex(p => p.id === this.myId);

    for (const cat of CATEGORIES) {
      const row = this.scoreRows[cat];
      if (!row) continue;
      for (let i = 0; i < players.length; i++) {
        const val = players[i].scores[cat];
        if (val !== undefined && val !== null) {
          // Locked-in score
          row.cells[i].setText(String(val)).setColor(val === 0 ? '#664444' : '#ffffff');
        } else if (i === myIdx && this.isMyTurn && gs.hasRolled) {
          // My unused category, already rolled – show possible score in gold
          const ps = this.possibleScores[cat];
          if (ps !== undefined && ps !== null) {
            row.cells[i].setText(String(ps)).setColor(ps === 0 ? '#994444' : '#f9c80e');
          } else {
            row.cells[i].setText('-').setColor('#333333');
          }
        } else {
          row.cells[i].setText('-').setColor('#333333');
        }
      }
    }
  }

  updateRollButton() {
    const rl = this.gameState.rollsLeft;
    if (this.isMyTurn && rl > 0) {
      this.rollBtn.setTexture('btn_normal');
      this.rollBtnText.setText(`ROLAR (${rl})`);
    } else if (this.isMyTurn && rl === 0 && this.gameState.hasRolled) {
      this.rollBtn.setTexture('btn_disabled');
      this.rollBtnText.setText('ESCOLHA!');
    } else {
      this.rollBtn.setTexture('btn_disabled');
      this.rollBtnText.setText(this.isMyTurn ? 'ROLAR (3)' : 'AGUARDE');
    }
  }

  updateCategoryHighlights() {
    for (const cat of CATEGORIES) {
      const row = this.scoreRows[cat];
      if (!row) continue;
      row.icon.setAlpha(this.canChooseCategory(cat) ? 1 : 0.4);
    }
  }

  /* ═══════════════ INTERACTIONS ═══════════════ */

  onRollClick() {
    if (!this.isMyTurn || this.gameState.rollsLeft <= 0) return;
    this.animateRoll();
    socket.emit('roll-dice');
  }

  onDiceClick(index) {
    if (!this.isMyTurn || !this.gameState.hasRolled || this.gameState.rollsLeft <= 0) return;
    socket.emit('toggle-lock', { index });
  }

  onCategoryClick(category) {
    if (!this.isMyTurn || !this.gameState.hasRolled || !this.canChooseCategory(category)) return;
    socket.emit('choose-score', { category });
  }

  canChooseCategory(category) {
    const p = this.gameState.players.find(p => p.id === this.myId);
    return p ? (p.scores[category] === undefined || p.scores[category] === null) : false;
  }

  animateRoll() {
    for (let i = 0; i < 5; i++) {
      if (this.gameState.locked[i]) continue;
      const die = this.diceSprites[i];
      die.setTexture('dice_rolling');
      this.tweens.add({
        targets: die,
        angle: { from: -15, to: 15 },
        duration: 50, yoyo: true, repeat: 4,
        onComplete: () => die.setAngle(0),
      });
    }
  }

  /* ═══════════════ SOCKET EVENTS ═══════════════ */

  registerSocketEvents() {
    socket.on('dice-rolled', (data) => {
      this.gameState.dice = data.dice;
      this.gameState.rollsLeft = data.rollsLeft;
      this.gameState.locked = data.locked;
      this.gameState.hasRolled = true;
      this.possibleScores = data.possibleScores || {};

      for (let i = 0; i < 5; i++) {
        this.diceSprites[i].setTexture(`dice_${data.dice[i]}`);
        data.locked[i] ? this.diceSprites[i].setTint(COLORS.locked) : this.diceSprites[i].clearTint();
        this.lockIcons[i].setVisible(data.locked[i]);
      }

      this.syncScoreTable();
      this.updateRollButton();
      this.updateCategoryHighlights();
    });

    socket.on('dice-locked', (data) => {
      this.gameState.locked = data.allLocked;
      for (let i = 0; i < 5; i++) {
        this.lockIcons[i].setVisible(data.allLocked[i]);
        data.allLocked[i] ? this.diceSprites[i].setTint(COLORS.locked) : this.diceSprites[i].clearTint();
      }
    });

    socket.on('score-updated', (data) => {
      const pIdx = this.gameState.players.findIndex(p => p.id === data.playerId);
      if (pIdx !== -1) {
        this.gameState.players[pIdx].scores[data.category] = data.score;
        this.gameState.players[pIdx].totalScore = data.totalScore;

        const row = this.scoreRows[data.category];
        if (row && row.cells[pIdx]) {
          row.cells[pIdx].setText(String(data.score)).setColor(data.score === 0 ? '#664444' : '#ffffff');
        }
        if (this.totalTexts[pIdx]) this.totalTexts[pIdx].setText(String(data.totalScore));
      }
    });

    socket.on('turn-changed', (data) => {
      this.possibleScores = {};
      this.syncState(data.gameState);
    });

    socket.on('game-over', (data) => this.showGameOver(data.rankings));

    socket.on('player-disconnected', (data) => {
      this.turnText.setText(`${data.playerName} saiu`).setColor('#ff6b6b');
    });
  }

  showGameOver(rankings) {
    const { w, h, mobile } = this.getLayout();
    this.add.rectangle(0, 0, w, h, 0x000000, 0.85).setOrigin(0, 0).setDepth(100);

    this.txt(w / 2, mobile ? 60 : 80, 'FIM DE JOGO!', mobile ? '18px' : '28px', '#f9c80e')
      .setOrigin(0.5).setDepth(101);

    rankings.forEach((r, i) => {
      const y = (mobile ? 110 : 150) + i * (mobile ? 44 : 55);
      const medal = i === 0 ? '>> ' : '   ';
      const color = i === 0 ? '#f9c80e' : COLORS.playerHex[i] || '#ffffff';
      this.txt(w / 2, y, `${medal}${r.rank}. ${r.name} - ${r.totalScore} pts`, mobile ? '12px' : '16px', color)
        .setOrigin(0.5).setDepth(101);
    });

    const btnY = (mobile ? 110 : 150) + rankings.length * (mobile ? 44 : 55) + 40;
    const btn = this.add.image(w / 2, btnY, 'btn_normal')
      .setInteractive({ useHandCursor: true }).setDepth(101);
    this.txt(w / 2, btnY, 'MENU', '14px', '#ffffff').setOrigin(0.5).setDepth(101);
    btn.on('pointerdown', () => {
      socket.clearSession();
      this.scene.start('MenuScene');
    });
  }

  onResize() {
    this.diceSprites = [];
    this.lockIcons = [];
    this.scoreRows = {};
    this.totalTexts = [];
    this.tooltip = null;
    this.children.removeAll(true);
    this.buildUI();
    this.syncState(this.gameState);
  }

  shutdown() {
    socket.off('dice-rolled');
    socket.off('dice-locked');
    socket.off('score-updated');
    socket.off('turn-changed');
    socket.off('game-over');
    socket.off('player-disconnected');
    this.scale.off('resize', this.onResize, this);
  }
}
