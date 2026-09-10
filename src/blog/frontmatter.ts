export type BlogFrontmatter = {
  title: string;
  description: string;
  date: string;
  slug: string;
  author: string;
  draft: boolean;
  og_image?: string;
};

export type BlogPost = {
  html: string;
  meta: BlogFrontmatter;
};

const REQUIRED = [
  "title",
  "description",
  "date",
  "slug",
  "author",
  "draft",
] as const;

function parseYamlish(block: string): Record<string, string> {
  const data: Record<string, string> = {};
  for (const line of block.split("\n")) {
    const idx = line.indexOf(":");
    if (idx === -1) {
      continue;
    }
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim();
    data[key] = value;
  }
  return data;
}

export function parseBlogMarkdown(raw: string, html: string): BlogPost {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    throw new Error("Blog post missing frontmatter fence");
  }
  const data = parseYamlish(match[1]);
  for (const key of REQUIRED) {
    if (data[key] === undefined) {
      throw new Error(`Blog post missing frontmatter: ${key}`);
    }
  }
  return {
    html,
    meta: {
      title: data.title,
      description: data.description,
      date: data.date,
      slug: data.slug,
      author: data.author,
      draft: data.draft === "true",
      og_image: data.og_image,
    },
  };
}

export function publishedPosts(posts: BlogPost[]): BlogPost[] {
  return posts
    .filter((post) => !post.meta.draft)
    .sort((a, b) => b.meta.date.localeCompare(a.meta.date));
}

export function assertUniqueSlugs(posts: BlogPost[]): void {
  const seen = new Set<string>();
  for (const post of posts) {
    if (seen.has(post.meta.slug)) {
      throw new Error(`Duplicate blog slug: ${post.meta.slug}`);
    }
    seen.add(post.meta.slug);
  }
}

export function markdownBody(raw: string): string {
  const match = raw.match(/^---\n[\s\S]*?\n---\n?([\s\S]*)$/);
  return match ? match[1] : raw;
}
