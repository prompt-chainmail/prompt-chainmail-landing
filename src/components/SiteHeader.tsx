import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { ChevronDown, Menu, Moon, Sun, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { GITHUB_REPOS } from "@/lib/github";
import { href, navItems } from "@/router/paths";
import { useTheme } from "@/theme/theme-context";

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
          className="absolute right-0 z-50 mt-1 min-w-36 rounded-[8px] border border-border bg-background p-1 shadow-md"
        >
          {GITHUB_REPOS.map((repo) => (
            <a
              key={repo.id}
              role="menuitem"
              href={repo.href}
              target="_blank"
              rel="noreferrer"
              className="block rounded-[5px] px-3 py-1.5 font-[family-name:var(--font-control)] text-[13px] hover:bg-muted"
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
  const location = useLocation();
  const headerRef = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const navKey = `${location.pathname}${location.search}`;
  const [lastNavKey, setLastNavKey] = useState(navKey);
  if (lastNavKey !== navKey) {
    setLastNavKey(navKey);
    setMenuOpen(false);
  }

  useEffect(() => {
    if (!menuOpen) {
      return;
    }
    const onPointer = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-4">
        <Link to={href("home")} className="shrink-0 font-semibold tracking-tight">
          Prompt Chainmail
        </Link>
        <nav className="hidden min-w-0 items-center gap-3 text-sm sm:flex" aria-label="Primary">
          {items.map((item) => (
            <Link key={item.id} to={item.to} className="shrink-0 text-muted-foreground hover:text-foreground">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 text-xs">
          <div className="hidden sm:block">
            <GithubMenu />
          </div>
          <div className="flex items-center gap-2 pl-1 sm:pl-2">
            <Sun className="h-3.5 w-3.5" />
            <Switch
              checked={theme === "dark"}
              onCheckedChange={() => toggle()}
              aria-label="Toggle dark mode"
            />
            <Moon className="h-3.5 w-3.5" />
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="sm:hidden"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </Button>
        </div>
      </div>
      {menuOpen && (
        <div id="site-menu" className="border-t border-border/60 sm:hidden">
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3">
            <nav className="flex flex-col" aria-label="Primary mobile">
              {items.map((item) => (
                <Link
                  key={item.id}
                  to={item.to}
                  className="rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                  onClick={() => setMenuOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="mt-2 flex flex-col border-t border-border/60 pt-2">
              <p className="px-3 py-1 text-xs text-muted-foreground">GitHub</p>
              {GITHUB_REPOS.map((repo) => (
                <a
                  key={repo.id}
                  href={repo.href}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg px-3 py-2 text-sm hover:bg-muted"
                  onClick={() => setMenuOpen(false)}
                >
                  {repo.label}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
