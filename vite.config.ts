import { defineConfig } from "vite-plus";

// Vite+（vp）の lint / format 設定。サイトのビルドは Astro が行い、このファイルは読まない。
export default defineConfig({
	fmt: {
		useTabs: true,
		printWidth: 80,
		sortImports: { newlinesBetween: false },
	},
	lint: {
		categories: { correctness: "error" },
		// 型エラーの検出は .astro も見られる astro check に任せる
		options: { typeAware: true },
		rules: {
			// Biome の recommended で有効だったが、correctness に含まれないルール
			eqeqeq: ["error", "always", { null: "ignore" }],
			"default-case-last": "error",
			"no-array-constructor": "error",
			"no-case-declarations": "error",
			"no-empty": "error",
			"no-fallthrough": "error",
			"no-label-var": "error",
			"no-prototype-builtins": "error",
			"no-redeclare": "error",
			"no-self-compare": "error",
			"no-sequences": "error",
			"no-template-curly-in-string": "error",
			"no-useless-constructor": "error",
			"no-var": "error",
			"prefer-const": "error",
			"prefer-exponentiation-operator": "error",
			"prefer-rest-params": "error",
			"prefer-template": "error",
			radix: "error",
			"typescript/adjacent-overload-signatures": "error",
			"typescript/ban-ts-comment": "error",
			"typescript/consistent-type-imports": "error",
			"typescript/no-empty-interface": "error",
			"typescript/no-empty-object-type": "error",
			"typescript/no-explicit-any": "warn",
			"typescript/no-non-null-assertion": "warn",
			"typescript/prefer-function-type": "error",
			"typescript/prefer-optional-chain": "error",
			"unicorn/prefer-node-protocol": "error",
			// 未使用の変数・引数は従来どおり警告にとどめる
			"no-unused-vars": "warn",
		},
		overrides: [
			{
				// gtag は配列ではなく arguments オブジェクトを dataLayer に積む必要がある
				files: ["src/components/GoogleAnalyticsScript.astro"],
				rules: { "prefer-rest-params": "off" },
			},
		],
	},
});
