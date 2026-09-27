// @ts-nocheck
import { createContext, useContext, useEffect, useState } from "react";
import { K, THEMES, faces, iso, P } from "../ChainmailFlow.utils";

export const ThemeCtx = createContext(THEMES.light);

export function useThemeMode(theme) {
  const read = () => {
    if (typeof document === "undefined") return "light";
    for (const el of [document.documentElement, document.body]) {
      if (!el) continue;
      const dt = el.getAttribute("data-theme") || el.getAttribute("data-mode");
      if (dt === "dark" || dt === "light") return dt;
      if (el.classList.contains("dark")) return "dark";
      if (el.classList.contains("light")) return "light";
    }
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  };
  const [mode, setMode] = useState(() => (theme === "light" || theme === "dark" ? theme : read()));
  useEffect(() => {
    if (theme === "light" || theme === "dark") { setMode(theme); return undefined; }
    const update = () => setMode(read());
    update();
    const mo = new MutationObserver(update);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "data-mode"] });
    if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ["class", "data-theme", "data-mode"] });
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    mq?.addEventListener?.("change", update);
    return () => { mo.disconnect(); mq?.removeEventListener?.("change", update); };
  }, [theme]);
  return mode;
}

export function Box({ x, y, z = 0, w, d, h, c, hl = false, opacity = 1 }) {
  const COL = useContext(ThemeCtx);
  const f = faces(x, y, z, w, d, h);
  const stroke = hl ? COL.accent : COL.stroke;
  const sw = hl ? 1.6 : 0.8;
  return (
    <g opacity={opacity}>
      <polygon points={P(f.left)} fill={c.left} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
      <polygon points={P(f.right)} fill={c.right} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
      <polygon points={P(f.top)} fill={c.top} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
    </g>
  );
}

export function FloorText({ x, y, children, size = 11, fill }) {
  const COL = useContext(ThemeCtx);
  const [tx, ty] = iso(x, y, 0);
  return (
    <text transform={`matrix(${K},0.5,${-K},0.5,${tx},${ty})`} fontSize={size} fontWeight={500} fill={fill || COL.muted} pointerEvents="none">
      {children}
    </text>
  );
}

export function Tag({ x, y, text, tone = "ink", opacity = 1, mono = false }) {
  const w = text.length * (mono ? 6.4 : 6.1) + 14;
  const COL = useContext(ThemeCtx);
  const [bg, fg, bd] = COL.tags[tone];
  return (
    <g transform={`translate(${x},${y})`} opacity={opacity} pointerEvents="none">
      <rect x={-w / 2} y={-10} width={w} height={20} rx={4} fill={bg} stroke={bd} strokeWidth={1} />
      <text textAnchor="middle" dy={4} fontSize={10.5} fill={fg} fontFamily={mono ? "var(--cm-mono)" : undefined} fontWeight={500}>
        {text}
      </text>
    </g>
  );
}
