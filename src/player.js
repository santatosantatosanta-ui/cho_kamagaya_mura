import {
  TILE, TILE_SIZE, ARMOR, WEAPON,
  PLAYER_W, PLAYER_H,
  GRAVITY, MAX_FALL_SPEED, PLAYER_SPEED,
  JUMP_VY, DOUBLE_JUMP_VY, C,
} from './constants.js';
import { sprites, SP } from './sprites.js';
import { animSprites, A } from './sprites_anim.js';

export class Player {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.facing    = 1;
    this.armorLevel= ARMOR.NORMAL;
    this.jumpCount = 0;
    this.onGround  = false;
    this.prevY     = y;
    this.isCrouching = false;
    this.attackTimer    = 0;
    this.attackCooldown = 0;
    this.invincible = false;
    this.invTimer   = 0;
    this.dead       = false;
    this.deathTimer = 0;
    this.currentWeapon = WEAPON.PEAR;
    this.weapons    = [WEAPON.PEAR];
    this.weaponIndex= 0;
    this.lives      = 3;
    this._animT     = 0;
    this._age       = 0;   // アニメーションフレーム用タイマー（追加）
  }

  get hw()     { return PLAYER_W / 2; }
  get height() { return this.isCrouching ? PLAYER_H - 12 : PLAYER_H; }
  getHitbox()  {
    return { x: this.x - this.hw + 2, y: this.y - this.height + 2,
             w: PLAYER_W - 4, h: this.height - 4 };
  }

  // ── 更新 ───────────────────────────────────────────────
  update(dt, input, stage, onFire) {
    this._age += dt;   // 常に加算（描画アニメ用）
    if (this.dead) {
      this.deathTimer -= dt;
      this.vy += GRAVITY * dt;
      this.y  += this.vy * dt;
      this._animT += dt * 6;
      return;
    }
    this._animT += dt;
    if (this.invincible) { this.invTimer -= dt; if (this.invTimer <= 0) this.invincible = false; }
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.attackTimer    > 0) this.attackTimer    -= dt;

    this.isCrouching = input.down && this.onGround;
    if (!this.isCrouching) {
      if (input.left)       { this.vx = -PLAYER_SPEED; this.facing = -1; }
      else if (input.right) { this.vx =  PLAYER_SPEED; this.facing =  1; }
      else                    this.vx = 0;
    } else { this.vx = 0; }

    if (input.jumpPressed) {
      if (this.jumpCount === 0) {
        this.vy = JUMP_VY; this.jumpCount = 1; this.onGround = false;
        onFire?.jump?.();
      } else if (this.jumpCount === 1) {
        this.vy = DOUBLE_JUMP_VY; this.jumpCount = 2;
        if (input.left)  this.facing = -1;
        if (input.right) this.facing =  1;
        onFire?.doubleJump?.();
      }
    }
    if (input.attackPressed && this.attackCooldown <= 0) {
      this.attackTimer = 0.25; this.attackCooldown = 0.35;
      onFire?.attack?.(this);
    }
    if (!this.onGround) {
      this.vy += GRAVITY * dt;
      if (this.vy > MAX_FALL_SPEED) this.vy = MAX_FALL_SPEED;
    }

    this.prevY = this.y;
    const prevX = this.x;
    this.x += this.vx * dt;
    this._resolveHorizontal(stage, prevX);
    this.onGround = false;
    this.y += this.vy * dt;
    this._resolveVertical(stage);
    this.x = Math.max(this.hw, Math.min(stage.width - this.hw, this.x));
    if (this.y > stage.rows * TILE_SIZE + 64) this.die();
  }

  _resolveHorizontal(stage, prevX) {
    const ys = [this.y - this.height + 4, this.y - this.height / 2, this.y - 4];
    for (const cy of ys) {
      if (this.x >= prevX && stage.getTileAt(this.x + this.hw, cy) === TILE.SOLID) {
        this.x = Math.floor((this.x + this.hw) / TILE_SIZE) * TILE_SIZE - this.hw; this.vx = 0;
      }
      if (this.x <= prevX && stage.getTileAt(this.x - this.hw, cy) === TILE.SOLID) {
        this.x = (Math.floor((this.x - this.hw) / TILE_SIZE) + 1) * TILE_SIZE + this.hw; this.vx = 0;
      }
    }
  }
  _resolveVertical(stage) {
    const xs = [this.x - this.hw + 3, this.x, this.x + this.hw - 3];
    if (this.vy >= 0) {
      for (const cx of xs) {
        const tile = stage.getTileAt(cx, this.y + 1);
        const ty   = Math.floor((this.y + 1) / TILE_SIZE) * TILE_SIZE;
        if (tile === TILE.SOLID) {
          this.y = ty; this.vy = 0; this.onGround = true; this.jumpCount = 0; break;
        }
        if (tile === TILE.PLATFORM && this.vy >= 0 && this.prevY <= ty) {
          this.y = ty; this.vy = 0; this.onGround = true; this.jumpCount = 0; break;
        }
      }
    } else {
      for (const cx of [this.x - this.hw + 3, this.x + this.hw - 3]) {
        if (stage.getTileAt(cx, this.y - this.height) === TILE.SOLID) {
          this.y = (Math.floor((this.y - this.height) / TILE_SIZE) + 1) * TILE_SIZE + this.height;
          this.vy = 0; break;
        }
      }
    }
  }

  hit() {
    if (this.invincible || this.dead) return false;
    if (this.armorLevel > 0) {
      this.armorLevel--; this.invincible = true; this.invTimer = 2.0; return true;
    }
    return true;
  }
  die() {
    if (this.dead) return;
    this.dead = true; this.deathTimer = 2.0; this.vx = 0; this.vy = -400; this.lives--;
  }
  addWeapon(type) {
    if (!this.weapons.includes(type)) this.weapons.push(type);
    this.currentWeapon = type;
    this.weaponIndex   = this.weapons.indexOf(type);
  }

  // ── 描画 ───────────────────────────────────────────────
  render(ctx, camX) {
    if (this.invincible && !this.dead && Math.floor(this.invTimer * 10) % 2 === 0) return;
    const sx = Math.round(this.x - camX);
    const sy = Math.round(this.y);
    // 右向きスプライト: 左に移動するとき反転
    const flip = this.facing < 0;
    const dh = this.isCrouching ? 22 : 32;
    const dy = sy - dh;

    if (this.dead) {
      ctx.save();
      ctx.translate(sx, sy - 16);
      ctx.rotate(this._animT);
      ctx.translate(-sx, -(sy - 16));
    }

    // ── ChatGPT アニメーションスプライト（優先） ──────────
    if (animSprites) {
      // 状態に合ったアニメーション定義を選択
      const row = this.armorLevel === 2 ? 'G' : this.armorLevel === 1 ? '' : 'U';
      let animDef;
      if (this.dead || (this.armorLevel === 0 && this.attackTimer > 0.05)) {
        animDef = A[`P_HURT_U`];
      } else if (this.attackTimer > 0.05) {
        animDef = A[`P_ATTACK${row}`];
      } else if (!this.onGround) {
        animDef = A[`P_JUMP${row}`];
      } else if (Math.abs(this.vx) > 10) {
        animDef = A[`P_WALK${row === '' ? '' : '_'+row}`] ?? A.P_WALK;
      } else {
        animDef = A[`P_IDLE${row === '' ? '' : '_'+row}`] ?? A.P_IDLE;
      }
      if (animDef && animSprites.draw(ctx, animDef, sx - 16, dy, 32, dh, flip, this._age)) {
        if (this.dead) ctx.restore();
        return;
      }
    }

    // ── 既存スプライトシート（第2フォールバック） ──────────
    if (sprites?.ready) {
      const sp = this.armorLevel === 2 ? SP.PLAYER_GOLD
               : this.armorLevel === 1 ? SP.PLAYER_NORMAL
               : SP.PLAYER_UNDER;
      sprites.draw(ctx, sp, sx - 16, dy, 32, dh, flip);
      if (this.attackTimer > 0.05) {
        const wx = sx + this.facing * 28;
        ctx.fillStyle = this.currentWeapon === WEAPON.PEAR ? C.PEAR_CLR : C.UMBRELLA_C;
        ctx.beginPath(); ctx.arc(wx, sy - 20, 7, 0, Math.PI * 2); ctx.fill();
      }
      if (this.dead) ctx.restore();
      return;
    }

    // ── Canvas フォールバック ────────────────────────────
    const f  = this.facing;
    const c  = this.isCrouching && !this.dead;
    let restoreNeeded = false;
    if (this.dead) {
      ctx.save(); ctx.translate(sx, sy-17); ctx.rotate(this._animT); ctx.translate(-sx, -(sy-17));
      restoreNeeded = true;
    }
    const pal = [
      {body:'#FFB6C1',leg:'#FF9999',helm:'#FF6666',crest:'#CC0022',visor:'#880022'},
      {body:'#7788AA',leg:'#556677',helm:'#99AABB',crest:'#CC3333',visor:'#223344'},
      {body:'#FFD700',leg:'#CC9900',helm:'#FFEA00',crest:'#FF6600',visor:'#885500'},
    ][this.armorLevel];
    const bodyY = c ? sy-22 : sy-34; const bodyH = c ? 14 : 22; const headY = c ? sy-38 : sy-50;
    if (!c) {
      const sw = this.onGround && Math.abs(this.vx)>10 ? Math.sin(this._animT*12)*4 : 0;
      ctx.fillStyle = pal.leg;
      ctx.fillRect(sx-7, sy-14+sw, 5, 14); ctx.fillRect(sx+2, sy-14-sw, 5, 14);
      ctx.fillStyle='#333344'; ctx.fillRect(sx-8,sy-3,7,3); ctx.fillRect(sx+1,sy-3,7,3);
    }
    ctx.fillStyle=pal.body; ctx.fillRect(sx-9,bodyY,18,bodyH);
    ctx.fillStyle='#8888AA'; ctx.fillRect(f===1?sx-12:sx+6,bodyY+2,4,10);
    if (this.attackTimer>0.05) {
      ctx.fillStyle=pal.body; ctx.fillRect(f===1?sx+9:sx-17,bodyY+2,10,6);
      const wx=f===1?sx+18:sx-20;
      ctx.fillStyle=this.currentWeapon===WEAPON.PEAR?C.PEAR_CLR:C.UMBRELLA_C;
      ctx.beginPath(); ctx.arc(wx,bodyY+5,5,0,Math.PI*2); ctx.fill();
    }
    ctx.fillStyle=pal.helm; ctx.fillRect(sx-7,headY,14,12);
    ctx.fillStyle=pal.crest; ctx.fillRect(sx-3,headY-5,6,5);
    ctx.fillStyle=pal.visor; ctx.fillRect(f===1?sx+1:sx-7,headY+4,6,4);
    if (restoreNeeded) ctx.restore();
  }
}
