import type { MetadataRoute } from "next";

const BASE = "https://www.elahsecurity.com";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/demo", "/terms", "/privacy"].map((path) => ({ url: `${BASE}${path === "/" ? "" : path}` }));
}
