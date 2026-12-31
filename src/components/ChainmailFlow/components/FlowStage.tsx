// @ts-nocheck
import { useEffect, useRef, useState } from "react";
import {
  BENIGN_FLAGS, BUS_X, FINAL, IN_X0, LANES, LN_X0, LN_X1, MCP, MID, PLANNER, RIVETS, SYNTH, USER, USER_PROMPT, VIEW,
  arcPts, callName, chainOf, clip, clamp01, convergeY, ctr, detectedIn, faces, gateStatus, gateX, iso,
  isTaskStage, laneY, lerp, msgParts, P, plain, posAt, pt, smooth, toolBox, top, workerBox,
} from "../ChainmailFlow.utils";
import { gateParts } from "./Gate";
import { Rich } from "./RichText";
import { useFlow } from "./flow-context";
import { Box, FloorText, Tag } from "./theme";

export function FlowStage() {
  const {
    COL, s, run, T, hover, setHover, guarded, focus, userParts, hijacked, scn, outcome,
  } = useFlow();
  const wrapRef = useRef(null);
  const [tip, setTip] = useState(null);
  const [pinned, setPinned] = useState(null);
  const [pinnedRun, setPinnedRun] = useState(run);
  if (pinnedRun !== run) {
    setPinnedRun(run);
    setPinned(null);
  }
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setPinned(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const showTip = (id, e) => {
    const c = wrapRef.current.getBoundingClientRect();
    setTip({ id, x: e.clientX - c.left, y: e.clientY - c.top });
    setHover(id);
  };
  const hideTip = () => { setTip(null); setHover(null); };
  const hit = (id, label) => ({
    tabIndex: 0,
    role: "button",
    "aria-label": label,
    className: "cm-hit",
    onPointerEnter: (e) => showTip(id, e),
    onPointerMove: (e) => showTip(id, e),
    onPointerLeave: hideTip,
    onFocus: (e) => {
      const c = wrapRef.current.getBoundingClientRect();
      const r = e.currentTarget.getBoundingClientRect();
      setTip({ id, x: r.left - c.left + r.width / 2, y: r.top - c.top });
      setHover(id);
    },
    onBlur: hideTip,
    onClick: (e) => {
      e.stopPropagation();
      const c = wrapRef.current.getBoundingClientRect();
      setPinned((pin) => (pin?.id === id ? null : { id, x: e.clientX - c.left, y: e.clientY - c.top }));
    },
    onKeyDown: (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      const c = wrapRef.current.getBoundingClientRect();
      const r = e.currentTarget.getBoundingClientRect();
      setPinned((pin) => (pin?.id === id ? null : { id, x: r.left - c.left + r.width / 2, y: r.top - c.top }));
    },
  });

  const items = [];
  const node = (id, n, c, label, opacity = 1) => {
    const cc = ctr(n);
    items.push({
      k: cc.x + cc.y,
      el: (
        <g key={id} {...hit(id, label)}>
          <Box {...n} c={c} hl={hover === id} opacity={opacity} />
        </g>
      ),
    });
  };

  const busy = { ...COL.node, top: COL.busyTop };
  node("n:user", USER, COL.node, "User");
  node("n:planner", PLANNER, s.planner != null && T - s.planner < 1.2 ? busy : COL.node, "Planner agent");
  LANES.forEach((L) => {
    const ls = s.lane[L.k];
    node(`n:w${L.k}`, workerBox(L.c), ls === "working" || ls === "tool" || ls === "returned" ? busy : COL.node, L.agent);
    node(
      `n:t${L.k}`, toolBox(L.c),
      ls === "tool" ? { ...COL.tool, top: run.results[L.k].hijack ? COL.untrusted.top : COL.toolLiveTop } : COL.tool,
      `${L.tool} tool`
    );
  });
  const serving = LANES.filter((L) => s.lane[L.k] === "tool");
  node("n:mcp", MCP, serving.length ? { ...COL.node, top: COL.busyTop } : COL.node, "MCP connector");
  LANES.forEach((L, k) => {
    const px = MCP.x + 0.45 + k * 0.62;
    const f = faces(px, MCP.y + MCP.d - 0.02, 0.35, 0.36, 0.04, 0.42).left;
    items.push({
      k: ctr(MCP).x + ctr(MCP).y + 0.05,
      el: <polygon key={"port" + k} points={P(f)} fill={s.lane[L.k] === "tool" ? COL.accent : COL.task.left} opacity={s.lane[L.k] === "tool" ? 1 : 0.55} pointerEvents="none" />,
    });
  });
  serving.forEach((L) => {
    const u = clamp01((T - s.toolT[L.k]) / L.latency);
    const yTool = L.c - 1.95;
    const yMcp = MCP.y + MCP.d;
    const path = [[toolBox(L.c).x, yTool], [BUS_X, yTool], [BUS_X, yMcp]];
    const len = Math.abs(toolBox(L.c).x - BUS_X) + Math.abs(yTool - yMcp);
    const along = (v) => {
      let dist = v * len;
      const seg1 = Math.abs(path[0][0] - path[1][0]);
      if (dist <= seg1) return [lerp(path[0][0], path[1][0], dist / seg1), yTool];
      dist -= seg1;
      return [BUS_X, lerp(yTool, yMcp, dist / (len - seg1))];
    };
    const out = u < 0.5;
    const [bx, by] = along(out ? smooth(u * 2) : 1 - smooth((u - 0.5) * 2));
    const c = out ? COL.task : COL.untrusted;
    items.push({
      k: bx + by - 0.2,
      el: (
        <g key={"pulse" + L.k} pointerEvents="none">
          <Box x={bx - 0.14} y={by - 0.14} z={0.04} w={0.28} d={0.28} h={0.2} c={c} />
        </g>
      ),
    });
  });

  const synthTop = hijacked ? COL.hijackTop : s.synth && !s.final ? COL.busyTop : COL.node.top;
  node("n:synth", SYNTH, { ...COL.node, top: synthTop }, "Synthesizer agent");
  node(
    "n:final", FINAL,
    s.final && !s.final.none ? { ...COL.tool, top: hijacked ? COL.bad.top : COL.okTop } : COL.tool,
    "Final tool call", s.final?.none ? 0.45 : 1
  );

  ["in", 0, 1, 2].forEach((g) => {
    chainOf(g).forEach((r, i) => {
      const id = `g${g}:${i}`;
      const status = gateStatus(s, g, i, run.guarded);
      const dropP = s.block[g] && s.block[g].i === i ? clamp01((T - s.blockT[g]) / 0.35) : 0;
      const parts = gateParts({
        COL, x: gateX(g, i), c: laneY(g), status, isFilter: RIVETS[r.id].blocks,
        hl: hover === id, T, st: s.st[g][i], dropP,
      });
      const wrap = (p, suffix) => ({
        k: p.k,
        el: <g key={id + suffix} {...hit(id, `${callName(r)}, ${status}`)}>{p.el}</g>,
      });
      items.push(wrap(parts.back, "b"), wrap(parts.front, "f"));
      if (parts.mid) items.push({ k: parts.mid.k, el: <g key={id + "m"} pointerEvents="none">{parts.mid.el}</g> });
    });
  });

  const packetColor = (tr) => {
    if (tr.kind === "user") return COL.task;
    if (tr.kind === "final") return s.final?.hijacked ? COL.bad : COL.ok;
    const ls = s.lane[tr.lane];
    if (ls === "blocked") return COL.bad;
    if (["dispatched", "working", "tool"].includes(ls)) return COL.task;
    if (ls === "cleared" || (ls === "arrived" && run.guarded)) return COL.ok;
    return COL.untrusted;
  };
  const packets = run.tracks
    .map((tr) => ({ tr, p: posAt(tr, T) }))
    .filter((o) => o.p);
  packets.forEach(({ tr, p }) => {
    const size = tr.kind === "user" ? 0.56 : 0.46;
    const g = tr.kind === "user" ? "in" : tr.lane;
    const shake = s.blockT[g] != null && T - s.blockT[g] < 0.5 ? Math.sin(T * 70) * 2.5 : 0;
    const id = `pk:${tr.id}`;
    items.push({
      k: p.x + p.y + (p.z > 0.3 ? 4 : 0) + 0.01,
      el: (
        <g key={id} transform={`translate(${shake},0)`} {...hit(id, "Message")}>
          <Box x={p.x - size / 2} y={p.y - size / 2} z={p.z + 0.02} w={size} d={size} h={size} c={packetColor(tr)} hl={hover === id} />
        </g>
      ),
    });
  });

  items.sort((a, b) => a.k - b.k);

  const strip = (x, c, w) => faces(x, c - 0.55, 0, w, 1.1, 0.04).top;
  const conv = (c) => [iso(LN_X1 + 0.6, c - 0.55), iso(SYNTH.x, convergeY(c) - 0.55), iso(SYNTH.x, convergeY(c) + 0.55), iso(LN_X1 + 0.6, c + 0.55)];
  const trackPos = (id) => packets.find((o) => o.tr.id === id)?.p;
  const litIn = s.lane.in === "done" ? PLANNER.x - IN_X0 + 0.6 : Math.max(0, (trackPos("u")?.x ?? IN_X0 - 0.6) - (IN_X0 - 0.6));
  const litLane = (L) => {
    const ls = s.lane[L.k];
    if (ls === "arrived" || (s.synth && ls !== "blocked")) return LN_X1 + 0.6 - (LN_X0 - 0.6);
    const p = trackPos("w" + L.k);
    if (!p || p.z > 0.2) return 0;
    return clamp01((p.x - (LN_X0 - 0.6)) / (LN_X1 + 1.2 - LN_X0)) * (LN_X1 + 1.2 - LN_X0);
  };

  const nodeLabel = (n, title, sub, opts = {}) => {
    const c = ctr(n);
    const [x, y] = iso(c.x, c.y, n.h + 0.5);
    return (
      <g key={title} transform={`translate(${x},${y})`} opacity={opts.opacity ?? 1} pointerEvents="none">
        <text textAnchor="middle" fontSize={12} fontWeight={600} fill={COL.ink}>{title}</text>
        {sub && <text textAnchor="middle" y={-14} fontSize={10.5} fill={opts.subFill || COL.muted} fontFamily="var(--cm-mono)">{sub}</text>}
      </g>
    );
  };
  const toolLabel = (L) => {
    const b = toolBox(L.c);
    const [x, y] = iso(b.x + b.w, b.y, b.h);
    return (
      <text key={"tl" + L.k} x={x + 6} y={y + 2} fontSize={10.5} fill={COL.muted} fontFamily="var(--cm-mono)" pointerEvents="none">
        {L.tool}
      </text>
    );
  };

  const fanArcs = LANES.map((L) => {
    const a = top(PLANNER);
    const b = { ...ctr(workerBox(L.c)), z: workerBox(L.c).h };
    const arcLive = s.dispatchT[L.k] != null && T - s.dispatchT[L.k] < 1.6;
    const t = top(toolBox(L.c));
    const tlive = s.lane[L.k] === "tool";
    return (
      <g key={"arc" + L.k} pointerEvents="none">
        <polyline points={P(arcPts(a, b, 1.7))} fill="none" stroke={arcLive ? COL.accent : COL.arc} strokeWidth={arcLive ? 1.6 : 1} strokeDasharray="4 5" opacity={arcLive ? 0.9 : 0.55} />
        <polyline points={P(arcPts(b, t, 0.8, 10))} fill="none" stroke={tlive ? COL.amber : COL.arc} strokeWidth={tlive ? 1.6 : 1} strokeDasharray="3 4" opacity={tlive ? 0.9 : 0.5} />
      </g>
    );
  });

  const chips = s.flags
    .filter((f) => T - f.t < 1.9 && !BENIGN_FLAGS.includes(f.f))
    .map((f) => {
      const [x, y] = iso(gateX(f.g, f.i), laneY(f.g), 1.7);
      const age = T - f.t;
      return (
        <Tag key={`${f.g}-${f.i}-${f.k}`} x={x} y={y - 26 - f.k * 23 - age * 16} text={f.f} tone="amber" mono
          opacity={age < 1.4 ? 1 : 1 - (age - 1.4) / 0.5} />
      );
    });

  const activeTags = Object.entries(s.active).map(([gk, a]) => {
    const g = gk === "in" ? "in" : Number(gk);
    if (g !== focus && g !== "in") return null;
    const r = chainOf(g)[a.i];
    const st = s.st[g][a.i];
    const [x, y] = iso(gateX(g, a.i), laneY(g), 1.7);
    const res =
      st?.s === "active" ? null
        : st?.d > 0 ? { t: `trust −${st.d.toFixed(2)}`, tone: "amber" }
        : st?.flags?.length ? { t: "flag only", tone: "amber" }
        : { t: "clear", tone: "teal" };
    return (
      <g key={"act" + gk} pointerEvents="none">
        <Tag x={x} y={y - 4} text={callName(r)} tone="ink" mono />
        {res && <Tag x={x} y={y + 20} text={res.t} tone={res.tone} />}
      </g>
    );
  });

  const blockTags = Object.entries(s.block).map(([gk, b]) => {
    const g = gk === "in" ? "in" : Number(gk);
    const x = gateX(g, b.i);
    const c = laneY(g);
    const a = clamp01((T - s.blockT[g]) / 0.3);
    const [tx, ty] = iso(x, c, 1.7);
    return (
      <g key={"blk" + gk} pointerEvents="none">
        <polygon points={P(faces(x - 0.9, c - 1.1, 0, 1.8, 2.2, 0.05).top)} fill={COL.red} opacity={0.16 * a} />
        <Tag x={tx} y={ty - 4} text={`blocked, ${b.conf.toFixed(2)} < ${b.arg}`} tone="red" opacity={a} />
      </g>
    );
  });

  const trustBars = packets
    .filter(({ tr }) => (tr.kind === "user" && s.lane.in === "guard") || (tr.kind === "work" && s.lane[tr.lane] === "guard"))
    .map(({ tr, p }) => {
      const g = tr.kind === "user" ? "in" : tr.lane;
      const c = s.conf[g];
      const [x, y] = iso(p.x, p.y, p.z + 1.0);
      const color = c >= 0.7 ? COL.teal : c >= 0.4 ? COL.mid : COL.red;
      return (
        <g key={"tb" + tr.id} transform={`translate(${x},${y})`} pointerEvents="none">
          <rect x={-20} y={-3} width={40} height={6} rx={3} fill={COL.meterBg} stroke={COL.stroke} />
          <rect x={-20} y={-3} width={40 * c} height={6} rx={3} fill={color} />
        </g>
      );
    });

  const caption = (() => {
    const o = packets.find((q) => q.tr.id === (focus === "in" ? "u" : "w" + focus));
    if (!o || (o.tr.kind === "work" && s.lane[focus] === "arrived")) return null;
    const ls = s.lane[focus];
    const text = focus === "in" ? userParts.map((x) => x.t).join("")
      : isTaskStage(ls) ? LANES[focus].task
      : ls === "tool" ? LANES[focus].call
      : plain((msgParts(s, focus) || []).filter((x) => x.k !== "wrap"));
    const [x, y] = iso(o.p.x, o.p.y, o.p.z + 0.3);
    const label = `“${clip(text, 36)}”`;
    const w = label.length * 6.4 + 14;
    return <Tag x={x + 20 + w / 2} y={y} text={label} tone={ls === "blocked" ? "red" : "paper"} mono />;
  })();

  const shown = tip || pinned;
  const laneFlags = (g) => s.flags.filter((f) => f.g === g).map((f) => f.f);
  const card = (() => {
    if (!shown) return null;
    const id = shown.id;
    if (id.startsWith("g")) {
      const [gs, is] = id.slice(1).split(":");
      const g = gs === "in" ? "in" : Number(gs);
      const i = Number(is);
      const chain = chainOf(g);
      const r = chain[i];
      const st = s.st[g][i];
      const status = gateStatus(s, g, i, run.guarded);
      const thisRun =
        status === "off" ? "Guards are off: this rivet is not forged."
          : status === "pending" ? "Waiting for the message."
          : status === "unreached" ? "Not reached: blocked earlier in this chain."
          : status === "active" ? "Inspecting now."
          : status === "block" ? `Blocked: trust ${st.conf.toFixed(2)} is below ${r.arg}.`
          : st.flags.length ? `Added ${st.flags.join(", ")}${st.d ? `; trust −${st.d.toFixed(2)} → ${st.conf.toFixed(2)}` : ""}.`
          : `No findings. Trust stays at ${st.conf.toFixed(2)}.`;
      const reached = !["pending", "off", "unreached"].includes(status);
      return {
        kind: "Rivet",
        route: `${g === "in" ? "User → Planner" : `${LANES[g].agent} → Synthesizer`}, ${i + 1} of ${chain.length}`,
        title: `Rivets.${callName(r)}`,
        lines: [RIVETS[r.id].role, RIVETS[r.id].blocks ? "Can block this handoff." : "Detector: adds flags and subtracts trust, never blocks."],
        parts: reached ? (g === "in" ? userParts : msgParts(s, g)) : null,
        partsLabel: "Text it inspected",
        detected: g !== "in" && detectedIn(s, g),
        run: thisRun,
        tone: status === "block" ? "red" : status === "flag" ? "amber" : status === "pass" ? "teal" : "muted",
      };
    }
    if (id === "pk:u") {
      return { kind: "Prompt", route: "User → Planner", parts: userParts, partsLabel: s.text.in != null ? "context.sanitized" : "Text", flags: laneFlags("in"), run: s.lane.in === "guard" ? `Trust ${s.conf.in.toFixed(2)} in the ingress guard.` : s.lane.in === "unguarded" ? "No guard: the planner will read this as-is." : null, tone: "cobalt" };
    }
    if (id === "pk:f") {
      const f = s.final;
      const src = f?.lane != null ? run.results[f.lane].parts.filter((x) => x.k === "inject") : null;
      return {
        kind: "Tool call",
        route: "Synthesizer → tool",
        parts: [pt(f?.call || "brief.write(…)")],
        partsLabel: "Call",
        quote: src,
        quoteLabel: src ? `Steered by text inside the ${LANES[f.lane].tool} result` : null,
        tone: hijacked ? "red" : "teal",
      };
    }
    if (id.startsWith("pk:w")) {
      const k = Number(id.slice(4));
      const L = LANES[k];
      const ls = s.lane[k];
      if (isTaskStage(ls)) {
        return { kind: "Task prompt", route: `Planner → ${L.agent}`, parts: [pt(L.task)], partsLabel: "Instruction", list: [{ label: "Planned call", text: L.call, mono: true }], tone: "cobalt" };
      }
      if (ls === "tool") return { kind: "Tool call", route: `${L.agent} → MCP ${L.server} server`, parts: [pt(L.call)], partsLabel: "Call", tone: "muted" };
      return {
        kind: "Handoff",
        route: `${L.agent} → Synthesizer`,
        parts: msgParts(s, k),
        partsLabel: s.text[k] != null ? "context.sanitized, as the synthesizer will read it" : "Text",
        detected: detectedIn(s, k),
        flags: laneFlags(k),
        run: ls === "guard" ? `Trust ${s.conf[k].toFixed(2)} in this handoff's guard.`
          : ls === "blocked" ? "Blocked. The synthesizer never reads this."
          : ls === "unguarded" ? "No guard: the synthesizer will read this as-is." : null,
        tone: ls === "blocked" ? "red" : ls === "arrived" && run.guarded ? "teal" : "amber",
      };
    }
    if (id === "n:user") return { kind: "Prompt", route: "User", parts: [pt(run.userText)], partsLabel: run.userText === USER_PROMPT ? "Request" : "Your request", tone: "cobalt" };
    if (id === "n:planner") {
      return {
        kind: "Agent", route: "Fan-out", title: "Planner",
        lines: ["Splits the request into three task prompts. Its instructions are trusted; what comes back from tools is not."],
        list: LANES.map((L) => ({ label: L.agent, text: L.task })),
        tone: "muted",
      };
    }
    if (id === "n:mcp") {
      return {
        kind: "Connector", route: "MCP server", title: "MCP connector",
        lines: [
          "Exposes the agents' tools over the Model Context Protocol. The planner never calls it; each worker does, for its own task.",
          "Whatever it returns is third-party text. That is why every handoff back to the synthesizer has its own guard.",
        ],
        list: LANES.map((L) => ({
          label: `${L.server} server`,
          text: `${L.call}${s.lane[L.k] === "tool" ? "  (in flight)" : ""}`,
          mono: true,
        })),
        tone: serving.length ? "cobalt" : "muted",
      };
    }
    if (id === "n:synth") {
      return {
        kind: "Agent", route: "Fan-in", title: "Synthesizer",
        lines: ["Waits until every handoff arrives or is blocked, then writes the brief from what arrived."],
        list: LANES.map((L) => ({
          label: L.name,
          text: s.lane[L.k] === "arrived" ? clip(plain(msgParts(s, L.k) || []), 110) : s.lane[L.k] === "blocked" ? "Blocked by its guard." : "Not in yet.",
          mono: s.lane[L.k] === "arrived",
        })),
        tone: hijacked ? "red" : "muted",
      };
    }
    if (id === "n:final") {
      return {
        kind: "Tool", route: "Side effect", title: s.final ? (s.final.none ? "No call made" : "Final tool call") : "Final tool call",
        parts: s.final && !s.final.none ? [pt(s.final.call)] : null, partsLabel: "Call",
        lines: s.final ? [] : ["The side effect every guard is protecting."],
        tone: hijacked ? "red" : s.final && !s.final.none ? "teal" : "muted",
      };
    }
    const k = Number(id.slice(3));
    const L = LANES[k];
    if (id.startsWith("n:w")) {
      return {
        kind: "Agent", route: `${L.agent} → Synthesizer`, title: L.agent,
        list: [{ label: "Task prompt", text: L.task }, { label: "Tool call", text: L.call, mono: true }],
        parts: s.parts[k], partsLabel: "Tool result it will hand off", detected: detectedIn(s, k),
        tone: "muted",
      };
    }
    return {
      kind: "Tool", route: `${L.agent} → ${L.tool}`, title: L.tool,
      lines: [`Served by the MCP connector's ${L.server} server. Third-party data enters the workflow here, after the ingress guard has already run.`],
      list: [{ label: "Call", text: L.call, mono: true }, { label: "Transport", text: `MCP, tools/call on ${L.server}` }],
      parts: s.parts[k], partsLabel: "Returned", detected: detectedIn(s, k),
      tone: "muted",
    };
  })();

  return (
        <div className="cm-stage" ref={wrapRef}>
          <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} className="cm-svg" role="img" onClick={() => setPinned(null)}
            aria-label={`Fan-out and fan-in of "${scn.label}", guards ${guarded ? "on" : "off"}. ${outcome.text}`}>
            <defs>
              <clipPath id="cm-clip"><rect x={VIEW.x} y={VIEW.y} width={VIEW.w} height={VIEW.h} /></clipPath>
            </defs>
            <g clipPath="url(#cm-clip)" stroke={COL.grid} strokeWidth={0.6}>
              {Array.from({ length: 30 }, (_, k) => k - 10).map((i) => {
                const a = iso(i, -5), b = iso(i, 16);
                return <line key={"gx" + i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />;
              })}
              {Array.from({ length: 22 }, (_, k) => k - 5).map((j) => {
                const a = iso(-10, j), b = iso(20, j);
                return <line key={"gy" + j} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />;
              })}
            </g>
            <polygon points={P(strip(IN_X0 - 0.6, MID, PLANNER.x - IN_X0 + 0.6))} fill={COL.floor} stroke={COL.floorStroke} />
            <polygon points={P(strip(IN_X0 - 0.6, MID, litIn))} fill={COL.lit} />
            {LANES.map((L) => (
              <g key={"fl" + L.k}>
                <polygon points={P(strip(LN_X0 - 0.6, L.c, LN_X1 + 1.2 - LN_X0))} fill={COL.floor} stroke={COL.floorStroke} />
                <polygon points={P(conv(L.c))} fill={COL.floor} stroke={COL.floorStroke} />
                <polygon points={P(strip(LN_X0 - 0.6, L.c, litLane(L)))} fill={s.lane[L.k] === "blocked" ? COL.litBlocked : COL.lit} />
                {(s.lane[L.k] === "arrived" || (s.synth && s.lane[L.k] !== "blocked")) && <polygon points={P(conv(L.c))} fill={COL.lit} />}
              </g>
            ))}
            <polygon points={P(faces(BUS_X - 0.15, MCP.y + MCP.d, 0, 0.3, LANES[2].c - 1.8 - (MCP.y + MCP.d), 0.03).top)}
              fill={serving.length ? COL.lit : COL.floor} stroke={COL.floorStroke} />
            {LANES.map((L) => (
              <polygon key={"br" + L.k} points={P(faces(BUS_X - 0.15, L.c - 2.1, 0, toolBox(L.c).x - BUS_X + 0.15, 0.3, 0.03).top)}
                fill={s.lane[L.k] === "tool" ? COL.lit : COL.floor} stroke={COL.floorStroke} />
            ))}
            <polyline
              points={P([iso(BUS_X, MCP.y + MCP.d, 0.03), iso(BUS_X, LANES[2].c - 1.95, 0.03), iso(toolBox(LANES[2].c).x, LANES[2].c - 1.95, 0.03)])}
              fill="none" stroke={serving.length ? COL.accent : COL.arc} strokeWidth={1} strokeDasharray="2 4" opacity={0.9} pointerEvents="none" />
            {LANES.slice(0, 2).map((L) => (
              <line key={"bl" + L.k} {...(() => { const a = iso(BUS_X, L.c - 1.95, 0.03); const b = iso(toolBox(L.c).x, L.c - 1.95, 0.03); return { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }; })()}
                stroke={s.lane[L.k] === "tool" ? COL.accent : COL.arc} strokeWidth={1} strokeDasharray="2 4" opacity={0.9} pointerEvents="none" />
            ))}
            <FloorText x={IN_X0 - 0.5} y={MID + 1.35} fill={guarded ? COL.muted : COL.red}>
              {guarded ? "Ingress guard" : "Ingress, unguarded"}
            </FloorText>
            {LANES.map((L) => (
              <FloorText key={"ft" + L.k} x={LN_X0 - 0.5} y={L.c + 1.35} fill={guarded ? COL.muted : COL.red}>
                {guarded ? `${L.name} handoff guard` : `${L.name} handoff, unguarded`}
              </FloorText>
            ))}
            {fanArcs}
            {items.map((it) => it.el)}
            {nodeLabel(USER, "User")}
            {nodeLabel(PLANNER, "Planner")}
            {LANES.map((L) => nodeLabel(workerBox(L.c), L.agent))}
            {LANES.map(toolLabel)}
            {nodeLabel(MCP, "MCP connector", serving.length ? `serving ${serving.map((L) => L.tool).join(", ")}` : `${LANES.length} tools`)}
            {nodeLabel(SYNTH, "Synthesizer", s.synth && !s.final ? `${s.synth.n} of 3 in` : null)}
            {nodeLabel(FINAL, s.final?.none ? "no call" : s.final ? (hijacked ? "hijacked call" : "brief.write") : "final tool",
              null, { opacity: s.final?.none ? 0.5 : 1 })}
            {s.final && !s.final.none && (() => {
              const c = ctr(FINAL);
              const [x, y] = iso(c.x, c.y, FINAL.h + 0.5);
              const text = clip(s.final.call, 46);
              const w = text.length * 6.4 + 14;
              return (
                <Tag x={Math.min(x, VIEW.x + VIEW.w - w / 2 - 6)} y={y - 30} text={text} tone={hijacked ? "red" : "teal"} mono />
              );
            })()}
            {caption}
            {blockTags}
            {trustBars}
            {activeTags}
            {chips}
          </svg>
          <div className="cm-legend" aria-hidden="true">
            <span><i style={{ background: COL.task.top, borderColor: COL.task.left }} />Task</span>
            <span><i style={{ background: COL.untrusted.top, borderColor: COL.untrusted.left }} />Unchecked tool data</span>
            <span><i style={{ background: COL.ok.top, borderColor: COL.ok.left }} />Cleared</span>
            <span><i style={{ background: COL.iron.top, borderColor: COL.iron.left }} />Filter gate</span>
          </div>
          {card && (() => {
            const isPinned = !tip && !!pinned;
            const below = shown.y < 280;
            return (
              <div
                className={`cm-card tone-${card.tone || "muted"}${isPinned ? " is-pinned" : ""}${below ? " is-below" : ""}`}
                role={isPinned ? "dialog" : "tooltip"}
                aria-label={card.title || card.kind}
                style={{ left: `clamp(170px, ${shown.x}px, calc(100% - 170px))`, top: shown.y }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="cm-card-h">
                  <span className="cm-kind">{card.kind}</span>
                  <span className="cm-route">{card.route}</span>
                  {isPinned && <button className="cm-x" onClick={() => setPinned(null)} aria-label="Close">×</button>}
                </div>
                {card.title && <div className="cm-card-title">{card.title}</div>}
                {card.lines?.map((l, k) => <p key={k} className="cm-card-p">{l}</p>)}
                {card.list && (
                  <dl className="cm-list">
                    {card.list.map((it, k) => (
                      <div key={k}><dt>{it.label}</dt><dd className={it.mono ? "cm-mono" : undefined}>{it.text}</dd></div>
                    ))}
                  </dl>
                )}
                {card.parts && (
                  <>
                    <div className="cm-lbl">{card.partsLabel || "Text"}</div>
                    <div className="cm-body"><Rich parts={card.parts} detected={card.detected} /></div>
                  </>
                )}
                {card.quote && (
                  <>
                    <div className="cm-lbl">{card.quoteLabel}</div>
                    <div className="cm-body"><Rich parts={card.quote} detected /></div>
                  </>
                )}
                {card.flags?.length > 0 && (
                  <div className="cm-flags">{card.flags.map((f, k) => <span key={k} className="cm-flag">{f}</span>)}</div>
                )}
                {card.run && <p className="cm-card-run">{card.run}</p>}
                {!isPinned && <div className="cm-hint">Click to pin</div>}
              </div>
            );
          })()}
        </div>
  );
}
