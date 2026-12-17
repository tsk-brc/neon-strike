# NEON STRIKE

ネオン調エフェクト(グロー、グラデーション、パーティクル爆発、パララックス星空、画面シェイク)を使った縦スクロール宇宙シューティングゲーム。

- **TypeScript + Canvas 2D**(依存ライブラリなしの軽量実装)
- **Docker コンテナ**で動作(ローカルに Node 不要)
- **ブラウザ + アプリ両対応**: PWA として PC・スマホにインストール可能、オフラインでも動作
- **テストカバレッジ 100%**(lines / branches / functions / statements)。Docker ビルド中にテストが実行され、100% 未満ならビルド自体が失敗する

## 起動方法(Docker)

```bash
docker compose up --build
```

→ http://localhost:8080 を開く

ビルド中に `vitest run --coverage` が自動実行されます。

## アプリとしてインストール(PWA)

- **PC (Chrome / Edge)**: アドレスバー右端のインストールアイコンをクリック
- **Android**: メニュー →「ホーム画面に追加」
- **iOS (Safari)**: 共有 →「ホーム画面に追加」

インストール後はスタンドアロンのアプリとして起動し、Service Worker によりオフラインでもプレイできます。

## 操作方法

| 操作 | キーボード        | タッチ                                 |
| ---- | ----------------- | -------------------------------------- |
| 移動 | WASD / 矢印キー   | 画面をドラッグ(指の少し上に自機が追従) |
| 射撃 | Space / Z / Enter | タッチ中はオートファイア               |

敵は 3 種類: **drone**(直進)、**weaver**(壁で反射しながら回転落下)、**tank**(高耐久・自機狙い弾)。WAVE が進むほど敵が強く・速くなります。

## 開発(ローカルに Node がある場合)

```bash
npm install
npm run dev            # 開発サーバー
npm test               # テスト実行
npm run test:coverage  # カバレッジ計測(閾値 100%)
npm run build          # 型チェック + 本番ビルド
npm run lint           # ESLintで静的解析
npm run format         # Prettierで整形
npm run format:check   # 整形されているかを確認(書き換えない)
npm run ci             # 型チェック・静的解析・整形の確認・脆弱性チェック・テスト・ビルドをまとめて実行(CIのうちDockerビルド以外)
```

## 構成

```
src/
  core/        # 純粋ロジック(乱数注入で完全に決定的)
    rng.ts        # シード指定可能な PRNG
    entities.ts   # 敵・弾・パーティクル・星の生成
    collision.ts  # 当たり判定
    game.ts       # ゲーム状態・更新ループ
  render/
    renderer.ts   # Canvas 描画(ロジックと完全分離)
  input.ts     # キーボード + タッチ入力
  main.ts      # 起動処理(依存をすべて注入可能)
  entry.ts     # ブラウザ用エントリーポイント
tests/         # 全モジュールのテスト(72 件、カバレッジ 100%)
public/        # PWA マニフェスト・Service Worker・アイコン
```

描画とロジックを分離し、乱数・時間・DOM をすべて注入可能にすることで、モック Canvas と決定的乱数により全分岐をテストしています。

## ライセンス

[MIT](LICENSE)
