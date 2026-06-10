# 超・鎌ケ谷村 — ChatGPT 画像生成プロンプト（まとめて生成版）

必要な画像は **たった2枚** です。それぞれ下のプロンプトを ChatGPT（GPT-4o / DALL-E 3）に
そのまま貼り付けて生成してください。1プロンプト = 1画像で、全キャラクター・全アニメーション
フレームがまとめて1枚に出力されます。

| 生成する画像 | 内容 | サイズ |
|---|---|---|
| ① `character_sheet.png` | プレイヤー3種＋雑魚敵3種 | 512 × 384 px（64pxセル・8列×6行） |
| ② `boss_sheet.png` | ボス8体（全アーキタイプ） | 512 × 512 px（64pxセル・8列×8行） |

生成 → `assets/images/` に保存 → ゲームを開くだけで自動でアニメーションします
（コード変更不要・画像が無ければ既存ドット絵に自動フォールバック）。

---

## 🎨 プロンプト①：キャラクターシート（character_sheet.png）

> 以下をすべてコピーして ChatGPT に貼り付けてください。

```
Create a single 16-bit SNES-style pixel art SPRITE SHEET as one image.

OVERALL LAYOUT:
- One image containing a grid of 8 columns × 6 rows = 48 sprite cells.
- Every cell is exactly the same size (square). Cells are evenly spaced in a perfect grid.
- Pure WHITE (#FFFFFF) background everywhere, including between cells.
- All characters are SIDE-VIEW and FACE RIGHT.
- Style: crisp hard pixels, bold 2-pixel black outlines, NO anti-aliasing, NO gradients, limited vivid palette.
- Theme: a retro Japanese action game set in Kamagaya City (a town famous for PEARS / 梨).
- Keep each character horizontally centered in its cell and standing on the cell's bottom.
- Keep the SAME character design consistent across all 8 frames in its row.

ROW 1 (top row) — HERO "PEAR KNIGHT" in STEEL-BLUE armor:
  A medieval knight whose helmet has a small green PEAR as its crest, a pear emblem on the chest plate, and a round shield with a pear symbol. Holds a glowing pear orb.
  8 frames left to right: [idle stance] [idle breathing] [walk 1] [walk 2] [walk 3] [walk 4] [jumping, knees up] [attacking, throwing pear forward]

ROW 2 — SAME knight but in shining GOLDEN armor (all gold metal, brighter, glowing pear crest):
  Same 8 poses: [idle] [idle] [walk 1] [walk 2] [walk 3] [walk 4] [jump] [attack]

ROW 3 — SAME knight but WITHOUT armor, wearing only white underwear with a tiny pear print, helmet still on, looking embarrassed (comedic, like Arthur from Ghosts'n Goblins):
  8 poses: [idle] [idle] [walk 1] [walk 2] [walk 3] [walk 4] [jump] [hurt with X eyes]

ROW 4 — ZOMBIE enemy (Edo-period undead in a tattered dark-green kimono, pale green rotting skin, sunken glowing red eyes, mouth stitched shut, arms outstretched forward):
  8 poses: [standing sway 1] [standing sway 2] [shamble walk 1] [shamble walk 2] [shamble walk 3] [shamble walk 4] [lunging forward both arms] [recoiling hurt]

ROW 5 — GIANT CROW enemy (large black yokai crow, glossy black feathers with blue sheen, glowing amber-red eyes, orange beak, sharp talons):
  8 poses: [flap wings up] [flap wings level] [flap wings down] [flap wings rising] [diving 1 tilted down] [diving 2 near vertical talons forward] [hurt tumbling] [screeching, wings spread wide, beak open]

ROW 6 (bottom row) — RUSHER GOBLIN enemy (small stocky purple oni demon, two bone-white horns, fanged grin, orange glowing eyes, torn brown loincloth, angry V eyebrows):
  8 poses: [idle crouch 1] [idle crouch 2] [charge run 1 leaning] [charge run 2 low sprint] [charge run 3 full speed] [charge run 4 speed lines] [hurt launched back] [skidding to a stop surprised]

Output as a clean pixel-art sprite sheet on a pure white background, grid-aligned.
```

**生成後にやること**
- 画像を **512×384px にリサイズ**（または近いサイズに整える）して `character_sheet.png` として保存
- 白背景の透過処理（下記スクリプト）

---

## 🐉 プロンプト②：ボスシート（boss_sheet.png）

> 以下をすべてコピーして ChatGPT に貼り付けてください。

```
Create a single 16-bit SNES-style pixel art BOSS SPRITE SHEET as one image.

OVERALL LAYOUT:
- One image containing a grid of 8 columns × 8 rows = 64 sprite cells.
- Every cell is exactly the same square size, evenly spaced in a perfect grid.
- Pure WHITE (#FFFFFF) background everywhere.
- All bosses are SIDE-VIEW and FACE RIGHT (except the seated statue and the giant, which may face forward).
- Style: crisp hard pixels, bold 2-pixel black outlines, NO anti-aliasing, NO gradients, dramatic vivid palette.
- Theme: bosses of a retro Japanese action game set in Kamagaya City (history, pears, wild horses, temples).
- Each boss fills its row with 8 animation frames, in this exact order:
  [idle 1] [idle 2] [attack 1] [attack 2] [attack 3] [special move] [hurt] [defeated/death]
- Keep each boss design consistent across all 8 frames of its row.

ROW 1 — "SWORD WRAITH": a translucent pale-blue Edo-period samurai GHOST holding a katana, lower body fading into mist, hollow eyes with blue flames.
ROW 2 — "BRONZE BUDDHA SHADOW": a dark silhouette of a seated giant Buddha statue, charcoal-black with teal patina, a glowing cyan third eye on the forehead that fires beams (this boss stays seated / does not walk).
ROW 3 — "LAKE SPIRIT HERON": a spectral giant white heron/crane with glowing cyan beak tip, semi-transparent wings made of light and water, trailing water droplets.
ROW 4 — "CASTLE LORD": a massive armored undead samurai general, rusty battle-damaged iron armor, horned kabuto helmet, skeletal face with burning red eyes, huge iron club and a stone tower shield.
ROW 5 — "BLUE VAJRA DEITY": a fierce SIX-ARMED stone deity with bright azure-blue skin, wild dark hair, white staring eyes with red pupils, fangs, holding sacred weapons, crackling blue electricity.
ROW 6 — "WATER ONI": a fluid translucent blue-green water demon, humanoid but with rippling liquid edges, hollow white glowing eyes, wearing a half-dissolved navy festival happi coat, surrounded by water droplets.
ROW 7 — "GREAT NYUDO MONK": an enormous bald monk yokai with a huge round head and wide grinning face, blue-grey wet skin, tiny black pupils in huge white eyes, tattered black robe, rising from dark pond water (show upper body, water at the bottom of the cell).
ROW 8 (bottom) — "DEMON LORD" (final boss): a towering demon warlord in dark crimson-black armor, large horned oni-mask helmet, burning orange eyes, huge bat/shadow wings, holding a flaming naginata halberd, crackling with dark energy.

Each row: [idle 1] [idle 2] [attack 1] [attack 2] [attack 3] [special] [hurt] [defeated].
Output as a clean grid-aligned pixel-art sprite sheet on a pure white background.
```

**生成後にやること**
- 画像を **512×512px にリサイズ** して `boss_sheet.png` として保存
- 白背景の透過処理（下記スクリプト）

---

## 🛠 仕上げ：白背景を透過にしてリサイズ

ChatGPT は白背景・大きめサイズで出力されるので、下のスクリプトで
「純白を透明化」しつつ正確なセルサイズ（64px グリッド）にリサイズします。

```python
# fix_sheet.py   （Pillow が必要: pip install pillow）
from PIL import Image
import sys

# 使い方:
#   python fix_sheet.py character_sheet_raw.png character_sheet.png 512 384
#   python fix_sheet.py boss_sheet_raw.png      boss_sheet.png      512 512
def fix(src, dst, W, H):
    img = Image.open(src).convert("RGBA")
    img = img.resize((W, H), Image.NEAREST)   # 64pxグリッドに合わせる
    out = []
    for r, g, b, a in img.getdata():
        out.append((255, 255, 255, 0) if (r > 240 and g > 240 and b > 240) else (r, g, b, a))
    img.putdata(out)
    img.save(dst)
    print("saved:", dst, (W, H))

if __name__ == "__main__":
    fix(sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]))
```

> ⚠️ ChatGPT の画像生成はピクセル単位でグリッドがピッタリ揃わないことがあります。
> その場合は、生成画像を一度 1024×768 / 1024×1024 くらいで受け取り、
> 画像編集ソフト（GIMP / Photopea など無料可）で 8×6 または 8×8 のグリッドに
> 合わせてセルを整え、最後に上のスクリプトで 512×384 / 512×512 へ書き出すと綺麗に揃います。

---

## 📁 最終的な配置

```
cho-kamagaya-mura/
└── assets/images/
    ├── character_sheet.png   ← プロンプト①（512×384）
    ├── boss_sheet.png        ← プロンプト②（512×512）
    ├── sprites.png           （既存・アイテム/タイル/弾に流用）
    └── title_bg.png          （既存）
```

この2枚を置くだけで、プレイヤー・敵・ボスがアニメーション表示されます。
歩行は4フレーム、待機は2フレーム、攻撃・被弾なども状態に応じて自動で切り替わり、
「キャラが動いているように」見えます。画像が無い／読み込み失敗時は、
これまでの自作ドット絵（`sprites.png`）に自動で切り替わるので安全です。

---

## 🎞 各シートのフレーム対応表（コード側 src/sprites_anim.js と一致）

### character_sheet.png（8列 × 6行, 64px）

| 行 | キャラ | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|----|--------|---|---|---|---|---|---|---|---|
| 0 | 勇者 通常鎧 | idle | idle | walk | walk | walk | walk | jump | attack |
| 1 | 勇者 黄金鎧 | idle | idle | walk | walk | walk | walk | jump | attack |
| 2 | 勇者 下着 | idle | idle | walk | walk | walk | walk | jump | hurt |
| 3 | ゾンビ | stand | stand | walk | walk | walk | walk | lunge | hurt |
| 4 | カラス | fly | fly | fly | fly | dive | dive | hurt | screech |
| 5 | ラッシャー | idle | idle | charge | charge | charge | charge | hurt | skid |

### boss_sheet.png（8列 × 8行, 64px）

| 行 | ボス | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|----|------|---|---|---|---|---|---|---|---|
| 0 | A 突進（辻斬りの亡霊） | idle | idle | atk | atk | atk | special | hurt | death |
| 1 | B 砲台（青銅大仏の影） | idle | idle | atk | atk | atk | special | hurt | death |
| 2 | C 飛行（湖畔の水鳥霊） | idle | idle | atk | atk | atk | special | hurt | death |
| 3 | D スラム（佐津間城主） | idle | idle | atk | atk | atk | special | hurt | death |
| 4 | E 召喚（青面金剛） | idle | idle | atk | atk | atk | special | hurt | death |
| 5 | F 分身（囃子水の水鬼） | idle | idle | atk | atk | atk | special | hurt | death |
| 6 | G 巨大（入道池の大入道） | idle | idle | atk | atk | atk | special | hurt | death |
| 7 | H 最終（魔王） | idle | idle | atk | atk | atk | special | hurt | death |

> 20体のボスは8アーキタイプ（A〜H）を共有しているため、ボスは8行で全種をカバーします。
> 2周目の「真・魔王」も行7（H 最終）を流用します。
