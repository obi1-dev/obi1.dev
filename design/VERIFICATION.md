# B 方針の実装・検証記録

2026-11-16

## 2026-11-18 のプロフィール画像

- ユーザー提供PNGを `src/assets/obi1-profile.png` に保存。元ファイルとSHA-256が一致し、原寸1146×1146の画像を保持。
- トップのプロフィールと全記事の執筆者カードに共通画像を追加。全身を切らず72px角で表示し、Astroで144px角のWebP（約1KB）を生成して配信。
- 同じ画像から32pxのPNG / ICOと180pxのApple用アイコンを作成。Layoutの参照先も更新。
- `pnpm run build:ci` と `node design/verify-og.mjs` が成功。プロフィール画像の読み込みも既存のブラウザ検証に追加。

## 2026-11-17 のデザイン修正

- 768px以上のヒーローは一列・中央揃えに変更し、SPの左揃えは維持。
- 全公開記事の本文直後に固定の執筆者カードを追加。白地と細い罫線でトップとトーンを揃え、紹介データはトップと共通化。
- `design/verify.mjs` にPCヒーローの中央揃えと全記事での執筆者カードの存在確認を追加。実画面は `screenshots/author-390.png` / `author-1280.png` に保存。

### OG画像

- 既存のトップ・記事OG画像を共通テンプレートで生成するようにし、白地・墨色・青灰色・細い罫線に統一。丸いカード・紫のグラデーションを削除。
- トップはサイト名と職種を中央配置。記事は左揃えのタイトル、下部にタグと公開日を表示。実際の長い日本語タイトルと短いタイトルを目視確認。
- OGとTwitterの画像参照を揃え、1200×630の寸法・PNG形式・代替テキストを設定。画像パスは維持し、デザイン版のクエリを付与。
- `pnpm run build:ci` と `node design/verify-og.mjs` が成功。トップ＋全11記事の画像形式・寸法・白背景・メタデータの参照先を検証し、トップの文字の中央配置も確認。
- 確認用画像: `screenshots/og-home.png`、`og-article.png`、`og-article-long.png`。

## 基準と実装範囲

- 基準: `mockups/b-editorial.png`、`mockups/b-editorial-sp.png`、ルートの `DESIGN.md`。
- 白地、墨色の文字、青灰色のリンク、細い罫線、文字の強弱を採用。
- トップは自己紹介・公開記事一覧・実在する制作物（本サイト）・プロフィール。記事本文の内容と既存 URL を維持。
- 記事は左揃えのヘッダー、PC の横目次、狭い画面の折りたたみ目次。見出しは Markdown の render 結果から取得。
- 自己紹介は 300ms / 6px の登場、リンクは 150ms、メニュー・目次は 200ms の開閉。CSS と標準 Web Animations API を使用し、アプリ依存を追加していない。
- ダークモード切替と初期テーマ適用を削除。OS がダーク設定でもライト表示。
- 仮実績を公開しないため、生成画像の制作物名は流用していない。記事数・タイトル長も実データに合わせ、生成画像とのピクセル一致は求めていない。

## 検証結果

- `pnpm check`: 成功。Astro エラー・警告なし。既存の外部スクリプトのヒント2件、既存 remark プラグインの lint 警告2件は残る。
- `pnpm build`: 成功。13ページを静的生成。
- `git diff --check`: 成功。
- `design/verify.mjs` をビルド済みサイトの Chrome で実行: 成功。
- トップと代表記事を 320 / 375 / 390 / 768 / 1280px で確認。全11記事についても 320 / 1280px でページの横はみ出しなし。
- 全記事の目次リンクが実在する見出し ID に対応。
- メニューの Enter / Escape、閉じた後のフォーカス、記事目次のリンク先フォーカスと閉じた後のスクロール位置を確認。
- reduced motion 時に登場演出を無効化し、開閉を即時実行。JavaScript 無効でも記事を読め、ネイティブのメニューを開閉できる。
- クライアント例外なし。検証時は既存の外部トラッキング通信をブロック。
- 独立コードレビューで重大・中程度の指摘なし。補助文字サイズの指摘は 13px 以上へ修正。

## 再現

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm build
pnpm preview --host 127.0.0.1 --port 4322
```

Playwright と Chrome を利用できる環境で、以下を別プロセスから実行する。検証ツールはアプリの package.json に追加していない。

```sh
QA_BASE_URL=http://127.0.0.1:4322 \
PLAYWRIGHT_MODULE=/private/tmp/obi1-design-qa/node_modules/playwright/index.mjs \
node design/verify.mjs
```

Playwright を別の場所に用意する場合は `PLAYWRIGHT_MODULE` をその module path に置換する。省略時は通常の `playwright` モジュール解決を使用。ブラウザの既定はインストール済み Chrome。

## 実画面

`screenshots/` に PC / SP のトップと記事、SP の開いたメニュー、プロフィール、コード表示を保存し、目視確認済み。

## 残る範囲

- 実機 Safari・Firefox・支援技術の網羅検証、WCAG 全項目の適合検査は未実施。
- 追加プロフィールと他の制作物は今後の拡充項目。
- デプロイは行っていない。
