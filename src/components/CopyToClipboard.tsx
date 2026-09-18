import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { copyToClipboard } from "@/lib/copy-to-clipboard";
import { cn } from "@/lib/utils";

export function CopyButton({
  text,
  label = "Copy",
  className,
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const reset = useRef<number>(0);

  useEffect(() => {
    return () => window.clearTimeout(reset.current);
  }, []);

  return (
    <button
      type="button"
      disabled={text === ""}
      className={cn(
        "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30",
        className,
      )}
      aria-label={copied ? "Copied" : label}
      onClick={async () => {
        if (!(await copyToClipboard(text))) {
          return;
        }
        setCopied(true);
        window.clearTimeout(reset.current);
        reset.current = window.setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5" aria-hidden />
      ) : (
        <Copy className="h-3.5 w-3.5" aria-hidden />
      )}
    </button>
  );
}

export function CopyToClipboard({
  text,
  label = "Copy",
  className,
  children,
}: {
  text: string;
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("relative", className)}>
      {children}
      <CopyButton
        text={text}
        label={label}
        className="absolute right-2 top-2"
      />
    </div>
  );
}
