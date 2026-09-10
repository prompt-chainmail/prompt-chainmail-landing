import { Link, useParams } from "react-router";
import { blogBySlug } from "@/blog/posts";
import { href } from "@/router/paths";

export default function BlogPostPage() {
  const { slug = "" } = useParams();
  const post = blogBySlug(slug);

  if (!post) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <h1 className="text-2xl font-semibold">Missing post</h1>
        <Link to={href("blog")} className="mt-4 inline-block text-primary">
          Blog index
        </Link>
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-3xl px-4 py-16">
      <title>{post.meta.title}</title>
      <meta name="description" content={post.meta.description} />
      <link rel="canonical" href={href("blog_post", { slug: post.meta.slug })} />
      <p className="text-xs text-muted-foreground">
        {post.meta.date} · {post.meta.author}
      </p>
      <h1 className="mt-2 text-3xl font-semibold">{post.meta.title}</h1>
      <div
        className="prose mt-8 max-w-none text-foreground"
        dangerouslySetInnerHTML={{ __html: post.html }}
      />
    </article>
  );
}
