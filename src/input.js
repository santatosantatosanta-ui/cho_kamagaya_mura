/**
 * input.js — キーボード（PC）とタッチ（スマホ）の両対応入力
 *
 * タッチ処理の設計：
 *   PointerEvents (pointerdown / pointerup / pointercancel) を使用。
 *   setPointerCapture でマルチタッチを正確に追跡
 *   （複数の指を同時に押しても、各指が独立して判定される）。
 */
export class Input {
  constructor() {
    this._keys      = {};
    this._prevKeys  = {};
    this._touch     = { left:false, right:false, down:false, jump:false, attack:false };
    this._prevTouch = { left:false, right:false, down:false, jump:false, attack:false };
    this._pauseReq  = false;
    this._muteReq   = false;

    // ── キーボード ────────────────────────────────────────
    window.addEventListener('keydown', e => {
      this._keys[e.code] = true;
      if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))
        e.preventDefault();
      if (e.code === 'KeyM') this._muteReq = true;
    });
    window.addEventListener('keyup', e => {
      this._keys[e.code] = false;
    });

    // ── タッチ / マウス ───────────────────────────────────
    this._bindAction('btn-left',   'left');
    this._bindAction('btn-right',  'right');
    this._bindAction('btn-down',   'down');
    this._bindAction('btn-jump',   'jump');
    this._bindAction('btn-attack', 'attack');

    // ポーズ
    this._bindOnce('btn-pause', () => { this._pauseReq = true; });

    // ミュート
    this._bindOnce('btn-mute', () => { this._muteReq = true; });
  }

  /**
   * ゲームボタン（押し続ける系）のバインド。
   * pointerdown → state=true、pointerup/cancel → state=false。
   * setPointerCapture でマルチタッチを正確に処理。
   */
  _bindAction(id, key) {
    const el = document.getElementById(id);
    if (!el) return;

    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      this._touch[key] = true;
    }, { passive: false });

    const off = () => { this._touch[key] = false; };
    el.addEventListener('pointerup',           off);
    el.addEventListener('pointercancel',       off);
    el.addEventListener('lostpointercapture',  off);

    // マウスフォールバック（PC でのデバッグ用）
    el.addEventListener('mousedown', e => { e.preventDefault(); this._touch[key] = true;  });
    el.addEventListener('mouseup',   ()  => { this._touch[key] = false; });
    el.addEventListener('mouseleave',()  => { this._touch[key] = false; });
  }

  /**
   * ワンショットボタン（ポーズ・ミュート）のバインド。
   */
  _bindOnce(id, fn) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', e => { e.preventDefault(); fn(); }, { passive: false });
    el.addEventListener('mousedown',   e => { e.preventDefault(); fn(); });
  }

  /** フレーム終端で呼ぶ：前フレーム状態を保存 */
  update() {
    this._prevKeys  = { ...this._keys };
    this._prevTouch = { ...this._touch };
  }

  // ── 内部ヘルパー ─────────────────────────────────────────
  _isDown(c)    { return !!this._keys[c]; }
  _just(c)      { return this._isDown(c) && !this._prevKeys[c]; }
  _touchJust(k) { return this._touch[k]  && !this._prevTouch[k]; }

  // ── 押しっぱなし ─────────────────────────────────────────
  get left()   { return this._isDown('ArrowLeft')  || this._isDown('KeyA') || this._touch.left;   }
  get right()  { return this._isDown('ArrowRight') || this._isDown('KeyD') || this._touch.right;  }
  get down()   { return this._isDown('ArrowDown')  || this._isDown('KeyS') || this._touch.down;   }
  get jump()   { return this._isDown('Space')      || this._isDown('ArrowUp') || this._isDown('KeyW') || this._touch.jump;   }
  get attack() { return this._isDown('KeyJ')       || this._isDown('KeyZ')    || this._isDown('KeyX') || this._touch.attack; }

  // ── 押した瞬間 ───────────────────────────────────────────
  get jumpPressed() {
    return this._just('Space') || this._just('ArrowUp') || this._just('KeyW')
        || this._touchJust('jump');
  }
  get attackPressed() {
    return this._just('KeyJ') || this._just('KeyZ') || this._just('KeyX')
        || this._touchJust('attack');
  }
  get pausePressed() {
    if (this._pauseReq) { this._pauseReq = false; return true; }
    return this._just('KeyP') || this._just('Escape');
  }
  get confirmPressed() {
    return this._just('Space') || this._just('Enter')
        || this._just('KeyZ')  || this._just('KeyJ')
        || this._touchJust('jump') || this._touchJust('attack');
  }
  get mutePressed() {
    if (this._muteReq) { this._muteReq = false; return true; }
    return false;
  }
}
