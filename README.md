# obi1.dev

Astro の静的サイト。GitHub Actions で型チェック・Lint を実行し、Cloudflare Workers Builds でビルド・公開する。

## ローカル開発

Node.js は `.node-version` / `package.json` の Volta 設定、pnpm は `package.json` の `packageManager` に固定している。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

| コマンド | 用途 |
| --- | --- |
| `pnpm check` | Astro の型チェックと Biome の Lint・整形チェック |
| `pnpm build` | 静的ファイルを `dist/` に生成 |
| `pnpm preview` | 生成したサイトをローカルで確認 |

## CI とデプロイ

- **GitHub Actions**: PR と `main` への push で `pnpm check` を実行する。デプロイ用の Cloudflare 認証情報は使用しない。
- **Workers Builds**: Git 連携によりビルドし、対象ブランチへの push で公開する。PR・ブランチの確認には Worker Previews を使う。
- **`wrangler.jsonc`**: Worker 名、ドメイン、静的ファイルの場所、Preview 設定を管理する。

Workers Builds のコマンドは **Cloudflare Dashboard → 対象 Worker → Settings → Build** で指定する。Wrangler の `build.command` は Workers Builds では実行されないため、設定しない。

Actions と Workers Builds は独立して起動する。CI 成功後だけマージしたい場合は、GitHub のブランチ保護で `ci` チェックを必須にする。

### Workers Builds の設定

本番は `p-obi1-dev` の1 Worker を使い、PR・ブランチの確認はその配下の Previews で行う。名前付きの Wrangler 環境は使用しない。

| 設定 | 値 |
| --- | --- |
| Worker 名 | `p-obi1-dev` |
| ドメイン | `obi1.dev` |
| Production branch | `main` |
| Root directory | リポジトリルート |
| Build command | `pnpm run build` |
| Deploy command | `pnpm exec wrangler deploy` |
| Preview command | `pnpm exec wrangler preview` |

この表は設定手順であり、ダッシュボードの現在値を取得・変更したものではない。Preview builds を有効にすると、同じ Worker 配下にブランチごとの Preview URL が作られる。`--env` や `CLOUDFLARE_ENV` の設定は不要。

現在のビルド設定が参照しているスクリプトも互換用に残している。

| 既存コマンド | 処理 |
| --- | --- |
| `pnpm run build:ci` | `pnpm run build` |
| `pnpm run deploy` | `wrangler deploy` |
| `pnpm run deploy:preview` | `wrangler preview` |

### Preview 設定

`wrangler.jsonc` のトップレベルに `previews: {}` を定義している。このサイトは静的ファイルのみを配信するため、Preview 専用の変数・データバインディングは不要。`assets.directory` はトップレベルの `./dist` を使う。

PR・ブランチの確認には公式推奨の `wrangler preview` を使う。`wrangler versions upload` は既存リソースを使う Version URL 用の処理なので、ブランチ Preview には使わない。

## 公式ドキュメント

- [Workers Builds のコマンド設定](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
- [Previews と Version URLs の使い分け](https://developers.cloudflare.com/workers/previews/compare-workflows/)
- [Preview 設定と静的ファイル](https://developers.cloudflare.com/workers/previews/configuration/)
- [Astro の静的サイトを Workers に公開する](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/#if-you-have-a-static-site)
