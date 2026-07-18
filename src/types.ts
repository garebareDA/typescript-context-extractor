export interface SymbolInfo {
  name: string;
  definition: DefinitionResult | null;
  types: TypeInfo[];
  references: ReferenceResult[];
  diagnostics: DiagnosticResult[];
  errors: string[];
}

export interface DefinitionResult {
  symbol: string;
  filePath: string;
  startLine: number;
  endLine: number;
  sourceCode: string;
  kind: SymbolKind;
}

export interface TypeInfo {
  name: string;
  definition: string;
  filePath: string;
  kind: SymbolKind;
}

export interface ReferenceResult {
  filePath: string;
  line: number;
  column: number;
  context: string;
}

export interface DiagnosticResult {
  filePath: string;
  line: number;
  column: number;
  message: string;
  code: number;
  severity: 'error' | 'warning' | 'info' | 'hint';
}

export type SymbolKind = 'function' | 'class' | 'interface' | 'type' | 'enum' | 'variable' | 'method' | 'property';

export interface ExtractorOptions {
  maxDepth: number;
  includeReferences: boolean;
  includeDiagnostics: boolean;
}

export const DEFAULT_EXTRACTOR_OPTIONS: ExtractorOptions = {
  maxDepth: 2,
  includeReferences: false,
  includeDiagnostics: true,
};

export interface ContextResult {
  needsMCP: boolean;
  symbols: SymbolInfo[];
  errors: string[];
}
