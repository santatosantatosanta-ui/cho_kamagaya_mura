import { TILE_SIZE, GRAVITY, TILE, C } from './constants.js';
import { sprites, SP } from './sprites.js';

// ── 宝箱 ──────────────────────────────────────────────────
export class Chest {
  constructor(x, y, item) {
    this.x    = x + TILE_SIZE/2;
    this.y    = y;
    this.item = item;   // 'pear' | 'umbrella' | 'gold_armor' | '1up' | 'trap'
    this.opened  = false;
    this.alive   = true;
    this._shakeT = 0;
  }

  getHitbox() {
    return {x: this.x-12, y: this.y-22, w: 24, h: 22};
  }

  hit() {
    if (this.opened) return null;
    this.opened  = true;
    this._shakeT = 0.3;
    return this.item; // 何が入っていたか返す
  }

  render(ctx, camX) {
    if (!this.alive) return;
    const sx = Math.round(this.x - camX + (this._shakeT>0 ? Math.sin(this._shakeT*40)*3 : 0));
    const sy = Math.round(this.y);
    if (this._shakeT > 0) this._shakeT -= 0.016;
    if (sprites?.ready) {
      sprites.draw(ctx, this.opened ? SP.CHEST_OPEN : SP.CHEST_CLOSED, sx-12, sy-22, 24, 22, false);
      return;
    }
    if (!this.opened) {
      // 閉じた宝箱
      ctx.fillStyle = '#AA8833';
      ctx.fillRect(sx-12, sy-22, 24, 22);
      ctx.fillStyle = '#CC9944';
      ctx.fillRect(sx-11, sy-21, 22, 8);
      // 鍵穴
      ctx.fillStyle = '#553300';
      ctx.fillRect(sx-3, sy-15, 6, 6);
      ctx.fillRect(sx-2, sy-9,  4, 4);
      // 縁取り
      ctx.strokeStyle = '#664400';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx-12, sy-22, 24, 22);
      // ピカピカ
      ctx.fillStyle = 'rgba(255,255,200,0.5)';
      ctx.fillRect(sx-8, sy-20, 4, 2);
    } else {
      // 開いた宝箱（空）
      ctx.fillStyle = '#885522';
      ctx.fillRect(sx-12, sy-22, 24, 22);
      ctx.fillStyle = '#664411';
      ctx.fillRect(sx-10, sy-18, 20, 14);
    }
  }
}

// ── ドロップアイテム ──────────────────────────────────────
export class DroppedItem {
  constructor(x, y, type) {
    this.x    = x;
    this.y    = y;
    this.type = type;   // 'pear' | 'umbrella' | 'gold_armor' | '1up' | 'trap'
    this.vx   = (Math.random()-0.5)*80;
    this.vy   = -300;
    this.alive   = true;
    this.collected = false;
    this._age = 0;
    this._lifetime = 12; // 12秒で消える
  }

  getHitbox() { return {x:this.x-10, y:this.y-10, w:20, h:20}; }
  isAlive()   { return this.alive; }

  update(dt, stage) {
    this._age += dt;
    if (this._age >= this._lifetime) { this.alive=false; return; }

    this.vy += GRAVITY*0.6 * dt;
    if (this.vy > 600) this.vy = 600;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // 地面着地
    for (const cx of [this.x-8, this.x+8]) {
      const tile = stage.getTileAt(cx, this.y+1);
      const ty   = Math.floor((this.y+1)/TILE_SIZE)*TILE_SIZE;
      if (tile===TILE.SOLID || tile===TILE.PLATFORM) {
        this.y = ty; this.vy = 0; this.vx *= 0.3; break;
      }
    }
  }

  collect() { this.collected=true; this.alive=false; }

  render(ctx, camX) {
    if (!this.alive) return;
    if (this._age > this._lifetime-3 && Math.floor(this._age*8)%2===0) return;
    const sx  = Math.round(this.x - camX);
    const sy  = Math.round(this.y);
    const bob = Math.sin(this._age*5)*3;

    if (sprites?.ready) {
      const spMap = { pear:SP.PEAR_ITEM, umbrella:SP.UMBRELLA_ITEM,
                      gold_armor:SP.GOLD_ARMOR_ITEM, '1up':SP.UP1_ITEM,
                      trap:SP.TRAP_ITEM };
      const sp = spMap[this.type];
      if (sp) { sprites.draw(ctx, sp, sx-12, sy-24+bob, 24, 24, false); return; }
    }

    switch (this.type) {
      case 'pear':
        ctx.fillStyle = C.PEAR_CLR;
        ctx.beginPath(); ctx.ellipse(sx, sy-6+bob, 8, 9, 0, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#88BB44';
        ctx.beginPath(); ctx.ellipse(sx+2, sy-15+bob, 4, 3, -0.4, 0, Math.PI*2); ctx.fill();
        break;
      case 'umbrella':
        ctx.fillStyle = C.UMBRELLA_C;
        ctx.beginPath(); ctx.arc(sx, sy-10+bob, 10, Math.PI, Math.PI*2); ctx.fill();
        ctx.strokeStyle = '#994466'; ctx.lineWidth=2;
        ctx.beginPath(); ctx.moveTo(sx, sy-10+bob); ctx.lineTo(sx, sy+bob); ctx.stroke();
        break;
      case 'gold_armor':
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(sx-10, sy-20+bob, 20, 20);
        ctx.fillStyle = '#FFEA00';
        ctx.fillRect(sx-7, sy-16+bob, 6, 10);
        ctx.fillRect(sx+1, sy-16+bob, 6, 10);
        ctx.fillStyle = '#AA8800';
        ctx.font = 'bold 8px monospace';
        ctx.fillText('G', sx-3, sy-7+bob);
        break;
      case '1up':
        ctx.fillStyle = '#44CC44';
        ctx.beginPath(); ctx.arc(sx, sy-8+bob, 11, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('1UP', sx, sy-4+bob);
        ctx.textAlign = 'left';
        break;
      case 'trap':
        ctx.fillStyle = '#FF3300';
        ctx.beginPath(); ctx.arc(sx, sy-8+bob, 10, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#FFFF00';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('!', sx, sy-4+bob);
        ctx.textAlign = 'left';
        break;
    }
  }
}
