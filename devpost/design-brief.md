---
status: approved
---

# Design brief: EBIFRY GRAND PRIX AR

<!-- Filled in by plan-lens from the learner's interview. Use the learner's words. Mark any value they didn't choose as (default). -->

## The one spatial moment
レース最終周の接戦を、テーブルの上に広がる鶴舞公園のミニチュアサーキットを見下ろして観戦する場面。テーブルに少し顔を近づけ、噴水塔付近のカーブを火花を散らしてドリフトする4体のエビフライを好きな角度から見る。ピンチで選んだ推しの近くに順位と速度が出て、接戦のままゴールすると紙吹雪が舞い、勝者が発表される。

## Why it belongs on glasses
- Uses: draws in the world（テーブルがそのまま小さなレース会場になる）、leaves your body free（頭や身体を動かして自由な角度から観戦）
- Why it's better than the phone or laptop version: モニターで観戦するのとは違い、目の前に小さなレースの世界が存在しているように感じられる。視点はカメラ操作ではなく、自分が近づいたり回り込んだりして決める。

## Product or overlay
- Type: product（ミニチュアサーキットとレースそのものが体験）
- What the real version would sense: 現実のテーブル面
- Stand-in for the preview: 実寸の仮想テーブル（高さ約72cm (default)）をユーザーの正面・手前に置き、その天板の上にサーキットを配置する。シーン内で仮想テーブルだと一目で分かるようにする。

## Where things live
- Where the user is looking during the main task: 50〜70cm離れた位置から、テーブル上のサーキットを見下ろす。細部を見るときは顔を近づける。
- サーキット（ジオラマ）: 仮想テーブルの天板上。初期サイズは横30cm×奥行20cm。0.75倍／1倍／1.25倍／1.5倍で段階的に変えられる。鶴舞公園がモチーフで、噴水塔、奏楽堂、桜並木、バラ園、池、花壇を配置し、背景にSTATION Aiをモチーフにした建物を置く。
- エビフライ4体: コース上を走る。黄金色の衣と赤いしっぽを持ち、衣の先端を進行方向、しっぽを後方に向ける。車輪はなく、滑走する。全長はおよそ2.5〜3cm (default)。
- 順位表: サーキットの右側。コンパクトにまとめ、視野からはみ出さないようサーキットのすぐ近くに置く（横約8cm (default)）。
- 周回数とレース時間: サーキットの奥側。
- アイテム発動情報: アイテムを使った選手の近くに一時的に表示する。
- 注目選手の順位・速度・アイテム情報: 選択したエビフライの近く。
- 操作ボタン（START、＋、−、RESET、RETRY）: サーキットの手前側。
- 移動ハンドル: サーキットの土台に付ける。
- 表彰台: ゴール後、ミニチュアサーキットの近くに3Dで表示する。
- UIは視界に固定せず、すべてサーキットを基準にした空間UIにする。ジオラマを移動・拡大縮小すると一緒に動く。

## Hands and input
すべて片手のピンチ、つかむ、ドラッグで完結させ、Lens Studio Previewのマウス操作で確認できるようにする。
- レース開始: 手前のSTARTボタンをピンチすると、3・2・1・GOのカウントダウンが始まる。
- エビフライの選択: エビフライの上のプレイヤーマーカーをピンチするか、右側の順位表の行をピンチする。同じ選手をもう一度選ぶと解除される。
- 拡大・縮小: 手前の＋ボタン／−ボタンをピンチして段階的に変える。
- 移動: 土台の移動ハンドルを片手でつかみ、テーブル上でドラッグする。
- リセット: RESETボタンで初期位置と初期サイズに戻す。
- 再戦: レース終了後にRETRYボタンをピンチする。
- 誤操作を防ぐため、移動と拡大・縮小はレース開始前と終了後だけ行える。
- Targets are big and highlight when aimed at.（ボタンは約4cm角 (default)。マーカーは見た目より当たり判定を大きくする (default)）
- Voice (if any) and the button that does the same job: なし。
- 両手ジェスチャーは使わず、初心者や子どもでも直感的に操作できることを重視する。

## When things show
- スタート前: サーキット名、STARTボタン、拡大縮小ボタン、移動ハンドル、RESETボタン、簡単な操作説明（英語）を表示し、4体をスタート地点に並べる。
- START時: サイズ調整ボタンと操作説明を隠し、3・2・1・GOのカウントダウンを効果音つきで出す。
- レース中に常時表示するもの: 右側のコンパクトな順位表、周回数、レース時間。
- 未選択のエビフライ: 小さなプレイヤー識別マーカーだけを表示する。
- 選択したエビフライ: 発光リングと走行軌跡を出し、近くに順位、速度、アイテム情報を表示する。
- アイテム発動: 該当するエビフライの近くにアイコンとエフェクトを1〜3秒ほど出し、自然に消す。
- 追い抜き: 順位表を短時間強調して更新する。
- 最終周: FINAL LAPを一時的に表示し、専用の効果音を鳴らす。BGMを少し盛り上げる。
- ゴール後: 速度表示とアイテム情報を隠す。3D表彰台に上位3体を並べ、優勝者の周りに紙吹雪と黄金色のエフェクトを出し、勝利のファンファーレを鳴らす。最終順位、ゴールタイム、RETRYボタン、RESETボタンを表示し、拡大縮小・移動を再び有効にする。
- If something needs attention out of view: 推しの追い抜き、アイテム発動、首位交代、最終周、ゴールのときだけ短い効果音を鳴らす。可能なら出来事が起きた位置から鳴る空間オーディオにし、できなければ通常の効果音で代用する。それ以外の出来事では鳴らさない。
- 全体を通して、AR空間を大量の文字やUIで埋めず、ミニチュアとレースを主役にする。

## Race settings
- SPECS版単体で動作する（外部連携なし）。CPU4体。プレイヤー操作の車両はない。
- 3周、約60〜90秒。コースは鶴舞公園サーキットの1種類。
- 言語は英語。余裕があれば日本語への切り替えにも対応する。
- コース上にアイテムボックスを置く（1周あたり2〜3か所 (default)）。取得するとランダムな効果がすぐに発動し、走行性能や順位に実際に影響する。
  - 揚げたてブースト: 一時的に加速する。
  - 衣バリア: 妨害を無効にする。
  - レモンショック: ライバルを減速させる。
  - タルタルトラップ: コース上に置き、踏んだ選手の滑走を妨害する (default)。
  - 巨大エビフライ: 一時的に巨大化する（触れた相手をはじく (default)）。
  - 冷凍エビフライ: 一時的に減速させる（対象は前方のライバル (default)）。
- まずはこの6種類を実装し、余裕があれば追加する。

## Done criteria
Each one can be checked in Lens Studio's preview.
1. **卓上ARサーキットの表示・観戦:** 仮想テーブル上に、鶴舞公園をモチーフにした立体的なミニチュアサーキットが表示される。視点を動かしてもコースは空間に固定されたままで、上から見渡したり、近づいて細部を観戦したりできる。拡大・縮小・移動・リセットも操作できる。
2. **レース開始・走行:** STARTボタンをピンチすると、3・2・1・GOのカウントダウンと効果音のあとに4体のエビフライが走り出す。エビフライは衣の先端を進行方向、赤いしっぽを後方に向け、車輪なしで滑走する。火花とドリフトの演出があり、追い抜きで順位が変わる。
3. **選手選択・空間UI:** マーカーまたは順位表をピンチすると、その選手を選択できる。選択した選手の近くに順位、速度、アイテム情報が表示され、発光リングと走行軌跡で見分けられる。もう一度選ぶと解除される。
4. **ランダムアイテム・最終周:** アイテムを取得するとランダムな効果がすぐに発動し、走行性能や順位に実際に影響する。発動はエフェクトと効果音で確認できる。最終周ではFINAL LAPの表示と効果音が出る。
5. **ゴール・表彰・再戦:** 全選手がゴールすると、正しい最終順位とゴールタイムが表示される。上位3体が表彰台に並び、紙吹雪と勝利のファンファーレが出る。RETRYボタンをピンチするとレース状態が正しく初期化され、再戦できる。

## Out of scope
- スマートフォンを傾けて操作するUnity・ブラウザ版の4人対戦レースとのリアルタイム連携（将来の構想）。
- プレイヤー自身がエビフライを操作すること（今回は観戦のみ）。
- 現実のテーブルの認識（プレビューでは仮想テーブルで代用する）。
- 両手ジェスチャー、音声操作、複数人での共有、セッションをまたいだ記録。
- 過剰なプレイテスト（公式スキルが求める検証は行う）。

## Risks and open questions
- 30cm×20cmのジオラマ上の約3cmのエビフライや文字が、実機でどれくらい読めて選べるかは「feel unproven」。プレビューで確かめ、必要なら初期倍率を1.25倍にする。
- 空間オーディオで方向が分かるかはプレビューでは確かめにくい。通常の効果音での代用を許容する。
- 鶴舞公園の名所やSTATION Aiは「モチーフ」として再現する。実在のロゴや看板の文字は使わない (default)。
- 参考資料と既存の3D素材は、制作指示のときに別途指定される。届くまではCLADが生成した素材かプリミティブで作る。

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources


---
## Post-build addendum — photoreal polish (2026-12-07)
This addendum does not change the approved brief above. It records what was polished after the build.

- **Visuals:**
  - Meshy photoreal ebi-fry, fountain tower, bandstand, sakura and trophy, optimized in Blender.
  - CC0 PBR ground, a code-built stone podium and a dark walnut table.
  - Title fix and control-panel placement.
- **Unchanged:** the race simulation, items, selection, standings, scale/move/reset, RETRY and the 5 LEAF tests (still pass).
- **Link with the normal (Unity/web) version: investigated only, not implemented.**
  - The normal version's Node server (`Server/lib/sim.js`) already broadcasts `{t:'state', st, rt, cd, laps, r:[{x, z, h, sp, lap, rk, it, fin…}]}` snapshots (per-racer position and heading in course metres) over WebSocket.
  - It can be exposed over HTTPS/WSS with `PUBLIC_URL` (for example a Cloudflare tunnel).
  - It uses the same `course.json` the Lens' `CourseData.ts` was converted from.
  - A future "Live Spectator" Lens mode could open a `wss://` socket (Specs InternetModule / WebSocket), follow the state messages, and map each racer's course x/z onto the Lens diorama with the same transform `CourseData.ts` uses.
  - That needs: a spectator-only message on the server, a stable public WSS URL, and Specs device testing.
  - Effort is estimated at 1–2 days. It is left as future work and is not claimed anywhere in the submission.

## Addendum 2 (2026-12-07): link to the normal version
- The normal (browser) version now has a read-only `spectator` role and a live 3D spectator page `/watch` (branch `polish/multiplayer`). Its state frames use the same `course.json` metres as this Lens.
- **The Specs live spectator mode is not implemented.** It needs `InternetModule` WebSocket over `wss://` with a valid certificate (a public tunnel), plus device testing. That could not be done reliably before the deadline. The submitted Lens is the stand-alone CPU table race. The design is in the normal-version repo `Docs/SPECS_LIVE_LINK.md`.
