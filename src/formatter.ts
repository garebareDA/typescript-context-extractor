import type { ContextResult, SymbolInfo, DiagnosticResult, ReferenceResult, TypeInfo } from './types.js';

export function formatContext(result: ContextResult): string {
  if (!result.needsMCP) {
    return '';
  }

  const sections: string[] = ['# TypeScript Context\n'];

  if (result.symbols.length === 0) {
    sections.push('No symbols found.\n');
    return sections.join('\n');
  }

  for (const symbol of result.symbols) {
    sections.push(formatSymbol(symbol));
  }

  if (result.errors.length > 0) {
    sections.push('## Errors\n');
    for (const error of result.errors) {
      sections.push(`- ${error}`);
    }
  }

  return sections.join('\n');
}

function formatSymbol(info: SymbolInfo): string {
  const parts: string[] = [`## ${info.name}\n`];

  if (info.definition) {
    const d = info.definition;
    parts.push('### Definition\n');
    parts.push(`- File: ${d.filePath}:${d.startLine}-${d.endLine}`);
    parts.push(`- Kind: ${d.kind}`);
    parts.push('```typescript');
    parts.push(d.sourceCode);
    parts.push('```\n');
  }

  if (info.types.length > 0) {
    parts.push('### Types\n');
    for (const t of info.types) {
      parts.push(`#### ${t.name} (${t.kind})`);
      parts.push('```typescript');
      parts.push(t.definition);
      parts.push('```\n');
    }
  }

  if (info.references.length > 0) {
    parts.push('### References\n');
    for (const r of info.references) {
      parts.push(`- ${r.filePath}:${r.line}:${r.column} \`${r.context}\``);
    }
    parts.push('');
  }

  if (info.diagnostics.length > 0) {
    parts.push('### Diagnostics\n');
    for (const d of info.diagnostics) {
      const icon = d.severity === 'error' ? '❌' : d.severity === 'warning' ? '⚠️' : 'ℹ️';
      parts.push(`${icon} ${d.filePath}:${d.line} ${d.message} (${d.code})`);
    }
    parts.push('');
  }

  return parts.join('\n');
}
