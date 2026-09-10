import { Link } from "react-router";
import { blogPosts } from "@/blog/posts";
import { href } from "@/router/paths";

export default function BlogIndexPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-semibold">Blog</h1>
      <ul className="mt-8 space-y-6">
        {blogPosts.map((post) => (
          <li key={post.meta.slug}>
            <Link
              className="block"
              to={href("blog_post", { slug: post.meta.slug })}
            >
              <p className="text-xs text-muted-foreground">{post.meta.date}</p>
              <h2 className="text-xl font-medium">{post.meta.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {post.meta.description}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
