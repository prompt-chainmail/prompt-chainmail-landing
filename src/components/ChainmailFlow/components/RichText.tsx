// @ts-nocheck
export function Rich({ parts, detected }) {
  return (
    <span className="cm-rich">
      {parts.map((x, i) => (
        <span key={i} className={`r-${x.k}${x.k === "inject" && detected ? " is-det" : ""}`}>{x.t}</span>
      ))}
    </span>
  );
}
