// ── キャンバス ──────────────────────────────────────
export const CANVAS_W = 960;
export const CANVAS_H = 540;

// ── タイル ──────────────────────────────────────────
export const TILE_SIZE = 32;
export const TILE = { EMPTY: 0, SOLID: 1, PLATFORM: 2 };

// ── 物理 ────────────────────────────────────────────
export const GRAVITY        = 1500;   // px/s²
export const MAX_FALL_SPEED = 900;
export const PLAYER_SPEED   = 215;
export const JUMP_VY        = -660;
export const DOUBLE_JUMP_VY = -580;

// ── プレイヤー ───────────────────────────────────────
export const ARMOR = { GOLD: 2, NORMAL: 1, UNDERWEAR: 0 };
export const PLAYER_W = 22;
export const PLAYER_H = 34;

// ── 武器 ────────────────────────────────────────────
export const WEAPON = { PEAR: 'pear', UMBRELLA: 'umbrella' };

// ── 敵 ──────────────────────────────────────────────
export const ENEMY_TYPE = { ZOMBIE: 'zombie', CROW: 'crow', RUSHER: 'rusher' };

// ── ゲーム状態 ───────────────────────────────────────
export const STATE = {
  TITLE:       'title',
  PLAYING:     'playing',
  PAUSED:      'paused',
  DYING:       'dying',
  STAGE_CLEAR: 'stageclear',
  SHOP:        'shop',
  GAME_OVER:   'gameover',
  ENDING:      'ending',
};

// ── スコア ───────────────────────────────────────────
export const SCORE = { ZOMBIE: 200, CROW: 150, RUSHER: 300, BOSS: 5000 };

// ── 梨コイン（通貨）獲得量 ───────────────────────────
export const COIN = { ZOMBIE: 8, CROW: 6, RUSHER: 12, BOSS: 120, CHEST: 25 };

// ── カラーパレット ───────────────────────────────────
export const C = {
  SKY_TOP:    '#0D1B2A',
  SKY_BOT:    '#1A3A5C',
  GROUND_TOP: '#4A6741',
  GROUND_MID: '#3D2B1F',
  PLATFORM:   '#8B6914',
  ARMOR_NORM: '#7788AA',
  ARMOR_GOLD: '#FFD700',
  ARMOR_UNDER:'#FFB6C1',
  ZOMBIE:     '#4A7A40',
  CROW_CLR:   '#1A1A2A',
  PEAR_CLR:   '#C8E060',
  UMBRELLA_C: '#FF6699',
  STAR:       'rgba(255,255,255,0.9)',
  MOON:       '#FFFFCC',
};
