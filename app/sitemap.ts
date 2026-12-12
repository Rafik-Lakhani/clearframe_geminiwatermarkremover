import type { MetadataRoute } from "next";
export const dynamic = "force-static";
const base = "https://clearframe.example"; // replace with your deployed domain
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/privacy/", "/terms/", "/acknowledgments/"].map((p) => ({ url: base + p }));
}
