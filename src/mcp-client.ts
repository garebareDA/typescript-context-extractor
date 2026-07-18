import type { DefinitionResult, TypeInfo, ReferenceResult, DiagnosticResult } from './types.js';

export interface MCPToolResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface TypeScriptMCPClient {
  getDefinition(symbol: string): Promise<MCPToolResult<DefinitionResult>>;
  getType(typeName: string): Promise<MCPToolResult<TypeInfo>>;
  findReferences(symbol: string): Promise<MCPToolResult<ReferenceResult[]>>;
  getDiagnostics(filePath: string): Promise<MCPToolResult<DiagnosticResult[]>>;
}
