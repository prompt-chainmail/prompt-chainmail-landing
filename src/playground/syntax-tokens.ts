export type TokenKind = "kw" | "type" | "num" | "punct" | "text";

export type SyntaxToken = {
  kind: TokenKind;
  value: string;
};

const KEYWORDS = new Set([
  "new",
  "None",
  "Some",
  "True",
  "False",
  "let",
  "mut",
  "pub",
  "fn",
]);

const TYPES = new Set(["PromptChainmail", "Rivets"]);

const TOKEN =
  /(\s+)|(PromptChainmail|Rivets)|(\b(?:new|None|Some|True|False|let|mut|pub|fn)\b)|(\b\d[\d_]*\.?\d*\b)|(:::?|[().:,])|([A-Za-z_]\w*)|(.)/g;

export function tokenize(code: string): SyntaxToken[] {
  const tokens: SyntaxToken[] = [];
  for (const match of code.matchAll(TOKEN)) {
    const value = match[0];
    if (match[2] && TYPES.has(value)) {
      tokens.push({ kind: "type", value });
    } else if (match[3] && KEYWORDS.has(value)) {
      tokens.push({ kind: "kw", value });
    } else if (match[4]) {
      tokens.push({ kind: "num", value });
    } else if (match[5]) {
      tokens.push({ kind: "punct", value });
    } else {
      tokens.push({ kind: "text", value });
    }
  }
  return tokens;
}
