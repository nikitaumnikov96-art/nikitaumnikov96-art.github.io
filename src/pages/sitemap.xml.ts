import type { APIRoute } from "astro";
import { posts } from "../data/posts";
import { services } from "../data/site";

const staticPages: { path: string; priority: string; changefreq: string }[] = [
  { path: "/", priority: "1.0", changefreq: "weekly" },
  ...services.map((service) => ({ path: service.path, priority: "0.9", changefreq: "monthly" })),
  { path: "/conference/", priority: "0.85", changefreq: "monthly" },
  { path: "/graduation/9-class/", priority: "0.85", changefreq: "monthly" },
  { path: "/graduation/11-class/", priority: "0.85", changefreq: "monthly" },
  { path: "/cases/", priority: "0.8", changefreq: "monthly" },
  { path: "/reviews/", priority: "0.75", changefreq: "monthly" },
  { path: "/about/", priority: "0.75", changefreq: "monthly" },
  { path: "/prices/", priority: "0.8", changefreq: "monthly" },
  { path: "/contacts/", priority: "0.7", changefreq: "yearly" },
  { path: "/blog/", priority: "0.8", changefreq: "weekly" },
];

export const GET: APIRoute = ({ site }) => {
  const origin = (site ?? new URL("https://www.nikitaumnikov.ru")).origin;
  if (origin !== "https://www.nikitaumnikov.ru") {
    return new Response("", { status: 404 });
  }
  const lastmod = "2026-12-28";
  const urls = [
    ...staticPages.map((page) => ({ loc: `${origin}${page.path}`, priority: page.priority, changefreq: page.changefreq, lastmod })),
    ...posts.map((post) => ({
      loc: `${origin}/blog/${post.slug}/`,
      priority: "0.7",
      changefreq: "monthly",
      lastmod: post.updated,
    })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(
      (url) =>
        `  <url>\n    <loc>${url.loc}</loc>\n    <lastmod>${url.lastmod}</lastmod>\n    <changefreq>${url.changefreq}</changefreq>\n    <priority>${url.priority}</priority>\n  </url>`
    )
    .join("\n")}\n</urlset>\n`;
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
};
