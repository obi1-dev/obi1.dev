import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { defineCollection } from "astro:content";
import { articlesDir } from "./lib/content-dir";

const articles = defineCollection({
	loader: glob({ pattern: "**/*.md", base: articlesDir }),
	schema: z.object({
		title: z.string(),
		emoji: z.string().optional(),
		type: z.enum(["tech", "idea"]),
		topics: z.array(z.string()),
		published: z.boolean(),
		published_at: z.coerce.date().optional(),
	}),
});

export const collections = { articles };
