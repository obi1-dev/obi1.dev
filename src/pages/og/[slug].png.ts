import { getCollection } from "astro:content";
import { Resvg } from "@resvg/resvg-js";
import type { APIRoute, GetStaticPaths } from "astro";
import satori from "satori";

let fontData: ArrayBuffer | null = null;

async function loadFont(): Promise<ArrayBuffer> {
	if (fontData) return fontData;
	const res = await fetch(
		"https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@700&display=swap",
	);
	const css = await res.text();
	const fontUrl = css.match(/url\(([^)]+)\)/)?.[1];
	if (!fontUrl) throw new Error("Font URL not found");
	const fontRes = await fetch(fontUrl);
	fontData = await fontRes.arrayBuffer();
	return fontData;
}

export const getStaticPaths: GetStaticPaths = async () => {
	const articles = await getCollection("articles");
	return articles
		.filter((article) => article.data.published)
		.map((article) => ({
			params: { slug: article.id },
			props: {
				title: article.data.title,
				emoji: article.data.emoji,
				topics: article.data.topics,
			},
		}));
};

export const GET: APIRoute = async ({ props }) => {
	const { title, emoji, topics } = props as {
		title: string;
		emoji: string;
		topics: string[];
	};

	const font = await loadFont();

	const svg = await satori(
		{
			type: "div",
			props: {
				style: {
					width: "100%",
					height: "100%",
					display: "flex",
					flexDirection: "column",
					justifyContent: "center",
					alignItems: "center",
					background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
					padding: "60px",
				},
				children: [
					{
						type: "div",
						props: {
							style: {
								width: "100%",
								height: "100%",
								display: "flex",
								flexDirection: "column",
								justifyContent: "center",
								alignItems: "center",
								background: "white",
								borderRadius: "24px",
								padding: "60px",
							},
							children: [
								{
									type: "div",
									props: {
										style: { fontSize: "72px", marginBottom: "24px" },
										children: emoji,
									},
								},
								{
									type: "div",
									props: {
										style: {
											fontSize: "40px",
											fontWeight: 700,
											color: "#1a1a1a",
											textAlign: "center",
											lineHeight: 1.4,
											maxWidth: "900px",
											overflow: "hidden",
											display: "-webkit-box",
											WebkitLineClamp: 3,
											WebkitBoxOrient: "vertical",
										},
										children: title,
									},
								},
								{
									type: "div",
									props: {
										style: {
											display: "flex",
											gap: "12px",
											marginTop: "24px",
											flexWrap: "wrap",
											justifyContent: "center",
										},
										children: topics.slice(0, 4).map((topic) => ({
											type: "div",
											props: {
												style: {
													background: "#f3f4f6",
													borderRadius: "9999px",
													padding: "8px 20px",
													fontSize: "20px",
													color: "#6b7280",
												},
												children: topic,
											},
										})),
									},
								},
								{
									type: "div",
									props: {
										style: {
											position: "absolute",
											bottom: "80px",
											right: "80px",
											fontSize: "24px",
											color: "#9ca3af",
											fontWeight: 700,
										},
										children: "obi1.dev",
									},
								},
							],
						},
					},
				],
			},
		},
		{
			width: 1200,
			height: 630,
			fonts: [
				{
					name: "Noto Sans JP",
					data: font,
					weight: 700,
					style: "normal",
				},
			],
		},
	);

	const resvg = new Resvg(svg, {
		fitTo: { mode: "width", value: 1200 },
	});
	const pngData = resvg.render();
	const pngBuffer = pngData.asPng();

	return new Response(pngBuffer, {
		headers: {
			"Content-Type": "image/png",
			"Cache-Control": "public, max-age=31536000, immutable",
		},
	});
};
