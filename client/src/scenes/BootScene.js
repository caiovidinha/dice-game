import Phaser from 'phaser';
import { COLORS } from '../config.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    // Generate all pixel art assets programmatically
    this.generateDiceSprites();
    this.generateSymbolSprites();
    this.generateLockIcon();
    this.generateButtonTexture();
    this.generateBgTexture();
  }

  create() {
    this.scene.start('MenuScene');
  }

  generateDiceSprites() {
    const size = 64;
    const dotPositions = {
      1: [[32, 32]],
      2: [[16, 16], [48, 48]],
      3: [[16, 16], [32, 32], [48, 48]],
      4: [[16, 16], [48, 16], [16, 48], [48, 48]],
      5: [[16, 16], [48, 16], [32, 32], [16, 48], [48, 48]],
      6: [[16, 16], [48, 16], [16, 32], [48, 32], [16, 48], [48, 48]],
    };

    for (let face = 1; face <= 6; face++) {
      const g = this.make.graphics({ x: 0, y: 0, add: false });

      // Die body
      g.fillStyle(0xf0e6d3, 1);
      g.fillRoundedRect(2, 2, size - 4, size - 4, 6);

      // Border
      g.lineStyle(2, 0x5c4033, 1);
      g.strokeRoundedRect(2, 2, size - 4, size - 4, 6);

      // Dots
      g.fillStyle(0x1a1a2e, 1);
      for (const [x, y] of dotPositions[face]) {
        g.fillCircle(x, y, 6);
      }

      g.generateTexture(`dice_${face}`, size, size);
      g.destroy();
    }

    // Rolling animation frame
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xf0e6d3, 1);
    g.fillRoundedRect(2, 2, size - 4, size - 4, 6);
    g.lineStyle(2, 0x5c4033, 1);
    g.strokeRoundedRect(2, 2, size - 4, size - 4, 6);
    g.fillStyle(0x999999, 1);
    g.fillRect(20, 20, 24, 24);
    g.generateTexture('dice_rolling', size, size);
    g.destroy();
  }

  generateLockIcon() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(COLORS.locked, 1);
    // Lock body
    g.fillRoundedRect(4, 10, 16, 12, 2);
    // Lock shackle
    g.lineStyle(3, COLORS.locked, 1);
    g.beginPath();
    g.arc(12, 10, 5, Math.PI, 0, false);
    g.strokePath();
    g.generateTexture('lock_icon', 24, 24);
    g.destroy();
  }

  generateButtonTexture() {
    const w = 200, h = 48;
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(COLORS.highlight, 1);
    g.fillRoundedRect(0, 0, w, h, 4);
    g.lineStyle(2, 0xffffff, 0.3);
    g.strokeRoundedRect(0, 0, w, h, 4);
    g.generateTexture('btn_normal', w, h);
    g.destroy();

    const g2 = this.make.graphics({ x: 0, y: 0, add: false });
    g2.fillStyle(0xc73650, 1);
    g2.fillRoundedRect(0, 0, w, h, 4);
    g2.lineStyle(2, 0xffffff, 0.5);
    g2.strokeRoundedRect(0, 0, w, h, 4);
    g2.generateTexture('btn_hover', w, h);
    g2.destroy();

    const g3 = this.make.graphics({ x: 0, y: 0, add: false });
    g3.fillStyle(COLORS.accent, 1);
    g3.fillRoundedRect(0, 0, w, h, 4);
    g3.lineStyle(2, 0xffffff, 0.2);
    g3.strokeRoundedRect(0, 0, w, h, 4);
    g3.generateTexture('btn_disabled', w, h);
    g3.destroy();
  }

  generateBgTexture() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(COLORS.panel, 1);
    g.fillRoundedRect(0, 0, 8, 8, 0);
    g.generateTexture('panel_bg', 8, 8);
    g.destroy();
  }

  generateSymbolSprites() {
    const s = 64;

    const dot = (g, x, y, r) => g.fillCircle(x, y, r);
    const dotStroke = (g, x, y, r) => g.strokeCircle(x, y, r);

    // threeOfAKind: 3 identical dots in a horizontal row
    let g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xf9c80e, 1);
    [14, 32, 50].forEach(x => dot(g, x, 32, 9));
    g.lineStyle(2, 0xc79b00, 1);
    [14, 32, 50].forEach(x => dotStroke(g, x, 32, 9));
    g.generateTexture('sym_diamond', s, s);
    g.destroy();

    // fourOfAKind: 4 dots in a 2×2 grid
    g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0x53a8e2, 1);
    [[18, 18], [46, 18], [18, 46], [46, 46]].forEach(([x, y]) => dot(g, x, y, 9));
    g.lineStyle(2, 0x3878b2, 1);
    [[18, 18], [46, 18], [18, 46], [46, 46]].forEach(([x, y]) => dotStroke(g, x, y, 9));
    g.generateTexture('sym_square', s, s);
    g.destroy();

    // fullHouse: 2 dots on top row + 3 dots on bottom row
    g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xe94560, 1);
    [[22, 17], [42, 17]].forEach(([x, y]) => dot(g, x, y, 8));
    [[14, 45], [32, 45], [50, 45]].forEach(([x, y]) => dot(g, x, y, 8));
    g.lineStyle(1.5, 0xb92040, 1);
    [[22, 17], [42, 17]].forEach(([x, y]) => dotStroke(g, x, y, 8));
    [[14, 45], [32, 45], [50, 45]].forEach(([x, y]) => dotStroke(g, x, y, 8));
    g.generateTexture('sym_circle', s, s);
    g.destroy();

    // straight: 5 ascending bars (staircase)
    g = this.make.graphics({ x: 0, y: 0, add: false });
    const baseline = 57, bw = 9;
    const barHeights = [12, 21, 30, 39, 48];
    g.fillStyle(0x4ecca3, 1);
    barHeights.forEach((h, i) => g.fillRect(7 + i * 11, baseline - h, bw, h));
    g.lineStyle(1.5, 0x2eaa83, 1);
    barHeights.forEach((h, i) => g.strokeRect(7 + i * 11, baseline - h, bw, h));
    g.generateTexture('sym_triangle', s, s);
    g.destroy();

    // fiveOfAKind: 5 identical dots in die-5 pattern (corners + center)
    g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xffffff, 1);
    [[16, 16], [48, 16], [32, 32], [16, 48], [48, 48]].forEach(([x, y]) => dot(g, x, y, 9));
    g.lineStyle(2, 0xcccccc, 1);
    [[16, 16], [48, 16], [32, 32], [16, 48], [48, 48]].forEach(([x, y]) => dotStroke(g, x, y, 9));
    g.generateTexture('sym_star', s, s);
    g.destroy();
  }
}
