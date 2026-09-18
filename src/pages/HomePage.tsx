import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { RivetTooltip } from "@/components/RivetTooltip";
import { Button } from "@/components/ui/button";
import { gatePillClass, isTrustGate, rivetPillClass } from "@/components/rivet-pills";
import { fetchCatalog } from "@/docs/fetch-catalog";
import { playgroundHref } from "@/router/paths";

const CHAIN = [
  "sanitize",
  "patternDetection",
  "roleConfusion",
  "confidenceFilter",
];

export default function HomePage() {
  const catalog = useQuery({
    queryKey: ["catalog"],
    queryFn: fetchCatalog,
  });
  const rivets = catalog.data?.rivets ?? [];

  return (
    <div className="relative overflow-hidden">
      <div className="hero-mesh pointer-events-none absolute inset-0" />
      <section className="relative mx-auto max-w-6xl px-4 pb-24 pt-20">
        <p className="mb-4 text-xs uppercase tracking-[0.2em] text-primary">
          TypeScript · Rust · Python
        </p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight md:text-6xl">
          Security you can put anywhere.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
          Drop a chain in front of the model on any stack. Offline
          classifier, no API keys.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild>
            <Link to={playgroundHref()}>Open the playground</Link>
          </Button>
        </div>
        <pre className="mt-8 max-w-xl overflow-x-auto rounded-xl border border-border bg-card/60 p-4 text-sm">
          npx jsr add @prompt-chainmail/prompt-chainmail
        </pre>
        <div className="rivet-chain mt-10 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {CHAIN.map((name) => {
            const summary = rivets.find((rivet) => rivet.name_ts === name)?.summary;
            return (
              <span key={name} className="inline-flex items-center gap-2">
                {isTrustGate(name) && (
                  <span className="text-primary/50" aria-hidden>
                    →
                  </span>
                )}
                <RivetTooltip description={summary}>
                  <Link
                    to={playgroundHref()}
                    className={isTrustGate(name) ? gatePillClass : rivetPillClass}
                  >
                    {name}
                    {isTrustGate(name) && (
                      <span className="rounded-full bg-primary-foreground/20 px-1.5 text-[9px] uppercase tracking-[0.12em]">
                        gate
                      </span>
                    )}
                  </Link>
                </RivetTooltip>
              </span>
            );
          })}
          <Link to={playgroundHref()} className={rivetPillClass}>
            more
          </Link>
        </div>
      </section>
    </div>
  );
}
