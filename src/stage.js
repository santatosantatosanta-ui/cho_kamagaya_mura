import { TILE, TILE_SIZE, C, CANVAS_W, CANVAS_H } from './constants.js';
import { sprites, SP } from './sprites.js';

// ── 決定論的乱数（ステージ番号をシードに） ────────────────
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── 20ステージ分のテーマ定義（鎌ケ谷の名所モチーフ） ──────
// bossArch: A突進 B砲台 C飛行 Dスラム E召喚 F分身 G巨大 H最終
export const THEMES = [
  {name:'木下街道・大仏十字路', sky:['#1A1828','#3A3450'], gr:['#5A4A38','#2E2418'], pf:'#7A6A4A', night:true,  decor:'pillars', enemies:['zombie','zombie','rusher','crow'], bossName:'辻斬りの亡霊',     bossArch:'A', bossColor:'#C0C0E0'},
  {name:'鎌ケ谷大仏・参道',     sky:['#241830','#574868'], gr:['#6A6A5A','#3A3A30'], pf:'#7A6A4A', night:true,  decor:'pillars', enemies:['zombie','rusher','zombie','crow'], bossName:'青銅大仏の影',     bossArch:'B', bossColor:'#4ABFA0'},
  {name:'八幡神社・百庚申',     sky:['#20122A','#4A2E5A'], gr:['#4A4A52','#2A2A30'], pf:'#6A5A4A', night:true,  decor:'pillars', enemies:['zombie','crow','rusher','zombie'], bossName:'青面金剛',         bossArch:'E', bossColor:'#7AC050'},
  {name:'囃子水の湿地',         sky:['#101F2A','#264056'], gr:['#3A4A41','#1E2A20'], pf:'#5A6A40', night:true,  decor:'rain',    enemies:['zombie','rusher','crow','zombie'], bossName:'囃子水の水鬼',     bossArch:'F', bossColor:'#40C0D0'},
  {name:'貝柄山公園',           sky:['#244060','#5A8A6A'], gr:['#5A7A4A','#3A2A1A'], pf:'#8A7A40', night:false, decor:'trees',   enemies:['crow','zombie','crow','rusher'],   bossName:'湖畔の水鳥霊',     bossArch:'C', bossColor:'#90D0E0'},
  {name:'中沢貝塚',             sky:['#181410','#3A2A1E'], gr:['#6A5A40','#3A2A18'], pf:'#8A6A40', night:true,  decor:'pipes',   enemies:['rusher','zombie','rusher','crow'], bossName:'人面土器の土偶王', bossArch:'B', bossColor:'#D08040'},
  {name:'万福寺境内の古道',     sky:['#10180F','#2A3A24'], gr:['#3A4A2A','#1E2A15'], pf:'#5A5A30', night:true,  decor:'trees',   enemies:['zombie','crow','zombie','rusher'], bossName:'古道の影法師',     bossArch:'F', bossColor:'#9070C0'},
  {name:'野馬土手の疾走路',     sky:['#2A3A50','#6A8A5A'], gr:['#7A6A3A','#4A3A20'], pf:'#9A8A40', night:false, decor:'trees',   enemies:['rusher','rusher','crow','zombie'], bossName:'騎馬アンデッドの将',bossArch:'A', bossColor:'#C09040'},
  {name:'捕込（追込盆地）',     sky:['#3A4030','#7A8A50'], gr:['#8A7A4A','#5A4A28'], pf:'#A08A40', night:false, decor:'pillars', enemies:['rusher','crow','rusher','rusher'], bossName:'千鳥印の牧馬鬼',   bossArch:'A', bossColor:'#E0B040'},
  {name:'佐津間城跡（竹藪の城）',sky:['#0E140A','#243018'], gr:['#2A4A2A','#162810'], pf:'#5A4A20', night:true,  decor:'trees',   enemies:['rusher','zombie','rusher','crow'], bossName:'名もなき佐津間城主',bossArch:'D', bossColor:'#80A060'},
  {name:'宝泉院の梵字道標',     sky:['#181024','#3A2A4A'], gr:['#4A4452','#28242E'], pf:'#6A5A6A', night:true,  decor:'pillars', enemies:['crow','rusher','zombie','crow'],   bossName:'魁塚の影',         bossArch:'F', bossColor:'#B060B0'},
  {name:'名主屋敷（旧家潜入）', sky:['#1A140E','#3A2E1E'], gr:['#5A4A38','#3A2A1A'], pf:'#7A6648', night:true,  decor:'pillars', enemies:['zombie','rusher','crow','rusher'], bossName:'名主屋敷の守護霊', bossArch:'D', bossColor:'#C0A060', bossShield:true},
  {name:'旧旅籠・火事跡',       sky:['#2A1410','#5A2418'], gr:['#5A3A2A','#3A1E14'], pf:'#8A4A2A', night:true,  decor:'embers',  enemies:['rusher','crow','rusher','zombie'], bossName:'焼け跡の旅籠火',   bossArch:'B', bossColor:'#FF7030', bossFire:'fan'},
  {name:'開墾の記念碑',         sky:['#243040','#5A7060'], gr:['#5A5040','#3A3020'], pf:'#7A6A48', night:false, decor:'pillars', enemies:['zombie','zombie','rusher','crow'], bossName:'開墾の飢餓鬼',     bossArch:'E', bossColor:'#A08850', minions:['zombie','zombie','rusher']},
  {name:'入道池（伝承の池）',   sky:['#0A0E1A','#1A2A44'], gr:['#2A3A4A','#16222E'], pf:'#445566', night:true,  decor:'rain',    enemies:['crow','rusher','crow','zombie'],   bossName:'入道池の大入道',   bossArch:'G', bossColor:'#3A80A0'},
  {name:'粟野の森（深林迷宮）', sky:['#08120A','#16341C'], gr:['#244A24','#143010'], pf:'#4A4A20', night:true,  decor:'trees',   enemies:['crow','crow','rusher','zombie'],   bossName:'保護林の番人',     bossArch:'G', bossColor:'#4AA040'},
  {name:'市民の森（夜・キャンプ）',sky:['#0A0A14','#1E2A1A'],gr:['#2A3A24','#16220F'], pf:'#4A3A20', night:true,  decor:'embers',  enemies:['rusher','crow','rusher','zombie'], bossName:'夜陰の影獣',       bossArch:'F', bossColor:'#7060A0'},
  {name:'新鎌ケ谷駅・東経140度線',sky:['#15263A','#4A6E8C'],gr:['#555560','#2E2E38'], pf:'#778', night:false, decor:'rails',   enemies:['rusher','crow','rusher','crow'],   bossName:'140度線の門番',    bossArch:'B', bossColor:'#50C0FF', bossFire:'aim'},
  {name:'市制記念公園',         sky:['#1E3050','#4A6A7A'], gr:['#4A4A52','#2A2A30'], pf:'#667', night:false, decor:'rails',   enemies:['rusher','rusher','crow','zombie'], bossName:'目覚めた黒鉄機関鬼',bossArch:'A', bossColor:'#888899'},
  {name:'魔王城',               sky:['#140A1A','#3A1A4A'], gr:['#3A2A4A','#221530'], pf:'#5A3A6A', night:true,  decor:'castle',  enemies:['rusher','crow','rusher','zombie'], bossName:'魔王',             bossArch:'H', bossColor:'#FF3060'},
];

// ── 各ステージのご当地PR（実在の名所紹介） ────────────────
export const STAGE_PR = [
  '江戸へ鮮魚を運んだ「木下街道」の宿場町',
  '安永5年(1776)建立 青銅の釈迦如来坐像',
  '江戸後期の信仰を伝える100基の庚申塔',
  '今も湧水が楽しめる 囃子水の湿地',
  '池と桜、野馬の親子像がある憩いの公園',
  '市内最大級 馬蹄形の縄文貝塚',
  '中世の遺構が眠る古刹のまわり道',
  '幕府の牧で野馬を導いた土手（国史跡）',
  '野馬を捕えた施設 小金牧で唯一現存（国史跡）',
  '大津川を望む中世の平山城跡',
  '幕末の志士をしのぶ碑と梵字の道標',
  '市内最古級の名主家（国登録有形文化財）',
  '木下街道に残る旧旅籠（国登録有形文化財）',
  '明治の初富開墾の苦難を伝える記念碑',
  '初富に語り継がれる池の伝承',
  '貴重な動植物が残る平地林',
  'キャンプもできる中沢の森林公園',
  '鉄道4線が交わる街 駅前に東経140度線',
  'D51蒸気機関車や飛行機が見られる公園',
  '梨と歴史のまち・鎌ケ谷を取り戻せ！',
];

export class Stage {
  constructor(stageNum, loop = 1) {
    this.stageNum = stageNum;
    this.loop     = loop;
    this.theme    = THEMES[(stageNum - 1) % THEMES.length];
    this.pr       = STAGE_PR[(stageNum - 1) % STAGE_PR.length];
    this.rows     = 17;
    // 後半ほど長く（96 → 172 タイル程度）
    this.cols     = 96 + (stageNum - 1) * 4;
    this.width    = this.cols * TILE_SIZE;

    const rng = mulberry32(stageNum * 1013 + 7);
    this.map         = this._buildMap(rng);
    this.enemySpawns = this._genEnemies(rng);
    this.chestSpawns = this._genChests(rng);

    this.bossArea   = (this.cols - 16) * TILE_SIZE;
    this.bossSpawnX = (this.cols - 8)  * TILE_SIZE;
    this.goalX      = (this.cols - 3)  * TILE_SIZE;

    // 中間チェックポイント（全ステージ）：地面が連続する中央付近の柱
    this.checkpointX = this._findCheckpoint();

    // ボススペック（2周目は高難度・最終面は真ボス）
    const loopHp = loop >= 2 ? 1.6 : 1.0;
    const isTrueBoss = loop >= 2 && stageNum === THEMES.length;
    this.bossSpec = {
      name:    isTrueBoss ? '真・魔王' : this.theme.bossName,
      arch:    isTrueBoss ? 'H' : this.theme.bossArch,
      color:   isTrueBoss ? '#FF1133' : this.theme.bossColor,
      hp:      Math.round((12 + stageNum * 2) * loopHp) + (isTrueBoss ? 30 : 0),
      shield:  this.theme.bossShield || false,
      fire:    this.theme.bossFire || undefined,
      minions: this.theme.minions || undefined,
      trueBoss: isTrueBoss,
    };

    // 背景装飾の固定配置
    this._stars = Array.from({length:70}, (_,i) => ({
      wx:(i*53+17)%this.width, wy:(i*37+10)%220, r:i%5===0?2:1 }));
    this._decorX = [];
    for (let x = 120; x < this.width; x += 220 + (rng()*120|0)) this._decorX.push(x);
    this._rain = Array.from({length:60}, () => ({x:Math.random()*CANVAS_W, y:Math.random()*CANVAS_H, s:6+Math.random()*6}));
  }

  // ── 中間チェックポイント位置（中央付近の地面） ─────────────
  _findCheckpoint() {
    let col = Math.floor(this.cols * 0.5);
    // 穴でない地面を探す
    for (let i = 0; i < 12; i++) {
      if (this.getTile(col, 14) === TILE.SOLID) break;
      col++;
    }
    return col * TILE_SIZE;
  }

  // ── マップ手続き生成 ───────────────────────────────────
  _buildMap(rng) {
    const { cols, rows } = this;
    const m = Array.from({length: rows}, () => new Uint8Array(cols));

    // 地面
    for (let r = 14; r < rows; r++)
      for (let c = 0; c < cols; c++) m[r][c] = TILE.SOLID;

    // 落とし穴（幅2〜3、後半ほど頻度UP。最初8・最後14タイルは安全）
    const pitChance = 0.4 + this.stageNum * 0.03;
    let c = 10;
    while (c < cols - 16) {
      if (rng() < pitChance) {
        const w = 2 + (rng() < 0.4 ? 1 : 0);     // 2〜3（ジャンプ可能幅）
        for (let i = 0; i < w; i++) { m[14][c+i]=0; m[15][c+i]=0; m[16][c+i]=0; }
        c += w + 4 + (rng()*5|0);
      } else {
        c += 6 + (rng()*5|0);
      }
    }

    // 浮き足場（一方通行）
    c = 5;
    while (c < cols - 12) {
      const w = 2 + (rng()*3|0);                 // 2〜4
      const r = 9 + (rng()*5|0);                 // row 9〜13
      for (let i = 0; i < w && c+i < cols; i++) m[r][c+i] = TILE.PLATFORM;
      c += w + 2 + (rng()*5|0);
    }
    return m;
  }

  // ── 敵スポーン生成（後半ほど多く・強い構成） ─────────────
  _genEnemies(rng) {
    const spawns = [];
    const list = this.theme.enemies;
    const count = Math.round((12 + this.stageNum * 2) * (this.loop >= 2 ? 1.4 : 1));
    for (let i = 0; i < count; i++) {
      const baseCol = 12 + Math.floor((this.cols - 28) * (i / count));
      const col  = baseCol + (rng()*4|0);
      const type = list[(rng()*list.length)|0];
      let row = 14;
      if (type === 'crow') row = 9 + (rng()*3|0);
      // 穴の上は避ける
      if (this.getTile(col, 14) === TILE.EMPTY && type !== 'crow') continue;
      spawns.push({ type, x: col*TILE_SIZE, y: row*TILE_SIZE });
    }
    return spawns;
  }

  // ── 宝箱生成 ────────────────────────────────────────────
  _genChests(rng) {
    const items = ['pear','umbrella','gold_armor','1up','trap','trap','gold_armor'];
    const chests = [];
    const n = 4 + (this.stageNum % 3);
    for (let i = 0; i < n; i++) {
      const col = 8 + Math.floor((this.cols - 24) * ((i+0.5)/n));
      if (this.getTile(col, 14) !== TILE.SOLID) continue;
      const item = i === 0 && this.stageNum === 1 ? 'pear'
                 : items[(rng()*items.length)|0];
      chests.push({ x: col*TILE_SIZE, y: 14*TILE_SIZE, item });
    }
    return chests;
  }

  // ── タイル取得 ─────────────────────────────────────────
  getTile(col, row) {
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols)
      return row >= this.rows ? TILE.SOLID : TILE.EMPTY;
    return this.map[row][col];
  }
  getTileAt(wx, wy) {
    return this.getTile(Math.floor(wx/TILE_SIZE), Math.floor(wy/TILE_SIZE));
  }

  // ── 背景描画 ───────────────────────────────────────────
  drawBackground(ctx, camX) {
    const th = this.theme;
    const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    if (th.night) {
      ctx.fillStyle = C.STAR;
      for (const s of this._stars) {
        const sx = ((s.wx - camX*0.15) % this.width + this.width) % this.width * (CANVAS_W/this.width);
        if (sx < 0 || sx > CANVAS_W) continue;
        ctx.fillRect(sx, s.wy, s.r, s.r);
      }
      // 月
      const moonX = (1800 - camX*0.08) % (CANVAS_W+60) - 30;
      ctx.fillStyle = C.MOON;
      ctx.beginPath(); ctx.arc(moonX, 60, 28, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = th.sky[0];
      ctx.beginPath(); ctx.arc(moonX+11, 53, 22, 0, Math.PI*2); ctx.fill();
    } else {
      // 昼：太陽
      const sunX = (1500 - camX*0.08) % (CANVAS_W+80) - 40;
      ctx.fillStyle = '#FFE9A0';
      ctx.beginPath(); ctx.arc(sunX, 70, 32, 0, Math.PI*2); ctx.fill();
    }

    this._drawDecor(ctx, camX, th.decor);
  }

  _drawDecor(ctx, camX, kind) {
    const groundY = 14 * TILE_SIZE;
    for (const wx of this._decorX) {
      const sx = wx - camX * 0.4;
      if (sx < -90 || sx > CANVAS_W + 90) continue;
      switch (kind) {
        case 'trees':   this._decTree(ctx, sx, groundY); break;
        case 'pillars': this._decPillar(ctx, sx, groundY); break;
        case 'rails':   this._decRail(ctx, sx, groundY); break;
        case 'pipes':   this._decPipe(ctx, sx, groundY); break;
        case 'gears':   this._decGear(ctx, sx, groundY); break;
        case 'castle':  this._decCastle(ctx, sx, groundY); break;
        case 'embers':  this._decPillar(ctx, sx, groundY, '#5A2A2A'); break;
        default:        this._decPillar(ctx, sx, groundY); break;
      }
    }
    if (kind === 'rain' || kind === 'embers') this._drawWeather(ctx, kind);
  }

  _decTree(ctx, sx, gy) {
    ctx.fillStyle = '#5C3D1E'; ctx.fillRect(sx-5, gy-88, 10, 88);
    for (const [dx,dy,r,clr] of [[0,-98,36,'#1A4A1A'],[-20,-110,24,'#163816'],[20,-106,24,'#163816']]) {
      ctx.fillStyle = clr; ctx.beginPath(); ctx.arc(sx+dx, gy+dy, r, 0, Math.PI*2); ctx.fill();
    }
    ctx.fillStyle = C.PEAR_CLR;
    for (let i=0;i<5;i++){ ctx.beginPath(); ctx.arc(sx+(i-2)*13, gy-92-(i%2)*16, 4, 0, Math.PI*2); ctx.fill(); }
  }
  _decPillar(ctx, sx, gy, clr='#6A6A5A') {
    ctx.fillStyle = clr;       ctx.fillRect(sx-12, gy-150, 24, 150);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(sx+4, gy-150, 8, 150);
    ctx.fillStyle = clr;       ctx.fillRect(sx-16, gy-158, 32, 12);
  }
  _decRail(ctx, sx, gy) {
    ctx.strokeStyle = '#8899AA'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx-60, gy-6); ctx.lineTo(sx+60, gy-6); ctx.stroke();
    ctx.fillStyle = '#554433';
    for (let i=-2;i<=2;i++) ctx.fillRect(sx+i*22-3, gy-10, 6, 8);
  }
  _decPipe(ctx, sx, gy) {
    ctx.fillStyle = '#445566'; ctx.fillRect(sx-60, gy-140, 18, 140);
    ctx.fillStyle = '#33444F'; ctx.fillRect(sx-60, gy-90, 120, 14);
    ctx.fillStyle = '#556677'; ctx.beginPath(); ctx.arc(sx-51, gy-83, 11, 0, Math.PI*2); ctx.fill();
  }
  _decGear(ctx, sx, gy) {
    ctx.save(); ctx.translate(sx, gy-90); ctx.rotate(performance.now()/2000);
    ctx.fillStyle = '#776655';
    for (let i=0;i<8;i++){ ctx.rotate(Math.PI/4); ctx.fillRect(-4, -34, 8, 12); }
    ctx.beginPath(); ctx.arc(0,0,24,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#554433'; ctx.beginPath(); ctx.arc(0,0,8,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }
  _decCastle(ctx, sx, gy) {
    ctx.fillStyle = '#2A1F3A'; ctx.fillRect(sx-30, gy-180, 60, 180);
    ctx.fillStyle = '#1A1228';
    for (let i=0;i<5;i++) ctx.fillRect(sx-30+i*14, gy-194, 8, 16);
    ctx.fillStyle = '#553355'; ctx.fillRect(sx-8, gy-120, 16, 30);
  }
  _drawWeather(ctx, kind) {
    if (kind === 'rain') {
      ctx.strokeStyle = 'rgba(150,180,220,0.5)'; ctx.lineWidth = 1;
      for (const d of this._rain) {
        ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x-3, d.y+d.s); ctx.stroke();
        d.y += 14; d.x -= 3;
        if (d.y > CANVAS_H) { d.y = -10; d.x = Math.random()*CANVAS_W; }
      }
    } else { // embers
      ctx.fillStyle = 'rgba(255,140,60,0.6)';
      for (const d of this._rain) {
        ctx.fillRect(d.x, d.y, 2, 2);
        d.y -= 4; d.x += Math.sin(d.y*0.05);
        if (d.y < -5) { d.y = CANVAS_H+5; d.x = Math.random()*CANVAS_W; }
      }
    }
  }

  // ── タイル描画 ─────────────────────────────────────────
  drawTiles(ctx, camX) {
    const th = this.theme;
    const sc = Math.max(0, Math.floor(camX/TILE_SIZE));
    const ec = Math.min(this.cols, Math.ceil((camX+CANVAS_W)/TILE_SIZE)+1);
    const useSpr = sprites?.ready;

    for (let row = 0; row < this.rows; row++) {
      for (let col = sc; col < ec; col++) {
        const tile = this.map[row][col];
        if (!tile) continue;
        const sx = col*TILE_SIZE - camX, sy = row*TILE_SIZE;

        if (tile === TILE.SOLID) {
          if (useSpr) {
            sprites.draw(ctx, SP.GROUND_TILE, sx, sy, TILE_SIZE, TILE_SIZE, false);
          } else {
            ctx.fillStyle = th.gr[0]; ctx.fillRect(sx, sy, TILE_SIZE, 5);
            ctx.fillStyle = th.gr[1]; ctx.fillRect(sx, sy+5, TILE_SIZE, TILE_SIZE-5);
            ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1;
            ctx.strokeRect(sx+0.5, sy+0.5, TILE_SIZE-1, TILE_SIZE-1);
          }
        } else if (tile === TILE.PLATFORM) {
          if (useSpr) {
            sprites.draw(ctx, SP.PLATFORM_TILE, sx, sy, TILE_SIZE, TILE_SIZE, false);
          } else {
            ctx.fillStyle = th.pf; ctx.fillRect(sx, sy, TILE_SIZE, 8);
            ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(sx, sy+8, TILE_SIZE, 5);
            ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(sx+2, sy+1, TILE_SIZE-4, 2);
          }
        }
      }
    }
  }

  drawGoal(ctx, camX) {
    const sx = this.goalX - camX;
    if (sx < -40 || sx > CANVAS_W+10) return;
    const gy = 14*TILE_SIZE;
    ctx.fillStyle = '#886622'; ctx.fillRect(sx-2, gy-120, 4, 120);
    ctx.fillStyle = '#FF4422'; ctx.fillRect(sx, gy-120, 36, 24);
    ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 10px monospace';
    ctx.fillText('GOAL', sx+4, gy-104);
  }

  // ── 中間チェックポイント（鳥居） ────────────────────────
  drawCheckpoint(ctx, camX, reached) {
    const sx = this.checkpointX - camX;
    if (sx < -40 || sx > CANVAS_W+40) return;
    const gy = 14*TILE_SIZE;
    const col = reached ? '#FF5533' : '#AA8866';
    // 鳥居
    ctx.fillStyle = col;
    ctx.fillRect(sx-22, gy-70, 44, 7);          // 笠木
    ctx.fillRect(sx-16, gy-60, 32, 4);          // 貫
    ctx.fillRect(sx-18, gy-70, 5, 70);          // 左柱
    ctx.fillRect(sx+13, gy-70, 5, 70);          // 右柱
    if (reached) {
      ctx.fillStyle = 'rgba(255,210,90,0.8)';
      ctx.font = 'bold 9px monospace';
      ctx.fillText('CHECK', sx-15, gy-76);
    }
  }
}
