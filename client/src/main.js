import Phaser from 'phaser';
import BootScene from './scenes/BootScene.js';
import MenuScene from './scenes/MenuScene.js';
import LobbyScene from './scenes/LobbyScene.js';
import GameScene from './scenes/GameScene.js';
import { COLORS } from './config.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  backgroundColor: COLORS.bg,
  pixelArt: true,
  roundPixels: true,
  dom: {
    createContainer: true,
  },
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 960,
    height: 640,
  },
  scene: [BootScene, MenuScene, LobbyScene, GameScene],
};

new Phaser.Game(config);
