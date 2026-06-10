import { TILE, TILE_SIZE, WEAPON, C } from './constants.js';
import { sprites, SP } from './sprites.js';

// ── 共通プロジェクタイル基底 ──────────────────────────────
class Projectile {
  constructor(x, y, vx, vy, damage) {
    this.x = x; this.y = y;
    this.vx = vx; this.vy = vy;
    this.damage = damage;
    this.alive = true;
    this._age = 0;
  }
  getHitbox() { return {x:this.x-6, y:this.y-6, w:12, h:12}; }
  isAlive()   { return this.alive; }
  onHit()     { this.alive = false; }
}

// ── 梨投げ ────────────────────────────────────────────────
export class PearProjectile extends Projectile {
  constructor(x, y, facing) {
    super(x, y, facing * 440, 0, 1);
    this.type = WEAPON.PEAR;
  }

  update(dt, stage) {
    this._age += dt;
    if (this._age > 1.8) { this.alive = false; return; }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // タイル衝突
    if (stage.getTileAt(this.x, this.y) === TILE.SOLID) this.alive = false;
  }

  render(ctx, camX) {
    const sx = Math.round(this.x - camX);
    const sy = Math.round(this.y);
    if (sprites?.ready) {
      sprites.draw(ctx, SP.PEAR_PROJ, sx-12, sy-12, 24, 24, this.vx < 0);
      return;
    }
    // Canvas fallback
    ctx.fillStyle = C.PEAR_CLR;
    ctx.beginPath(); ctx.ellipse(sx, sy, 7, 8, 0, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#88BB44';
    ctx.beginPath(); ctx.ellipse(sx+2, sy-9, 4, 3, -0.5, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillRect(sx - 2, sy - 5, 3, 2);
  }
}

// ── 傘ブーメラン ──────────────────────────────────────────
export class UmbrellaProjectile extends Projectile {
  constructor(x, y, facing) {
    super(x, y, facing * 300, 0, 1);
    this.type    = WEAPON.UMBRELLA;
    this.facing  = facing;
    this.phase   = 'out';  // out → return
    this._spin   = 0;
    this._maxDist= 260;
    this._startX = x;
  }

  getHitbox() { return {x:this.x-8, y:this.y-8, w:16, h:16}; }
  onHit()     { /* 貫通するので alive を保持 */ }

  update(dt, stage) {
    this._age  += dt;
    this._spin += dt * 8;
    if (this._age > 3.5) { this.alive = false; return; }

    if (this.phase === 'out') {
      this.x += this.vx * dt;
      if (Math.abs(this.x - this._startX) >= this._maxDist) {
        this.phase = 'return';
        this.vx   = -this.vx;
      }
    } else {
      this.x += this.vx * dt;
      // プレイヤー付近に戻ったら消滅（外部管理でもよい）
      if (Math.abs(this.x - this._startX) < 20) this.alive = false;
    }

    // 上下にゆらゆら
    this.y += Math.sin(this._spin * 0.6) * 60 * dt;

    // タイル衝突（壁）
    if (stage.getTileAt(this.x, this.y) === TILE.SOLID) {
      this.phase = 'return';
      this.vx   = -this.vx;
    }
  }

  render(ctx, camX) {
    const sx = Math.round(this.x - camX);
    const sy = Math.round(this.y);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(this._spin);
    // 傘のカサ
    ctx.fillStyle = C.UMBRELLA_C;
    ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#FF99BB';
    ctx.beginPath(); ctx.arc(-4, 0, 4, Math.PI, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(4,  0, 4, Math.PI, Math.PI*2); ctx.fill();
    // 柄
    ctx.strokeStyle = '#994466';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 10); ctx.stroke();
    ctx.restore();
  }
}

// ── ボスの弾（落下する羽根） ──────────────────────────────
export class BossFeather extends Projectile {
  constructor(x, y) {
    super(x, y, (Math.random()-0.5)*120, 60, 1);
    this.type = 'feather';
  }
  getHitbox() { return {x:this.x-5, y:this.y-10, w:10, h:20}; }
  update(dt, stage) {
    this._age += dt;
    if (this._age > 4) { this.alive = false; return; }
    this.vy += 400 * dt;
    if (this.vy > 350) this.vy = 350;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (stage.getTileAt(this.x, this.y) === TILE.SOLID) this.alive = false;
  }
  render(ctx, camX) {
    const sx = Math.round(this.x - camX);
    const sy = Math.round(this.y);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(this._age * 3);
    ctx.fillStyle = '#334466';
    ctx.beginPath();
    ctx.ellipse(0, 0, 4, 12, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.strokeStyle = '#6688AA';
    ctx.lineWidth = 1;
    for (let i=-2;i<=2;i++){
      ctx.beginPath(); ctx.moveTo(0, i*4); ctx.lineTo(i*3, i*4+2); ctx.stroke();
    }
    ctx.restore();
  }
}

// ── 汎用ボス弾（火球・任意方向） ──────────────────────────
export class BossShot extends Projectile {
  constructor(x, y, vx, vy) {
    super(x, y, vx, vy, 1);
    this.type = 'bossshot';
  }
  getHitbox() { return {x:this.x-7, y:this.y-7, w:14, h:14}; }
  update(dt, stage) {
    this._age += dt;
    if (this._age > 4) { this.alive = false; return; }
    this.x += this.vx*dt; this.y += this.vy*dt;
    if (stage.getTileAt(this.x, this.y) === TILE.SOLID) this.alive = false;
  }
  render(ctx, camX) {
    const sx = Math.round(this.x - camX), sy = Math.round(this.y);
    if (sprites?.ready) {
      sprites.draw(ctx, SP.BOSS_SHOT, sx-10, sy-10, 20, 20, false);
      return;
    }
    ctx.fillStyle = '#FF5522';
    ctx.beginPath(); ctx.arc(sx, sy, 7, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#FFDD33';
    ctx.beginPath(); ctx.arc(sx, sy, 3.5, 0, Math.PI*2); ctx.fill();
  }
}

// ── ファクトリ ────────────────────────────────────────────
export function createProjectile(player) {
  const ox = player.x + player.facing * 12;
  const oy = player.y - player.height * 0.6;
  switch (player.currentWeapon) {
    case WEAPON.PEAR:     return new PearProjectile(ox, oy, player.facing);
    case WEAPON.UMBRELLA: return new UmbrellaProjectile(ox, oy, player.facing);
    default:              return new PearProjectile(ox, oy, player.facing);
  }
}
