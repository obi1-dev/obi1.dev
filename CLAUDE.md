# CLAUDE.md

技術ブログ obi1.dev（Astro + Tailwind CSS v4、Cloudflare Workers に静的デプロイ）。

## デザインシステム

- **正（source of truth）は Claude の Design System アーティファクト**「obi1.dev デザインシステム」: https://claude.ai/artifact/3x4vhEzYhJ7zP1Txyx6W7u
  - トークン（`tokens.json`）、ブランドブック（README・スライド節）、コンポーネントのガイドライン、アセット（ファビコン・プロフィール画像・OG 画像・Marp）を持つ。
  - 非公開のアーティファクト。読むには Claude の Artifact ツールで `read` する。
- 骨格は B「静かな編集室」: 白地、墨の文字、区切りは 1px の罫線。影・グラデーションは使わず、角丸は最大 4px。ライト専用。経緯と判断は `DESIGN.md`。
- ブランドは「冬空と稜線」: 主役は冬空の青（`accent`）、脇役は森（`forest`）、地は雪（`snow`）、差し色は朝焼け（`sunrise`）。モチーフは八ヶ岳連峰の稜線と蓼科山（パッケージの `@obi1-dev/design-system/motifs`）。
- 値は **`@obi1-dev/design-system` パッケージ**（公開リポジトリ `obi1-dev/design-system`、`package.json` で `github:obi1-dev/design-system#v1.0.0` のようにタグ指定）から読み込む。そのリポジトリはアーティファクトのミラーで、同期は「アーティファクト → design-system リポジトリ」の一方向。
  - CSS: `src/assets/globals.css` が `@obi1-dev/design-system/tokens.css` を import する（`--ink` `--muted` `--line` `--accent` `--surface` `--paper` `--code-*` `--callout-*` `--page-width` `--reading-width` `--font-sans` `--font-mono` など）。
  - OG 画像: `src/lib/og-image.ts` が `tokens.color` と `motifs`（蓼科山）を import する。OG のデザインを変えたら `src/layouts/Layout.astro` の `v` クエリを上げる。
  - Marp: テーマとテンプレートはパッケージの `dist/marp/` にある。

主な値:

| トークン | 値 | 用途 |
| --- | --- | --- |
| `ink` | #222322 | 本文・見出し |
| `muted` | #646965 | 日付・補助テキスト（13px 以上） |
| `accent` | #24538f | 冬空。リンク・技術タグ・フォーカス・OG 画像の地 |
| `line` | #d8dcda | 1px の区切り罫線（装飾専用） |
| `surface` | #f5f6f6 | 表見出し・details |

フォントは Inter + Noto Sans JP（本文・見出し）、JetBrains Mono（日付・タグ・コード）。いずれも Google Fonts。

### 変更するときのルール

- 色・文字・余白・角丸などの値は、このリポジトリに直書きしない（CSS でも TS でも）。必ずパッケージのトークンを使う。
- 値を変える・トークンを足す流れ: アーティファクトを変更 → `obi1-dev/design-system` に同期してタグを打つ → このリポジトリの `@obi1-dev/design-system` の参照先を新しいタグ（またはコミット）に上げる。
- 新しい色を足す前に、既存トークンで表現できないか確認する。足す場合はコントラスト（本文 4.5:1、UI 境界・フォーカス 3:1）を確認する。
- コンポーネントの見た目を変えたら、アーティファクト側の該当コンポーネントのガイドラインとプレビューも更新する。

## スライド（Marp）

- `node_modules/@obi1-dev/design-system/dist/marp/template.md` をコピーして書く。型と使い方はアーティファクトの「スライド（Marp）」節。
- 書き出しは `npx @marp-team/marp-cli --html --theme-set node_modules/@obi1-dev/design-system/dist/marp/obi1.css <file>.md`。

## コマンド

- `pnpm dev` / `pnpm build` / `pnpm check`（astro check と Vite+ の `vp check`）。自動修正は `pnpm check:write`
- lint・フォーマットの設定は `vite.config.ts`（Vite+ 専用。Astro のビルドは読まない）
- 記事と画像は非公開の記事リポジトリ `obi1-dev/obi1.dev-articles` にある。このリポジトリにはダミー記事（`fixtures/`）だけを置く。
- 記事の読み込み先は `src/lib/content-dir.ts`（`CONTENT_DIR` → `content/` → `fixtures/`）。本物の記事で試すときは記事リポジトリを `content/` に clone する。
- デプロイは記事リポジトリの GitHub Actions が行う。このリポジトリの `main` 更新は `trigger-content-deploy.yaml` が記事リポジトリのデプロイを起動する。構成は `docs/content-repo/README.md`。
- このリポジトリは公開。記事の本文や下書きの情報を、コミット・Issue・PR・Actions のログに出さない。
