import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import sharp from "sharp";

const root = new URL("../dist/", import.meta.url);
const articles = (await readdir(new URL("articles/", root))).filter((file) =>
	file.endsWith(".html"),
);
const pages = ["index.html", ...articles.map((file) => `articles/${file}`)];
for (const page of pages) {
	const html = await readFile(new URL(page, root), "utf8");
	const imageUrl = html.match(/property="og:image" content="([^"]+)"/)?.[1];
	assert.ok(imageUrl, `Missing og:image on ${page}`);
	const url = new URL(imageUrl);
	assert.equal(url.searchParams.get("v"), "editorial-20261117");
	assert.ok(html.includes(`name="twitter:image" content="${imageUrl}"`));
	const image = sharp(await readFile(new URL(`.${url.pathname}`, root)));
	const metadata = await image.metadata();
	assert.equal(metadata.format, "png");
	assert.equal(metadata.width, 1200);
	assert.equal(metadata.height, 630);
	const corner = await image
		.clone()
		.extract({ left: 0, top: 0, width: 1, height: 1 })
		.removeAlpha()
		.raw()
		.toBuffer();
	assert.deepEqual([...corner], [255, 255, 255], `White background on ${page}`);
}

// The dark title pixels on the homepage should be centered, even in Satori's layout.
const { data, info } = await sharp(
	await readFile(new URL("og/index.png", root)),
)
	.extract({ left: 0, top: 230, width: 1200, height: 120 })
	.removeAlpha()
	.raw()
	.toBuffer({ resolveWithObject: true });
let left = 1200;
let right = 0;
for (let y = 0; y < info.height; y++) {
	for (let x = 0; x < info.width; x++) {
		const offset = (y * info.width + x) * info.channels;
		if (data[offset] < 80 && data[offset + 1] < 80 && data[offset + 2] < 80) {
			left = Math.min(left, x);
			right = Math.max(right, x);
		}
	}
}
assert.ok(right > left, "Homepage title must be rendered");
assert.ok(
	Math.abs((left + right) / 2 - 600) < 20,
	"Homepage title should be visually centered",
);
console.log(
	`Passed: ${pages.length} OG images, PNG 1200x630, white background, matching OG/Twitter metadata, versioned URLs, centered homepage title.`,
);
