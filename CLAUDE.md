# CLAUDE.md

このリポジトリでClaude Codeが作業するときの前提。遊び方や起動の手順はREADMEにある。

## コマンド

```bash
npm run dev                         # 開発サーバー
npm test                            # テストをすべて実行
npx vitest run tests/game.test.ts   # 1ファイルだけ実行
npm run test:coverage               # テストとカバレッジ。100%を下回ると失敗する
npm run build                       # 型チェックと本番ビルド（dist/）
npm run lint                        # ESLint。型情報を使うルールも入っている
npm run format                      # Prettierで整形
npm run ci                          # CIのうちDockerビルド以外をまとめて実行する。PRを出す前に通す
docker compose up --build           # コンテナで起動する（http://localhost:8080）。ビルドの中でもテストが走る
```

Nodeのバージョンは`.node-version`にある。CIもここから読む。

## 構成

- `src/core/`: ゲームのロジック。乱数は`Rng`、経過時間は`Game.update(dt, input)`の`dt`として外から受け取り、`Math.random`・`Date`・DOMには触れない。テストでは`tests/helpers.ts`の`seq()`で乱数の並びを決める
- `src/render/renderer.ts`: Canvasへの描画だけを持ち、`Game`の状態は書き換えない。コンテキストは`Ctx2D`として受け取るので、テストでは`makeCtx()`のモックを渡す
- `src/input.ts`: キーボードとタッチの入力を`InputState`にまとめる
- `src/main.ts`: `boot(win)`で全体を組み立てる。`window`は使う部分だけを`BootWindow`として受け取るので、テストから偽物を渡せる。乱数のシードに`Date.now()`を使うのはここだけ
- `public/`: ビルドせずにそのまま配信する。`sw.js`（Service Worker）は手書きで、カバレッジの対象に入っていないので、変えたらブラウザで確かめる
- Dockerfileの1段目でテストとビルドをし、2段目のnginx（`nginx.conf`）で`dist/`を配信する

## 決まり

- カバレッジ（lines・branches・functions・statements）は100%から下げない。`src/`を変えたら、通らない分岐が残らないようにテストを足す
- `src/`・`index.html`・`public/`を変えたら、`public/sw.js`の`CACHE`の末尾の番号を1つ上げる。Service Workerが`index.html`もキャッシュから返すので、上げないと一度開いた端末では古い版が表示され続ける。ページの読み込みをネットワーク優先に直したら、この決まりは要らなくなる
- 配信するコードに依存ライブラリを入れない。`package.json`は`devDependencies`だけにする
- ゲームの挙動や見た目を変えたら、PCのキーボードとスマホのタッチの両方で確かめる
- Nodeのメジャーは、`.node-version`とDockerfileの`FROM node:`で揃える
- TypeScriptは、`package.json`の`~6.0.3`で6.0系に留めている。`typescript-eslint`が6.1未満にしか対応していないため。対応する範囲が広がったら、こちらも広げる
- コミットメッセージは英語で書く。PRの本文は日本語で、`.github/pull_request_template.md`の見出しに沿って書く
- mainにはPRからしか入れられず、CIの`lint`・`test`・`build`・`docker`が通る必要がある
