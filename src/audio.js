/**
 * audio.js
 * BGM: MP3ファイルを HTML Audio API でループ再生。
 *   Kamagaya_Daibutsu.mp3   → タイトル
 *   Kamagaya_Quest.mp3      → 通常ステージ (ST1〜17)
 *   Kamagaya_Beast_Clash.mp3→ 終盤ステージ (ST18〜20) & 2周目
 *   Kamagaya_Dash.mp3       → ボス戦
 *   Kamagaya_no_Ashita.mp3  → エンディング
 *
 * SE: Web Audio API で合成（外部ファイル不要）。
 */
export class AudioManager {
  constructor() {
    // ── Web Audio API（SE用） ──────────────────────────────
    try {
      this._ac     = new (window.AudioContext || window.webkitAudioContext)();
      this.enabled = true;
    } catch { this.enabled = false; }

    // ── BGM テーブル ──────────────────────────────────────
    this._bgmTable = {
      title:  'assets/audio/Kamagaya_Daibutsu.mp3',
      stage:  'assets/audio/Kamagaya_Quest.mp3',
      boss:   'assets/audio/Kamagaya_Dash.mp3',
      ending: 'assets/audio/Kamagaya_no_Ashita.mp3',
      final:  'assets/audio/Kamagaya_Beast_Clash.mp3',  // 終盤・2周目
    };

    this._bgmAudio   = null;   // 現在再生中の Audio 要素
    this._bgmCurrent = null;   // 現在の BGM キー
    this._bgmVolume  = 0.55;
    this._seVolume   = 1.0;
    this._muted      = false;

    // Audio要素をプリロードして素早く切り替えられるようにする
    this._audios = {};
    for (const [key, src] of Object.entries(this._bgmTable)) {
      const a = new Audio(src);
      a.loop   = true;
      a.volume = this._bgmVolume;
      a.preload = 'auto';
      this._audios[key] = a;
    }
  }

  // ── AudioContext を resume（最初のユーザー操作後に呼ぶ） ──
  resume() {
    if (this._ac?.state === 'suspended') this._ac.resume();
  }

  // ── BGM 再生 ──────────────────────────────────────────────
  /**
   * @param {string} key - 'title' | 'stage' | 'boss' | 'ending' | 'final'
   */
  playBGM(key) {
    if (this._bgmCurrent === key) return;   // 同じ曲なら何もしない
    this._stopBGM();
    this._bgmCurrent = key;
    if (this._muted) return;
    const a = this._audios[key];
    if (!a) return;
    a.currentTime = 0;
    a.volume = this._bgmVolume;
    a.play().catch(() => {
      // ブラウザのオートプレイ制限で失敗しても無視
    });
    this._bgmAudio = a;
  }

  _stopBGM() {
    if (this._bgmAudio) {
      this._bgmAudio.pause();
      this._bgmAudio.currentTime = 0;
      this._bgmAudio = null;
    }
    this._bgmCurrent = null;
  }

  stopBGM() { this._stopBGM(); }

  /** BGMのミュート切り替え */
  toggleMute() {
    this._muted = !this._muted;
    if (this._muted) {
      if (this._bgmAudio) this._bgmAudio.pause();
    } else {
      if (this._bgmCurrent) {
        const key = this._bgmCurrent;
        this._bgmCurrent = null;
        this.playBGM(key);
      }
    }
    return this._muted;
  }

  get muted() { return this._muted; }

  // ── SE（Web Audio API 合成） ──────────────────────────────
  _tone(freq, dur, type = 'square', vol = 0.25, delay = 0) {
    if (!this.enabled) return;
    try {
      const t   = this._ac.currentTime + delay;
      const osc = this._ac.createOscillator();
      const g   = this._ac.createGain();
      osc.connect(g); g.connect(this._ac.destination);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(vol * this._seVolume, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.start(t); osc.stop(t + dur + 0.01);
    } catch { /* ignore */ }
  }

  _sweep(f1, f2, dur, type = 'square', vol = 0.25) {
    if (!this.enabled) return;
    try {
      const t   = this._ac.currentTime;
      const osc = this._ac.createOscillator();
      const g   = this._ac.createGain();
      osc.connect(g); g.connect(this._ac.destination);
      osc.type = type;
      osc.frequency.setValueAtTime(f1, t);
      osc.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(vol * this._seVolume, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.start(t); osc.stop(t + dur + 0.01);
    } catch { /* ignore */ }
  }

  jump()        { this._sweep(280, 520, 0.12); }
  doubleJump()  { this._sweep(400, 700, 0.12); }
  attack()      { this._tone(180, 0.06, 'sawtooth', 0.18); }
  playerHit()   {
    this._sweep(600, 200, 0.15, 'sawtooth', 0.3);
    this._tone(100, 0.2, 'sawtooth', 0.2, 0.15);
  }
  playerDie()   {
    [0,1,2,3,4,5].forEach(i => this._tone(400 - i*50, 0.1, 'square', 0.25, i*0.1));
  }
  enemyDie()    {
    this._sweep(800, 400, 0.08, 'square', 0.2);
    this._tone(300, 0.06, 'square', 0.15, 0.08);
  }
  itemGet()     { [400,500,640,800].forEach((f,i) => this._tone(f, 0.07, 'sine', 0.2, i*0.07)); }
  bossHit()     { this._tone(80, 0.2, 'square', 0.4); }
  bossAppear()  { [200,300,150,400].forEach((f,i) => this._tone(f, 0.12, 'sawtooth', 0.3, i*0.1)); }
  stageClear()  {
    const melody = [523, 659, 784, 1047];
    melody.forEach((f,i) => this._tone(f, 0.15, 'sine', 0.3, i*0.15));
  }
  openChest()   { this._sweep(300, 600, 0.1, 'sine', 0.2); }
}
