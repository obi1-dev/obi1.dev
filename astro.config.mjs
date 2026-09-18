// @ts-check

import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { unified } from "@astrojs/markdown-remark";
import { defineConfig } from "astro/config";
import { remarkCodeTitle } from "./src/plugins/remark-code-title.ts";
import { remarkLinkCard } from "./src/plugins/remark-link-card.ts";
import { remarkZennMessage } from "./src/plugins/remark-zenn-message.ts";

// https://astro.build/config
export default defineConfig({
	site: "https://obi1.dev",
	output: "static",
	build: {
		format: "file",
	},
	integrations: [sitemap()],
	vite: {
		plugins: [tailwindcss()],
	},
	markdown: {
		processor: unified({
			remarkPlugins: [remarkZennMessage, remarkCodeTitle, remarkLinkCard],
		}),
		shikiConfig: {
			themes: {
				light: "github-light",
				dark: "github-dark",
			},
			transformers: [
				{
					pre(node) {
						const raw = this.options.meta?.__raw;
						if (!raw) return;
						const match = raw.match(/title=(\S+)/);
						if (!match) return;
						const title = match[1];

						// Wrap the <pre> in a container with a title header
						const preClone = { ...node, children: [...node.children] };
						node.tagName = "div";
						node.properties = { class: "code-block-container" };
						node.children = [
							{
								type: "element",
								tagName: "div",
								properties: { class: "code-block-title" },
								children: [{ type: "text", value: title }],
							},
							preClone,
						];
					},
				},
			],
		},
	},
});
