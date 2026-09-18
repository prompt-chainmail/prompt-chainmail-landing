import type { ModelMeta } from "@/docs/catalog.types";

export function ModelMetaLine({
  model,
  layout = "line",
}: {
  model?: ModelMeta;
  layout?: "line" | "pill";
}) {
  if (!model) {
    return null;
  }
  const shortHash = model.sha256.slice(0, 12);
  const version = (
    <a
      className="text-foreground underline-offset-2 hover:text-primary hover:underline"
      href={model.href}
      target="_blank"
      rel="noreferrer"
    >
      {model.version}
    </a>
  );
  const hash = (
    <span title={model.sha256} className="font-mono">
      {shortHash}…
    </span>
  );

  if (layout === "pill") {
    return (
      <p className="inline-flex max-w-full min-h-9 flex-col justify-center rounded-full border border-border bg-muted/50 px-3 py-1 text-[10px] leading-[12px] text-muted-foreground">
        <span>Model classifier version {version}</span>
        {hash}
      </p>
    );
  }

  return (
    <p className="text-[11px] leading-5 text-muted-foreground">
      Model classifier version {version}
      <span className="mt-0.5 block">{hash}</span>
    </p>
  );
}
