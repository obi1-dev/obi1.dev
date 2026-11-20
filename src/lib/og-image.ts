import { Resvg } from "@resvg/resvg-js";
import satori, { type Font } from "satori";
import { author } from "../data/author";

interface OpenGraphContent {
	title?: string;
	topics?: string[];
	publishedAt?: Date;
}

const colors = {
	ink: "#222322",
	muted: "#646965",
	line: "#d8dcda",
	accent: "#39566b",
};
let fonts: Promise<Font[]> | undefined;

function loadFonts(): Promise<Font[]> {
	fonts ??= Promise.all(
		([400, 700] as const).map(async (weight): Promise<Font> => {
			const cssResponse = await fetch(
				`https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@${weight}&display=swap`,
			);
			if (!cssResponse.ok)
				throw new Error(`OG font CSS request failed: ${cssResponse.status}`);
			const css = await cssResponse.text();
			const fontUrl = css.match(
				/url\(([^)]+)\) format\('(?:truetype|opentype)'\)/,
			)?.[1];
			if (!fontUrl) throw new Error("OG font TTF/OTF URL not found");
			const response = await fetch(fontUrl);
			if (!response.ok)
				throw new Error(`OG font request failed: ${response.status}`);
			return {
				name: "Noto Sans JP",
				data: await response.arrayBuffer(),
				weight,
				style: "normal",
			};
		}),
	);
	return fonts;
}

export async function createOpenGraphImage({
	title,
	topics = [],
	publishedAt,
}: OpenGraphContent = {}): Promise<Response> {
	const isArticle = Boolean(title);
	const date = publishedAt
		? new Intl.DateTimeFormat("ja-JP", {
				year: "numeric",
				month: "2-digit",
				day: "2-digit",
				timeZone: "Asia/Tokyo",
			})
				.format(publishedAt)
				.replaceAll("/", ".")
		: "";
	const svg = await satori(
		{
			type: "div",
			props: {
				lang: "ja-JP",
				style: {
					width: "100%",
					height: "100%",
					display: "flex",
					flexDirection: "column",
					background: "#fff",
					color: colors.ink,
					padding: "48px 64px",
					fontFamily: "Noto Sans JP",
					fontWeight: 400,
				},
				children: [
					{
						type: "div",
						props: {
							style: {
								display: "flex",
								alignItems: "center",
								justifyContent: "space-between",
								paddingBottom: 24,
								borderBottom: `1px solid ${colors.line}`,
							},
							children: [
								{
									type: "div",
									props: {
										style: {
											fontSize: isArticle ? 32 : 18,
											fontWeight: isArticle ? 700 : 400,
											letterSpacing: isArticle ? "-0.04em" : "0.08em",
											color: isArticle ? colors.ink : colors.muted,
										},
										children: isArticle ? "obi1.dev" : "PORTFOLIO / BLOG",
									},
								},
								{
									type: "div",
									props: {
										style: {
											fontSize: 18,
											letterSpacing: "0.08em",
											color: colors.accent,
										},
										children: isArticle ? "ARTICLES" : author.name,
									},
								},
							],
						},
					},
					{
						type: "div",
						props: {
							style: {
								display: "flex",
								flexDirection: "column",
								flex: 1,
								justifyContent: "center",
								alignItems: isArticle ? "flex-start" : "center",
								padding: "28px 0",
							},
							children: [
								{
									type: "div",
									props: {
										style: {
											display: isArticle ? "block" : "flex",
											justifyContent: "center",
											width: "100%",
											fontSize: isArticle
												? (title?.length ?? 0) > 46
													? 52
													: 60
												: 96,
											fontWeight: 700,
											lineHeight: 1.45,
											letterSpacing: "-0.035em",
											textAlign: isArticle ? "left" : "center",
											wordBreak: "break-word",
											...(isArticle ? { lineClamp: 3 } : {}),
										},
										children: title || "obi1.dev",
									},
								},
								...(!isArticle
									? [
											{
												type: "div",
												props: {
													style: {
														fontSize: 28,
														marginTop: 16,
														color: colors.muted,
													},
													children: author.role,
												},
											},
										]
									: []),
							],
						},
					},
					{
						type: "div",
						props: {
							style: {
								display: "flex",
								alignItems: "center",
								gap: 28,
								paddingTop: 24,
								borderTop: `1px solid ${colors.line}`,
								minHeight: 56,
								justifyContent: isArticle ? "space-between" : "center",
							},
							children: isArticle
								? [
										{
											type: "div",
											props: {
												style: {
													display: "block",
													maxWidth: 840,
													fontSize: 20,
													color: colors.accent,
													lineClamp: 1,
													wordBreak: "break-word",
												},
												children: topics.slice(0, 4).join(" / "),
											},
										},
										{
											type: "div",
											props: {
												style: {
													fontSize: 20,
													color: colors.muted,
													flexShrink: 0,
												},
												children: date,
											},
										},
									]
								: [
										{
											type: "div",
											props: {
												style: { fontSize: 24 },
												children: "Webの開発と、日々の学びを記録しています。",
											},
										},
									],
						},
					},
				],
			},
		},
		{ width: 1200, height: 630, fonts: await loadFonts() },
	);
	const png = new Resvg(svg).render().asPng();
	return new Response(new Uint8Array(png), {
		headers: {
			"Content-Type": "image/png",
			"Cache-Control": "public, max-age=0, must-revalidate",
		},
	});
}
