import { tokens } from "@obi1-dev/design-system";
import { motifSvgs } from "@obi1-dev/design-system/motifs";
import { Resvg } from "@resvg/resvg-js";
import satori, { type Font } from "satori";
import { author } from "../data/author";

interface OpenGraphContent {
	title?: string;
	topics?: string[];
	publishedAt?: Date;
}

const colors = tokens.color;

// 蓼科山（デザインシステムのモチーフ）。冬空の上に置く色付け済みの SVG をそのまま使う
const tateshina = `data:image/svg+xml;utf8,${encodeURIComponent(motifSvgs.tateshina)}`;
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
					position: "relative",
					// satori 0.63 以降は content-box が既定。padding で 1200×630 からはみ出さないようにする
					boxSizing: "border-box",
					width: "100%",
					height: "100%",
					display: "flex",
					flexDirection: "column",
					background: colors.accent,
					color: colors.paper,
					padding: "56px 64px",
					fontFamily: "Noto Sans JP",
					fontWeight: 400,
				},
				children: [
					{
						type: "img",
						props: {
							src: tateshina,
							width: 1100,
							height: 619,
							// 山の裾が左下の日付・タグにかからない位置
							style: { position: "absolute", left: 240, bottom: 0 },
						},
					},
					{
						type: "div",
						props: {
							style: {
								fontSize: isArticle ? 28 : 22,
								fontWeight: 700,
								letterSpacing: isArticle ? "-0.055em" : "0.08em",
							},
							children: isArticle ? "obi1.dev" : "PORTFOLIO / BLOG",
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
								maxWidth: isArticle ? 720 : 640,
							},
							children: [
								{
									type: "div",
									props: {
										style: {
											display: "block",
											fontSize: isArticle
												? (title?.length ?? 0) > 46
													? 50
													: 56
												: 104,
											fontWeight: 700,
											lineHeight: isArticle ? 1.45 : 1.1,
											letterSpacing: isArticle ? "-0.035em" : "-0.055em",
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
														fontSize: 30,
														marginTop: 20,
														color: colors.snow,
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
								minHeight: 40,
								maxWidth: isArticle ? 440 : 560,
								fontSize: 22,
								color: colors.snow,
							},
							children: isArticle
								? [
										{
											type: "div",
											props: { style: { flexShrink: 0 }, children: date },
										},
										{
											type: "div",
											props: {
												style: {
													display: "block",
													lineClamp: 1,
													wordBreak: "break-word",
												},
												children: topics.slice(0, 4).join(" / "),
											},
										},
									]
								: [
										{
											type: "div",
											props: {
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
