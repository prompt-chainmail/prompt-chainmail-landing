// @ts-nocheck
import { PROMPT_EXAMPLES, SCENARIOS, USER_PROMPT } from "../ChainmailFlow.utils";
import { useFlow } from "./flow-context";

export function FlowControls() {
  const {
    draft, setDraft, submitPrompt, userText, custom, userReady, promptStatus,
    scnId, setScnId, guarded, setGuarded, employ, setEmploy, engine, setEngine, engineVersion,
    playing, setPlaying, T, setT, run, speed, setSpeed,
  } = useFlow();
  const loading = employ && engine.status === "idle";
  return (
      <div className="cm-controls">
        <section className="cm-box" aria-labelledby="cm-prompt-label">
        <form className="cm-prompt" onSubmit={(e) => { e.preventDefault(); submitPrompt(); }}>
          <div className="cm-step">
            <span className="cm-step-num" aria-hidden="true">1</span>
            <label className="cm-box-title" id="cm-prompt-label" htmlFor="cm-prompt-input">User prompt</label>
          </div>
          <div className="cm-prompt-row">
            <input
              id="cm-prompt-input"
              className="cm-prompt-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              spellCheck={false}
              autoComplete="off"
              maxLength={2000}
            />
            <button type="submit" className="cm-btn" disabled={!draft.trim() || (draft.trim() === userText && (!custom || userReady))}>
              Send
            </button>
          </div>
          <div className="cm-prompt-foot">
            <span className="cm-prompt-try">
              Try:
              {PROMPT_EXAMPLES.map((ex) => (
                <button key={ex.label} type="button" className="cm-linkbtn" onClick={() => submitPrompt(ex.text)}>{ex.label}</button>
              ))}
              {custom && <button type="button" className="cm-linkbtn" onClick={() => submitPrompt(USER_PROMPT)}>Reset</button>}
            </span>
            <span className={`cm-prompt-hint${promptStatus ? " is-status" : ""}`} aria-live="polite">
              {promptStatus || (custom
                ? "Your text went through the real ingress guard. The planner's tasks and tool results stay scripted."
                : "Edit it to run your own text through the real ingress guard.")}
            </span>
          </div>
        </form>
        </section>
        <section className="cm-box" aria-labelledby="cm-scenarios-title">
          <div className="cm-step">
            <span className="cm-step-num" aria-hidden="true">2</span>
            <h3 className="cm-box-title" id="cm-scenarios-title">Scenarios</h3>
          </div>
          <div className="cm-group" role="group" aria-label="Scenarios">
            {SCENARIOS.map((o) => (
              <button key={o.id} className="cm-chip" aria-pressed={scnId === o.id} onClick={() => setScnId(o.id)}>
                {o.label}
              </button>
            ))}
          </div>
        </section>
        <section className="cm-box" aria-labelledby="cm-anim-title">
          <div className="cm-step">
            <span className="cm-step-num" aria-hidden="true">3</span>
            <h3 className="cm-box-title" id="cm-anim-title">Execution flow</h3>
          </div>
          <div className="cm-row2">
          <div className={`cm-engine${guarded ? " is-ready" : ""}`}>
            <button
              type="button"
              role="switch"
              aria-checked={guarded}
              aria-describedby="cm-guards-desc"
              className="cm-switch"
              onClick={() => setGuarded((v) => !v)}
            >
              <span className="cm-switch-knob" />
            </button>
            <div className="cm-engine-text">
              <span className="cm-engine-label" onClick={() => setGuarded((v) => !v)}>Guards</span>
              <span className="cm-engine-note" id="cm-guards-desc">
                <i className="cm-dot" aria-hidden="true" />
                {guarded ? "Unsafe prompts and tool results are blocked." : "Prompts and tool results pass through unread."}
              </span>
            </div>
          </div>
          <div className={`cm-engine is-${employ ? (loading ? "loading" : engine.status) : "off"}`}>
            <button
              type="button"
              role="switch"
              aria-checked={employ}
              aria-describedby="cm-engine-ver"
              className="cm-switch"
              onClick={() => { setEmploy((v) => !v); if (engine.status === "error") setEngine({ status: "idle", traces: null, error: null }); }}
            >
              <span className="cm-switch-knob" />
            </button>
            <div className="cm-engine-text">
              <span className="cm-engine-label" onClick={() => setEmploy((v) => !v)}>Enable browser code execution</span>
              <span className="cm-engine-ver" id="cm-engine-ver" title={engine.error || undefined}>
                <i className="cm-dot" aria-hidden="true" />
                prompt-chainmail <b>v{engineVersion}</b>
                <em>
                  {!employ ? "recorded" : loading ? "loading classifier…" : engine.status === "ready" ? "live in browser" : engine.status === "error" ? "failed to load" : ""}
                </em>
              </span>
            </div>
          </div>
          <div className="cm-transport" role="group" aria-label="Playback">
            <button
              type="button"
              className="cm-play"
              aria-label={playing ? "Pause" : T >= run.total ? "Replay" : "Play"}
              onClick={() => { if (T >= run.total) setT(0); setPlaying((p) => !p); }}
            >
              {playing ? (
                <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><rect x="1.2" y="0.8" width="3" height="10.4" rx="0.7" /><rect x="7.8" y="0.8" width="3" height="10.4" rx="0.7" /></svg>
              ) : T >= run.total ? (
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" d="M13.2 8A5.2 5.2 0 1 1 11.6 4.2" /><path d="M11.2 1.6v3.6H7.6z" /></svg>
              ) : (
                <svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M2.4 1.2v9.6L10.6 6z" /></svg>
              )}
            </button>
            <input
              className="cm-scrub"
              type="range"
              min={0}
              max={run.total}
              step={0.01}
              value={T}
              aria-label="Timeline"
              style={{ "--p": `${run.total ? (T / run.total) * 100 : 0}%` }}
              onChange={(e) => { setPlaying(false); setT(Number(e.target.value)); }}
            />
            <div className="cm-speed" role="group" aria-label="Speed">
              {[0.5, 1, 2].map((v) => (
                <button key={v} type="button" aria-pressed={speed === v} onClick={() => setSpeed(v)}>{v}×</button>
              ))}
            </div>
          </div>
          </div>
        </section>
      </div>
  );
}
