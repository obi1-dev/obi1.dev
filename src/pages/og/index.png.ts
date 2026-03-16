import { Resvg } from "@resvg/resvg-js";
import type { APIRoute } from "astro";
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

export const GET: APIRoute = async () => {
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
										style: {
											fontSize: "64px",
											fontWeight: 700,
											color: "#1a1a1a",
											textAlign: "center",
										},
										children: "obi1.dev",
									},
								},
								{
									type: "div",
									props: {
										style: {
											fontSize: "28px",
											color: "#6b7280",
											marginTop: "16px",
										},
										children: "Web Application Engineer",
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

	return new Response(new Uint8Array(pngBuffer), {
		headers: {
			"Content-Type": "image/png",
			"Cache-Control": "public, max-age=31536000, immutable",
		},
	});
};
