import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { defineConfig } from "vitest/config";

const root = dirname(fileURLToPath(import.meta.url));

function staticShellPlugin() {
  return {
    name: "static-shells",
    closeBundle() {
      const dist = join(root, "dist");
      const indexPath = join(dist, "index.html");
      const index = readFileSync(indexPath, "utf8");
      copyFileSync(indexPath, join(dist, "404.html"));

      const dir = join(root, "content/blog");
      for (const file of readdirSync(dir)) {
        if (!file.endsWith(".md")) {
          continue;
        }
        const raw = readFileSync(join(dir, file), "utf8");
        const { data } = matter(raw);
        if (data.draft) {
          continue;
        }
        const slug = String(data.slug);
        const title = String(data.title);
        const description = String(data.description);
        const canonical = `/blog/${slug}`;
        let html = index
          .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
          .replace(
            "</head>",
            `<meta name="description" content="${description}" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${description}" />
<meta property="og:type" content="article" />
<link rel="canonical" href="${canonical}" />
</head>`,
          );
        const outDir = join(dist, "blog", slug);
        mkdirSync(outDir, { recursive: true });
        writeFileSync(join(outDir, "index.html"), html);
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), staticShellPlugin()],
  server: {
    fs: {
      allow: [root, join(root, "../prompt-chainmail-ts")],
    },
  },
  resolve: {
    alias: {
      "@": join(root, "src"),
    },
  },
  worker: {
    format: "es",
  },
  optimizeDeps: {
    exclude: ["onnxruntime-web"],
  },
  test: {
    environment: "jsdom",
    globals: false,
    setupFiles: ["./src/test/setup.ts"],
  },
});
