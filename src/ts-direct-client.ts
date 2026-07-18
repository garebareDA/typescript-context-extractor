import * as ts from 'typescript';
import type { TypeScriptMCPClient, MCPToolResult } from './mcp-client.js';
import type { DefinitionResult, TypeInfo, ReferenceResult, DiagnosticResult } from './types.js';

export class TSDirectClient implements TypeScriptMCPClient {
  private program: ts.Program;

  constructor() {
    const configPath = ts.findConfigFile('.', ts.sys.fileExists, 'tsconfig.json');
    let options: ts.CompilerOptions = {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ES2022,
    };
    if (configPath) {
      const config = ts.readConfigFile(configPath, ts.sys.readFile);
      if (config.config) {
        const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, '.');
        options = parsed.options;
      }
    }
    const files = ts.sys.readDirectory('.').filter(
      f => (f.endsWith('.ts') || f.endsWith('.tsx')) && !f.includes('node_modules') && !f.includes('dist')
    );
    this.program = ts.createProgram(files, options);
  }

  async getDefinition(symbol: string): Promise<MCPToolResult<DefinitionResult>> {
    for (const sf of this.program.getSourceFiles()) {
      if (sf.isDeclarationFile) continue;
      const result = this.findDefinition(sf, symbol);
      if (result) return { success: true, data: result };
    }
    return { success: false, error: `Not found: ${symbol}` };
  }

  async getType(typeName: string): Promise<MCPToolResult<TypeInfo>> {
    for (const sf of this.program.getSourceFiles()) {
      if (sf.isDeclarationFile) continue;
      const result = this.findType(sf, typeName);
      if (result) return { success: true, data: result };
    }
    return { success: false, error: `Not found: ${typeName}` };
  }

  async findReferences(symbol: string): Promise<MCPToolResult<ReferenceResult[]>> {
    const refs: ReferenceResult[] = [];
    for (const sf of this.program.getSourceFiles()) {
      if (sf.isDeclarationFile) continue;
      const visit = (node: ts.Node) => {
        if (ts.isIdentifier(node) && node.text === symbol) {
          const pos = ts.getLineAndCharacterOfPosition(sf, node.getStart(sf));
          refs.push({
            filePath: sf.fileName,
            line: pos.line + 1,
            column: pos.character,
            context: sf.text.split('\n')[pos.line]?.trim() || '',
          });
        }
        ts.forEachChild(node, visit);
      };
      ts.forEachChild(sf, visit);
    }
    return { success: true, data: refs };
  }

  async getDiagnostics(filePath: string): Promise<MCPToolResult<DiagnosticResult[]>> {
    const diags = ts.getPreEmitDiagnostics(this.program)
      .filter(d => d.file?.fileName === filePath)
      .map(d => {
        const pos = d.start !== undefined ? ts.getLineAndCharacterOfPosition(d.file!, d.start) : { line: 0, character: 0 };
        return {
          filePath: d.file!.fileName,
          line: pos.line + 1,
          column: pos.character + 1,
          message: ts.flattenDiagnosticMessageText(d.messageText, '\n'),
          code: d.code,
          severity: d.category === ts.DiagnosticCategory.Error ? 'error' as const : 'warning' as const,
        };
      });
    return { success: true, data: diags };
  }

  private findDefinition(sf: ts.SourceFile, symbol: string): DefinitionResult | null {
    let result: DefinitionResult | null = null;
    const visit = (node: ts.Node) => {
      if (result) return;
      const namedNode = node as any;
      if (namedNode.name?.text === symbol) {
        const start = ts.getLineAndCharacterOfPosition(sf, node.getStart(sf));
        const end = ts.getLineAndCharacterOfPosition(sf, node.getEnd());
        result = {
          symbol,
          filePath: sf.fileName,
          startLine: start.line + 1,
          endLine: end.line + 1,
          sourceCode: node.getText(sf),
          kind: this.getKind(node) as any,
        };
      }
      ts.forEachChild(node, visit);
    };
    ts.forEachChild(sf, visit);
    return result;
  }

  private findType(sf: ts.SourceFile, typeName: string): TypeInfo | null {
    let result: TypeInfo | null = null;
    const visit = (node: ts.Node) => {
      if (result) return;
      if ((ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node) || ts.isEnumDeclaration(node))
          && node.name.text === typeName) {
        result = {
          name: typeName,
          definition: node.getText(sf),
          filePath: sf.fileName,
          kind: this.getKind(node) as any,
        };
      }
      ts.forEachChild(node, visit);
    };
    ts.forEachChild(sf, visit);
    return result;
  }

  private getKind(node: ts.Node): string {
    if (ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node)) return 'function';
    if (ts.isClassDeclaration(node)) return 'class';
    if (ts.isInterfaceDeclaration(node)) return 'interface';
    if (ts.isTypeAliasDeclaration(node)) return 'type';
    if (ts.isEnumDeclaration(node)) return 'enum';
    if (ts.isVariableDeclaration(node) || ts.isVariableStatement(node)) return 'variable';
    if (ts.isMethodDeclaration(node)) return 'method';
    if (ts.isPropertyDeclaration(node) || ts.isPropertySignature(node)) return 'property';
    return 'unknown';
  }
}
