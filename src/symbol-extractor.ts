const JS_KEYWORDS = new Set([
  'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while',
  'do', 'switch', 'case', 'break', 'continue', 'new', 'this', 'class',
  'extends', 'implements', 'interface', 'type', 'enum', 'import', 'export',
  'from', 'default', 'async', 'await', 'try', 'catch', 'finally', 'throw',
  'typeof', 'instanceof', 'in', 'of', 'true', 'false', 'null', 'undefined',
  'void', 'never', 'any', 'unknown', 'object', 'string', 'number', 'boolean',
  'the', 'is', 'can', 'will', 'not', 'or', 'and', 'be', 'are', 'was',
  'for', 'with', 'about', 'what', 'how', 'why', 'when', 'where',
]);

export function extractSymbols(input: string): string[] {
  const symbols = new Set<string>();

  const patterns = [
    /\b([a-zA-Z_$][a-zA-Z0-9_$]*)\s*(?:を修正|を変更|を更新)/g,
    /(?:修正|変更|更新)\s*(?:して|する|します)?\s*[:：]?\s*\b([a-zA-Z_$][a-zA-Z0-9_$]*)/g,
    /\b([a-zA-Z_$][a-zA-Z0-9_$]*)\s*(?:の型|の定義|のリファレンス)/g,
    /\b([A-Z][a-zA-Z0-9_$]*)\b/g,
    /\b([a-z][a-zA-Z0-9_$]*)\s*\(/g,
    /\b([a-zA-Z_$][a-zA-Z0-9_$]*)\b/g,
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(input)) !== null) {
      const symbol = match[1];
      if (symbol && !JS_KEYWORDS.has(symbol)) {
        symbols.add(symbol);
      }
    }
  }

  return Array.from(symbols);
}
