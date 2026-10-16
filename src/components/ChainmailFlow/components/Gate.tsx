// @ts-nocheck
import { iso, P, smooth } from "../ChainmailFlow.utils";
import { Box } from "./theme";

export function gateParts({ COL, x, c, status, isFilter, hl, T, st, dropP }) {
  const base = isFilter ? COL.iron : COL.steel;
  const lintelTop = COL.lintel[status] || base.top;
  const opacity = status === "unreached" ? 0.4 : status === "off" ? 0.22 : 1;
  const H = 1.2;
  const plane = (z0, z1) => [iso(x, c - 0.77, z0), iso(x, c + 0.77, z0), iso(x, c + 0.77, z1), iso(x, c - 0.77, z1)];

  let mid = null;
  if (status === "active") {
    const z = 0.1 + ((Math.sin((T - (st?.t || 0)) * 9) + 1) / 2) * (H - 0.2);
    const a = iso(x, c - 0.77, z);
    const b = iso(x, c + 0.77, z);
    mid = (
      <g>
        <polygon points={P(plane(0, H))} fill={COL.accent} opacity={0.14} />
        <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={COL.accent} strokeWidth={2} strokeLinecap="round" />
      </g>
    );
  } else if (status === "block") {
    const zb = H * (1 - smooth(dropP));
    mid = (
      <g>
        <polygon points={P(plane(zb, H))} fill={COL.red} opacity={0.32} />
        {[0, 1, 2, 3, 4].map((k) => {
          const o = c - 0.6 + k * 0.3;
          const a = iso(x, o, zb);
          const b = iso(x, o, H);
          return <line key={k} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={COL.red} strokeWidth={1.8} />;
        })}
      </g>
    );
  }
  const key = x + c;
  return {
    back: { k: key - 0.9, el: <Box x={x - 0.13} y={c - 1.05} w={0.26} d={0.28} h={H} c={base} hl={hl} opacity={opacity} /> },
    mid: mid && { k: key + 0.02, el: mid },
    front: {
      k: key + 0.9,
      el: (
        <g>
          <Box x={x - 0.13} y={c + 0.77} w={0.26} d={0.28} h={H} c={base} hl={hl} opacity={opacity} />
          <Box x={x - 0.13} y={c - 1.05} z={H} w={0.26} d={2.1} h={0.26} c={{ ...base, top: lintelTop }} hl={hl} opacity={opacity} />
          {isFilter && (
            <polygon
              points={P([iso(x - 0.13, c - 0.2, H + 0.26), iso(x + 0.13, c - 0.2, H + 0.26), iso(x + 0.13, c + 0.2, H + 0.26), iso(x - 0.13, c + 0.2, H + 0.26)])}
              fill={status === "block" ? COL.bad.top : COL.ironCap}
              opacity={opacity}
            />
          )}
        </g>
      ),
    },
  };
}
