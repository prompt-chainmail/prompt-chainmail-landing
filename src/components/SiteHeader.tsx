import { Link } from "react-router";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { GITHUB_REPOS } from "@/lib/github";
import { href, navItems } from "@/router/paths";
import { useTheme } from "@/theme/theme-provider";

export function SiteHeader() {
  const { theme, toggle } = useTheme();
  const items = navItems();

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link to={href("home")} className="font-semibold tracking-tight">
          Prompt Chainmail
        </Link>
        <nav className="flex items-center gap-3 text-sm">
          {items.map((item) => (
            <Link key={item.id} to={item.to} className="text-muted-foreground hover:text-foreground">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex flex-wrap items-center gap-2 text-xs">
          {GITHUB_REPOS.map((repo) => (
            <Button key={repo.id} variant="outline" size="sm" asChild>
              <a href={repo.href} target="_blank" rel="noreferrer">
                {repo.label}
              </a>
            </Button>
          ))}
          <div className="flex items-center gap-2 pl-2">
            <Sun className="h-3.5 w-3.5" />
            <Switch
              checked={theme === "dark"}
              onCheckedChange={() => toggle()}
              aria-label="Toggle dark mode"
            />
            <Moon className="h-3.5 w-3.5" />
          </div>
        </div>
      </div>
    </header>
  );
}
