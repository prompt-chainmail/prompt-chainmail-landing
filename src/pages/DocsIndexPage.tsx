import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Command,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { fetchCatalog } from "@/docs/fetch-catalog";
import { filterRivets } from "@/docs/search";
import { href } from "@/router/paths";

export default function DocsIndexPage() {
  const catalog = useQuery({
    queryKey: ["catalog"],
    queryFn: fetchCatalog,
  });
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const rivets = useMemo(
    () => filterRivets(catalog.data?.rivets ?? [], q),
    [catalog.data, q],
  );

  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-[260px_1fr] md:items-start">
      <aside className="md:sticky md:top-24">
        <Command
          className="overflow-hidden rounded-2xl border border-border bg-card/70 shadow-sm backdrop-blur-md"
          shouldFilter={false}
        >
          <CommandInput
            placeholder="Search rivets"
            value={q}
            onValueChange={setQ}
          />
          <CommandList className="overflow-hidden">
            <ScrollArea className="max-h-[min(70vh,640px)]">
              <div className="flex flex-col gap-0.5 p-1">
                {rivets.map((rivet) => (
                  <CommandItem
                    key={rivet.id}
                    value={rivet.id}
                    onSelect={() =>
                      navigate(href("docs_rivet", { rivet_id: rivet.id }))
                    }
                  >
                    {rivet.id}
                  </CommandItem>
                ))}
              </div>
            </ScrollArea>
          </CommandList>
        </Command>
      </aside>
      <section>
        <h1 className="text-4xl font-semibold tracking-tight">Rivet lab</h1>
        <p className="mt-3 max-w-xl text-[15px] leading-7 text-muted-foreground">
          Search a rivet, open its durable URL, run{" "}
          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[13px] text-primary">
            protect
          </code>{" "}
          in the browser worker.
        </p>
        <ul className="mt-10 space-y-4">
          {rivets.map((rivet) => (
            <li key={rivet.id}>
              <Link
                className="block rounded-2xl border border-border bg-card/50 px-5 py-5 transition-colors hover:border-primary/40 hover:bg-card"
                to={href("docs_rivet", { rivet_id: rivet.id })}
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-[15px] font-medium tracking-tight">
                    {rivet.id}
                  </span>
                  <Badge>{rivet.group}</Badge>
                  {rivet.id === "confidence_filter" && <Badge>gate</Badge>}
                  {!rivet.live && <Badge>offline</Badge>}
                </div>
                <p className="mt-2.5 font-mono text-xs leading-5 text-muted-foreground">
                  blocks: {rivet.blocks ? "yes" : "no"}
                </p>
                <p className="mt-2.5 text-[15px] leading-6 text-muted-foreground">
                  {rivet.summary}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
