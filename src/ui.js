import { CANVAS_W, CANVAS_H, ARMOR, WEAPON, C } from './constants.js';
import { sprites, SP } from './sprites.js';

// ── 共通ユーティリティ ─────────────────────────────────────
function fillText(ctx, text, x, y, size=16, color='#FFFFFF', align='left') {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px 'Courier New', monospace`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}

function shadowText(ctx, text, x, y, size=16, color='#FFFFFF', shadow='#000') {
  ctx.fillStyle = shadow;
  ctx.font = `bold ${size}px 'Courier New', monospace`;
  ctx.textAlign = 'center';
  for (const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2]]) ctx.fillText(text, x+dx, y+dy);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}

// ── ステージ開始イントロ ───────────────────────────────────
export function drawStageIntro(ctx, stageNum, name, timer, loop = 1, pr = '') {
  ctx.fillStyle = 'rgba(0,0,0,0.58)';
  ctx.fillRect(0, CANVAS_H/2 - 78, CANVAS_W, 156);
  const label = loop >= 2 ? `STAGE ${stageNum}  (2周目)` : `STAGE ${stageNum}`;
  shadowText(ctx, label, CANVAS_W/2, CANVAS_H/2 - 26, 38, loop>=2?'#FF6688':'#FFDD00', '#442200');
  shadowText(ctx, name, CANVAS_W/2, CANVAS_H/2 + 18, 24, '#FFFFFF', '#000033');
  // ご当地PR（実在の名所紹介）
  if (pr) {
    ctx.fillStyle = '#BDE0A0'; ctx.font = "13px 'Courier New', monospace"; ctx.textAlign = 'center';
    ctx.fillText('🍐 ' + pr, CANVAS_W/2, CANVAS_H/2 + 52); ctx.textAlign = 'left';
  }
}

// ── ショップ画面 ───────────────────────────────────────────
export function drawShop(ctx, game) {
  const g = ctx.createLinearGradient(0,0,0,CANVAS_H);
  g.addColorStop(0,'#1A1208'); g.addColorStop(1,'#2E1E0C');
  ctx.fillStyle = g; ctx.fillRect(0,0,CANVAS_W,CANVAS_H);

  shadowText(ctx,'鎌ケ谷 朝市・梨直売所', CANVAS_W/2, 80, 34, '#FFD24A','#3A2A00');
  shadowText(ctx,`所持 梨コイン: ${game.coins}`, CANVAS_W/2, 125, 18, '#FFFFFF','#000');

  const items = game.shopItems;
  const startY = 185, rowH = 56;
  items.forEach((it, i) => {
    const y = startY + i*rowH;
    const sel = i === game._shopCursor;
    ctx.fillStyle = sel ? 'rgba(255,210,74,0.25)' : 'rgba(0,0,0,0.35)';
    ctx.fillRect(CANVAS_W/2 - 230, y-24, 460, 46);
    if (sel) { ctx.strokeStyle = '#FFD24A'; ctx.lineWidth = 2; ctx.strokeRect(CANVAS_W/2 - 230, y-24, 460, 46); }
    const affordable = game.coins >= it.cost || it.id === 'leave';
    fillText(ctx, (sel?'▶ ':'   ') + it.name, CANVAS_W/2 - 215, y+6, 18, affordable?'#FFFFFF':'#888888');
    if (it.id !== 'leave')
      fillText(ctx, `${it.cost} コイン`, CANVAS_W/2 + 100, y+6, 16, affordable?'#FFD24A':'#886622');
  });

  if (game._shopMsg) shadowText(ctx, game._shopMsg, CANVAS_W/2, startY + items.length*rowH + 18, 15, '#AAFFAA','#000');
  shadowText(ctx,'◀ ▶ で選択　／　攻・跳（Z/Space）で決定　／　ポーズで退店', CANVAS_W/2, CANVAS_H-24, 12, '#CCCCCC','#000');
}

// ── ゲーム中 HUD ───────────────────────────────────────────
export function drawHUD(ctx, game) {
  const p = game.player;

  // 半透明バー
  ctx.fillStyle = 'rgba(0,0,0,0.60)';
  ctx.fillRect(0, 0, CANVAS_W, 30);

  // ─ 左ブロック ─────────────────────────────────────────
  fillText(ctx, `SCORE ${String(game.score).padStart(7,'0')}`, 10, 21, 13);
  fillText(ctx, `HI ${String(game.hiScore).padStart(7,'0')}`,  185, 21, 13, '#FFDD44');

  // ─ 中央ブロック ────────────────────────────────────────
  const stLabel = game.loop >= 2
    ? `LOOP2  ST.${game.currentStage}/20`
    : `ST.${game.currentStage}/20`;
  fillText(ctx, stLabel, CANVAS_W / 2, 21, 13, game.loop >= 2 ? '#FF6688' : '#FFFFFF', 'center');

  // ─ 右ブロック ──────────────────────────────────────────
  // 残機（アイコン）
  const livesX = 700;
  fillText(ctx, '残:', livesX, 21, 12, '#CCCCCC');
  for (let i = 0; i < Math.max(0, Math.min(p.lives, 7)); i++) {
    if (sprites?.ready) {
      sprites.draw(ctx, SP.ARMOR_UI, livesX + 26 + i * 22, 4, 18, 22, false);
    } else {
      ctx.fillStyle = ['#FFB6C1','#7788AA','#FFD700'][p.armorLevel] || '#888';
      ctx.fillRect(livesX + 28 + i * 20, 6, 12, 17);
    }
  }

  // 鎧状態
  const armorLabel = ['下着', '鎧', '金鎧'][p.armorLevel];
  const armorColor = [C.ARMOR_UNDER, C.ARMOR_NORM, C.ARMOR_GOLD][p.armorLevel];
  fillText(ctx, armorLabel, 870, 21, 13, armorColor);

  // 梨コイン
  fillText(ctx, `🪙${game.coins}`, 912, 21, 13, '#FFD24A');

  // ミュート
  if (game.audio?.muted) {
    fillText(ctx, '🔇', 954, 21, 12, '#888888');
  }
}

// ── タイトル画面（title_bg.png + overlay） ────────────────
let _titleBg = null;
function getTitleBg() {
  if (!_titleBg) {
    _titleBg = new Image();
    _titleBg.src = 'assets/images/title_bg.png';
  }
  return _titleBg;
}

export function drawTitle(ctx, t) {
  const bg = getTitleBg();
  if (bg.complete && bg.naturalWidth > 0) {
    ctx.drawImage(bg, 0, 0, CANVAS_W, CANVAS_H);
  } else {
    // 画像未読み込み時はCanvas描画
    const g = ctx.createLinearGradient(0,0,0,CANVAS_H);
    g.addColorStop(0,'#060C14'); g.addColorStop(1,'#102040');
    ctx.fillStyle = g; ctx.fillRect(0,0,CANVAS_W,CANVAS_H);
  }

  // タイトルロゴ（縁取り文字）
  shadowText(ctx,'超・鎌ケ谷村', CANVAS_W/2, 150, 60, '#FFDD00','#442200');
  shadowText(ctx,'CHO KAMAGAYA-MURA', CANVAS_W/2, 192, 17, '#FFAA22','#331100');

  // 鎌ケ谷市PRタグライン
  shadowText(ctx,'千葉県鎌ケ谷市 ご当地アクション', CANVAS_W/2, 224, 15, '#BDE0A0','#103018');
  shadowText(ctx,'〜 梨と歴史のまちを、梨の勇者が救う 〜', CANVAS_W/2, 250, 13, '#CCCCFF','#110033');

  // 点滅「スタート」
  if (Math.floor(t*2)%2===0) {
    shadowText(ctx,'Zキー / スペース でスタート', CANVAS_W/2, 318, 16, '#FFFFFF','#000033');
  }

  // 操作説明
  ctx.fillStyle='rgba(0,0,0,0.5)'; ctx.fillRect(255,348,450,108);
  fillText(ctx,'【操作方法】', 285, 372, 13,'#AADDFF');
  fillText(ctx,'移動: ←→ / A D       しゃがみ: ↓ / S', 280, 392, 12,'#CCCCCC');
  fillText(ctx,'ジャンプ: スペース / ↑  (2回で二段ジャンプ)', 280, 410, 12,'#CCCCCC');
  fillText(ctx,'攻撃: Z / J / X       ポーズ: P / Esc', 280, 428, 12,'#CCCCCC');
  fillText(ctx,'スマホは画面下のボタンで操作', 280, 446, 12,'#AADDAA');

  // 右下クレジット
  fillText(ctx,'© 超・鎌ケ谷村 Project', CANVAS_W-10, CANVAS_H-8, 11,'#666688','right');
}

// ── ポーズ画面 ─────────────────────────────────────────────
export function drawPause(ctx) {
  ctx.fillStyle='rgba(0,0,0,0.6)'; ctx.fillRect(0,0,CANVAS_W,CANVAS_H);
  shadowText(ctx,'PAUSE', CANVAS_W/2, CANVAS_H/2-30, 48,'#FFFFFF','#000000');
  shadowText(ctx,'P / Esc で再開', CANVAS_W/2, CANVAS_H/2+30, 18,'#DDDDDD','#000000');
}

// ── 死亡 / ミス画面 ────────────────────────────────────────
export function drawDying(ctx, timer, lives) {
  if (Math.floor(timer*8)%2===0) {
    ctx.fillStyle='rgba(200,0,0,0.25)'; ctx.fillRect(0,0,CANVAS_W,CANVAS_H);
  }
  if (timer < 1.5) {
    const msg = lives >= 0 ? 'MISS!' : 'GAME OVER';
    shadowText(ctx, msg, CANVAS_W/2, CANVAS_H/2, 48,'#FF4444','#000000');
  }
}

// ── ステージクリア ─────────────────────────────────────────
export function drawStageClear(ctx, timer) {
  if (timer > 2) return;
  ctx.fillStyle='rgba(0,0,0,0.5)'; ctx.fillRect(0,0,CANVAS_W,CANVAS_H);
  shadowText(ctx,'STAGE CLEAR!', CANVAS_W/2, CANVAS_H/2-30, 48,'#FFDD00','#442200');
  if (timer < 1.5) {
    shadowText(ctx,'次のステージへ…', CANVAS_W/2, CANVAS_H/2+30, 18,'#FFFFFF','#000000');
  }
}

// ── ゲームオーバー ─────────────────────────────────────────
export function drawGameOver(ctx, score, hiScore, t) {
  const g = ctx.createLinearGradient(0,0,0,CANVAS_H);
  g.addColorStop(0,'#0A0000'); g.addColorStop(1,'#220000');
  ctx.fillStyle=g; ctx.fillRect(0,0,CANVAS_W,CANVAS_H);

  shadowText(ctx,'GAME OVER', CANVAS_W/2, 200, 64,'#FF2222','#440000');
  shadowText(ctx,`SCORE  ${String(score).padStart(7,'0')}`,  CANVAS_W/2, 300, 22,'#FFFFFF','#000000');
  shadowText(ctx,`HI     ${String(hiScore).padStart(7,'0')}`,CANVAS_W/2, 330, 22,'#FFDD44','#000000');
  if (Math.floor(t*2)%2===0) {
    shadowText(ctx,'Zキー / スペース でタイトルへ', CANVAS_W/2, 400, 16,'#CCCCCC','#000000');
  }
}

// ── エンディング ───────────────────────────────────────────
export function drawEnding(ctx, score, t, trueEnding = false) {
  const g = ctx.createLinearGradient(0,0,0,CANVAS_H);
  if (trueEnding) { g.addColorStop(0,'#1A0010'); g.addColorStop(1,'#3A0820'); }
  else            { g.addColorStop(0,'#000820'); g.addColorStop(1,'#102050'); }
  ctx.fillStyle=g; ctx.fillRect(0,0,CANVAS_W,CANVAS_H);

  if (trueEnding) {
    shadowText(ctx,'TRUE ENDING', CANVAS_W/2, 120, 40,'#FF99CC','#440022');
    shadowText(ctx,'真の魔王を打ち倒した！', CANVAS_W/2, 180, 22,'#FFFFFF','#000');
    shadowText(ctx,'鎌ケ谷に永遠の平和が訪れた。', CANVAS_W/2, 215, 18,'#FFD0E0','#000');
  } else {
    shadowText(ctx,'CONGRATULATIONS!', CANVAS_W/2, 120, 36,'#FFDD00','#442200');
    shadowText(ctx,'梨姫を救い出した！', CANVAS_W/2, 178, 22,'#FFFFFF','#000033');
    shadowText(ctx,'…だが魔王の気配はまだ消えていない。', CANVAS_W/2, 213, 16,'#CCDDFF','#000033');
  }

  shadowText(ctx,`FINAL SCORE  ${String(score).padStart(7,'0')}`, CANVAS_W/2, 275, 22,'#FFFF88','#000000');

  const lines = trueEnding ? [
    '── STAFF ──','企画・実装: あなた','舞台: 千葉県鎌ケ谷市',
    '敬意: カプコン「超魔界村」','音楽: Web Audio API (合成)',
    '── 鎌ケ谷市は こんなまち ──',
    '江戸から続く梨の名産地 約150軒の梨農家',
    '野馬の史跡・捕込・鎌ケ谷大仏・百庚申',
    '鉄道4線が交わる新鎌ケ谷 都心から25km',
    'ぜひ、千葉県鎌ケ谷市へ遊びに来てください！',
    '～ THANK YOU FOR PLAYING ～',
  ] : [
    '── STAFF ──','企画・実装: あなた','舞台: 千葉県鎌ケ谷市',
    '敬意: カプコン「超魔界村」','音楽: Web Audio API (合成)',
    '── 鎌ケ谷市の見どころ ──',
    '木下街道 / 鎌ケ谷大仏 / 百庚申',
    '貝柄山公園 / 野馬土手 / 捕込(国史跡)',
    '新鎌ケ谷駅・東経140度線 / 梨の直売所',
    'ぜひ、千葉県鎌ケ谷市へ！',
    '～ 一周クリア！ ～',
  ];
  const scrollY = CANVAS_H - t * 38;
  lines.forEach((line, i) => {
    const y = scrollY + i * 34;
    if (y < 312 || y > CANVAS_H) return;
    const accent = line.startsWith('──') || line.includes('鎌ケ谷市へ');
    shadowText(ctx, line, CANVAS_W/2, y, 15, accent?'#FFDD44':'#CCDDFF','#000033');
  });

  if (Math.floor(t*2)%2===0 && t > 5) {
    const msg = trueEnding ? 'Zキー / スペース でタイトルへ'
                           : 'Zキー / スペース で2周目（高難度）へ！';
    shadowText(ctx, msg, CANVAS_W/2, CANVAS_H-26, 15, trueEnding?'#AAAAAA':'#FFCC66','#000000');
  }
}
