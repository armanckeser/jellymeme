import { getCollection } from "astro:content";
import type { APIRoute } from "astro";

export const GET: APIRoute = async ({ site }) => {
  const base = site!.toString().replace(/\/$/, "");
  const guides = await getCollection("guides");
  const urls = [
    { loc: "/", lastmod: guides.map((g) => g.data.updated).sort().at(-1) },
    { loc: "/guides/", lastmod: guides.map((g) => g.data.updated).sort().at(-1) },
    ...guides.map((g) => ({ loc: `/guides/${g.id}/`, lastmod: g.data.updated })),
  ];
  const body = urls.map((u) => `  <url><loc>${base}${u.loc}</loc><lastmod>${u.lastmod}</lastmod></url>`).join("\n");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`, {
    headers: { "Content-Type": "application/xml" },
  });
};
