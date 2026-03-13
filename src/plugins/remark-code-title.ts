import type { Code, Root } from "mdast";
import { visit } from "unist-util-visit";

/**
 * Remark plugin to handle Zenn-style code block filenames.
 * Transforms ```language:filepath into proper lang + meta before Shiki processes it.
 * e.g., ```yaml:release-preview.yml → lang="yaml", meta="title=release-preview.yml"
 * e.g., ```diff astro:src/index.astro → lang="diff", meta="title=src/index.astro"
 */
export function remarkCodeTitle() {
	return (tree: Root) => {
		visit(tree, "code", (node: Code) => {
			if (!node.lang) return;

			// Case 1: "language:filepath" (e.g., "yaml:release-preview.yml")
			const colonIndex = node.lang.indexOf(":");
			if (colonIndex !== -1) {
				const lang = node.lang.slice(0, colonIndex);
				const filepath = node.lang.slice(colonIndex + 1);
				node.lang = lang;
				node.meta = node.meta
					? `title=${filepath} ${node.meta}`
					: `title=${filepath}`;
				return;
			}

			// Case 2: meta contains "language:filepath" (e.g., lang="diff", meta="astro:src/index.astro")
			if (node.meta) {
				const metaColonMatch = node.meta.match(/^(\w+):(.+)$/);
				if (metaColonMatch) {
					const filepath = metaColonMatch[2];
					node.meta = `title=${filepath}`;
				}
			}
		});
	};
}
