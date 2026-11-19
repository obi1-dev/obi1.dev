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

既存の Worker 名とドメインを維持する。各 Worker にこのリポジトリを接続し、それぞれ次の値を設定する。

| 設定 | 本番 Worker | ステージング Worker |
| --- | --- | --- |
| Worker 名 | `p-obi1-dev` | `s-obi1-dev` |
| ドメイン | `obi1.dev` | `stg.obi1.dev` |
| Production branch | `main` | `main` |
| Root directory | リポジトリルート | リポジトリルート |
| Build command | `pnpm run build` | `pnpm run build` |
| Deploy command | `pnpm exec wrangler deploy --env production` | `pnpm exec wrangler deploy --env staging` |
| Preview command | `pnpm exec wrangler preview --env production` | `pnpm exec wrangler preview --env staging` |

この表は設定手順であり、ダッシュボードの現在値を取得・変更したものではない。Preview builds を有効にすると、対象 Worker 配下にブランチごとの Preview URL が作られる。環境名は Deploy command と Preview command で一致させる。

現在のビルド設定が参照しているスクリプトも互換用に残している。

| 既存コマンド | 処理 |
| --- | --- |
| `pnpm run build:ci` | `pnpm run build` |
| `pnpm run deploy` | `wrangler deploy`。`CLOUDFLARE_ENV` があればその環境を選択 |
| `pnpm run deploy:preview` | `wrangler preview`。`CLOUDFLARE_ENV` があればその環境を選択 |

互換スクリプトを使う場合は、Workers Builds の Build variables に `CLOUDFLARE_ENV=production` または `staging` を設定する。未指定の場合はトップレベルの `obi1-dev` が対象になる。上の推奨コマンドは `--env` を直接指定するため、この変数は不要。

### Preview 設定

`wrangler.jsonc` のトップレベルと各環境に `previews: {}` を定義している。このサイトは静的ファイルのみを配信するため、Preview 専用の変数・データバインディングは不要。`assets.directory` はトップレベルの `./dist` を使う。

PR・ブランチの確認には公式推奨の `wrangler preview` を使う。`wrangler versions upload` は既存リソースを使う Version URL 用の処理なので、ブランチ Preview には使わない。

## 公式ドキュメント

- [Workers Builds のコマンド設定](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
- [Wrangler 環境と Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/advanced-setups/#wrangler-environments)
- [Previews と Version URLs の使い分け](https://developers.cloudflare.com/workers/previews/compare-workflows/)
- [Preview 設定と静的ファイル](https://developers.cloudflare.com/workers/previews/configuration/)
- [Astro の静的サイトを Workers に公開する](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/#if-you-have-a-static-site)
