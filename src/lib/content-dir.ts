import { existsSync, realpathSync } from "node:fs";
import { resolve } from "node:path";

/**
 * 記事データ（`articles/` と `images/`）を置くディレクトリを決める。
 * 画像は記事から `../images/xxx.png` の相対パスで参照し、Astro が最適化して出力する。
 *
 * 1. 環境変数 `CONTENT_DIR` があればそれを使う（無ければエラー）。
 *    記事リポジトリの CI はこちらで明示する。
 * 2. リポジトリ直下に `content/` があればそれを使う。
 *    ローカルでは記事リポジトリを `./content` に clone すればそのまま動く。
 * 3. どちらも無ければダミー記事の `fixtures/` を使う。
 */
function resolveContentDir(): string {
	const fromEnv = process.env.CONTENT_DIR;
	if (fromEnv) {
		const dir = resolve(fromEnv);
		if (!existsSync(resolve(dir, "articles"))) {
			throw new Error(
				`CONTENT_DIR=${fromEnv} に articles/ がありません（解決後: ${dir}）`,
			);
		}
		return dir;
	}

	const local = resolve("content");
	if (existsSync(resolve(local, "articles"))) {
		return local;
	}

	return resolve("fixtures");
}

// シンボリックリンクを解決しておく（Vite の server.fs.allow は実パスで判定するため）
export const contentDir = realpathSync(resolveContentDir());
export const articlesDir = resolve(contentDir, "articles");
