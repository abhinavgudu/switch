"use client";

import * as React from "react";
import { Check, Code2, Copy } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Token {
  type: "plain" | "keyword" | "string" | "comment" | "number" | "type";
  value: string;
}

const KEYWORDS = new Set([
  "const", "let", "var", "function", "return", "if", "else", "for", "while", "do",
  "switch", "case", "break", "continue", "try", "catch", "finally", "throw", "new",
  "async", "await", "class", "extends", "implements", "interface", "type", "import",
  "export", "default", "from", "true", "false", "null", "undefined", "this", "super",
  "public", "private", "protected", "static", "final", "void", "boolean", "int",
  "long", "double", "float", "char", "byte", "short", "package", "throws", "instanceof",
  "typeof", "in", "of", "yield", "delete", "enum", "record", "sealed", "permits",
  "SELECT", "FROM", "WHERE", "JOIN", "INNER", "LEFT", "RIGHT", "FULL", "ON", "GROUP",
  "BY", "HAVING", "ORDER", "ASC", "DESC", "LIMIT", "OFFSET", "INSERT", "INTO", "VALUES",
  "UPDATE", "SET", "DELETE", "CREATE", "TABLE", "INDEX", "AND", "OR", "NOT", "AS",
  "DISTINCT", "UNION", "ALL", "CASE", "WHEN", "THEN", "ELSE", "END", "OVER", "PARTITION",
  "WITH", "EXISTS", "NULL", "IS", "TRUE", "FALSE",
  "select", "from", "where", "join", "inner", "left", "right", "on", "group", "by",
  "having", "order", "limit", "insert", "into", "values", "update", "set", "delete",
  "create", "table", "index", "and", "or", "not", "as", "distinct", "union", "with",
  "def", "elif", "lambda", "pass", "None", "True", "False", "self",
]);

const TOKEN_COLORS: Record<Token["type"], string> = {
  plain: "text-slate-100",
  keyword: "text-fuchsia-300 font-medium",
  string: "text-emerald-300",
  comment: "text-slate-500 italic",
  number: "text-amber-300",
  type: "text-sky-300",
};

function tokenizeCode(code: string): Token[] {
  const tokens: Token[] = [];
  const regex =
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|--[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Z][a-zA-Z0-9_]*\b|\b[a-zA-Z_][a-zA-Z0-9_]*\b)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(code)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: "plain", value: code.slice(lastIndex, match.index) });
    }
    const text = match[0];
    let type: Token["type"] = "plain";

    if (text.startsWith("//") || text.startsWith("/*") || text.startsWith("--")) {
      type = "comment";
    } else if (text.startsWith('"') || text.startsWith("'") || text.startsWith("`")) {
      type = "string";
    } else if (/^\d/.test(text)) {
      type = "number";
    } else if (KEYWORDS.has(text)) {
      type = "keyword";
    } else if (/^[A-Z]/.test(text)) {
      type = "type";
    }

    tokens.push({ type, value: text });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < code.length) {
    tokens.push({ type: "plain", value: code.slice(lastIndex) });
  }
  return tokens;
}

export function CodeBlock({
  code,
  language,
  title = "Code Example",
}: {
  code: string;
  language?: string | null;
  title?: string;
}) {
  const [copied, setCopied] = React.useState(false);

  const formattedCode = React.useMemo(
    () => code.replace(/\\n/g, "\n").replace(/\\t/g, "  ").trimEnd(),
    [code]
  );
  const tokens = React.useMemo(() => tokenizeCode(formattedCode), [formattedCode]);
  const lineCount = formattedCode ? formattedCode.split("\n").length : 0;
  const langLabel = (language || "code").toUpperCase();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in non-HTTPS contexts
    }
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-indigo-500/25 bg-[#090e1c] shadow-lg">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[#10182d] px-3.5 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
          </div>
          <span className="ml-1.5 inline-flex items-center gap-1.5 truncate text-[11px] font-medium text-slate-300">
            <Code2 className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
            {title}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden text-[10px] text-slate-400 sm:inline">
            {lineCount} {lineCount === 1 ? "line" : "lines"}
          </span>
          <Badge variant="violet" className="font-mono text-[10px]">
            {langLabel}
          </Badge>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-800/70 px-2 py-0.5 text-[10px] font-medium text-slate-300 transition-colors hover:bg-slate-700 hover:text-white cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" /> Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" /> Copy
              </>
            )}
          </button>
        </div>
      </div>

      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed">
        <code>
          {tokens.map((tok, i) => (
            <span key={i} className={TOKEN_COLORS[tok.type]}>
              {tok.value}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}
