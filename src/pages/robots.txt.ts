import type { APIRoute } from "astro";

export const GET: APIRoute = ({ site }) => {
  const origin = (site ?? new URL("https://www.nikitaumnikov.ru")).origin;
  const isProduction = origin === "https://www.nikitaumnikov.ru";
  const body = isProduction
    ? `User-agent: *\nAllow: /\nDisallow: /404\n\nClean-param: utm_source&utm_medium&utm_campaign&utm_content&utm_term&yclid&gclid&ysclid&fbclid /\nClean-param: block&source&etext&ybaip&from /\n\nSitemap: ${origin}/sitemap.xml\n`
    : `User-agent: *\nDisallow: /\n`;
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
