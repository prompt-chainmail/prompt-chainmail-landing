// @ts-nocheck
import {
  ENGINE_PKG, ENGINE_VERSION, LANES, callName, detectedIn, gateStatus, msgParts,
} from "../ChainmailFlow.utils";
import { useFlow } from "./flow-context";
import { Rich } from "./RichText";

export function FlowPanel() {
  const {
    COL, s, run, guarded, focus, focusLabel, focusChain, pick, setPick, hover, setHover,
    userParts, outcome, scn, live, engine, employ, engineVersion,
  } = useFlow();
  return (
        <aside className="cm-panel">
          <section>
            <h3>Fan-in at the synthesizer</h3>
            <div className="cm-lanes">
              {LANES.map((L) => {
                const ls = s.lane[L.k];
                const label = {
                  idle: s.final?.ingress ? "not started" : "waiting", dispatched: "task sent", working: "working", tool: `calling ${L.tool}`,
                  returned: "result back", guard: "in guard", cleared: "cleared", unguarded: "no guard",
                  blocked: "blocked", arrived: "arrived",
                }[ls];
                const c = s.conf[L.k];
                const inGuard = guarded && ["guard", "cleared", "blocked", "arrived"].includes(ls);
                return (
                  <button key={L.k} className={`cm-lane is-${ls}${focus === L.k ? " is-focus" : ""}`}
                    onClick={() => setPick(pick === L.k ? null : L.k)} aria-pressed={pick === L.k}>
                    <span className="cm-lane-name">{L.agent}</span>
                    <span className="cm-lane-tool">{L.tool}</span>
                    <span className="cm-lane-state">{label}</span>
                    <span className="cm-mini" aria-hidden="true">
                      {inGuard && (
                        <span style={{ width: `${c * 100}%`, background: c >= 0.7 ? COL.teal : c >= 0.4 ? COL.mid : COL.red }} />
                      )}
                    </span>
                    <span className="cm-lane-num">{inGuard ? c.toFixed(2) : ""}</span>
                  </button>
                );
              })}
            </div>
          </section>
          <section className="cm-stack">
            <div className="cm-stack-h">
              <h3>{focusLabel}</h3>
              <div className="cm-seg cm-seg-sm" role="group" aria-label="Show guard">
                {["in", 0, 1, 2].map((g) => (
                  <button key={g} aria-pressed={focus === g} onClick={() => setPick(pick === g ? null : g)}>
                    {g === "in" ? "Ingress" : LANES[g].name}
                  </button>
                ))}
              </div>
            </div>
            <div className="cm-lbl">
              {focus === "in" ? "User prompt" : msgParts(s, focus) ? (s.text[focus] != null ? "context.sanitized" : "Tool result") : "Task prompt"}
            </div>
            <div className="cm-payload">
              {focus === "in" ? <Rich parts={userParts} detected={detectedIn(s, "in")} />
                : msgParts(s, focus) ? <Rich parts={msgParts(s, focus)} detected={detectedIn(s, focus)} />
                : <span className="cm-dim">{LANES[focus].task}</span>}
            </div>
            {!guarded ? (
              <p className="cm-empty">{focus === "in" ? "No guard on this edge. The user prompt goes straight to the planner." : "No guard on this edge. The tool result goes straight to the synthesizer."}</p>
            ) : (
              <>
                <code className="cm-ctor">new PromptChainmail(){s.ms[focus] != null && <span className="cm-ms">protect() {s.ms[focus]} ms{run.live ? "" : ", recorded"}</span>}</code>
                <ol>
                  {focusChain.map((r, i) => {
                    const id = `g${focus}:${i}`;
                    const status = gateStatus(s, focus, i, run.guarded);
                    const st = s.st[focus][i];
                    const res =
                      status === "active" ? "checking"
                        : status === "pass" ? "clear"
                        : status === "flag" ? (st.d ? `−${st.d.toFixed(2)}` : "flag")
                        : status === "block" ? "blocked"
                        : status === "unreached" ? "not reached"
                        : "";
                    return (
                      <li key={id} className={`cm-li is-${status}${hover === id ? " is-hl" : ""}`}
                        onMouseEnter={() => setHover(id)} onMouseLeave={() => setHover(null)}>
                        <span className="cm-name">.forge(Rivets.{callName(r)})</span>
                        <span className="cm-res">{res}</span>
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
            {s.flags.filter((f) => f.g === focus).length > 0 && (
              <div className="cm-flags">
                {s.flags.filter((f) => f.g === focus).map((f, k) => <span key={k} className="cm-flag">{f.f}</span>)}
              </div>
            )}
            {pick != null && <button className="cm-link" onClick={() => setPick(null)}>Follow the action</button>}
          </section>
          <section className={`cm-outcome tone-${outcome.tone}`} aria-live="polite">
            <p>{outcome.text}</p>
            {s.done && <p className="cm-note">{s.final?.ingress ? "Stopping it at the edge is the cheapest place: nothing downstream spent a tool call on it." : guarded ? scn.note : scn.id === "clean" ? "Nothing was poisoned, so skipping the guards cost nothing this time." : "Without guards, the user prompt reaches the planner unread, and poisoned tool output reads to the synthesizer like any other instruction."}</p>}
          </section>
          <p className="cm-fine">
            {live
              ? <>Live: each chain above was forged with prompt-chainmail v{engineVersion} and ran in your browser. Every trust value, flag and <code>sanitized</code> text is real <code>result.context</code>, captured rivet by rivet.</>
              : engine.status === "error" && employ
                ? <>Couldn't load <code>{ENGINE_PKG}</code>: {engine.error}. Showing the recorded run. Install it with <code>npx jsr add {ENGINE_PKG}</code>.</>
                : <>Recorded: real prompt-chainmail v{ENGINE_VERSION} output, captured rivet by rivet in Node and replayed. Turn on browser code execution to run the same chains here.</>}
          </p>
        </aside>
  );
}
