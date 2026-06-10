/**
 * bosses.js — ボスの行動アーキタイプ A〜H
 *  A 突進 / B 砲台・弾幕 / C 飛行急降下 / D スラム・盾
 *  E 召喚 / F 瞬間移動・分身 / G 巨大・出現 / H 多段最終
 *
 * 見た目（スプライト）・HP・色・速度などは spec で差し替え、
 * 20体のボスを8アーキタイプの組み合わせで表現する。
 */
import { TILE_SIZE, GRAVITY, MAX_FALL_SPEED, TILE } from './constants.js';
import { BossShot, BossFeather } from './weapon.js';
import { createEnemy, rectsOverlap } from './enemy.js';
import { sprites, SP } from './sprites.js';
import { animSprites, A } from './sprites_anim.js';

const GROUND_Y = 14 * TILE_SIZE; // 448
const SHOT_Y_AIM = 410;          // プレイヤーを狙う基準高さ

// アーキタイプ → スプライト・サイズの既定
const ARCH_DEF = {
  A: { sprite: 'BOSS_CHARGER',  w: 56, h: 64, ground: true  },
  B: { sprite: 'BOSS_TURRET',   w: 56, h: 64, ground: true  },
  C: { sprite: 'BOSS_CROW',     w: 60, h: 60, ground: false },
  D: { sprite: 'BOSS_GOLEM',    w: 60, h: 66, ground: true  },
  E: { sprite: 'BOSS_SUMMONER', w: 56, h: 64, ground: true  },
  F: { sprite: 'BOSS_PHANTOM',  w: 50, h: 58, ground: false },
  G: { sprite: 'BOSS_GIANT',    w: 76, h: 76, ground: true  },
  H: { sprite: 'BOSS_DEMON',    w: 64, h: 64, ground: false },
};

// ── ボス基底 ───────────────────────────────────────────────
class BossBase {
  constructor(x, spec) {
    const def   = ARCH_DEF[spec.arch] || ARCH_DEF.A;
    this.x      = x;
    this.y      = GROUND_Y;
    this.w      = def.w;
    this.h      = def.h;
    this.sprite = SP[def.sprite];
    this.name   = spec.name || 'BOSS';
    this.color  = spec.color || '#FF3355';
    this.hp     = spec.hp;
    this.maxHp  = spec.hp;
    this.alive  = true;
    this.phase  = 1;
    this.facing = -1;
    this.invuln = false;
    this._arch  = spec.arch ?? 'A';   // アーキタイプ識別（アニメーション選択用）
    this._animState = 'IDLE';         // 現在の状態: IDLE / ATCK / SPEC / HURT
    this._age   = 0;
    this._flash = 0;
    this.pendingProjectiles = [];
    this.pendingEnemies     = [];
    this._minX = 0; this._maxX = 0;
  }

  isAlive() { return this.alive; }

  getHitbox() {
    if (this.invuln) return { x:-9999, y:-9999, w:0, h:0 };
    return { x:this.x - this.w/2 + 4, y:this.y - this.h + 4, w:this.w - 8, h:this.h - 8 };
  }

  hit(dmg) {
    if (this.invuln || !this.alive) return;
    this.hp -= dmg;
    this._flash = 0.12;
    this._animState = 'HURT';
    this._onPhase();
    if (this.hp <= 0) this.alive = false;
  }
  _onPhase() { if (this.hp <= this.maxHp / 2 && this.phase < 2) this.phase = 2; }

  _bounds(stage) {
    this._minX = stage.bossArea + 70;
    this._maxX = stage.width - 70;
  }
  _clampX() { this.x = Math.max(this._minX, Math.min(this._maxX, this.x)); }

  _aimShot(px, py, speed, dyOff = 0) {
    const dx = px - this.x, dy = (py - dyOff) - this.y;
    const d  = Math.hypot(dx, dy) || 1;
    return new BossShot(this.x, this.y - this.h * 0.5, dx/d*speed, dy/d*speed);
  }

  render(ctx, camX) {
    if (!this.alive) return;
    const sx = Math.round(this.x - camX);
    const sy = Math.round(this.y);

    // オーラ（ボスごとの色で差別化）
    if (!this.invuln) {
      ctx.save();
      ctx.globalAlpha = 0.18 + 0.07 * Math.sin(this._age * 4);
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(sx, sy - this.h * 0.45, this.w * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 本体描画
    const alpha = this.invuln ? 0.4 : 1;
    ctx.save();
    ctx.globalAlpha = alpha;

    // ChatGPTアニメーション（優先）
    let drew = false;
    if (animSprites && animSprites.isReady('boss')) {
      const pfx = 'B' + (this._arch ?? 'A');           // BA, BB, ... BH
      const animKey = `${pfx}_${this._animState ?? 'IDLE'}`;
      const ad = A[animKey] ?? A[`${pfx}_IDLE`];
      if (ad) drew = animSprites.draw(ctx, ad, sx - this.w/2, sy - this.h, this.w, this.h, this.facing > 0, this._age);
    }
    // 既存スプライト（第2フォールバック）
    if (!drew) drew = sprites?.ready &&
      sprites.draw(ctx, this.sprite, sx - this.w/2, sy - this.h, this.w, this.h, this.facing > 0);
    // Canvas描画（最終フォールバック）
    if (!drew) {
      ctx.fillStyle = this._flash > 0 ? '#FFFFFF' : this.color;
      ctx.fillRect(sx - this.w/2, sy - this.h, this.w, this.h);
    }
    ctx.restore();

    // 被弾フラッシュ
    if (this._flash > 0 && sprites?.ready) {
      ctx.save();
      ctx.globalAlpha = 0.6; ctx.globalCompositeOperation = 'lighter';
      sprites.draw(ctx, this.sprite, sx - this.w/2, sy - this.h, this.w, this.h, this.facing > 0);
      ctx.restore();
    }

    this._hpBar(ctx, sx, sy - this.h - 16);
  }

  _hpBar(ctx, sx, by) {
    const bw = 132, bh = 10, bx = sx - bw/2;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(bx-2, by-2, bw+4, bh+4);
    ctx.fillStyle = '#5a1010'; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = this.phase >= 2 ? '#FF5522' : '#FF2255';
    ctx.fillRect(bx, by, bw * Math.max(0, this.hp/this.maxHp), bh);
    ctx.fillStyle = '#FFFFFF'; ctx.font = '9px monospace';
    ctx.fillText(this.name, bx, by - 3);
  }

  _tickBase(dt) {
    this._age += dt;
    if (this._flash > 0) {
      this._flash -= dt;
      if (this._flash <= 0 && this._animState === 'HURT') this._animState = 'IDLE';
    }
  }
  _setAtck() { this._animState = 'ATCK'; }
  _setSpec()  { this._animState = 'SPEC'; }
  _setIdle()  { this._animState = 'IDLE'; }
}

// ── A 突進型 ───────────────────────────────────────────────
class ChargerBoss extends BossBase {
  constructor(x, spec){ super(x, spec); this._state='wait'; this._t=1.2; }
  update(dt, stage, px){
    this._tickBase(dt); this._bounds(stage); this._t -= dt;
    const spd = this.phase===2 ? 460 : 340;
    if (this._state==='wait'){
      this.facing = px < this.x ? -1 : 1; this._vx = 0;
      if (this._t<=0){ this._state='charge'; this._t = this.phase===2?0.9:0.7; }
    } else if (this._state==='charge'){
      this._vx = this.facing * spd;
      if (this._t<=0){ this._state='recover'; this._t=this.phase===2?0.6:1.0; }
    } else {
      this._vx = 0;
      if (this._t<=0){ this._state='wait'; this._t=1.0+Math.random()*0.6; }
    }
    this.x += (this._vx||0) * dt; this._clampX();
  }
}

// ── B 砲台・弾幕型 ─────────────────────────────────────────
class TurretBoss extends BossBase {
  constructor(x, spec){ super(x, spec); this._t=1.0; this._mode=spec.fire||'fan'; }
  update(dt, stage, px, py){
    this._tickBase(dt); this._bounds(stage);
    this.facing = px < this.x ? -1 : 1;
    this.y = GROUND_Y + Math.sin(this._age*2)*4; // わずかに上下
    this._t -= dt;
    const interval = this.phase===2 ? 0.9 : 1.4;
    if (this._t<=0){
      this._t = interval;
      if (this._mode==='aim'){
        const n = this.phase===2 ? 3 : 1;
        for (let i=0;i<n;i++){
          const s=this._aimShot(px,py,230,(i-(n-1)/2)*40);
          this.pendingProjectiles.push(s);
        }
      } else { // fan: 扇状
        const count = this.phase===2 ? 6 : 4;
        for (let i=0;i<count;i++){
          const a = Math.PI*0.15 + (Math.PI*0.7)*(i/(count-1));
          this.pendingProjectiles.push(new BossShot(this.x, this.y-this.h*0.5, -Math.cos(a)*200*this.facing, -Math.sin(a)*200));
        }
      }
    }
  }
}

// ── C 飛行急降下型 ─────────────────────────────────────────
class FlyerBoss extends BossBase {
  constructor(x, spec){ super(x, spec); this.y=320; this._baseY=320; this._state='fly'; this._t=2; this._ft=0; }
  update(dt, stage, px, py){
    this._tickBase(dt); this._bounds(stage); this._t -= dt;
    const sp = this.phase===2 ? 180 : 110;
    if (this._state==='fly'){
      this.x += Math.sin(this._age*(this.phase===2?2.2:1.4))*sp*dt;
      this.y  = this._baseY + Math.sin(this._age*(this.phase===2?1.6:1.2))*95;
      if (this._t<=0){ this._state='swoop'; this._t=0.8; this.vy=520; }
    } else if (this._state==='swoop'){
      this.y += this.vy*dt; this.vy -= 720*dt;
      if (this.vy<0){ this._state='recover'; this._t=1.0; this.vy=0; }
      if (this.y > GROUND_Y-6) this.y = GROUND_Y-6;
    } else {
      this.y += (this._baseY - this.y)*3*dt;
      if (this._t<=0){ this._state='fly'; this._t=2; }
    }
    if (this.phase===2){
      this._ft -= dt;
      if (this._ft<=0){ this._ft=0.6; for(let i=0;i<3;i++) this.pendingProjectiles.push(new BossFeather(this.x+(i-1)*20, this.y)); }
    }
    this.facing = px < this.x ? -1 : 1;
    this._clampX();
  }
}

// ── D スラム・盾型 ─────────────────────────────────────────
class SlammerBoss extends BossBase {
  constructor(x, spec){ super(x, spec); this._state='walk'; this._t=1.6; this.onGround=true; this.vy=0; this.shield=!!spec.shield; }
  update(dt, stage, px){
    this._tickBase(dt); this._bounds(stage); this._t -= dt;
    this.facing = px < this.x ? -1 : 1;
    const spd = this.phase===2 ? 95 : 60;
    let vx = 0;
    if (this._state==='walk'){
      vx = this.facing*spd;
      if (this._t<=0){
        if (this.shield && Math.random()<0.4){ this._state='guard'; this._t=1.0; this.invuln=true; }
        else { this._state='leap'; this._t=0.5; this.vy=-560; this.onGround=false; }
      }
    } else if (this._state==='guard'){
      vx = 0; // 盾で防御（無敵）
      if (this._t<=0){ this._state='walk'; this._t=1.4; this.invuln=false; }
    } else if (this._state==='leap'){
      vx = this.facing*spd*1.6;
      if (this.onGround){
        this._state='slam'; this._t=0.6;
        for (const d of [-1,1]) this.pendingProjectiles.push(new BossShot(this.x, GROUND_Y-12, d*260, -60));
      }
    } else { // slam
      vx = 0;
      if (this._t<=0){ this._state='walk'; this._t=1.4+Math.random()*0.6; }
    }
    // 重力
    this.vy += GRAVITY*dt; if (this.vy>MAX_FALL_SPEED) this.vy=MAX_FALL_SPEED;
    this.x += vx*dt; this.y += this.vy*dt;
    if (this.y >= GROUND_Y){ this.y=GROUND_Y; this.vy=0; this.onGround=true; }
    this._clampX();
  }
}

// ── E 召喚型 ───────────────────────────────────────────────
class SummonerBoss extends BossBase {
  constructor(x, spec){ super(x, spec); this._t=2.0; this._st=1.2; this.minions=spec.minions||['zombie','rusher','crow']; }
  update(dt, stage, px, py){
    this._tickBase(dt); this._bounds(stage);
    this.facing = px < this.x ? -1 : 1;
    this.x += Math.sin(this._age*0.8)*40*dt; this._clampX();
    // 雑魚召喚
    this._st -= dt;
    const interval = this.phase===2 ? 2.0 : 3.0;
    if (this._st<=0){
      this._st = interval;
      const t = this.minions[(Math.random()*this.minions.length)|0];
      const ex = this.x + (Math.random()<0.5?-1:1)*60;
      const ey = t==='crow' ? 11*TILE_SIZE : GROUND_Y;
      this.pendingEnemies.push(createEnemy({type:t, x:ex, y:ey}));
    }
    // たまに弾
    this._t -= dt;
    if (this._t<=0){ this._t = this.phase===2?1.6:2.4; this.pendingProjectiles.push(this._aimShot(px,py,200)); }
  }
}

// ── F 瞬間移動・分身型 ─────────────────────────────────────
class PhantomBoss extends BossBase {
  constructor(x, spec){ super(x, spec); this.y=GROUND_Y-8; this._state='solid'; this._t=1.4; this._afterimages=[]; }
  update(dt, stage, px, py){
    this._tickBase(dt); this._bounds(stage); this._t -= dt;
    this.facing = px < this.x ? -1 : 1;
    this.y = (GROUND_Y-8) + Math.sin(this._age*3)*6;
    if (this._state==='solid'){
      this.invuln=false;
      if (this._t<=0){ this._state='fade'; this._t=0.35; }
    } else if (this._state==='fade'){
      this.invuln=true;
      if (this._t<=0){
        // プレイヤー付近へワープ
        this.x = px + (Math.random()<0.5?-1:1)*(120+Math.random()*80);
        this._clampX();
        this._state='appear'; this._t=0.3;
      }
    } else if (this._state==='appear'){
      this.invuln=true;
      if (this._t<=0){
        this._state='solid'; this._t=this.phase===2?1.0:1.5; this.invuln=false;
        // 出現時に弾
        this.pendingProjectiles.push(this._aimShot(px,py,260));
        if (this.phase===2) this.pendingProjectiles.push(this._aimShot(px,py,260,40));
      }
    }
  }
}

// ── G 巨大・出現型 ─────────────────────────────────────────
class GiantBoss extends BossBase {
  constructor(x, spec){ super(x, spec); this._state='rise'; this._t=1.5; this._sunkY=GROUND_Y+60; this._riseY=GROUND_Y; this.y=this._sunkY; }
  update(dt, stage, px, py){
    this._tickBase(dt); this._bounds(stage);
    this.facing = px < this.x ? -1 : 1; this._t -= dt;
    if (this._state==='rise'){
      this.invuln=true;
      this.y += (this._riseY - this.y)*4*dt;
      if (this._t<=0){ this._state='attack'; this._t=this.phase===2?2.2:1.8; this.invuln=false; }
    } else if (this._state==='attack'){
      this.invuln=false;
      this.y = this._riseY;
      // 多方向弾
      if (Math.floor(this._age*2)!==this._lastShot){
        this._lastShot=Math.floor(this._age*2);
        const n=this.phase===2?5:3;
        for(let i=0;i<n;i++){ const a=Math.PI*0.2+Math.PI*0.6*(i/(n-1)); this.pendingProjectiles.push(new BossShot(this.x, this.y-this.h*0.6, Math.cos(a)*150*this.facing, -Math.sin(a)*150)); }
      }
      if (this._t<=0){ this._state='sink'; this._t=1.0; }
    } else { // sink
      this.invuln=true;
      this.y += (this._sunkY - this.y)*4*dt;
      if (this._t<=0){ this.x = this._minX + Math.random()*(this._maxX-this._minX); this._state='rise'; this._t=1.2; }
    }
  }
}

// ── H 多段最終型 ───────────────────────────────────────────
class FinalBoss extends BossBase {
  constructor(x, spec){ super(x, spec); this.y=300; this._baseY=300; this._t=1.0; }
  _onPhase(){
    if (this.hp <= this.maxHp*0.66 && this.phase<2) this.phase=2;
    if (this.hp <= this.maxHp*0.33 && this.phase<3) this.phase=3;
  }
  update(dt, stage, px, py){
    this._tickBase(dt); this._bounds(stage); this._t -= dt;
    this.facing = px < this.x ? -1 : 1;
    if (this.phase===1){
      // 地上寄りで往復突進ぎみ
      this.y = GROUND_Y - 4 + Math.sin(this._age*3)*4;
      this.x += Math.sin(this._age*1.6)*150*dt;
      if (this._t<=0){ this._t=1.3; this.pendingProjectiles.push(this._aimShot(px,py,240)); }
    } else if (this.phase===2){
      // 飛行＋弾
      this.x = (this._minX+this._maxX)/2 + Math.sin(this._age*1.8)*200;
      this.y = this._baseY + Math.sin(this._age*3.2)*60;
      if (this._t<=0){ this._t=0.8; for(let i=0;i<2;i++) this.pendingProjectiles.push(this._aimShot(px,py,250,i*40)); }
    } else {
      // 飛行＋弾幕＋召喚
      this.x = (this._minX+this._maxX)/2 + Math.sin(this._age*2.4)*220;
      this.y = this._baseY + Math.sin(this._age*4)*70 + 20;
      if (this._t<=0){
        this._t=0.55;
        for(let i=0;i<3;i++){ const a=-Math.PI/2 + (i-1)*0.4; this.pendingProjectiles.push(new BossShot(this.x,this.y, Math.cos(a)*240, Math.sin(a)*240+120)); }
        if (Math.random()<0.3) this.pendingEnemies.push(createEnemy({type:'crow', x:this.x, y:11*TILE_SIZE}));
      }
    }
    this._clampX();
  }
}

// ── ファクトリ ─────────────────────────────────────────────
const ARCH_CLASS = { A:ChargerBoss, B:TurretBoss, C:FlyerBoss, D:SlammerBoss,
                     E:SummonerBoss, F:PhantomBoss, G:GiantBoss, H:FinalBoss };

export function createBoss(spec, x) {
  const Cls = ARCH_CLASS[spec.arch] || ChargerBoss;
  return new Cls(x, spec);
}
