import type { Root, RootContent } from "mdast";

/**
 * Reconstruct the full text content of a paragraph, including line breaks.
 * Remark may represent line breaks as `break` nodes between text nodes.
 */
function getParagraphText(node: RootContent): string | null {
	if (node.type !== "paragraph") return null;
	let text = "";
	for (const child of (node as any).children) {
		if (child.type === "text") {
			text += child.value;
		} else if (child.type === "break") {
			text += "\n";
		} else {
			return null;
		}
	}
	return text;
}

export function remarkZennMessage() {
	return (tree: Root) => {
		for (let i = tree.children.length - 1; i >= 0; i--) {
			const node = tree.children[i];
			const text = getParagraphText(node);
			if (text === null) continue;

			// Match :::message or :::message alert with inline content
			const messageMatch = text.match(
				/^:::message\s*(alert)?\n([\s\S]*?)\n:::$/,
			);
			if (messageMatch) {
				const isAlert = !!messageMatch[1];
				const content = messageMatch[2];
				const htmlClass = isAlert
					? "callout callout-warning"
					: "callout callout-info";
				const icon = isAlert ? "⚠️" : "ℹ️";

				tree.children.splice(i, 1, {
					type: "html",
					value: `<div class="${htmlClass}"><span class="callout-icon">${icon}</span><div class="callout-content"><p>${content}</p></div></div>`,
				} as RootContent);
				continue;
			}

			// Match :::details with inline content that ends with :::
			const detailsInlineMatch = text.match(
				/^:::details\s+(.+?)\n([\s\S]*?)\n:::$/,
			);
			if (detailsInlineMatch) {
				const summary = detailsInlineMatch[1];
				const content = detailsInlineMatch[2];
				tree.children.splice(i, 1, {
					type: "html",
					value: `<details class="details-container"><summary>${summary}</summary><div class="details-content">${content}</div></details>`,
				} as RootContent);
				continue;
			}

			// Match standalone :::details opening (content follows as separate nodes)
			const detailsOpenMatch = text.match(/^:::details\s+(.+)$/);
			if (detailsOpenMatch) {
				const summary = detailsOpenMatch[1];
				const endIndex = findClosingNode(tree.children, i + 1);
				if (endIndex !== -1) {
					const innerContent = tree.children.slice(i + 1, endIndex);
					tree.children.splice(
						i,
						endIndex - i + 1,
						{
							type: "html",
							value: `<details class="details-container"><summary>${summary}</summary>`,
						} as RootContent,
						...innerContent,
						{ type: "html", value: "</details>" } as RootContent,
					);
					continue;
				}
			}

			// Match standalone :::message opening (content follows as separate nodes)
			const messageOpenMatch = text.match(/^:::message\s*(alert)?$/);
			if (messageOpenMatch) {
				const isAlert = !!messageOpenMatch[1];
				const endIndex = findClosingNode(tree.children, i + 1);
				if (endIndex !== -1) {
					const innerContent = tree.children.slice(i + 1, endIndex);
					const htmlClass = isAlert
						? "callout callout-warning"
						: "callout callout-info";
					const icon = isAlert ? "⚠️" : "ℹ️";

					tree.children.splice(
						i,
						endIndex - i + 1,
						{
							type: "html",
							value: `<div class="${htmlClass}"><span class="callout-icon">${icon}</span><div class="callout-content">`,
						} as RootContent,
						...innerContent,
						{ type: "html", value: "</div></div>" } as RootContent,
					);
				}
			}
		}
	};
}

function findClosingNode(
	children: Root["children"],
	startIndex: number,
): number {
	for (let i = startIndex; i < children.length; i++) {
		const text = getParagraphText(children[i]);
		if (text !== null && text.trim() === ":::") return i;
	}
	return -1;
}
