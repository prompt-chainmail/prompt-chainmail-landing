import { Coffee } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { GITHUB_REPOS } from "@/lib/github";
import { href, navItems } from "@/router/paths";

const footerLink =
  "text-sm text-muted-foreground transition-colors hover:text-foreground";

export function SiteFooter() {
  const pages = navItems();
  return (
    <footer className="mt-auto border-t border-border/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-12 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <h2 className="text-sm font-semibold tracking-tight text-foreground">Support</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Prompt Chainmail is free and runs offline. If it is useful on your stack, you can
            support the work.
          </p>
          <Button asChild variant="outline" size="sm" className="mt-4">
            <a href="https://buymeacoffee.com/alexandrughinea" target="_blank" rel="noreferrer">
              <Coffee className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Buy me a coffee
            </a>
          </Button>
        </div>
        <div className="flex gap-12 sm:gap-16">
          <nav aria-label="Footer">
            <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Pages
            </h2>
            <ul className="mt-3 space-y-2">
              <li>
                <Link to={href("home")} className={footerLink}>
                  Home
                </Link>
              </li>
              {pages.map((item) => (
                <li key={item.id}>
                  <Link to={item.to} className={footerLink}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <a
                href="https://github.com/prompt-chainmail"
                target="_blank"
                rel="noreferrer"
                className="hover:text-foreground"
              >
                GitHub
              </a>
            </h2>
            <ul className="mt-3 space-y-2">
              {GITHUB_REPOS.map((repo) => (
                <li key={repo.id}>
                  <a href={repo.href} target="_blank" rel="noreferrer" className={footerLink}>
                    {repo.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-border/60">
        <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-muted-foreground">© 2026</p>
      </div>
    </footer>
  );
}
