import type { Link, Paragraph, Root, Text } from "mdast";
import { visit } from "unist-util-visit";

interface OgData {
	title: string;
	description: string;
	image: string;
	favicon: string;
	url: string;
}

const cache = new Map<string, OgData>();

async function fetchOgData(url: string): Promise<OgData> {
	if (cache.has(url)) {
		return cache.get(url)!;
	}

	const data: OgData = {
		title: url,
		description: "",
		image: "",
		favicon: "",
		url,
	};

	try {
		const res = await fetch(url, {
			headers: { "User-Agent": "bot" },
			signal: AbortSignal.timeout(5000),
		});
		const html = await res.text();

		const ogTitle = html.match(
			/<meta[^>]+property="og:title"[^>]+content="([^"]*)"[^>]*>/i,
		)?.[1];
		const ogDesc = html.match(
			/<meta[^>]+property="og:description"[^>]+content="([^"]*)"[^>]*>/i,
		)?.[1];
		const ogImage = html.match(
			/<meta[^>]+property="og:image"[^>]+content="([^"]*)"[^>]*>/i,
		)?.[1];
		const titleTag = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1];

		// Also try name="description"
		const metaDesc = html.match(
			/<meta[^>]+name="description"[^>]+content="([^"]*)"[^>]*>/i,
		)?.[1];

		data.title = ogTitle || titleTag || url;
		data.description = ogDesc || metaDesc || "";
		data.image = ogImage || "";

		const parsedUrl = new URL(url);
		data.favicon = `https://www.google.com/s2/favicons?domain=${parsedUrl.hostname}&sz=32`;
	} catch {
		// Use defaults on error
	}

	cache.set(url, data);
	return data;
}

function isStandaloneUrl(node: Paragraph): string | null {
	if (node.children.length !== 1) return null;
	const child = node.children[0];

	// Case 1: bare URL auto-linked by parser
	if (child.type === "link") {
		const link = child as Link;
		if (
			link.children.length === 1 &&
			link.children[0].type === "text" &&
			(link.children[0] as Text).value === link.url
		) {
			return link.url;
		}
	}

	// Case 2: raw text URL
	if (child.type === "text") {
		const text = (child as Text).value.trim();
		if (/^https?:\/\/\S+$/.test(text)) {
			return text;
		}
	}

	return null;
}

export function remarkLinkCard() {
	return async (tree: Root) => {
		const promises: Array<{ node: Paragraph; url: string }> = [];

		visit(tree, "paragraph", (node: Paragraph) => {
			const url = isStandaloneUrl(node);
			if (url) {
				promises.push({ node, url });
			}
		});

		await Promise.all(
			promises.map(async ({ node, url }) => {
				const og = await fetchOgData(url);

				const imageHtml = og.image
					? `<img src="${og.image}" alt="" class="link-card-image" loading="lazy" />`
					: "";

				Object.assign(node, {
					type: "html",
					value: `<a href="${og.url}" class="link-card" target="_blank" rel="noopener noreferrer">
  <div class="link-card-content">
    <div class="link-card-title">${og.title}</div>
    ${og.description ? `<div class="link-card-description">${og.description}</div>` : ""}
    <div class="link-card-meta">
      <img src="${og.favicon}" alt="" class="link-card-favicon" width="16" height="16" loading="lazy" />
      <span>${new URL(og.url).hostname}</span>
    </div>
  </div>
  ${imageHtml}
</a>`,
					children: undefined,
				});
			}),
		);
	};
}
