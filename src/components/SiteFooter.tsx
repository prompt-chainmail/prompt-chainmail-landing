export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border/60 px-4 py-8 text-center text-xs text-muted-foreground">
      <a
        href="https://github.com/prompt-chainmail"
        target="_blank"
        rel="noreferrer"
        className="hover:text-foreground"
      >
        GitHub
      </a>
      <span className="mx-2" aria-hidden>
        ·
      </span>
      © 2026
    </footer>
  );
}
