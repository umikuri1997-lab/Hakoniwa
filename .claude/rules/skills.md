---
paths:
  - "js/**"
  - "index.html"
  - "tools/art/**"
---
# スキルのえらび方（もとは CLAUDE.md）

- ゲーム作りとUIのスキルは、その作業に合う物を1つ（多くて2つ）だけ読む。ぜんぶまとめて読まない（クレジットをおさえる。持ち主がきめた）。どれも、このゲームの見た目の決まり（角丸・なめらかな影・グラデーション・フォントえらび・なめらかな動きなどは使わない）とぶつかる所は使わない。ぶつかったら `CLAUDE.md` が先。
  - `sakurai`：ゲームのレビュー・改善案、手ごたえ・テンポ・導入・難しさ・ごほうび。
  - `game-ui-basics`：ゲームの画面（上の欄・メニュー・もちもの・知らせ）の置き場所・手がかり・操作の手間・待ち・足りないときのもどり方、UIの演出えらび。
  - `emil-design-eng`：おしたときの手ごたえ・出る所と消える所。`motion-design`：動きの時間・ためと余韻・ずらし方。
  - `make-interfaces-feel-better`：数字の幅・おせる所の広さ・目で見たまん中。`web-design-guidelines`：さわれる所の大きさ・スマホの指・うごきをへらす設定・読みやすさ。`unslop`：UIを見なおすものさし（わくはしずかに・目立つ物はしぼる・直す順番。CC BY 4.0 なので作者名をのこす）。
  - `sakurai`（kociden/sakurai-skill）と `game-ui-basics`（csoda/game_ui_basics）はライセンスがないので、このリポジトリに写さず、クラウドの環境のセットアップで毎回 `~/.claude/skills/` に入れる（ないときは、そのもとから入れる）。ほかは `.claude/skills`。
- PRの文・ゲームの画面の文（セリフ・説明・知らせ）・長い説明の文を書く・直すときは `nihongo`（`.claude/skills/nihongo`、もとは AnIT012/nihongo、MIT）を読む。チャットのふつうの返事では読まない（クレジットをおさえる。持ち主がきめた）。ゲームの文は、ひらがなを多め・（）の注意書きを書かない・せいれいを「子」と書かない など、`CLAUDE.md` の決まりが先。
- `survival-crafting`・`game-ai`・`dialogue-systems`・`performance-optimization`（`.claude/skills`。もとは gamedev-skills/awesome-gamedev-agent-skills、Apache-2.0。LICENSE・NOTICE をのこす。持ち主がえらんだ4つ）は、合う作業のときだけ1つ読む。エンジン（Godot・Unity など）のコードは使わず、考え方だけ使う。
  - `survival-crafting`：あつめる・レシピ・くさる・ほしいもの・拠点の作りと、そのテスト。`game-ai`：せいれい・コワイノの動き（状態のきりかえ・見る・見失ったらさがす・道さがし）。`dialogue-systems`：会話・クエストの分岐を表にしてたしかめる。`performance-optimization`：重さは計ってから直す・描く回数をへらす・つかいまわす。
  - 使わない所：スキルの中の「目安の数字」「〜倍」や、`"gold - 50"` のように式を文字で書く形（数字は実数で表に書く）・古いセーブの移行。
- 効果音を lumina-sfx でさがす・作るときは `lumina-sfx`（`.claude/skills/lumina-sfx`。本体は `tools/sound/lumina/setup.sh` でとってくる。もとは LuminaBench/lumina-sfx、コードは MIT・音は Lumina Open Game Audio License 1.0）を読む。
