import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";

const articles = defineCollection({
	loader: glob({ pattern: "**/*.md", base: "./src/content/articles" }),
	schema: z.object({
		title: z.string(),
		emoji: z.string(),
		type: z.enum(["tech", "idea"]),
		topics: z.array(z.string()),
		published: z.boolean(),
		published_at: z.coerce.date().optional(),
	}),
});

export const collections = { articles };
