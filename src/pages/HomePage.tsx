import { Link } from "react-router";
import { ChainmailFlow } from "@/components/ChainmailFlow";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { playgroundHref } from "@/router/paths";

export default function HomePage() {
  return (
    <div className="relative overflow-hidden">
      <div className="hero-mesh pointer-events-none absolute inset-0" />
      <section className="relative mx-auto max-w-6xl px-4 pb-24 pt-20">
        <Badge className="mb-4 border-primary/30 bg-primary/10 text-primary">
          Beta
        </Badge>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight md:text-6xl">
          Security you can put anywhere.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
          Guard each model handoff on any stack, at the edge or in the cloud. Offline inference, compact,
          no API keys.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild>
            <Link to={playgroundHref("advanced")}>Open the playground</Link>
          </Button>
        </div>
        <pre className="mt-8 max-w-xl overflow-x-auto rounded-xl border border-border bg-card/60 p-4 text-sm">
          npx jsr add @prompt-chainmail/prompt-chainmail
        </pre>
      </section>
      <section className="relative mx-auto max-w-6xl px-4 pb-24">
        <h2 className="max-w-3xl text-3xl font-semibold tracking-tight md:text-4xl">
          How it works
        </h2>
        <h3 className="mt-8 text-xl font-semibold tracking-tight">
          Example scenario
        </h3>
        <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
          A planner agent fans a request out to three other agents. Each agent
          calls a tool and hands the result back through its own{" "}
          <code className="font-mono text-[0.92em] text-primary">PromptChainmail</code>{" "}
          guard, composed for what that tool can return. The synthesizer only
          sees what gets through.
        </p>
        <div className="mt-8">
          <ChainmailFlow />
        </div>
      </section>
    </div>
  );
}
