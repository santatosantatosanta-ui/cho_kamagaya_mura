import { CANVAS_W, CANVAS_H } from './constants.js';
import { Input } from './input.js';
import { AudioManager } from './audio.js';
import { initSprites } from './sprites.js';
import { initAnimSprites } from './sprites_anim.js';
import { Game } from './game.js';

const canvas = document.getElementById('gameCanvas');
const ctx    = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const input  = new Input();
const audio  = new AudioManager();
initSprites();               // スプライトシート（既存）の非同期読み込み開始
initAnimSprites();           // ChatGPT生成アニメーション画像の非同期読み込み開始
const game   = new Game(ctx, input, audio);

// モバイルブラウザで最初のタッチ/クリック時に音声を有効化
const enableAudio = () => audio.resume();
window.addEventListener('touchstart', enableAudio, { once: false });
window.addEventListener('mousedown',  enableAudio, { once: false });
window.addEventListener('keydown',    enableAudio, { once: false });

// ── ゲームループ ─────────────────────────────────────────
let last = performance.now();
function loop(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.05) dt = 0.05;    // タブ復帰などの大ジャンプを防ぐ
  game.update(dt);
  game.render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
