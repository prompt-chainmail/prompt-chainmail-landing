import { tokenize } from "@/playground/syntax-tokens";
import { cn } from "@/lib/utils";

const TOKEN_CLASS: Record<string, string> = {
  kw: "tok-kw",
  type: "tok-type",
  num: "tok-num",
  punct: "tok-punct",
  text: "",
};

export function SyntaxCode({
  code,
  className,
}: {
  code: string;
  className?: string;
}) {
  return (
    <pre
      className={cn(
        "code-output overflow-x-auto rounded-xl border border-border bg-card/60 p-3 pr-10 text-[12px] leading-5",
        className,
      )}
    >
      <code>
        {tokenize(code).map((token, index) => (
          <span key={`${index}-${token.value}`} className={TOKEN_CLASS[token.kind]}>
            {token.value}
          </span>
        ))}
      </code>
    </pre>
  );
}
