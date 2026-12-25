# obi1.dev

Astroで構築したポートフォリオ兼技術ブログ。Cloudflare Worker `p-obi1-dev` から静的アセットを配信します。

## ローカル開発

Node.js 26.13.1、pnpm 12.21.0を使用します。pnpmは `package.json` の `packageManager`、Node.jsは `.node-version` と `volta.node` に指定しています。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

| コマンド | 用途 |
| --- | --- |
| `pnpm check` | Astroの型チェックとVite+（`vp check`）のlint・フォーマット検証 |
| `pnpm check:write` | フォーマットと自動修正できるlintを適用 |
| `pnpm build` | 静的サイトを `dist/` へ生成 |
| `pnpm build:ci` | チェックしてからビルド |
| `pnpm preview` | ビルド済みサイトのローカルプレビュー |
| `pnpm exec cf deploy ./dist --dry-run` | Cloudflareへデプロイせず設定とアセットを検証 |

lintとフォーマットの設定は `vite.config.ts` にあります（中身はOxlintとOxfmt）。このファイルはVite+専用で、サイトのビルド設定は `astro.config.mjs` です。

## 記事データ

記事と画像は非公開の記事リポジトリ `obi1-dev/obi1.dev-articles` にあり、このリポジトリにはダミー記事（`fixtures/`）だけを置いています。読み込み先は次の順で決まります（`src/lib/content-dir.ts`）。

1. 環境変数 `CONTENT_DIR`
2. リポジトリ直下の `content/`（記事リポジトリの clone 先。`.gitignore` 済み）
3. ダミー記事の `fixtures/`

## デプロイ

ビルドとデプロイは記事リポジトリの GitHub Actions が行います。このリポジトリの `main` が更新されると、`trigger-content-deploy.yaml` が記事リポジトリのデプロイを起動します。構成は [docs/content-repo/README.md](docs/content-repo/README.md) にあります。

## 公式ドキュメント

- [Cloudflare CLI（cf）: Develop, build, and deploy](https://developers.cloudflare.com/cf/projects/)
- [Worker Previews: Get started](https://developers.cloudflare.com/workers/previews/get-started/)
- [Worker Previews: Configuration](https://developers.cloudflare.com/workers/previews/configuration/)
- [Preview hostnames](https://developers.cloudflare.com/workers/previews/custom-domains/)
