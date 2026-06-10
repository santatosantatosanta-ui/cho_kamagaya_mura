import { TILE_SIZE, GRAVITY, MAX_FALL_SPEED, TILE, C, SCORE } from './constants.js';
import { sprites, SP } from './sprites.js';
import { animSprites, A } from './sprites_anim.js';

// ── 当たり判定ユーティリティ ──────────────────────────────
export function rectsOverlap(a, b) {
  return a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;
}

// ============================================================
// 雑魚敵基底クラス
// ============================================================
class Enemy {
  constructor(x, y, hp) {
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.hp  = hp;
    this.maxHp = hp;
    this.alive = true;
    this.onGround = false;
    this._age = 0;
    this.scoreValue = 100;
    this._hitFlash = 0;
  }
  getHitbox() { return {x:this.x-12, y:this.y-32, w:24, h:32}; }
  isAlive()   { return this.alive; }
  hit(dmg)    { this.hp -= dmg; this._hitFlash = 0.12; if (this.hp<=0) this.alive=false; }

  _applyGravity(dt, stage) {
    if (!this.onGround) {
      this.vy += GRAVITY * dt;
      if (this.vy > MAX_FALL_SPEED) this.vy = MAX_FALL_SPEED;
    }
    const prevY = this.y;
    this.y += this.vy * dt;
    this.onGround = false;
    // 足元チェック
    for (const cx of [this.x-10, this.x, this.x+10]) {
      const tile = stage.getTileAt(cx, this.y+1);
      const ty   = Math.floor((this.y+1)/TILE_SIZE)*TILE_SIZE;
      if (tile===TILE.SOLID || (tile===TILE.PLATFORM && prevY<=ty)) {
        this.y = ty; this.vy = 0; this.onGround = true; break;
      }
    }
    if (this.y > (stage.rows+2)*TILE_SIZE) this.alive = false;
  }

  _flashColor(ctx, base) {
    ctx.fillStyle = this._hitFlash > 0 ? '#FFFFFF' : base;
    if (this._hitFlash > 0) this._hitFlash -= 0.016;
  }
}

// ============================================================
// ゾンビ（地上を歩く）
// ============================================================
export class Zombie extends Enemy {
  constructor(x, y) {
    super(x, y, 2);
    this.scoreValue = SCORE.ZOMBIE;
    this.speed = 55 + Math.random()*20;
    this.facing = -1;
  }
  getHitbox() { return {x:this.x-10, y:this.y-38, w:20, h:38}; }

  update(dt, stage, playerX) {
    if (!this.alive) return;
    this._age += dt;
    this.facing = playerX < this.x ? -1 : 1;
    this.vx = this.facing * this.speed;

    this.x += this.vx * dt;
    // 壁反発
    for (const cy of [this.y-20, this.y-4]) {
      if (stage.getTileAt(this.x + this.facing*12, cy) === TILE.SOLID) {
        this.vx = 0; break;
      }
    }
    this._applyGravity(dt, stage);
    // ステージ端
    this.x = Math.max(12, Math.min(stage.width-12, this.x));
  }

  render(ctx, camX) {
    if (!this.alive) return;
    const sx = Math.round(this.x - camX);
    const sy = Math.round(this.y);
    const flip = this.facing < 0;
    // ChatGPTアニメーション（優先）
    if (animSprites) {
      const isMoving = Math.abs(this.x - (this._prevX??this.x)) > 0.5;
      this._prevX = this.x;
      const ad = isMoving ? A.Z_WALK : A.Z_STAND;
      // 右向きスプライト: facing<0(左移動)のとき反転
      if (animSprites.draw(ctx, ad, sx-16, sy-32, 32, 32, flip, this._age)) return;
    }
    // 既存スプライト（旧sprites.pngは左向き生成だったため!flipを維持）
    if (sprites?.ready) {
      const sp = Math.floor(this._age * 5) % 2 === 0 ? SP.ZOMBIE_STAND : SP.ZOMBIE_WALK;
      sprites.draw(ctx, sp, sx - 16, sy - 32, 32, 32, !flip);
      return;
    }
    // ── Canvas フォールバック ──────────────────────────────
    const f  = this.facing;
    const sw = Math.sin(this._age * 5) * 3;

    this._flashColor(ctx, C.ZOMBIE);
    // 胴
    ctx.fillRect(sx-9, sy-32, 18, 18);
    // 腕（前方に伸ばす）
    ctx.fillRect(f===1?sx+8:sx-18, sy-28+sw, 10, 6);
    ctx.fillRect(f===1?sx+8:sx-18, sy-20-sw, 10, 6);
    // 脚
    ctx.fillStyle = this._hitFlash > 0 ? '#FFFFFF' : '#2A4A20';
    ctx.fillRect(sx-8, sy-14, 6, 14);
    ctx.fillRect(sx+2,  sy-14, 6, 14);
    // 頭
    this._flashColor(ctx, '#5A8A50');
    ctx.fillRect(sx-8, sy-48, 16, 16);
    // 目（赤）
    ctx.fillStyle = '#CC1111';
    ctx.fillRect(sx-4, sy-43, 4, 3);
    ctx.fillRect(sx+1, sy-43, 4, 3);
  }
}

// ============================================================
// カラス（空中を飛ぶ）
// ============================================================
export class Crow extends Enemy {
  constructor(x, y) {
    super(x, y, 1);
    this.scoreValue = SCORE.CROW;
    this.baseY  = y;
    this.speed  = 70 + Math.random()*30;
    this.facing = -1;
    this._diveTimer = 2 + Math.random()*2;
    this._diving = false;
  }
  getHitbox() { return {x:this.x-14, y:this.y-12, w:28, h:16}; }

  update(dt, stage, playerX, playerY) {
    if (!this.alive) return;
    this._age += dt;
    this.facing = playerX < this.x ? -1 : 1;

    this._diveTimer -= dt;
    if (this._diveTimer <= 0 && !this._diving) {
      this._diving = true;
      this.vy = 250;
    }
    if (this._diving) {
      this.vy -= 300*dt;
      if (this.vy < 0) { this._diving=false; this._diveTimer=2+Math.random()*2; this.vy=0; }
    }

    this.x += this.facing * this.speed * dt;
    this.y  = this.baseY + Math.sin(this._age*1.5)*30 + (this._diving ? this.vy*dt*2 : 0);

    // ステージ端で反転
    if (this.x < 32 || this.x > stage.width-32) this.facing *= -1;
  }

  render(ctx, camX) {
    if (!this.alive) return;
    const sx = Math.round(this.x - camX);
    const sy = Math.round(this.y);
    const flip = this.facing < 0;
    // ChatGPTアニメーション（優先）
    if (animSprites) {
      const ad = this._diving ? A.C_DIVE : A.C_FLY;
      if (animSprites.draw(ctx, ad, sx-16, sy-16, 32, 32, flip, this._age)) return;
    }
    // 既存スプライト
    if (sprites?.ready) {
      const sp   = Math.floor(this._age * 6) % 2 === 0 ? SP.CROW_FLY1 : SP.CROW_FLY2;
      sprites.draw(ctx, sp, sx - 16, sy - 16, 32, 32, flip);
      return;
    }
    // ── Canvas フォールバック ──────────────────────────────
    const f  = this.facing;
    const wf = Math.sin(this._age * 8) * 5;

    this._flashColor(ctx, C.CROW_CLR);
    // 左翼
    ctx.fillRect(sx-30, sy-14+wf, 20, 8);
    // 右翼
    ctx.fillRect(sx+10,  sy-14-wf, 20, 8);
    // 胴
    ctx.beginPath();
    ctx.ellipse(sx, sy-8, 13, 10, 0, 0, Math.PI*2);
    ctx.fill();
    // くちばし
    ctx.fillStyle = this._hitFlash>0 ? '#FFFFFF' : '#FFAA00';
    ctx.fillRect(f===1 ? sx+12:sx-17, sy-11, 5, 4);
    // 目
    ctx.fillStyle = '#FF2200';
    ctx.fillRect(f===1 ? sx+4:sx-9, sy-13, 4, 4);
  }
}

// ============================================================
// 突進悪魔（Rusher）
// ============================================================
export class Rusher extends Enemy {
  constructor(x, y) {
    super(x, y, 2);
    this.scoreValue = SCORE.RUSHER;
    this.facing  = -1;
    this._mode   = 'wait'; // wait → charge → recover
    this._modeT  = 1.5 + Math.random();
    this._chargeSpeed = 380;
  }
  getHitbox() { return {x:this.x-12, y:this.y-30, w:24, h:30}; }

  update(dt, stage, playerX) {
    if (!this.alive) return;
    this._age  += dt;
    this._modeT -= dt;

    if (this._mode === 'wait') {
      this.vx = 0;
      this.facing = playerX < this.x ? -1 : 1;
      if (this._modeT <= 0) { this._mode='charge'; this._modeT=0.7; }
    } else if (this._mode === 'charge') {
      this.vx = this.facing * this._chargeSpeed;
      if (this._modeT <= 0) { this._mode='recover'; this._modeT=1.2; this.vx=0; }
      // 壁チェック
      if (stage.getTileAt(this.x+this.facing*14, this.y-15) === TILE.SOLID) {
        this.vx=0; this._mode='recover'; this._modeT=1.0;
      }
    } else {
      this.vx = 0;
      if (this._modeT <= 0) { this._mode='wait'; this._modeT=1.5+Math.random(); }
    }

    this.x += this.vx * dt;
    this._applyGravity(dt, stage);
    this.x = Math.max(12, Math.min(stage.width-12, this.x));
  }

  render(ctx, camX) {
    if (!this.alive) return;
    const sx = Math.round(this.x - camX);
    const sy = Math.round(this.y);
    const charging = this._mode === 'charge';
    const flip = this.facing < 0;
    // ChatGPTアニメーション（優先）
    if (animSprites) {
      const ad = charging ? A.R_CHARGE : A.R_IDLE;
      if (animSprites.draw(ctx, ad, sx-16, sy-32, 32, 32, flip, this._age)) return;
    }
    // 既存スプライト
    if (sprites?.ready) {
      const sp   = charging ? SP.RUSHER_CHARGE : SP.RUSHER_WAIT;
      sprites.draw(ctx, sp, sx - 16, sy - 32, 32, 32, flip);
      return;
    }
    // ── Canvas フォールバック ──────────────────────────────
    const f = this.facing;

    this._flashColor(ctx, '#6633AA');
    // 胴（充電中は前傾き）
    const tilt = charging ? f*4 : 0;
    ctx.fillRect(sx-11+tilt, sy-28, 22, 20);
    // 角
    ctx.fillStyle = this._hitFlash>0?'#FFFFFF':'#884400';
    ctx.fillRect(sx-8, sy-38, 4, 8);
    ctx.fillRect(sx+4,  sy-38, 4, 8);
    // 頭
    this._flashColor(ctx, '#7744BB');
    ctx.fillRect(sx-9, sy-36, 18, 12);
    // 目（突進中は光る）
    ctx.fillStyle = charging ? '#FF8800' : '#FF4400';
    ctx.fillRect(sx-4, sy-31, 5, 4);
    ctx.fillRect(sx+2, sy-31, 5, 4);
    // 脚
    ctx.fillStyle = this._hitFlash>0?'#FFFFFF':'#442266';
    ctx.fillRect(sx-8, sy-8, 5, 8);
    ctx.fillRect(sx+3, sy-8, 5, 8);
  }
}


// ── ファクトリ ─────────────────────────────────────────────
export function createEnemy(spawn) {
  switch (spawn.type) {
    case 'zombie':  return new Zombie(spawn.x, spawn.y);
    case 'crow':    return new Crow(spawn.x, spawn.y);
    case 'rusher':  return new Rusher(spawn.x, spawn.y);
    default:        return new Zombie(spawn.x, spawn.y);
  }
}
