import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { ChevronDown, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { GITHUB_REPOS } from "@/lib/github";
import { href, navItems } from "@/router/paths";
import { useTheme } from "@/theme/theme-provider";

function GithubMenu() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <Button
        variant="outline"
        size="sm"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
      >
        GitHub
        <ChevronDown className="h-3.5 w-3.5" aria-hidden />
      </Button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 min-w-36 rounded-xl border border-border bg-background p-1 shadow-sm"
        >
          {GITHUB_REPOS.map((repo) => (
            <a
              key={repo.id}
              role="menuitem"
              href={repo.href}
              target="_blank"
              rel="noreferrer"
              className="block rounded-lg px-3 py-2 text-sm hover:bg-muted"
              onClick={() => setOpen(false)}
            >
              {repo.label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export function SiteHeader() {
  const { theme, toggle } = useTheme();
  const items = navItems();

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-4">
        <Link to={href("home")} className="shrink-0 font-semibold tracking-tight">
          Prompt Chainmail
        </Link>
        <nav className="flex min-w-0 items-center gap-3 overflow-x-auto text-sm">
          {items.map((item) => (
            <Link key={item.id} to={item.to} className="shrink-0 text-muted-foreground hover:text-foreground">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2 text-xs">
          <GithubMenu />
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
