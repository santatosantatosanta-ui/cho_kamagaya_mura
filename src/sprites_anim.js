/**
 * sprites_anim.js
 * ChatGPT でまとめて生成した「2枚の統合スプライトシート」を読み込み、
 * 多フレームアニメーションを提供する。
 *
 * 画像が存在しない場合は draw() が false を返し、呼び出し側で
 * sprites.js（既存）→ Canvas 描画へ自動フォールバックされる。
 *
 * ─── 必要な画像は2枚だけ ───────────────────────────────────
 *  assets/images/character_sheet.png   512×384  (64×64セル, 8列×6行)
 *      行0: プレイヤー 通常鎧   [idle,idle,walk,walk,walk,walk,jump,attack]
 *      行1: プレイヤー 黄金鎧   [同上]
 *      行2: プレイヤー 下着     [idle,idle,walk,walk,walk,walk,jump,hurt]
 *      行3: ゾンビ              [stand,stand,walk,walk,walk,walk,lunge,hurt]
 *      行4: カラス              [fly,fly,fly,fly,dive,dive,hurt,screech]
 *      行5: ラッシャー          [idle,idle,charge,charge,charge,charge,hurt,skid]
 *
 *  assets/images/boss_sheet.png        512×512  (64×64セル, 8列×8行)
 *      行0: ボスA 突進型   [idle,idle,atk,atk,atk,special,hurt,death]
 *      行1: ボスB 砲台型   [同じ並び]
 *      行2: ボスC 飛行型
 *      行3: ボスD スラム型
 *      行4: ボスE 召喚型
 *      行5: ボスF 分身型
 *      行6: ボスG 巨大型
 *      行7: ボスH 最終型（魔王）
 */

// ── シート定義（2枚のみ） ─────────────────────────────────
const SHEET_DEF = {
  char: { file:'character_sheet.png', cellW:64, cellH:64, cols:8, rows:6 },
  boss: { file:'boss_sheet.png',      cellW:64, cellH:64, cols:8, rows:8 },
};

// ── アニメーション定義（A.*） ──────────────────────────────
// { sheet, row, frames:[...col], fps }
export const A = {
  // ── プレイヤー 通常鎧（行0） ──
  P_IDLE:    { sheet:'char', row:0, frames:[0,1],     fps:2 },
  P_WALK:    { sheet:'char', row:0, frames:[2,3,4,5], fps:8 },
  P_JUMP:    { sheet:'char', row:0, frames:[6],        fps:1 },
  P_ATTACK:  { sheet:'char', row:0, frames:[7],        fps:1 },
  // ── プレイヤー 黄金鎧（行1） ──
  P_IDLE_G:  { sheet:'char', row:1, frames:[0,1],     fps:2 },
  P_WALK_G:  { sheet:'char', row:1, frames:[2,3,4,5], fps:8 },
  P_JUMP_G:  { sheet:'char', row:1, frames:[6],        fps:1 },
  P_ATTACK_G:{ sheet:'char', row:1, frames:[7],        fps:1 },
  // ── プレイヤー 下着（行2） ──
  P_IDLE_U:  { sheet:'char', row:2, frames:[0,1],     fps:2 },
  P_WALK_U:  { sheet:'char', row:2, frames:[2,3,4,5], fps:8 },
  P_JUMP_U:  { sheet:'char', row:2, frames:[6],        fps:1 },
  P_HURT_U:  { sheet:'char', row:2, frames:[7],        fps:1 },
  // ── ゾンビ（行3） ──
  Z_STAND:   { sheet:'char', row:3, frames:[0,1],     fps:2 },
  Z_WALK:    { sheet:'char', row:3, frames:[2,3,4,5], fps:7 },
  Z_LUNGE:   { sheet:'char', row:3, frames:[6],        fps:1 },
  Z_HURT:    { sheet:'char', row:3, frames:[7],        fps:1 },
  // ── カラス（行4） ──
  C_FLY:     { sheet:'char', row:4, frames:[0,1,2,3], fps:10 },
  C_DIVE:    { sheet:'char', row:4, frames:[4,5],      fps:8 },
  C_HURT:    { sheet:'char', row:4, frames:[6],        fps:1 },
  C_SCREECH: { sheet:'char', row:4, frames:[7],        fps:1 },
  // ── ラッシャー（行5） ──
  R_IDLE:    { sheet:'char', row:5, frames:[0,1],     fps:3 },
  R_CHARGE:  { sheet:'char', row:5, frames:[2,3,4,5], fps:12 },
  R_HURT:    { sheet:'char', row:5, frames:[6],        fps:1 },
  R_SKID:    { sheet:'char', row:5, frames:[7],        fps:1 },
};

// ── ボス（boss_sheet 行0〜7, アーキタイプ A〜H） ─────────────
const BOSS_ROW = { A:0, B:1, C:2, D:3, E:4, F:5, G:6, H:7 };
for (const [arch, row] of Object.entries(BOSS_ROW)) {
  const p = 'B' + arch;  // BA, BB, ... BH
  A[`${p}_IDLE`] = { sheet:'boss', row, frames:[0,1],   fps:2 };
  A[`${p}_ATCK`] = { sheet:'boss', row, frames:[2,3,4], fps:8 };
  A[`${p}_SPEC`] = { sheet:'boss', row, frames:[5],      fps:1 };
  A[`${p}_HURT`] = { sheet:'boss', row, frames:[6],      fps:1 };
  A[`${p}_DEAD`] = { sheet:'boss', row, frames:[7],      fps:1 };
}

// ── AnimSprite クラス ─────────────────────────────────────
export class AnimSprite {
  constructor() {
    this._sheets = {};
    this._load();
  }
  _load() {
    for (const [key, def] of Object.entries(SHEET_DEF)) {
      const entry = { img:null, ready:false, def };
      this._sheets[key] = entry;
      const img = new Image();
      img.onload  = () => { entry.img = img; entry.ready = true; };
      img.onerror = () => {};   // 無ければ静かにフォールバック
      img.src = `assets/images/${def.file}`;
    }
  }

  /** シートが読み込み済みか（'char' | 'boss'） */
  isReady(key) { return this._sheets[key]?.ready ?? false; }

  /**
   * アニメーション描画。
   * flipX=true のとき「負の幅 drawImage」で反転（ctx.save/restoreを使わない）。
   * → 座標変換の汚染がなくなりダブり描画バグを解消。
   * @returns {boolean} true=描画成功 / false=未準備（フォールバックへ）
   */
  draw(ctx, animDef, dx, dy, dw, dh, flipX, age) {
    const sheet = this._sheets[animDef.sheet];
    if (!sheet?.ready) return false;
    const def = sheet.def;
    const fi  = Math.floor((age ?? 0) * animDef.fps) % animDef.frames.length;
    const col = animDef.frames[fi];
    const sx  = col * def.cellW;
    const sy  = animDef.row * def.cellH;
    if (flipX) {
      // 負の幅で描画 → 水平反転。ctx の変換状態に影響しない
      ctx.drawImage(sheet.img, sx, sy, def.cellW, def.cellH,
                    dx + dw, dy, -dw, dh);
    } else {
      ctx.drawImage(sheet.img, sx, sy, def.cellW, def.cellH,
                    dx, dy, dw, dh);
    }
    return true;
  }
}

// ── グローバルシングルトン ────────────────────────────────
export let animSprites = null;
export function initAnimSprites() {
  animSprites = new AnimSprite();
  return animSprites;
}
