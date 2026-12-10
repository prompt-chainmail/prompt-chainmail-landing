export const PAGE_LOADERS: Record<string, () => Promise<unknown>> = {
  root_layout: () => import("../pages/RootLayout"),
  home: () => import("../pages/HomePage"),
  docs_layout: () => import("../pages/DocsLayout"),
  docs_index: () => import("../pages/DocsIndexPage"),
  docs_rivet: () => import("../pages/DocsRivetPage"),
  playground_layout: () => import("../pages/PlaygroundLayout"),
  playground_index: () => import("../pages/PlaygroundPage"),
  classifier: () => import("../pages/ClassifierPage"),
  blog_layout: () => import("../pages/BlogLayout"),
  blog_index: () => import("../pages/BlogIndexPage"),
  blog_post: () => import("../pages/BlogPostPage"),
  not_found: () => import("../pages/NotFoundPage"),
};
