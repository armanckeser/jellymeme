import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const guides = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/guides" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    h1: z.string(),
    /** The line on the guides index. */
    card: z.string(),
    order: z.number(),
    ogImage: z.string().optional(),
    jsonLd: z.string().optional(),
    updated: z.string(),
  }),
});

export const collections = { guides };
