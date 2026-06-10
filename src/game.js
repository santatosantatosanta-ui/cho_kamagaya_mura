import {
  CANVAS_W, CANVAS_H, TILE_SIZE, STATE, WEAPON, ARMOR, SCORE, COIN,
} from './constants.js';
import { Stage } from './stage.js';
import { Player } from './player.js';
import { createProjectile } from './weapon.js';
import { createEnemy, rectsOverlap } from './enemy.js';
import { createBoss } from './bosses.js';
import { Chest, DroppedItem } from './items.js';
import {
  drawHUD, drawTitle, drawPause, drawDying,
  drawStageClear, drawGameOver, drawEnding, drawStageIntro, drawShop,
} from './ui.js';

const LAST_STAGE = 20; // 全20ステージ

export class Game {
  constructor(ctx, input, audio) {
    this.ctx   = ctx;
    this.input = input;
    this.audio = audio;

    this.state        = STATE.TITLE;
    this.score        = 0;
    this.coins        = 0;
    this.loop         = 1;          // 周回数（2周目=高難度＋真ボス）
    this.hiScore      = this._loadHi();
    this.currentStage = 1;
    this.stateTimer   = 0;
    this._titleT      = 0;

    // ショップ
    this.shopItems = [
      { id:'life',  name:'1UP（残機+1）',       cost:90 },
      { id:'gold',  name:'黄金の鎧（次面開始）', cost:60 },
      { id:'umb',   name:'傘ブーメラン（次面）', cost:40 },
      { id:'leave', name:'つぎのステージへ進む', cost:0  },
    ];
    this._shopCursor = 0;
    this._navCD = 0;

    this._fire = {
      jump:       () => this.audio.jump(),
      doubleJump: () => this.audio.doubleJump(),
      attack:     (p) => { this.playerProjectiles.push(createProjectile(p)); this.audio.attack(); },
    };
  }

  _loadHi() {
    try { return parseInt(localStorage.getItem('ckm_hiscore') || '0', 10) || 0; }
    catch { return 0; }
  }
  _saveHi() {
    try { localStorage.setItem('ckm_hiscore', String(this.hiScore)); } catch { /* noop */ }
  }
  _checkHi() { if (this.score > this.hiScore) { this.hiScore = this.score; this._saveHi(); } }

  // ── ステージ初期化 ─────────────────────────────────────
  // entry=true: 新規ステージ入場（チェックポイントを先頭にリセット＋購入適用）
  // entry=false: ミス後の再開（チェックポイントから）
  loadStage(entry) {
    this.stage  = new Stage(this.currentStage, this.loop);
    if (entry) { this._respawnX = 2 * TILE_SIZE; this._checkpointReached = false; }

    this.player = new Player(this._respawnX ?? 2 * TILE_SIZE, 14 * TILE_SIZE);
    this.player.lives = this._savedLives ?? 3;

    // 入場時のみ購入アイテムを適用
    if (entry) {
      if (this._nextArmor)  { this.player.armorLevel = this._nextArmor; this._nextArmor = null; }
      if (this._nextWeapon) { this.player.addWeapon(this._nextWeapon);  this._nextWeapon = null; }
    }

    this.enemies = this.stage.enemySpawns.map(createEnemy);
    this.chests  = this.stage.chestSpawns.map(s => new Chest(s.x, s.y, s.item));
    this.playerProjectiles = [];
    this.bossProjectiles   = [];
    this.items   = [];
    this.boss        = null;
    this.bossSpawned = false;
    this._updateCamera();
    this.stageIntroT = entry ? 2.0 : 1.0;
  }

  startGame() {
    this.score = 0;
    this.coins = 0;
    this.loop  = 1;
    this.currentStage = 1;
    this._savedLives = 3;
    this._nextArmor = null;
    this._nextWeapon = null;
    this._respawnX = 2 * TILE_SIZE;
    this.loadStage(true);
    this.state = STATE.PLAYING;
    this.audio.playBGM('stage');   // ステージBGM開始
  }

  // ── メイン更新 ─────────────────────────────────────────
  update(dt) {
    // M キー / ミュートボタン
    if (this.input.mutePressed) this.audio.toggleMute();

    switch (this.state) {
      case STATE.TITLE:       this._updTitle(dt);   break;
      case STATE.PLAYING:     this._updPlaying(dt);  break;
      case STATE.PAUSED:      this._updPaused(dt);   break;
      case STATE.DYING:       this._updDying(dt);    break;
      case STATE.STAGE_CLEAR: this._updClear(dt);    break;
      case STATE.SHOP:        this._updShop(dt);     break;
      case STATE.GAME_OVER:   this._updGameOver(dt); break;
      case STATE.ENDING:      this._updEnding(dt);   break;
    }
    this.input.update();
  }

  _updTitle(dt) {
    this._titleT += dt;
    // タイトルBGM（初回のみ）
    this.audio.playBGM('title');
    if (this.input.confirmPressed) { this.audio.resume(); this.startGame(); }
  }

  // ── プレイ中 ───────────────────────────────────────────
  _updPlaying(dt) {
    if (this.stageIntroT > 0) this.stageIntroT -= dt;
    if (this.input.pausePressed) { this.state = STATE.PAUSED; return; }

    const p = this.player;
    p.update(dt, this.input, this.stage, this._fire);

    // 中間チェックポイント通過
    if (!this._checkpointReached && p.x > this.stage.checkpointX) {
      this._checkpointReached = true;
      this._respawnX = this.stage.checkpointX;
      this.audio.itemGet();
    }

    for (const e of this.enemies)
      e.update(dt, this.stage, p.x, p.y - p.height/2);

    // ボス出現
    if (!this.bossSpawned && p.x > this.stage.bossArea) {
      this.boss = createBoss(this.stage.bossSpec, this.stage.bossSpawnX);
      this.bossSpawned = true;
      this._respawnX = this.stage.bossArea - 2 * TILE_SIZE;
      this.audio.bossAppear();
      this.audio.playBGM('boss');   // ボスBGMに切り替え
    }
    if (this.boss && this.boss.alive) {
      this.boss.update(dt, this.stage, p.x, p.y);
      if (this.boss.pendingProjectiles.length) {
        this.bossProjectiles.push(...this.boss.pendingProjectiles);
        this.boss.pendingProjectiles.length = 0;
      }
      if (this.boss.pendingEnemies && this.boss.pendingEnemies.length) {
        this.enemies.push(...this.boss.pendingEnemies);
        this.boss.pendingEnemies.length = 0;
      }
    }

    for (const pr of this.playerProjectiles) pr.update(dt, this.stage);
    for (const bp of this.bossProjectiles)   bp.update(dt, this.stage);
    for (const it of this.items)             it.update(dt, this.stage);

    this._handleCollisions();

    this.playerProjectiles = this.playerProjectiles.filter(p => p.isAlive());
    this.bossProjectiles   = this.bossProjectiles.filter(p => p.isAlive());
    this.enemies           = this.enemies.filter(e => e.isAlive());
    this.items             = this.items.filter(i => i.isAlive());

    this._updateCamera();

    if (this.bossSpawned && this.boss && !this.boss.alive) this._onStageClear();
  }

  _handleCollisions() {
    const p = this.player;

    for (const pr of this.playerProjectiles) {
      for (const e of this.enemies) {
        if (e.isAlive() && rectsOverlap(pr.getHitbox(), e.getHitbox())) {
          e.hit(pr.damage); pr.onHit();
          if (!e.isAlive()) {
            this.score += e.scoreValue;
            this.coins += 6 + Math.floor(e.scoreValue / 50);
            this.audio.enemyDie();
          }
        }
      }
      if (this.boss && this.boss.alive && rectsOverlap(pr.getHitbox(), this.boss.getHitbox())) {
        this.boss.hit(pr.damage); pr.onHit(); this.audio.bossHit();
        if (!this.boss.alive) { this.score += SCORE.BOSS; this.coins += COIN.BOSS; }
      }
    }

    for (const pr of this.playerProjectiles) {
      for (const c of this.chests) {
        if (!c.opened && rectsOverlap(pr.getHitbox(), c.getHitbox())) {
          const item = c.hit(); pr.onHit();
          if (item) { this.items.push(new DroppedItem(c.x, c.y - 14, item)); this.audio.openChest(); }
        }
      }
    }
    for (const c of this.chests) {
      if (!c.opened && rectsOverlap(p.getHitbox(), c.getHitbox())) {
        const item = c.hit();
        if (item) { this.items.push(new DroppedItem(c.x, c.y - 14, item)); this.audio.openChest(); }
      }
    }

    for (const it of this.items) {
      if (it.isAlive() && rectsOverlap(p.getHitbox(), it.getHitbox())) {
        this._collectItem(it); it.collect();
      }
    }

    if (!p.invincible && !p.dead) {
      let hit = false;
      for (const e of this.enemies)
        if (rectsOverlap(e.getHitbox(), p.getHitbox())) { hit = true; break; }
      if (!hit && this.boss && this.boss.alive && rectsOverlap(this.boss.getHitbox(), p.getHitbox())) hit = true;
      if (!hit)
        for (const bp of this.bossProjectiles)
          if (rectsOverlap(bp.getHitbox(), p.getHitbox())) { hit = true; bp.onHit(); break; }
      if (hit) this._onPlayerHit();
    }
  }

  _collectItem(it) {
    const p = this.player;
    switch (it.type) {
      case 'pear':       p.addWeapon(WEAPON.PEAR);     this.score += 100; this.coins += COIN.CHEST; this.audio.itemGet(); break;
      case 'umbrella':   p.addWeapon(WEAPON.UMBRELLA); this.score += 100; this.coins += COIN.CHEST; this.audio.itemGet(); break;
      case 'gold_armor': p.armorLevel = ARMOR.GOLD;    this.score += 300; this.audio.itemGet(); break;
      case '1up':        p.lives += 1;                 this.score += 500; this.audio.itemGet(); break;
      case 'trap':       this._onPlayerHit();          break;
    }
  }

  _onPlayerHit() {
    const p = this.player;
    p.hit();
    if (p.invincible) { this.audio.playerHit(); }
    else {
      p.die(); this.audio.playerDie();
      this.state = STATE.DYING; this.stateTimer = 2.2;
    }
  }

  _updateCamera() {
    const target = this.player.x - CANVAS_W * 0.35;
    const maxX = this.stage.width - CANVAS_W;
    this.cameraX = Math.max(0, Math.min(maxX, target));
  }

  _onStageClear() {
    this.audio.stageClear();
    // ボスBGMを止める（次の画面遷移でBGM切り替え）
    this.audio.stopBGM();
    this.state = STATE.STAGE_CLEAR;
    this.stateTimer = 2.5;
    this._savedLives = this.player.lives;
    this._checkHi();
  }

  _updPaused(dt) { if (this.input.pausePressed) this.state = STATE.PLAYING; }

  // ── ミス／死亡 ─────────────────────────────────────────
  _updDying(dt) {
    this.stateTimer -= dt;
    this.player.update(dt, { left:false,right:false,down:false,jump:false,attack:false,
      jumpPressed:false, attackPressed:false }, this.stage, null);
    if (this.stateTimer <= 0) {
      if (this.player.lives < 0) {
        this._checkHi();
        this.audio.stopBGM();
        this.state = STATE.GAME_OVER; this.stateTimer = 0;
      } else {
        this._savedLives = this.player.lives;
        this.loadStage(false);   // チェックポイントから再開
        this.state = STATE.PLAYING;
        // ボス到達前はステージBGM、ボス到達後はボスBGMに戻す
        if (this.bossSpawned) {
          this.audio.playBGM('boss');
        } else {
          const bgmKey = (this.loop >= 2 || this.currentStage >= 18) ? 'final' : 'stage';
          this.audio.playBGM(bgmKey);
        }
      }
    }
  }

  // ── ステージクリア → ショップ or エンディング ──────────
  _updClear(dt) {
    this.stateTimer -= dt;
    if (this.stateTimer <= 0) {
      if (this.currentStage >= LAST_STAGE) {
        this._trueEnding = this.loop >= 2;
        this.state = STATE.ENDING; this.stateTimer = 0;
      } else {
        // ショップへ
        this._shopCursor = 0; this._shopFade = 0; this._shopMsg = '';
        this.state = STATE.SHOP;
      }
    }
  }

  // ── ショップ ───────────────────────────────────────────
  _updShop(dt) {
    this._shopFade = Math.min(1, (this._shopFade || 0) + dt * 3);
    if (this._navCD > 0) this._navCD -= dt;

    if (this._navCD <= 0) {
      if (this.input.left)       { this._shopCursor = (this._shopCursor + this.shopItems.length - 1) % this.shopItems.length; this._navCD = 0.18; this.audio.attack(); }
      else if (this.input.right) { this._shopCursor = (this._shopCursor + 1) % this.shopItems.length; this._navCD = 0.18; this.audio.attack(); }
    }
    // 入場直後の誤操作防止
    if (this._shopFade > 0.4 && this.input.confirmPressed) this._buy(this.shopItems[this._shopCursor]);
    if (this.input.pausePressed) this._leaveShop();
  }

  _buy(item) {
    if (item.id === 'leave') { this._leaveShop(); return; }
    if (this.coins < item.cost) { this._shopMsg = '梨コインが足りない！'; this.audio.playerHit(); return; }
    this.coins -= item.cost;
    this.audio.itemGet();
    if (item.id === 'life') { this._savedLives = (this._savedLives ?? 3) + 1; this._shopMsg = '残機+1！'; }
    if (item.id === 'gold') { this._nextArmor  = ARMOR.GOLD;     this._shopMsg = '次のステージは金鎧で開始！'; }
    if (item.id === 'umb')  { this._nextWeapon = WEAPON.UMBRELLA; this._shopMsg = '傘ブーメランを装備！'; }
  }

  _leaveShop() {
    this.currentStage++;
    this.loadStage(true);
    this.state = STATE.PLAYING;
    // ST18以降は終盤BGM、2周目も終盤BGM、それ以外は通常ステージBGM
    const bgmKey = (this.loop >= 2 || this.currentStage >= 18) ? 'final' : 'stage';
    this.audio.playBGM(bgmKey);
  }

  _updGameOver(dt) {
    this.stateTimer += dt;
    if (this.stateTimer > 0.8 && this.input.confirmPressed) {
      this.audio.stopBGM();
      this.state = STATE.TITLE;
      this._titleT = 0;
    }
  }

  // ── エンディング → 2周目 or タイトル ───────────────────
  _updEnding(dt) {
    // エンディングBGMを開始（初回のみ）
    this.audio.playBGM('ending');
    this.stateTimer += dt;
    if (this.stateTimer > 5 && this.input.confirmPressed) {
      if (this.loop === 1) {
        // 2周目（高難度・真ボス）へ
        this.loop = 2;
        this.currentStage = 1;
        this._respawnX = 2 * TILE_SIZE;
        this._checkpointReached = false;
        this._nextArmor = null; this._nextWeapon = null;
        this.loadStage(true);
        this.state = STATE.PLAYING;
        this.audio.playBGM('final');   // 2周目は終盤BGMで開始
      } else {
        this.audio.stopBGM();
        this.state = STATE.TITLE; this._titleT = 0;
        this.loop = 1;
      }
    }
  }

  // ── 描画 ───────────────────────────────────────────────
  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    switch (this.state) {
      case STATE.TITLE:       drawTitle(ctx, this._titleT); break;
      case STATE.PLAYING:     this._renderWorld(); break;
      case STATE.PAUSED:      this._renderWorld(); drawPause(ctx); break;
      case STATE.DYING:       this._renderWorld(); drawDying(ctx, this.stateTimer, this.player.lives); break;
      case STATE.STAGE_CLEAR: this._renderWorld(); drawStageClear(ctx, this.stateTimer); break;
      case STATE.SHOP:        drawShop(ctx, this); break;
      case STATE.GAME_OVER:   drawGameOver(ctx, this.score, this.hiScore, this.stateTimer); break;
      case STATE.ENDING:      drawEnding(ctx, this.score, this.stateTimer, this._trueEnding); break;
    }
  }

  _renderWorld() {
    const ctx = this.ctx, cam = this.cameraX;
    this.stage.drawBackground(ctx, cam);
    this.stage.drawTiles(ctx, cam);
    this.stage.drawCheckpoint(ctx, cam, this._checkpointReached);
    this.stage.drawGoal(ctx, cam);
    for (const c of this.chests) c.render(ctx, cam);
    for (const it of this.items) it.render(ctx, cam);
    for (const e of this.enemies) e.render(ctx, cam);
    if (this.boss && this.boss.alive) this.boss.render(ctx, cam);
    for (const bp of this.bossProjectiles) bp.render(ctx, cam);
    for (const pr of this.playerProjectiles) pr.render(ctx, cam);
    this.player.render(ctx, cam);
    drawHUD(ctx, this);
    if (this.stageIntroT > 0)
      drawStageIntro(ctx, this.currentStage, this.stage.theme.name, this.stageIntroT, this.loop, this.stage.pr);
  }
}
