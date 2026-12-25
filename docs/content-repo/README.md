# 記事リポジトリの分離

サイトのコード（公開）と記事（非公開）を別リポジトリに分ける手順と構成。移行は 2026-12-12 に行った。`deploy.yaml` の正は記事リポジトリ側にあり、ここにあるのは参考用の写し。

## 構成

| リポジトリ | 公開範囲 | 中身 |
| --- | --- | --- |
| `obi1-dev/obi1.dev` | 公開 | サイトのコード、ダミー記事（`fixtures/`） |
| `obi1-dev/obi1.dev-articles` | 非公開 | `articles/`、`images/`、デプロイ用ワークフロー |

- ビルドとデプロイは**記事リポジトリの Actions** で行う。公開リポジトリの Actions のログと成果物は誰でも見られるため、記事を公開リポジトリの CI に通さない。
- 記事リポジトリのワークフロー（[`deploy.yaml`](./deploy.yaml)）は、記事を checkout したあと公開リポジトリを checkout し、`CONTENT_DIR` で記事の場所を渡してビルドする。
  - `main` への push：`cf deploy ./dist` で本番へ
  - PR：`cf previews deploy ./dist --preview-name pr-<番号>` で Worker Preview を作り、PR を閉じたら削除
- アプリ側の `main` が更新されたら、[`trigger-content-deploy.yaml`](../../.github/workflows/trigger-content-deploy.yaml) が記事リポジトリのデプロイを `workflow_dispatch` で起動する。

### 記事データの読み込み先

`src/lib/content-dir.ts` が次の順で決める。

1. 環境変数 `CONTENT_DIR`（指定したのに `articles/` が無ければエラー）
2. リポジトリ直下の `content/`（記事リポジトリの clone 先。`.gitignore` 済み）
3. ダミー記事の `fixtures/`

画像は記事から `../images/xxx.png` の相対パスで参照する。Astro が最適化して `/_astro/` に出力する。

## 移行手順

既存の `obi1-dev/obi1.dev`（非公開）の履歴には下書きも含まれるので、**そのまま公開に切り替えない**。過去の PR の差分も GitHub 側に残るため、履歴を書き換えた新しいリポジトリを作る。

### 1. この変更を main にマージする

Workers Builds の Git 連携は、二重デプロイや意図しないデプロイを避けるためにマージ前に外してある（2026-12-12）。移行が終わって記事リポジトリの Actions が動くまで、本番は今の版のまま止まる。

### 2. 既存リポジトリを退避する

GitHub で `obi1-dev/obi1.dev` を `obi1-dev/obi1.dev-archive` に改名する（非公開のまま）。

### 3. 記事リポジトリを作る（記事の履歴だけ残す）

```sh
git clone https://github.com/obi1-dev/obi1.dev-archive.git obi1.dev-articles
cd obi1.dev-articles
git filter-repo \
  --path content/ \
  --path src/content/articles/ \
  --path images/ \
  --path-glob 'src/assets/cloudflare-mcp-portal-handson_*' \
  --path-rename content/: \
  --path-rename src/content/articles/:articles/ \
  --path-rename src/assets/:images/
```

そのうえで次を追加して、非公開の `obi1-dev/obi1.dev-articles` に push する。

- `.github/workflows/deploy.yaml`：[`deploy.yaml`](./deploy.yaml) をコピー
- `.github/instructions/article.instructions.md`：アプリ側から移し、`applyTo` を `articles/**/*.md` に変える
- `.gitignore`：`node_modules/` など

`cloudflare-mcp-portal-handson.md` の画像の参照は、昔の履歴では `../../assets/` のまま残る。最新のコミットが正しければ問題ない。

### 4. アプリリポジトリを作る（記事を履歴から消す）

```sh
git clone https://github.com/obi1-dev/obi1.dev-archive.git obi1.dev
cd obi1.dev
git filter-repo --invert-paths \
  --path content/ \
  --path src/content/articles/ \
  --path images/ \
  --path-glob 'src/assets/cloudflare-mcp-portal-handson_*'
echo "/content/" >> .gitignore   # 記事リポジトリの clone 先
git commit -am "記事リポジトリの clone 先を無視する"
```

公開前に確かめること:

- `git log --all --name-only | grep -E 'articles|images/'` で記事が残っていないか
- `gitleaks detect` などで履歴にシークレットが無いか
- `pnpm build` がダミー記事で通るか

確認できたら `obi1-dev/obi1.dev` を**公開**で新規作成して push する。

### 5. 設定

記事リポジトリ（`obi1-dev/obi1.dev-articles`）:

- Secrets：`CLOUDFLARE_API_TOKEN`（Workers の編集権限）、`CLOUDFLARE_ACCOUNT_ID`
- Environments：`production` と `preview`（`deploy.yaml` が参照する）

アプリリポジトリ（`obi1-dev/obi1.dev`）:

- Variables：`CONTENT_REPOSITORY` = `obi1-dev/obi1.dev-articles`
- Secrets：`CONTENT_REPO_TOKEN`。fine-grained PAT で、対象を記事リポジトリだけにし、権限は Actions: Read and write。有効期限があるので、更新が面倒なら GitHub App に置き換える

Cloudflare:

- `p-obi1-dev` の Workers Builds の Git 連携は外し済み。外したままにする（Actions と二重にデプロイしないため）

### 6. 動作確認

1. 記事リポジトリの Actions で `Deploy` を手動実行（workflow_dispatch）し、本番に反映されることを確かめる
2. 記事リポジトリで PR を作り、`pr-<番号>` の Preview が出ることを確かめる
3. マージして本番に反映されることを確かめる
4. アプリリポジトリの `main` に何か入れ、記事リポジトリのデプロイが起動することを確かめる
5. 問題なければ `obi1-dev/obi1.dev-archive` を削除するか、そのまま非公開で残す

## ローカル開発

```sh
# アプリだけ触る（ダミー記事）
pnpm dev

# 本物の記事で確かめる
git clone https://github.com/obi1-dev/obi1.dev-articles.git content
pnpm dev

# 別の場所にある記事を使う
CONTENT_DIR=../obi1.dev-articles pnpm dev
```
