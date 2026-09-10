import { remark } from "remark";
import remarkHtml from "remark-html";
import {
  assertUniqueSlugs,
  markdownBody,
  parseBlogMarkdown,
  publishedPosts,
  type BlogPost,
} from "./frontmatter";

const files = import.meta.glob("../../content/blog/*.md", {
  query: "?raw",
  eager: true,
  import: "default",
}) as Record<string, string>;

const processor = remark().use(remarkHtml);

const all: BlogPost[] = [];
for (const raw of Object.values(files)) {
  const html = String(await processor.process(markdownBody(raw)));
  all.push(parseBlogMarkdown(raw, html));
}

assertUniqueSlugs(all);

export const blogPosts = publishedPosts(all);

export function blogBySlug(slug: string): BlogPost | undefined {
  return blogPosts.find((post) => post.meta.slug === slug);
}
