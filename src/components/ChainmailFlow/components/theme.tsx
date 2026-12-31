// @ts-nocheck
import { useContext } from "react";
import { K, faces, iso, P } from "../ChainmailFlow.utils";
import { ThemeCtx } from "./theme-context";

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
