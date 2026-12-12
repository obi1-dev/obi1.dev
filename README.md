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
| `pnpm check` | Astroの型チェックとBiomeの検証 |
| `pnpm build` | 静的サイトを `dist/` へ生成 |
| `pnpm build:ci` | チェックしてからビルド |
| `pnpm preview` | ビルド済みサイトのローカルプレビュー |
| `pnpm exec wrangler deploy --dry-run` | Cloudflareへデプロイせず設定とアセットを検証 |

## 記事データ

記事は `content/articles/`、画像は `content/images/` にあります。読み込み先は次の順で決まります（`src/lib/content-dir.ts`）。

1. 環境変数 `CONTENT_DIR`
2. リポジトリ直下の `content/`
3. ダミー記事の `fixtures/`

記事は非公開の記事リポジトリへ分離する予定です。手順と分離後の構成は [docs/content-repo/README.md](docs/content-repo/README.md) にあります。Workers Builds の Git 連携は 2026-12-12 に外しました。分離後は記事リポジトリの GitHub Actions からデプロイします。以下の Workers Builds の節は、連携していたときの設定の記録です。

## Workers Buildsによるデプロイ

GitHubリポジトリはWorker `p-obi1-dev` に連携済みです。デプロイはCloudflare Workers Buildsが担当し、GitHub Actionsは検証だけを行います。

| Workers Builds設定 | Production | Previews Base |
| --- | --- | --- |
| 対象ブランチ | `main` | `main`以外（Preview Buildsを有効化） |
| ルートディレクトリ | `/` | `/` |
| ビルドコマンド | `pnpm run build:ci` | `pnpm run build:ci` |
| デプロイ／Previewコマンド | `pnpm run deploy` | `pnpm run deploy:preview` |

これらのコマンド・ブランチ設定はCloudflareダッシュボードの **p-obi1-dev → 設定 → ビルド** で管理します。Wranglerの `build.command` に書いてもWorkers Builds側のビルド設定にはなりません。

- `main`へのpushは `wrangler deploy` を実行し、本番ドメイン `obi1.dev` へデプロイします。
- その他のブランチへのpushは `wrangler preview` を実行し、`p-obi1-dev` 配下にブランチごとのWorker Previewを作成・更新します。本番のアクティブなデプロイは変更しません。
- Preview URLは `https://<preview-name>-p-obi1-dev.obi1.workers.dev` の形式です。正確なURLはCloudflareのPreview一覧やPRのCloudflareチェックで確認します。
- DomainsのPreview URLを有効化します。本番の `p-obi1-dev.obi1.workers.dev` は無効のままにします。
- 本プロジェクトの `previews: {}` は意図的な空設定です。静的アセットの場所はトップレベルの `assets.directory` を使います。将来変数やバインディングを追加する際はPreview側の値も明示してください。
- Worker PreviewsにはWrangler 4.135.0以上が必要です。依存バージョンはロックファイルで管理します。
- `wrangler versions upload` はWorker PreviewsではなくVersion URLを作る別機能のため、ブランチのPreviewには使用しません。

### GitHub Actionsからの移行

旧 `deploy-prod.yaml` / `deploy-stg.yaml` を削除し、`ci.yaml` でチェック・ビルド・Wrangler dry-runのみ実行します。GitHub側のデプロイ用シークレットや、旧Worker `s-obi1-dev` / `stg.obi1.dev` のリモートリソースは削除しません。この構成ではそれらに新たなデプロイを行いません。

既存のリポジトリルールで旧Actionsのチェック名を必須にしている場合は、新しい `CI / check` とCloudflareのビルドチェックに合わせて見直してください。

CloudflareのBuildsでAPIトークンが利用できないと表示される場合は、保存済みのBuilds設定とビルドログを確認してください。デプロイ権限のあるトークンが必要ですが、トークン値はリポジトリへ記載しません。

### 手動操作

Cloudflareへの認証がある環境では、ビルド後に以下の操作も可能です。ローカル表示だけなら上記の `pnpm preview` を使ってください。

```sh
# 本番へデプロイ
pnpm run deploy

# 現在のブランチをWorker Previewへデプロイ
pnpm run deploy:preview
```

## 公式ドキュメント

2026-11-17時点の以下の仕様を基に設定しています。

- [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/)
- [Build configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
- [Build branches](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/)
- [Build image](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/)
- [Worker Previews: Get started](https://developers.cloudflare.com/workers/previews/get-started/)
- [Worker Previews: Configuration](https://developers.cloudflare.com/workers/previews/configuration/)
- [Preview hostnames](https://developers.cloudflare.com/workers/previews/custom-domains/)
