import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

// Run with Playwright available locally, or set PLAYWRIGHT_MODULE to its module path.
const { chromium } = await import(
	process.env.PLAYWRIGHT_MODULE || "playwright"
);
const base = process.env.QA_BASE_URL || "http://127.0.0.1:4321";
const output = new URL("./screenshots/", import.meta.url).pathname;
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
	headless: true,
	channel: process.env.QA_BROWSER_CHANNEL || "chrome",
});
const errors = [];
const page = await browser.newPage();
page.on("pageerror", (error) => errors.push(error.message));
// External tracking is unrelated to the local UI checks.
await page.route(
	/googletagmanager|googlesyndication|google-analytics/,
	(route) => route.abort(),
);
await page.goto(base);
const articlePaths = await page
	.locator(".article-row h3 a")
	.evaluateAll((links) => links.map((link) => new URL(link.href).pathname));
assert.ok(articlePaths.length > 0, "Published articles should be listed");

for (const width of [320, 375, 390, 768, 1280]) {
	await page.setViewportSize({ width, height: 900 });
	for (const path of ["/", articlePaths[0]]) {
		await page.goto(new URL(path, base).href);
		await page.evaluate(() => document.fonts.ready);
		if (path === "/" && width >= 768) {
			const centered = await page.locator(".introduction").evaluate((hero) => {
				const title = hero.querySelector("h1").getBoundingClientRect();
				return (
					getComputedStyle(hero).textAlign === "center" &&
					Math.abs((title.left + title.right) / 2 - window.innerWidth / 2) < 1
				);
			});
			assert.ok(centered, `Hero should be centered at ${width}px`);
		}
		assert.equal(await page.locator("main h1").count(), 1);
		assert.equal(await page.locator("#main-content").count(), 1);
		assert.ok(
			await page.evaluate(
				() => document.documentElement.scrollWidth <= window.innerWidth,
			),
			`Overflow at ${width}px on ${path}`,
		);
		if ([390, 1280].includes(width)) {
			await page
				.locator(".introduction")
				.evaluateAll((elements) =>
					Promise.all(
						elements.flatMap((el) =>
							el.getAnimations().map((animation) => animation.finished),
						),
					),
				);
			await page.screenshot({
				path: `${output}${path === "/" ? "home" : "article"}-${width}.png`,
			});
			if (path !== "/") {
				await page.locator(".author-card").scrollIntoViewIfNeeded();
				await page
					.locator(".author-card img")
					.evaluate((image) => image.decode());
				await page.screenshot({ path: `${output}author-${width}.png` });
			}
		}
	}
}

// Validate every generated contents link against the real Markdown heading IDs.
for (const path of articlePaths) {
	await page.goto(new URL(path, base).href);
	assert.equal(
		await page.locator("article > .author-card").count(),
		1,
		`One author card on ${path}`,
	);
	assert.equal(
		await page
			.locator(".author-card img[alt='obi1のプロフィール画像']")
			.count(),
		1,
	);
	assert.equal(await page.locator(".author-card-name").innerText(), "obi1");
	assert.equal(
		await page.locator('.author-card-links a[href="/#profile"]').count(),
		1,
	);
	const missing = await page
		.locator(".toc-item a")
		.evaluateAll((links) =>
			links
				.filter(
					(link) =>
						!document.getElementById(
							decodeURIComponent(new URL(link.href).hash.slice(1)),
						),
				)
				.map((link) => link.href),
		);
	assert.deepEqual(missing, [], `Broken contents links on ${path}`);
	for (const width of [320, 1280]) {
		await page.setViewportSize({ width, height: 900 });
		assert.ok(
			await page.evaluate(
				() => document.documentElement.scrollWidth <= window.innerWidth,
			),
			`Article overflow at ${width}px on ${path}`,
		);
	}
}

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(base);
const menu = page.locator(".mobile-menu");
const menuButton = menu.locator("summary");
await menuButton.focus();
await page.keyboard.press("Enter");
await page.waitForFunction(
	() =>
		document
			.querySelector(".mobile-menu summary")
			.getAttribute("aria-expanded") === "true",
);
await menu.locator("a").first().waitFor({ state: "visible" });
await menu
	.locator(".disclosure-content")
	.evaluate((el) =>
		Promise.all(el.getAnimations().map((animation) => animation.finished)),
	);
await page.screenshot({ path: `${output}menu-390.png` });
await page.keyboard.press("Escape");
await page.waitForFunction(() => !document.querySelector(".mobile-menu").open);
assert.equal(
	await menuButton.evaluate((el) => el === document.activeElement),
	true,
);
await menuButton.click();
await menu.locator('a[href="/#profile"]').click();
await page.waitForFunction(() => !document.querySelector(".mobile-menu").open);
assert.equal(
	await page
		.locator("#profile")
		.evaluate((el) => el === document.activeElement),
	true,
);
assert.ok(
	await page.evaluate(
		() => document.documentElement.scrollWidth <= window.innerWidth,
	),
);
await page.locator("#profile img").evaluate((image) => image.decode());
await page.screenshot({ path: `${output}profile-390.png` });

await page.goto(new URL(articlePaths[0], base).href);
const toc = page.locator(".toc-mobile");
await toc.locator("summary").click();
await toc.locator("a").first().click();
await page.waitForFunction(() => !document.querySelector(".toc-mobile").open);
assert.ok(
	await page.evaluate(
		() =>
			document.activeElement?.tagName === "H2" ||
			document.activeElement?.tagName === "H3",
	),
);

const headingTop = await page.evaluate(
	() => document.activeElement.getBoundingClientRect().top,
);
assert.ok(
	headingTop >= 0 && headingTop < 200,
	`Contents destination should stay in view after collapse: ${headingTop}`,
);
const codeBlock = page.locator(".prose pre").first();
if (await codeBlock.count()) {
	await codeBlock.scrollIntoViewIfNeeded();
	await page.screenshot({ path: `${output}article-code-390.png` });
}

await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" });
await page.goto(base);
assert.equal(
	await page
		.locator(".introduction")
		.evaluate((el) => getComputedStyle(el).animationName),
	"none",
);
assert.equal(
	await page.locator("html").evaluate((el) => getComputedStyle(el).colorScheme),
	"light",
);
await menuButton.click();
assert.equal(await menu.evaluate((el) => el.open), true);
await menuButton.click();
assert.equal(await menu.evaluate((el) => el.open), false);

const noJs = await browser.newContext({
	javaScriptEnabled: false,
	viewport: { width: 390, height: 844 },
});
const fallback = await noJs.newPage();
await fallback.goto(base);
await fallback.locator(".mobile-menu summary").click();
assert.equal(
	await fallback.locator(".mobile-menu").evaluate((el) => el.open),
	true,
);
assert.ok((await fallback.locator(".article-row h3 a").count()) > 0);
await noJs.close();
assert.deepEqual(errors, [], "No client-side exceptions");
await browser.close();
console.log(
	JSON.stringify(
		{
			result: "passed",
			viewports: [320, 375, 390, 768, 1280],
			articles: articlePaths.length,
			checks: [
				"centered desktop hero",
				"fixed author card on every article",
				"no horizontal overflow",
				"valid contents links",
				"keyboard menu and Escape",
				"anchor focus",
				"reduced motion",
				"light-only under dark preference",
				"no-JS menu and articles",
				"no client errors",
			],
			screenshots: output,
		},
		null,
		2,
	),
);
