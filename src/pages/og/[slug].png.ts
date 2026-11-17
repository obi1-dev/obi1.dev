import { getCollection } from "astro:content";
import type { APIRoute, GetStaticPaths } from "astro";
import { createOpenGraphImage } from "../../lib/og-image";

export const getStaticPaths: GetStaticPaths = async () => {
	const articles = await getCollection("articles");
	return articles
		.filter((article) => article.data.published)
		.map((article) => ({
			params: { slug: article.id },
			props: {
				title: article.data.title,
				topics: article.data.topics,
				publishedAt: article.data.published_at,
			},
		}));
};

export const GET: APIRoute = ({ props }) => createOpenGraphImage(props);
