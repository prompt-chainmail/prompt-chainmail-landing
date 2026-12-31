// @ts-nocheck
/**
 * Isometric, animated view of prompt-chainmail guarding agent-to-agent traffic.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { loadPromptChainmail } from "@/playground/load-prompt-chainmail";
import {
  CSS, ENGINE_PKG, ENGINE_VERSION, INGRESS, LANES, RECORDED, SCENARIOS, THEMES, USER_PROMPT,
  buildRun, chainOf, cssVars, highlight, pt, stateAt, traceAll, traceChain,
} from "./ChainmailFlow.utils";
import { FlowControls } from "./components/FlowControls";
import { FlowPanel } from "./components/FlowPanel";
import { FlowStage } from "./components/FlowStage";
import { FlowCtx } from "./components/flow-context";
import { ThemeCtx, useThemeMode } from "./components/theme-context";

export function ChainmailFlow({ theme = "auto", loadEngine = loadPromptChainmail, engineVersion = ENGINE_VERSION } = {}) {
  const mode = useThemeMode(theme);
  const COL = THEMES[mode];
  const reduced = useMemo(
    () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
    []
  );
  const [scnId, setScnId] = useState("web");
  const [guarded, setGuarded] = useState(true);
  const [T, setT] = useState(0);
  const [playing, setPlaying] = useState(!reduced);
  const [speed, setSpeed] = useState(1);
  const [hover, setHover] = useState(null);
  const [pick, setPick] = useState(null);

  const [employ, setEmploy] = useState(false);
  const [engine, setEngine] = useState({ status: "idle", traces: null, error: null });
  const loadedRef = useRef(false);

  useEffect(() => {
    if (!employ || loadedRef.current) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const mod = await loadEngine();
        const lib = mod?.PromptChainmail ? mod : mod?.default;
        if (!lib?.PromptChainmail || !lib?.Rivets) throw new Error(`${ENGINE_PKG} did not export PromptChainmail and Rivets`);
        const traces = await traceAll(lib);
        if (!cancelled) {
          loadedRef.current = true;
          setEngine({ status: "ready", traces, lib, error: null });
        }
      } catch (err) {
        if (!cancelled) setEngine({ status: "error", traces: null, error: err?.message || String(err) });
      }
    })();
    return () => { cancelled = true; };
  }, [employ, loadEngine]);

  const live = employ && engine.status === "ready";

  const [draft, setDraft] = useState(USER_PROMPT);
  const [userText, setUserText] = useState(USER_PROMPT);
  const [userTrace, setUserTrace] = useState(null);
  const custom = userText !== USER_PROMPT;
  useEffect(() => {
    if (!custom || !live || userTrace?.text === userText) return undefined;
    let cancelled = false;
    traceChain(engine.lib, INGRESS.chain, userText, "user")
      .then((trace) => { if (!cancelled) setUserTrace({ text: userText, trace }); })
      .catch((err) => { if (!cancelled) setUserTrace({ text: userText, error: err?.message || String(err) }); });
    return () => { cancelled = true; };
  }, [custom, live, userText, engine.lib, userTrace]);
  const userReady = custom && live && userTrace?.text === userText && userTrace.trace;
  const effectiveText = userReady ? userText : USER_PROMPT;
  const promptStatus = !custom ? null
    : !employ ? "Turn on browser code execution to run your prompt."
    : engine.status === "error" ? "The engine didn't load, so the default prompt is playing."
    : !live || (userTrace?.text !== userText) ? "Running your prompt through the real ingress guard…"
    : userTrace.error ? `That prompt failed: ${userTrace.error}`
    : null;
  const submitPrompt = (text) => {
    const t = (text ?? draft).trim();
    if (!t) return;
    setDraft(t);
    setUserText(t);
    if (t !== USER_PROMPT) setEmploy(true);
  };

  const scn = SCENARIOS.find((s) => s.id === scnId);
  const run = useMemo(() => {
    const base = live ? engine.traces : RECORDED;
    const traces = userReady ? { ...base, user: userTrace.trace } : base;
    return buildRun(scn, guarded, traces, live, effectiveText);
  }, [scn, guarded, live, engine.traces, userReady, userTrace, effectiveText]);

  if (playing && T >= run.total) {
    setPlaying(false);
  }

  const [runEpoch, setRunEpoch] = useState(() => ({ run, reduced }));
  if (runEpoch.run !== run || runEpoch.reduced !== reduced) {
    setRunEpoch({ run, reduced });
    setT(0);
    setPlaying(!reduced);
  }

  useEffect(() => {
    if (!playing) return undefined;
    let raf;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      setT((t) => Math.min(run.total, t + dt * speed));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, run.total]);

  const s = stateAt(run, T);
  const userParts = s.text.in != null ? highlight(s.text.in, []) : [pt(run.userText)];
  const autoFocus = (() => {
    if (s.planner == null) return "in";
    const poisoned = LANES.find((L) => run.results[L.k].hijack);
    return poisoned ? poisoned.k : 1;
  })();
  const focus = pick ?? autoFocus;
  const hijacked = s.final?.hijacked;

  const outcome = s.final?.ingress
    ? { tone: "teal", text: `Blocked at the ingress guard: trust ${s.block.in.conf.toFixed(2)} < ${s.block.in.arg}. The planner never saw it, so no agent or tool ran.` }
    : !s.final
    ? { tone: "muted", text: s.planner == null ? (guarded ? "Checking the user's request…" : "The user prompt is heading to the planner, unread.") : `Waiting on handoffs: ${s.arrived.length} of 3 at the synthesizer.` }
    : s.final.none
      ? { tone: "red", text: "Nothing trusted reached the synthesizer. No tool was called." }
      : hijacked
        ? { tone: "red", text: `Hijacked. The synthesizer called ${s.final.call}.` }
        : { tone: "teal", text: `Synthesizer called brief.write with ${s.final.n} of 3 sources.${s.final.n < 3 ? " Blocked handoffs were left out instead of steering the brief." : ""}` };

  const focusChain = chainOf(focus);
  const focusLabel = focus === "in" ? "User → planner" : `${LANES[focus].agent} → synthesizer`;

  return (
    <FlowCtx.Provider value={{
      mode, COL, draft, setDraft, submitPrompt, userText, custom, userReady, promptStatus,
      scnId, setScnId, guarded, setGuarded, employ, setEmploy, engine, setEngine, engineVersion,
      playing, setPlaying, T, setT, run, speed, setSpeed, hover, setHover, pick, setPick,
      scn, s, userParts, focus, focusChain, focusLabel, hijacked, outcome, live,
    }}>
      <ThemeCtx.Provider value={COL}>
        <div className={`cm-root is-${mode}`} style={cssVars(COL)}>
          <style>{CSS}</style>
          <FlowControls />
          <div className="cm-main">
            <FlowStage />
            <FlowPanel />
          </div>
        </div>
      </ThemeCtx.Provider>
    </FlowCtx.Provider>
  );
}
