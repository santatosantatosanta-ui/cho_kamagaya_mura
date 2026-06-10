/**
 * sprites.js
 * assets/images/sprites.png を読み込み、各スプライトを描画する。
 * 画像の読み込みに失敗した場合は Canvas コード描画へ自動 fallback。
 */

const S = 32; // 1スプライトのサイズ（px）

/** スプライトシート上の座標マップ */
export const SP = {
  // ── プレイヤー ──────────────────────────────────────────
  PLAYER_NORMAL:    {c:0,r:0},
  PLAYER_GOLD:      {c:1,r:0},
  PLAYER_UNDER:     {c:2,r:0},

  // ── 雑魚敵 ─────────────────────────────────────────────
  ZOMBIE_STAND:     {c:3,r:0},
  ZOMBIE_WALK:      {c:4,r:0},
  CROW_FLY1:        {c:5,r:0},
  CROW_FLY2:        {c:6,r:0},
  RUSHER_WAIT:      {c:7,r:0},
  RUSHER_CHARGE:    {c:0,r:1},

  // ── ボス ───────────────────────────────────────────────
  BOSS_CROW:        {c:1,r:1},
  BOSS_GOLEM:       {c:2,r:1},
  BOSS_DEMON:       {c:3,r:1},
  BOSS_CHARGER:     {c:2,r:3},
  BOSS_TURRET:      {c:3,r:3},
  BOSS_SUMMONER:    {c:4,r:3},
  BOSS_PHANTOM:     {c:5,r:3},
  BOSS_GIANT:       {c:6,r:3},

  // ── 宝箱・アイテム ──────────────────────────────────────
  CHEST_CLOSED:     {c:4,r:1},
  CHEST_OPEN:       {c:5,r:1},
  TRAP_ITEM:        {c:6,r:1},
  ARMOR_UI:         {c:7,r:1},

  PEAR_ITEM:        {c:0,r:2},
  UMBRELLA_ITEM:    {c:1,r:2},
  GOLD_ARMOR_ITEM:  {c:2,r:2},
  UP1_ITEM:         {c:3,r:2},

  // ── タイル ─────────────────────────────────────────────
  GROUND_TILE:      {c:4,r:2},
  PLATFORM_TILE:    {c:5,r:2},

  // ── 弾・エフェクト ──────────────────────────────────────
  PEAR_PROJ:        {c:6,r:2},
  FEATHER:          {c:7,r:2},
  BOSS_SHOT:        {c:0,r:3},

  // ── UI ─────────────────────────────────────────────────
  LIFE_ICON:        {c:1,r:3},
};

export class SpriteSheet {
  constructor() {
    this.img   = null;
    this.ready = false;

    const img = new Image();
    img.onload  = () => { this.img = img; this.ready = true; };
    img.onerror = () => console.warn('[Sprites] 読み込み失敗 → Canvas描画にフォールバックします');
    img.src = 'assets/images/sprites.png';
  }

  /**
   * スプライトを描画する。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{c:number,r:number}} sp  - SP 定数
   * @param {number} dx, dy           - 描画先の左上座標（スクリーン）
   * @param {number} [dw=S] [dh=S]   - 描画サイズ（拡大縮小可）
   * @param {boolean} [flipX=false]  - 左右反転（左向き時）
   * @returns {boolean} 描画できたか（false なら Canvas fallback を使う）
   */
  draw(ctx, sp, dx, dy, dw = S, dh = S, flipX = false) {
    if (!this.ready) return false;
    const sx = sp.c * S, sy = sp.r * S;
    if (flipX) {
      ctx.save();
      ctx.translate(dx + dw, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(this.img, sx, sy, S, S, 0, dy, dw, dh);
      ctx.restore();
    } else {
      ctx.drawImage(this.img, sx, sy, S, S, dx, dy, dw, dh);
    }
    return true;
  }

  /** 無敵点滅中は偶数フレームでスキップ */
  drawWithBlink(ctx, sp, dx, dy, dw, dh, flipX, blinkTimer) {
    if (blinkTimer > 0 && Math.floor(blinkTimer * 10) % 2 === 0) return true;
    return this.draw(ctx, sp, dx, dy, dw, dh, flipX);
  }
}

// ── グローバルシングルトン ────────────────────────────────
/** @type {SpriteSheet|null} */
export let sprites = null;

export function initSprites() {
  sprites = new SpriteSheet();
  return sprites;
}
